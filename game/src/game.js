// MELTCHAIN rules engine — pure logic, no DOM, so it can be smoke-tested
// in Node as well as played in the browser.
//
// The twist: you chain words by last letter -> first letter, but the tail
// word MELTS. Every MELT_EVERY_SECONDS its last letter drips away, so the
// letter your next word must start with keeps changing under you. A word
// that has melted to one letter melts away completely and the chain
// re-roots on the previous word.
import {
  MAX_STRIKES, MELT_EVERY_SECONDS, MIN_WORD_LENGTH, POINTS_PER_LETTER,
  ROUND_SECONDS, STREAK_WINDOW_SECONDS, TARGET_SCORE, MAX_STREAK_MULTIPLIER,
} from './config.js';
import { WORD_SET } from './words.js';

export function requiredLetter(state) {
  const tail = state.chain[state.chain.length - 1];
  return tail ? tail[tail.length - 1] : null;
}

export function createGame(seedWord) {
  return {
    chain: [seedWord.toLowerCase()],
    used: new Set([seedWord.toLowerCase()]),
    score: 0, strikes: 0, streak: 0, bestStreak: 0,
    timeLeft: ROUND_SECONDS, meltIn: MELT_EVERY_SECONDS,
    sinceLastWord: 999, over: false, won: false,
    lastFeedback: '', melts: 0, longestWord: seedWord.toLowerCase(),
  };
}

/** Validate a guess. Returns {ok, reason} — reason is player-readable. */
export function validate(state, raw) {
  const word = String(raw || '').trim().toLowerCase();
  if (word.length < MIN_WORD_LENGTH) return { ok: false, word, reason: `Too short — words need at least ${MIN_WORD_LENGTH} letters.` };
  if (!/^[a-z]+$/.test(word)) return { ok: false, word, reason: 'Letters only, please.' };
  const need = requiredLetter(state);
  if (word[0] !== need) return { ok: false, word, reason: `Must start with “${need.toUpperCase()}” — the tail letter of ${state.chain[state.chain.length - 1].toUpperCase()}.` };
  if (state.used.has(word)) return { ok: false, word, reason: `${word.toUpperCase()} is already in your chain.` };
  if (!WORD_SET.has(word)) return { ok: false, word, reason: `${word.toUpperCase()} is not in the word list — try another ${need.toUpperCase()} word.` };
  return { ok: true, word, reason: '' };
}

/** Play a word. Mutates state; returns {ok, reason, points}. */
export function playWord(state, raw) {
  if (state.over) return { ok: false, reason: 'The round is over.', points: 0 };
  const check = validate(state, raw);
  if (!check.ok) {
    state.strikes += 1;
    state.streak = 0;
    state.lastFeedback = check.reason;
    if (state.strikes >= MAX_STRIKES) finish(state);
    return { ok: false, reason: check.reason, points: 0 };
  }
  const word = check.word;
  state.streak = state.sinceLastWord <= STREAK_WINDOW_SECONDS ? state.streak + 1 : 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const multiplier = Math.min(state.streak, MAX_STREAK_MULTIPLIER);
  // Revised scoring: length pays, streak multiplies, and a word of 7+
  // letters earns a flat LONG WORD bonus — reaching for a long word while
  // the tail melts is the game's best risk, so it should pay visibly.
  const longBonus = word.length >= 7 ? 20 : 0;
  const points = word.length * POINTS_PER_LETTER * multiplier + longBonus;
  state.score += points;
  state.chain.push(word);
  state.used.add(word);
  state.sinceLastWord = 0;
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.lastFeedback = `+${points} — ${word.toUpperCase()}${multiplier > 1 ? ` ×${multiplier} streak!` : ''}${longBonus ? ' LONG WORD bonus +20!' : ''} Next: a word starting with ${word[word.length - 1].toUpperCase()}.`;
  if (state.score >= TARGET_SCORE) finish(state);
  return { ok: true, reason: state.lastFeedback, points };
}

/** Melt one letter off the tail word. Returns the melted letter or null. */
export function meltOnce(state) {
  if (state.chain.length === 0) return null;
  const tail = state.chain[state.chain.length - 1];
  const melted = tail[tail.length - 1];
  state.melts += 1;
  if (tail.length <= 2) {
    // Too short to stand: the whole word drips away, chain re-roots.
    state.chain.pop();
    if (state.chain.length === 0) { finish(state); return melted; }
  } else {
    state.chain[state.chain.length - 1] = tail.slice(0, -1);
  }
  const need = requiredLetter(state);
  state.lastFeedback = `💧 Melt! The tail lost “${melted.toUpperCase()}” — now you need a word starting with “${need ? need.toUpperCase() : '?'}”.`;
  return melted;
}

/** Advance timers by dt seconds. */
export function tick(state, dt) {
  if (state.over) return;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  state.sinceLastWord += dt;
  state.meltIn -= dt;
  while (state.meltIn <= 0) { meltOnce(state); state.meltIn += MELT_EVERY_SECONDS; if (state.over) break; }
  if (state.timeLeft <= 0) finish(state);
}

/** Up to `count` unused dictionary words for the required letter (hints). */
export function hintWords(state, count = 3) {
  const need = requiredLetter(state);
  if (!need) return [];
  const out = [];
  for (const w of WORD_SET) {
    if (w[0] === need && !state.used.has(w)) { out.push(w); if (out.length >= count * 4) break; }
  }
  return out.sort((a, b) => a.length - b.length).slice(0, count);
}

export function finish(state) {
  state.over = true;
  state.won = state.score >= TARGET_SCORE;
}
