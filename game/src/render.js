// render.js — everything the eye sees: the stands and crowd, the players and
// their kits, the ball and its trail, the scoreboard, the clock, and the big
// banners for goals and full time.

import { PITCH, drawPitch, toCanvasX, toCanvasY } from './pitch.js';
import { AWAY, HOME } from './teams.js';
import { formatClock } from './match.js';
import { ballSpeed } from './ball.js';

// The crowd is a fixed, seeded set of dots so it never flickers between frames.
const CROWD = [];
{
  let seed = 20261207;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const palette = ['#ffd94d', '#ff8a80', '#80d8ff', '#ffffff', '#ffccbc', '#b9f6ca', '#ea80fc'];
  for (let i = 0; i < 420; i++) {
    const band = i % 4;
    let x;
    let y;
    if (band === 0) { x = 20 + next() * 1160; y = 18 + next() * 62; }
    else if (band === 1) { x = 20 + next() * 1160; y = 668 + next() * 36; }
    else if (band === 2) { x = 14 + next() * 56; y = 110 + next() * 520; }
    else { x = 1130 + next() * 56; y = 110 + next() * 520; }
    CROWD.push({ x, y, color: palette[Math.floor(next() * palette.length)], phase: next() * Math.PI * 2 });
  }
}

function drawStands(ctx, excitement, time) {
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, 1200, 92);
  ctx.fillRect(0, 664, 1200, 56);
  ctx.fillStyle = '#0a1f14';
  ctx.fillRect(0, 92, 84, 572);
  ctx.fillRect(1116, 92, 84, 572);
  // Advertising boards around the pitch.
  ctx.fillStyle = '#f5f5f0';
  ctx.fillRect(PITCH.offsetX - 6, PITCH.offsetY - 14, PITCH.width + 12, 10);
  ctx.fillRect(PITCH.offsetX - 6, PITCH.offsetY + PITCH.height + 4, PITCH.width + 12, 10);
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 9px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STREET SOCCER SHOWDOWN  •  HARBOR ROVERS vs MOUNTAIN FOXES  •  MAKE.FUN', 600, PITCH.offsetY - 5);
  for (const dot of CROWD) {
    const bounce = excitement > 0.05 ? Math.abs(Math.sin(time * 9 + dot.phase)) * 7 * excitement : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - bounce, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const cx = 600;
  const top = 8;
  ctx.save();
  ctx.fillStyle = 'rgba(6,26,16,0.92)';
  roundRect(ctx, cx - 330, top, 660, 72, 10);
  ctx.fill();
  ctx.strokeStyle = '#2c6b44';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 330, top, 660, 72, 10);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = HOME.kit;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('HARBOR ROVERS', cx - 205, top + 30);
  ctx.fillStyle = AWAY.kit;
  ctx.fillText('MOUNTAIN FOXES', cx + 205, top + 30);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${match.scoreHome} — ${match.scoreAway}`, cx, top + 40);

  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(formatClock(match.clock), cx, top + 66);

  ctx.fillStyle = '#cfe8d6';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('ROVERS', cx - 205, top + 52);
  ctx.fillText('FOXES', cx + 205, top + 52);
  ctx.fillText('2:00 MATCH', cx, top + 16);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlayer(ctx, player, isControlled) {
  const x = toCanvasX(player.x);
  const y = toCanvasY(player.y);
  const team = player.team;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kit: body circle with trim ring, plus a head.
  ctx.fillStyle = team.kitDark;
  ctx.beginPath();
  ctx.arc(x, y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(x, y, player.radius - 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, player.radius - 2.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(player.number), x, y + 11);

  // The controlled player gets a bright ring and an arrow.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, player.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(x, y - player.radius - 16);
    ctx.lineTo(x - 6, y - player.radius - 7);
    ctx.lineTo(x + 6, y - player.radius - 7);
    ctx.closePath();
    ctx.fill();
  }

  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - w / 2, y + player.radius + 8, w, 5);
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(x - w / 2, y + player.radius + 8, (w * player.stamina) / 100, 5);
  }
}

function drawBall(ctx, ball, time) {
  const speed = ballSpeed(ball);
  // Motion trail: fading white ghosts behind the ball.
  for (let i = 0; i < ball.trail.length; i++) {
    const p = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(toCanvasX(p.x), toCanvasY(p.y), ball.radius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  const x = toCanvasX(ball.x);
  const y = toCanvasY(ball.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself: white with a dark pentagon that spins with the roll.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, ball.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ball.spin + time * (speed / 60));
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(4.8, -1.5);
  ctx.lineTo(3, 4);
  ctx.lineTo(-3, 4);
  ctx.lineTo(-4.8, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, text, subtext, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,26,16,0.82)';
  roundRect(ctx, 300, 250, 600, 130, 14);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, 300, 250, 600, 130, 14);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, 600, 322);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(subtext, 600, 356);
  ctx.restore();
}

function drawFullTime(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,18,10,0.78)';
  ctx.fillRect(0, 0, 1200, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FULL TIME', 600, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Harbor Rovers ${match.scoreHome} — ${match.scoreAway} Mountain Foxes`, 600, 320);
  ctx.fillStyle = '#cfe8d6';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(finalLine(match), 600, 368);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R to play again  •  Shots: Rovers ' + match.shotsHome + ' — Foxes ' + match.shotsAway, 600, 430);
  ctx.restore();
}

function finalLine(match) {
  if (match.scoreHome > match.scoreAway) return 'Harbor Rovers win the street derby!';
  if (match.scoreAway > match.scoreHome) return 'Mountain Foxes win the street derby!';
  return 'Honours even — a street derby draw!';
}

export function drawGame(ctx, state, time) {
  const { match, squads, ball, controlled } = state;
  ctx.clearRect(0, 0, 1200, 720);
  ctx.fillStyle = '#0c2417';
  ctx.fillRect(0, 0, 1200, 720);

  drawStands(ctx, match.crowdExcitement, time);

  // Goal flash: the whole pitch glows for a beat after a goal.
  if (match.goalFlash > 0) {
    ctx.save();
    ctx.globalAlpha = match.goalFlash * 0.25;
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(PITCH.offsetX, PITCH.offsetY, PITCH.width, PITCH.height);
    ctx.restore();
  }

  drawPitch(ctx);

  // Ball under the players so feet read over it.
  drawBall(ctx, ball, time);
  for (const player of squads.away) drawPlayer(ctx, player, false);
  for (const player of squads.home) drawPlayer(ctx, player, player === controlled);

  drawScoreboard(ctx, match);

  if (match.phase === 'kickoff') {
    drawBanner(ctx, 'KICK OFF!', 'Rovers to start — first to the ball wins the street', '#ffffff');
  } else if (match.phase === 'goal') {
    const scorer = match.lastScorer === 'home' ? 'HARBOR ROVERS' : 'MOUNTAIN FOXES';
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${match.scoreHome} : ${match.scoreAway}`, '#ffd94d');
  } else if (match.phase === 'fulltime') {
    drawFullTime(ctx, match);
  }

  // Bottom hint line during open play.
  if (match.phase === 'play') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(234,246,238,0.85)';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText('WASD / arrows to move  •  Space to shoot  •  Click to pass  •  Shift to sprint', 600, 706);
    ctx.restore();
  }
}
