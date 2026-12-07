// audio.js — every sound is a WebAudio oscillator built in code: no audio
// files, no network, just short synthesized bleeps for kick, goal and whistle.

export function createSoundBoard() {
  const board = {
    ctx: null,
    enabled: true,
    muted: false,
  };

  board.ensure = function ensure() {
    if (!board.ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        board.ctx = new AudioContext();
      } catch (err) {
        board.enabled = false;
      }
    }
    if (board.ctx && board.ctx.state === 'suspended') board.ctx.resume();
  };

  function tone(freq, startAt, duration, type, gain) {
    if (!board.enabled || board.muted || !board.ctx) return;
    const osc = board.ctx.createOscillator();
    const amp = board.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, board.ctx.currentTime + startAt);
    amp.gain.setValueAtTime(0.0001, board.ctx.currentTime + startAt);
    amp.gain.exponentialRampToValueAtTime(gain, board.ctx.currentTime + startAt + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, board.ctx.currentTime + startAt + duration);
    osc.connect(amp);
    amp.connect(board.ctx.destination);
    osc.start(board.ctx.currentTime + startAt);
    osc.stop(board.ctx.currentTime + startAt + duration + 0.05);
  }

  // A short thump when a foot meets the ball.
  board.kick = function kick(hard) {
    tone(hard ? 150 : 190, 0, 0.09, 'sine', hard ? 0.5 : 0.32);
    tone(hard ? 90 : 120, 0, 0.07, 'triangle', 0.22);
  };

  // A rising three-note cheer when the ball crosses the line.
  board.goalCheer = function goalCheer() {
    tone(523, 0, 0.16, 'square', 0.16);
    tone(659, 0.12, 0.16, 'square', 0.16);
    tone(784, 0.24, 0.34, 'square', 0.2);
    tone(1046, 0.38, 0.4, 'triangle', 0.18);
  };

  // Two blasts: kickoff and full time.
  board.whistle = function whistle(long) {
    tone(2350, 0, long ? 0.55 : 0.22, 'square', 0.12);
    if (long) tone(2350, 0.65, 0.55, 'square', 0.12);
  };

  // A soft click for passing.
  board.pass = function pass() {
    tone(420, 0, 0.06, 'sine', 0.2);
  };

  return board;
}
