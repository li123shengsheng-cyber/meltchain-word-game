// MELTCHAIN browser boot: DOM rendering, keyboard input, the 90-second
// clock and the melt timer. All rules live in game.js; this file only
// shows them and forwards the player's words.
import { BEST_KEY, MAX_STREAK_MULTIPLIER, MELT_EVERY_SECONDS, TARGET_SCORE } from './config.js';
import { createGame, hintWords, playWord, requiredLetter, tick } from './game.js';
import { stageShot, seedWordFor } from './shots.js';

const $ = (id) => document.getElementById(id);
const els = {
  score: $('score'), time: $('time'), streak: $('streak'), strikes: $('strikes'),
  meltBar: $('meltBar'), start: $('startScreen'), play: $('playScreen'), end: $('endScreen'),
  chain: $('chain'), need: $('needLetter'), feedback: $('feedback'),
  form: $('guessForm'), guess: $('guess'),
  endTitle: $('endTitle'), endSummary: $('endSummary'), endChain: $('endChain'), endStats: $('endStats'),
  status: $('status'),
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
let state = createGame(seedWordFor(seed));
let timer = null;
let best = Number(localStorage.getItem(BEST_KEY) || 0);

function wordChip(word, isTail) {
  const span = document.createElement('span');
  span.className = 'word' + (isTail ? ' tail' : '');
  const head = document.createElement('span'); head.textContent = word.slice(0, -1).toUpperCase();
  const last = document.createElement('span'); last.className = 'last'; last.textContent = word.slice(-1).toUpperCase();
  span.append(head, last);
  return span;
}

function render(target = els.chain) {
  els.score.textContent = String(state.score);
  els.time.textContent = String(Math.ceil(state.timeLeft));
  els.streak.textContent = '×' + Math.min(Math.max(state.streak, 1), MAX_STREAK_MULTIPLIER);
  els.strikes.textContent = '●'.repeat(state.strikes) + '○'.repeat(Math.max(0, 3 - state.strikes));
  els.meltBar.style.width = `${Math.max(0, (state.meltIn / MELT_EVERY_SECONDS) * 100)}%`;
  target.textContent = '';
  state.chain.forEach((w, i) => {
    target.appendChild(wordChip(w, i === state.chain.length - 1));
    if (i < state.chain.length - 1) target.append(' → ');
  });
  const need = requiredLetter(state);
  if (need) els.need.textContent = need.toUpperCase();
  els.feedback.textContent = state.lastFeedback;
  els.feedback.classList.toggle('bad', state.strikes > 0 && /not|Must|already|short|only/i.test(state.lastFeedback));
  els.status.textContent = state.lastFeedback;
}

function show(screen) {
  els.start.classList.toggle('hidden', screen !== 'start');
  els.play.classList.toggle('hidden', screen !== 'play');
  els.end.classList.toggle('hidden', screen !== 'end');
}

function showEnd() {
  show('end');
  render(els.endChain);
  els.endTitle.textContent = state.won ? '🏆 You win — Chain Master!' : '💧 The chain melted!';
  els.endSummary.textContent = state.won
    ? `You reached ${state.score} points (target ${TARGET_SCORE}) with ${state.chain.length} words in the chain.`
    : `Time / strikes ran out at ${state.score} points (target ${TARGET_SCORE}). Your chain reached ${state.chain.length} words before it melted.`;
  best = Math.max(best, state.score);
  try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  els.endStats.textContent = `Longest word: ${state.longestWord.toUpperCase()} · Best streak: ×${Math.min(state.bestStreak, MAX_STREAK_MULTIPLIER)} · Letters melted: ${state.melts} · Best score ever: ${best}`;
}

function startRound() {
  state = createGame(seedWordFor(seed + Math.floor(Math.random() * 4)));
  show('play'); render(); els.guess.focus();
  clearInterval(timer);
  let last = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    tick(state, (now - last) / 1000); last = now;
    render();
    if (state.over) { clearInterval(timer); showEnd(); }
  }, 100);
}

els.form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const result = playWord(state, els.guess.value);
  els.guess.value = '';
  render();
  if (state.over) { clearInterval(timer); showEnd(); }
  else els.guess.focus();
  return result;
});
$('hintBtn').addEventListener('click', () => {
  const hints = hintWords(state, 3);
  state.score = Math.max(0, state.score - 5);
  $('hintLine').textContent = hints.length ? `Try: ${hints.map((w) => w.toUpperCase()).join(' · ')}` : 'No hint words left for this letter!';
  render(); els.guess.focus();
});
$('startBtn').addEventListener('click', startRound);
$('againBtn').addEventListener('click', startRound);

// Screenshot staging: ?shot=start|play|end renders a real game state.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, seed);
  state = staged.state;
  if (staged.screen === 'start') { show('start'); render(); }
  else if (staged.screen === 'play') { show('play'); render(); }
  else showEnd();
} else {
  show('start'); render();
}
