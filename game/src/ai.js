// ai.js — the brains off the ball: how the other nine players position, chase
// and press. One rule drives it all: the closest player to the ball hunts it,
// everyone else holds a shape that shifts toward the ball.

import { CENTER, PITCH, goalMouthBottom, goalMouthTop } from './pitch.js';
import { allPlayers } from './teams.js';

const CHASE_RADIUS = 240;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function steer(player, tx, ty, dt, speedScale = 1) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const speed = player.speed * speedScale;
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facing = dx >= 0 ? 1 : -1;
}

function clampToPitch(player) {
  player.x = Math.max(player.radius, Math.min(PITCH.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(PITCH.height - player.radius, player.y));
}

function nearestToBall(list, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = distance(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

function goalkeeperSpot(player, ball) {
  // The keeper shuffles along his line, tracking the ball's height — but
  // loosely, so a well-placed shot to the corner beats him.
  const ownGoalX = player.team.attack === 1 ? 30 : PITCH.width - 30;
  const trackY = CENTER.y + (ball.y - CENTER.y) * 0.25;
  return { x: ownGoalX, y: Math.max(goalMouthTop() + 18, Math.min(goalMouthBottom() - 18, trackY)) };
}

function shapeSpot(player, ball) {
  // Hold formation, but lean the whole shape toward the ball so the team
  // compresses around play instead of standing on painted spots.
  const leanX = (ball.x - CENTER.x) * 0.22;
  const leanY = (ball.y - CENTER.y) * 0.28;
  return {
    x: Math.max(30, Math.min(PITCH.width - 30, player.homeX + leanX)),
    y: Math.max(30, Math.min(PITCH.height - 30, player.homeY + leanY)),
  };
}

export function updateAi(squads, ball, controlled, dt) {
  for (const player of allPlayers(squads)) {
    if (player === controlled) continue;
    if (player.kickCooldown > 0) player.kickCooldown -= dt;

    const ownList = player.team.id === 'home' ? squads.home : squads.away;
    const { player: closest, dist } = nearestToBall(ownList, ball);
    const isChaser = closest === player;

    if (player.role === 'GK') {
      const spot = goalkeeperSpot(player, ball);
      const ownGoalX = player.team.attack === 1 ? 30 : PITCH.width - 30;
      const ballFlyingIn = Math.hypot(ball.vx, ball.vy) > 140;
      const shotIncoming =
        Math.hypot(ball.vx, ball.vy) > 300 && Math.abs(ball.x - ownGoalX) < 240;
      if (shotIncoming) {
        // Hold the line and shuffle: running at a struck ball only closes
        // the gap the shooter is aiming past. He freezes the spot he held
        // when the shot was struck and guesses from there.
        if (!player.diveHold) player.diveHold = spot;
        steer(player, player.diveHold.x, player.diveHold.y, dt, 0.9);
      } else {
        player.diveHold = null;
        if (isChaser && dist < 110) {
        // Dive at a slow ball he can reach; jog out for a loose one.
        steer(player, ball.x, ball.y, dt, ballFlyingIn ? 0.8 : 1.05);
      } else {
        steer(player, spot.x, spot.y, dt, 0.85);
      }
      }
    } else if (isChaser && dist < CHASE_RADIUS) {
      // Press the ball carrier; sprint in when close enough to tackle.
      steer(player, ball.x, ball.y, dt, dist < 70 ? 1.12 : 1.0);
    } else {
      const spot = shapeSpot(player, ball);
      steer(player, spot.x, spot.y, dt, 0.8);
    }
    clampToPitch(player);
  }
}

// The keeper's dive: when the ball is travelling at the goal and the keeper
// is near, he lunges at it — a save is a tackle with a wider reach.
export function keeperSaveChance(keeper, ball) {
  if (keeper.role !== 'GK') return false;
  const d = distance(keeper.x, keeper.y, ball.x, ball.y);
  return d < 26 && Math.hypot(ball.vx, ball.vy) > 100;
}

// Which way a keeper parries a save: out of his own goal, with a sideways
// flick so the rebound does not fall straight back to the shooter.
export function keeperParryDirection(keeper) {
  const out = keeper.team.attack === 1 ? 1 : -1;
  const side = Math.random() > 0.5 ? 1 : -1;
  return { x: out, y: side * 0.7 };
}
