// ball.js — the ball: its physics, its trail, and what happens on the line.
// The ball is a free body: players push it, kicks launch it, the pitch walls
// bounce it everywhere except inside a goal mouth, where it crosses the line.

import { CENTER, GOAL, PITCH, goalMouthBottom, goalMouthTop } from './pitch.js';

export const BALL_RADIUS = 9;

export function makeBall() {
  return {
    x: CENTER.x,
    y: CENTER.y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    spin: 0,
    trail: [],
  };
}

export function resetBall(ball) {
  ball.x = CENTER.x;
  ball.y = CENTER.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.spin = 0;
  ball.trail = [];
}

export function kickBall(ball, dx, dy, power) {
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * power;
  ball.vy = (dy / len) * power;
  ball.spin = (Math.random() - 0.5) * 6;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function inMouth(y) {
  return y > goalMouthTop() + 4 && y < goalMouthBottom() - 4;
}

// Returns 'home' when the home team scored, 'away' when the away team did,
// and null while the ball is still in play.
export function checkGoal(ball) {
  if (ball.x < -GOAL.depth * 0.4 && inMouth(ball.y)) return 'away';
  if (ball.x > PITCH.width + GOAL.depth * 0.4 && inMouth(ball.y)) return 'home';
  return null;
}

export function updateBall(ball, dt) {
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Rolling friction: a hard shot keeps travelling, a tap dies quickly.
  const drag = Math.pow(0.42, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (ballSpeed(ball) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Top and bottom touchlines always bounce.
  if (ball.y < ball.radius) {
    ball.y = ball.radius;
    ball.vy = Math.abs(ball.vy) * 0.62;
  }
  if (ball.y > PITCH.height - ball.radius) {
    ball.y = PITCH.height - ball.radius;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }

  // Goal lines bounce unless the ball is inside the mouth, where it may score.
  if (ball.x < ball.radius && !inMouth(ball.y)) {
    ball.x = ball.radius;
    ball.vx = Math.abs(ball.vx) * 0.62;
  }
  if (ball.x > PITCH.width - ball.radius && !inMouth(ball.y)) {
    ball.x = PITCH.width - ball.radius;
    ball.vx = -Math.abs(ball.vx) * 0.62;
  }

  // The net catches a scored ball so it settles instead of flying on.
  if (ball.x < -GOAL.depth + 6) {
    ball.x = -GOAL.depth + 6;
    ball.vx = Math.abs(ball.vx) * 0.25;
  }
  if (ball.x > PITCH.width + GOAL.depth - 6) {
    ball.x = PITCH.width + GOAL.depth - 6;
    ball.vx = -Math.abs(ball.vx) * 0.25;
  }
}
