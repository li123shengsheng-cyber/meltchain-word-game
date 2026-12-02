// MELTCHAIN tuning: every number a player can feel, in one place.
export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 300;
export const MELT_EVERY_SECONDS = 12;
export const MAX_STRIKES = 3;
export const MIN_WORD_LENGTH = 3;
/** Answer within this many seconds of the previous word to grow the streak. */
export const STREAK_WINDOW_SECONDS = 6;
export const MAX_STREAK_MULTIPLIER = 4;
/** Points per letter before the streak multiplier is applied. */
export const POINTS_PER_LETTER = 5;
export const BEST_KEY = 'meltchain.best';
