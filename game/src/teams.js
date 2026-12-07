// teams.js — the two original clubs, their kits, and the 5-a-side squads.
// Harbor Rovers (teal) play left to right; Mountain Foxes (orange) right to left.

import { CENTER, PITCH } from './pitch.js';

export const HOME = {
  id: 'home',
  name: 'Harbor Rovers',
  short: 'ROVERS',
  kit: '#14b8a6',
  kitDark: '#0d7a6e',
  trim: '#ffd94d',
  socks: '#0b3d35',
  attack: 1, // attacks the right-hand goal
};

export const AWAY = {
  id: 'away',
  name: 'Mountain Foxes',
  short: 'FOXES',
  kit: '#f97316',
  kitDark: '#b45309',
  trim: '#ffffff',
  socks: '#431407',
  attack: -1, // attacks the left-hand goal
};

export const SQUAD_SIZE = 5;

// Formation spots as fractions of the pitch, measured from the team's own
// goal line (x = 0) toward the opponent's goal, so the away side mirrors.
const FORMATION = [
  { role: 'GK', x: 0.03, y: 0.5, speed: 165 },
  { role: 'DF', x: 0.22, y: 0.24, speed: 185 },
  { role: 'DF', x: 0.22, y: 0.76, speed: 185 },
  { role: 'MF', x: 0.42, y: 0.5, speed: 205 },
  { role: 'FW', x: 0.62, y: 0.5, speed: 215 },
];

export function makePlayer(team, spot, index) {
  return {
    team,
    index,
    role: spot.role,
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    vx: 0,
    vy: 0,
    radius: 15,
    speed: spot.speed,
    stamina: 100,
    sprinting: false,
    kickCooldown: 0,
    facing: team.attack,
    number: index + 1,
    controlled: false,
    diveHold: null, // a frozen spot the keeper holds against a struck shot
  };
}

export function makeSquads() {
  const squads = { home: [], away: [] };
  for (const [team, list] of [[HOME, squads.home], [AWAY, squads.away]]) {
    FORMATION.forEach((spot, i) => {
      const player = makePlayer(team, spot, i);
      const fx = spot.x * PITCH.width;
      const fy = spot.y * PITCH.height;
      // The away side mirrors across the centre line.
      player.homeX = team.attack === 1 ? fx : PITCH.width - fx;
      player.homeY = fy;
      player.x = player.homeX;
      player.y = player.homeY;
      list.push(player);
    });
  }
  return squads;
}

export function resetSquadPositions(squads) {
  for (const list of [squads.home, squads.away]) {
    for (const player of list) {
      player.x = player.homeX;
      player.y = player.homeY;
      player.vx = 0;
      player.vy = 0;
      player.stamina = 100;
      player.kickCooldown = 0;
      player.diveHold = null;
    }
  }
}

export function kickoffSpots(squads) {
  // At kickoff the home forward takes the centre spot and everyone else
  // drops back to their formation place. The two forwards stand staggered
  // in y and clear of the ball, so the opening touch is a pass, not a
  // head-on shove straight down the middle.
  const forward = squads.home.find((p) => p.role === 'FW');
  forward.x = CENTER.x - 34;
  forward.y = CENTER.y - 26;
  const awayForward = squads.away.find((p) => p.role === 'FW');
  awayForward.x = CENTER.x + 62;
  awayForward.y = CENTER.y + 30;
}

export function allPlayers(squads) {
  return [...squads.home, ...squads.away];
}
