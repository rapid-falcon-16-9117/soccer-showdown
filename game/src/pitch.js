// pitch.js — the field itself: dimensions, markings and the two goals.
// All coordinates live in pitch space: x runs 0..PITCH.width, y runs 0..PITCH.height.
// The canvas places the pitch inside a margin that holds the crowd stands.

export const PITCH = {
  width: 1020,
  height: 540,
  offsetX: 90,
  offsetY: 100,
};

export const GOAL = {
  mouth: 150, // height of the goal mouth, centred on the pitch
  depth: 26, // how far the net sticks out past the goal line
};

export const CENTER = { x: PITCH.width / 2, y: PITCH.height / 2 };

export function goalMouthTop() {
  return CENTER.y - GOAL.mouth / 2;
}

export function goalMouthBottom() {
  return CENTER.y + GOAL.mouth / 2;
}

function stripeGrass(ctx) {
  const stripes = 10;
  const stripeWidth = PITCH.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2a9d4e' : '#248a43';
    ctx.fillRect(i * stripeWidth, 0, stripeWidth, PITCH.height);
  }
}

function chalkLines(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CENTER.x, 0);
  ctx.lineTo(CENTER.x, PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : PITCH.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? 0 : PITCH.width - 150,
      CENTER.y - 130,
      150,
      260,
    );
    ctx.strokeRect(
      side === 0 ? 0 : PITCH.width - 58,
      CENTER.y - 78,
      58,
      156,
    );
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [0, PITCH.height]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoalFrames(ctx) {
  // Nets stick out past each goal line so a scored ball visibly bulges in.
  for (const side of [0, 1]) {
    const x = side === 0 ? 0 : PITCH.width;
    const out = side === 0 ? -GOAL.depth : GOAL.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x, x + out), goalMouthTop(), GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(Math.min(x, x + out), goalMouthTop(), GOAL.depth, GOAL.mouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gy = goalMouthTop() + 12; gy < goalMouthBottom(); gy += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x, x + out), gy);
      ctx.lineTo(Math.max(x, x + out), gy);
      ctx.stroke();
    }
    for (let gx = 0; gx <= GOAL.depth; gx += 9) {
      ctx.beginPath();
      ctx.moveTo(side === 0 ? x - gx : x + gx, goalMouthTop());
      ctx.lineTo(side === 0 ? x - gx : x + gx, goalMouthBottom());
      ctx.stroke();
    }
  }
}

export function drawPitch(ctx) {
  ctx.save();
  ctx.translate(PITCH.offsetX, PITCH.offsetY);
  stripeGrass(ctx);
  chalkLines(ctx);
  drawGoalFrames(ctx);
  ctx.restore();
}

// Convert pitch coordinates to canvas coordinates.
export function toCanvasX(x) {
  return PITCH.offsetX + x;
}

export function toCanvasY(y) {
  return PITCH.offsetY + y;
}
