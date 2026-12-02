// Deterministic screenshot scenes for ?shot=start|play|end&seed=N.
// Each scene plays the REAL rules forward with fixed words, so the frame
// is a genuine game state, never a mock-up.
import { createGame, playWord } from './game.js';
import { SEED_WORDS } from './words.js';

export function seedWordFor(seed) {
  const n = Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1;
  return SEED_WORDS[(n - 1) % SEED_WORDS.length];
}

/** Build the staged game state for a shot name. Returns {state, screen}. */
export function stageShot(name, seed) {
  const state = createGame(seedWordFor(seed));
  if (name === 'play' || name === 'end') {
    // garden -> nest -> tiger -> river -> rocket -> toast: every link
    // obeys last-letter -> first-letter and is in the word list.
    for (const w of ['nest', 'tiger', 'river', 'rocket']) {
      state.sinceLastWord = 2; // inside the streak window, as a fast player
      playWord(state, w);
    }
    state.lastFeedback = '💧 Melt warning! ROCKET will lose its T in a few seconds — then you need an E word, not a T word!';
  }
  if (name === 'end') {
    for (const w of ['toast', 'turtle']) { state.sinceLastWord = 3; playWord(state, w); }
    // A clean, readable finish: the clock ran out, score tallied by real plays.
    state.timeLeft = 0; state.over = true; state.won = state.score >= 300;
    state.lastFeedback = 'Time! The chain froze mid-melt.';
  }
  return { state, screen: name === 'play' ? 'play' : name === 'end' ? 'end' : 'start' };
}
