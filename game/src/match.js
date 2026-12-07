// match.js — the match clock and its phases: kickoff, open play, the goal
// celebration, and full time. A 2-minute match, then the whistle and a restart.

export const MATCH_LENGTH = 120; // seconds
export const KICKOFF_PAUSE = 1.4; // seconds of "KICK OFF" before play starts
export const GOAL_PAUSE = 2.6; // seconds the goal banner stays up

export function createMatch() {
  return {
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseTime: 0,
    clock: MATCH_LENGTH,
    scoreHome: 0,
    scoreAway: 0,
    lastScorer: null, // 'home' | 'away' | null
    goalFlash: 0, // 0..1, fades after a goal
    crowdExcitement: 0, // 0..1, crowd bounces while high
    shotsHome: 0,
    shotsAway: 0,
    message: 'KICK OFF!',
  };
}

export function formatClock(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(left / 60);
  const secs = left % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function startKickoff(match) {
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.message = 'KICK OFF!';
}

export function awardGoal(match, scorer) {
  if (scorer === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.lastScorer = scorer;
  match.phase = 'goal';
  match.phaseTime = 0;
  match.goalFlash = 1;
  match.crowdExcitement = 1;
  match.message = 'GOAL!';
}

export function updateMatch(match, dt) {
  match.phaseTime += dt;
  if (match.goalFlash > 0) match.goalFlash = Math.max(0, match.goalFlash - dt * 0.45);
  if (match.crowdExcitement > 0) match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.25);

  if (match.phase === 'kickoff') {
    if (match.phaseTime >= KICKOFF_PAUSE) {
      match.phase = 'play';
      match.phaseTime = 0;
      match.message = '';
    }
    return 'kickoff';
  }

  if (match.phase === 'goal') {
    if (match.phaseTime >= GOAL_PAUSE) {
      startKickoff(match);
    }
    return 'goal';
  }

  if (match.phase === 'fulltime') return 'fulltime';

  // Open play: the clock runs down.
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.phaseTime = 0;
    match.message =
      match.scoreHome === match.scoreAway
        ? 'FULL TIME — DRAW!'
        : match.scoreHome > match.scoreAway
          ? 'FULL TIME — ROVERS WIN!'
          : 'FULL TIME — FOXES WIN!';
    return 'fulltime';
  }
  return 'play';
}

export function finalResult(match) {
  if (match.scoreHome > match.scoreAway) return 'Harbor Rovers win the street derby!';
  if (match.scoreAway > match.scoreHome) return 'Mountain Foxes win the street derby!';
  return 'Honours even — a street derby draw!';
}
