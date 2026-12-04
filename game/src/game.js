// game.js — round state machine and scoring for Warm Words.
//
// A round: guess the 5-letter secret in at most 6 guesses. Every submitted
// guess returns alphabet-distance feedback (see alphabet.js). Scoring
// rewards winning early and discovering exact letters:
//   win  = 1000 - 150 per extra guess used + 25 per letter first found exact
//   loss = 25 per letter ever found exact (consolation)

import { ANSWERS, EXTRA_GUESSES } from './words.js';
import { feedbackFor, isWin } from './alphabet.js';
import { mulberry32, pickWord } from './random.js';

export const MAX_GUESSES = 6;
export const WORD_LENGTH = 5;

const VALID = new Set([...ANSWERS, ...EXTRA_GUESSES]);

export function isValidGuess(word) {
  return VALID.has(word);
}

export function createRound(seed) {
  const rng = mulberry32(seed);
  return {
    secret: pickWord(ANSWERS, rng),
    seed,
    guesses: [], // [{ word, feedback: [...] }]
    current: '',
    status: 'playing', // 'playing' | 'won' | 'lost'
    exactSeen: new Set(), // positions ever revealed exact
    score: 0,
    message: '',
  };
}

// Type a letter into the current guess. Returns the (possibly same) state.
export function typeLetter(state, letter) {
  if (state.status !== 'playing') return state;
  if (state.current.length >= WORD_LENGTH) return state;
  return { ...state, current: state.current + letter, message: '' };
}

export function backspace(state) {
  if (state.status !== 'playing') return state;
  return { ...state, current: state.current.slice(0, -1), message: '' };
}

// Submit the current guess. Invalid words keep the round going and explain
// why in state.message.
export function submitGuess(state) {
  if (state.status !== 'playing') return state;
  const word = state.current;
  if (word.length < WORD_LENGTH) {
    return { ...state, message: 'Type all 5 letters first.' };
  }
  if (!isValidGuess(word)) {
    return { ...state, message: `"${word.toUpperCase()}" is not in the word list.` };
  }
  const feedback = feedbackFor(word, state.secret);
  const exactSeen = new Set(state.exactSeen);
  feedback.forEach((f, i) => {
    if (f.band === 'exact') exactSeen.add(i);
  });
  const guesses = [...state.guesses, { word, feedback }];
  const won = isWin(word, state.secret);
  const lost = !won && guesses.length >= MAX_GUESSES;
  let score = state.score;
  if (won) {
    const newlyExact = feedback.filter(
      (f, i) => f.band === 'exact' && !state.exactSeen.has(i),
    ).length;
    score = 1000 - (guesses.length - 1) * 150 + newlyExact * 25;
  } else if (lost) {
    score = exactSeen.size * 25;
  }
  return {
    ...state,
    guesses,
    exactSeen,
    current: '',
    status: won ? 'won' : lost ? 'lost' : 'playing',
    score,
    message: '', // the end-of-round banner carries the win/lose text
  };
}

// Best-known band per keyboard letter, for colouring the on-screen keys.
// A letter keeps the closest band it ever earned; exact beats everything.
const BAND_RANK = { exact: 0, hot: 1, warm: 2, cool: 3, freezing: 4 };
export function keyboardBands(state) {
  const best = {};
  for (const { feedback } of state.guesses) {
    for (const f of feedback) {
      const cur = best[f.letter];
      if (!cur || BAND_RANK[f.band] < BAND_RANK[cur]) best[f.letter] = f.band;
    }
  }
  return best;
}
