// main.js — the game loop and the wiring: input drives the controlled Rover,
// the AI drives the other nine, the ball obeys physics, and the match state
// machine decides when a goal, a kickoff or full time happens.

import { CENTER, PITCH } from './pitch.js';
import { allPlayers, kickoffSpots, makeSquads, resetSquadPositions } from './teams.js';
import { ballSpeed, checkGoal, kickBall, makeBall, resetBall, updateBall } from './ball.js';
import { keeperParryDirection, keeperSaveChance, updateAi } from './ai.js';
import { consumeClick, consumeRestart, consumeShoot, consumeSwitch, createInput, moveVector } from './input.js';
import { createSoundBoard } from './audio.js';
import { awardGoal, createMatch, startKickoff, updateMatch } from './match.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');

const state = {
  match: createMatch(),
  squads: makeSquads(),
  ball: makeBall(),
  controlled: null,
  input: createInput(canvas),
  sounds: createSoundBoard(),
  time: 0,
  shotMode: null,
};

function nearestHomeToBall() {
  let best = null;
  let bestD = Infinity;
  for (const player of state.squads.home) {
    const d = Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = player;
    }
  }
  return best;
}

function pickControlled() {
  for (const player of state.squads.home) player.controlled = false;
  state.controlled = nearestHomeToBall();
  state.controlled.controlled = true;
}

function resetForKickoff() {
  resetSquadPositions(state.squads);
  resetBall(state.ball);
  kickoffSpots(state.squads);
  pickControlled();
}

function restartMatch() {
  state.match = createMatch();
  resetForKickoff();
  state.sounds.whistle(false);
}

function distanceToBall(player) {
  return Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
}

// A kick aimed at the opponent's goal, with a little spread so shots miss
// wide sometimes instead of always finding the corner.
function shootAtGoal(player) {
  const goalX = PITCH.width;
  const aimY = CENTER.y + (Math.random() - 0.5) * 140;
  const power = 620 + Math.random() * 240 + player.stamina * 0.8;
  kickBall(state.ball, goalX - state.ball.x, aimY - state.ball.y, power);
  player.kickCooldown = 0.45;
  state.match.shotsHome += 1;
  state.sounds.kick(true);
}

// A pass toward the click: the nearest teammate in that direction receives it.
function passToward(player, point) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.squads.home) {
    if (mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const tx = point.x - player.x;
    const ty = point.y - player.y;
    const td = Math.hypot(tx, ty) || 1;
    const alignment = (dx * tx + dy * ty) / (d * td);
    const score = alignment * 2 - d / 500;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (best) {
    kickBall(state.ball, best.x - state.ball.x, best.y - state.ball.y, 330);
    state.sounds.pass();
  } else {
    // No teammate in that direction: knock it toward the click anyway.
    kickBall(state.ball, point.x - state.ball.x, point.y - state.ball.y, 300);
    state.sounds.kick(false);
  }
  player.kickCooldown = 0.4;
}

function updateControlledPlayer(dt) {
  const player = state.controlled;
  if (!player) return;
  if (player.kickCooldown > 0) player.kickCooldown -= dt;

  const move = moveVector(state.input);
  const wantSprint = state.input.sprint && player.stamina > 1 && (move.x !== 0 || move.y !== 0);
  const speed = player.speed * (wantSprint ? 1.38 : 1);
  player.sprinting = wantSprint;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - 26 * dt);
  else player.stamina = Math.min(100, player.stamina + 11 * dt);

  player.vx = move.x * speed;
  player.vy = move.y * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
  player.x = Math.max(player.radius, Math.min(PITCH.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(PITCH.height - player.radius, player.y));

  const nearBall = distanceToBall(player) < player.radius + state.ball.radius + 6;

  if (consumeShoot(state.input) && nearBall && player.kickCooldown <= 0) {
    shootAtGoal(player);
  }
  if (consumeSwitch(state.input)) {
    // Hand control to the next-closest Rover who is not the current one.
    const sorted = [...state.squads.home].sort(
      (a, b) => distanceToBall(a) - distanceToBall(b),
    );
    const next = sorted.find((p) => p !== player) || player;
    for (const p of state.squads.home) p.controlled = false;
    state.controlled = next;
    next.controlled = true;
  }
  const click = consumeClick(state.input);
  if (click && nearBall && player.kickCooldown <= 0) {
    // Clicking near the opponent's goal shoots; anywhere else passes.
    const nearGoal = click.x > PITCH.width - 190;
    if (nearGoal) shootAtGoal(player);
    else passToward(player, click);
  }
}

// Players nudge the ball when they run into it: a soft dribble touch, and a
// tackle that pops it loose when an opponent arrives fast.
function collidePlayersWithBall() {
  for (const player of allPlayers(state.squads)) {
    const dx = state.ball.x - player.x;
    const dy = state.ball.y - player.y;
    const d = Math.hypot(dx, dy);
    const minD = player.radius + state.ball.radius;
    if (d >= minD || d === 0) continue;
    const nx = dx / d;
    const ny = dy / d;
    const overlap = minD - d;
    state.ball.x += nx * overlap;
    state.ball.y += ny * overlap;
    const playerSpeed = Math.hypot(player.vx, player.vy);
    const push = Math.max(60, playerSpeed * 0.9);
    // A keeper smothers a fast ball and parries it wide, out of his goal.
    if (keeperSaveChance(player, state.ball)) {
      const parry = keeperParryDirection(player);
      kickBall(state.ball, parry.x, parry.y, 190);
      state.sounds.kick(false);
      continue;
    }
    // A player arriving at speed knocks the ball loose, with a sideways
    // flick so it never rolls dead straight down the middle. The controlled
    // player is exempt, so dribbling never boots the ball away by itself.
    if (player !== state.controlled && playerSpeed > 190) {
      const spread = (Math.random() - 0.5) * 0.9;
      kickBall(state.ball, nx - ny * spread, ny + nx * spread, 210);
      state.sounds.kick(false);
    } else {
      state.ball.vx += nx * push * 0.12;
      state.ball.vy += ny * push * 0.12;
    }
  }
}

function step(dt) {
  const beforePhase = state.match.phase;
  const phase = updateMatch(state.match, dt);

  // The goal banner holds the ball in the net; only when it ends do the
  // teams walk back for the next kickoff.
  if (beforePhase === 'goal' && phase === 'kickoff') resetForKickoff();

  if (phase === 'fulltime') {
    if (consumeRestart(state.input)) restartMatch();
    return;
  }

  if (phase === 'kickoff' || phase === 'goal') return;

  updateControlledPlayer(dt);
  updateAi(state.squads, state.ball, state.controlled, dt);
  collidePlayersWithBall();
  updateBall(state.ball, dt);

  const scorer = checkGoal(state.ball);
  if (scorer) {
    awardGoal(state.match, scorer);
    state.sounds.goalCheer();
    state.sounds.whistle(false);
    return;
  }

  // Loose-ball rule: if nobody has touched it for a while, hand control to
  // the Rover nearest the ball so the player is never stranded far away.
  if (ballSpeed(state.ball) < 20 && distanceToBall(state.controlled) > 260) {
    pickControlled();
  }
}

// Screenshot scenes: ?shot=kickoff|action|goal|fulltime presets a fixed,
// readable moment and holds it still, rendered by the same drawGame path.
function applyShotPreset(name) {
  state.shotMode = name;
  resetForKickoff();
  if (name === 'kickoff') {
    state.match.clock = 120;
    state.match.phase = 'kickoff';
    state.match.phaseTime = 0.4;
  } else if (name === 'action') {
    state.match.phase = 'play';
    state.match.clock = 72;
    state.match.scoreHome = 1;
    state.match.scoreAway = 0;
    state.match.shotsHome = 4;
    state.match.shotsAway = 2;
    // A Rover winger driving at the Foxes' box, ball at his feet.
    const winger = state.squads.home.find((p) => p.role === 'FW');
    winger.x = 830;
    winger.y = 250;
    state.ball.x = 852;
    state.ball.y = 262;
    state.ball.vx = 180;
    state.ball.vy = 40;
    state.ball.trail = [
      { x: 700, y: 250 }, { x: 730, y: 252 }, { x: 760, y: 254 },
      { x: 790, y: 256 }, { x: 820, y: 260 },
    ];
    const defender = state.squads.away.find((p) => p.role === 'DF');
    defender.x = 900;
    defender.y = 300;
    const keeper = state.squads.away.find((p) => p.role === 'GK');
    keeper.x = 985;
    keeper.y = 285;
    pickControlled();
  } else if (name === 'goal') {
    state.match.phase = 'goal';
    state.match.phaseTime = 0.6;
    state.match.clock = 45;
    state.match.scoreHome = 2;
    state.match.scoreAway = 1;
    state.match.lastScorer = 'home';
    state.match.goalFlash = 0.85;
    state.match.crowdExcitement = 1;
    state.match.message = 'GOAL!';
    state.ball.x = PITCH.width + 8;
    state.ball.y = CENTER.y;
    state.ball.trail = [
      { x: 820, y: 300 }, { x: 860, y: 290 }, { x: 900, y: 280 },
      { x: 940, y: 272 }, { x: 980, y: 270 },
    ];
    const scorer = state.squads.home.find((p) => p.role === 'FW');
    scorer.x = 880;
    scorer.y = 240;
    pickControlled();
  } else if (name === 'fulltime') {
    state.match.phase = 'fulltime';
    state.match.phaseTime = 0;
    state.match.clock = 0;
    state.match.scoreHome = 3;
    state.match.scoreAway = 2;
    state.match.shotsHome = 11;
    state.match.shotsAway = 8;
    state.match.message = 'FULL TIME — ROVERS WIN!';
    state.ball.x = CENTER.x;
    state.ball.y = CENTER.y;
    pickControlled();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  state.time += dt;
  if (!state.shotMode) step(dt);
  drawGame(ctx, state, state.time);
}

function boot() {
  resetForKickoff();
  state.sounds.ensure();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) applyShotPreset(shot);
  window.addEventListener('pointerdown', () => state.sounds.ensure(), { once: true });
  window.addEventListener('keydown', () => state.sounds.ensure(), { once: true });
  requestAnimationFrame(frame);
}

boot();
