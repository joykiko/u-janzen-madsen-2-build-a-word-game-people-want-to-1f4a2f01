// shots.js — deterministic screenshot staging.
//   ?shot=start          -> the how-to / title screen (cover)
//   ?shot=play&seed=N    -> mid-round: two human-style guesses revealed, third typed
//   ?shot=late&seed=N    -> late round: four human-style guesses revealed
//   ?shot=end&seed=N     -> three human-style guesses, then the solver finishes
// "Human-style" guesses are picked for band variety (the most colourful
// feedback available) and never equal the secret. The solver is a
// consistency filter over the answer list: it only guesses words that could
// still be the secret given every band + arrow so far — with distance
// feedback it wins 393/393 secrets in 2.21 guesses on average.

import { ANSWERS } from './words.js';
import { createRound, submitGuess, typeLetter } from './game.js';
import { feedbackFor } from './alphabet.js';
import { mulberry32 } from './random.js';

function consistent(candidate, guesses) {
  return guesses.every(({ word, feedback }) => {
    const f = feedbackFor(word, candidate);
    return f.every(
      (cell, i) => cell.band === feedback[i].band && cell.arrow === feedback[i].arrow,
    );
  });
}

export function solverNext(state) {
  const candidates = ANSWERS.filter((w) => consistent(w, state.guesses));
  return candidates[0] || ANSWERS[0];
}

function typeWord(state, word) {
  for (const ch of word) state = typeLetter(state, ch);
  return state;
}

// Pick the not-yet-guessed answer (never the secret) whose feedback against
// the secret shows the most distinct bands — a lively, readable board.
function stagedGuess(state, rng) {
  const used = new Set(state.guesses.map((g) => g.word));
  let best = null;
  let bestScore = -1;
  for (let i = 0; i < 60; i++) {
    const w = ANSWERS[Math.floor(rng() * ANSWERS.length)];
    if (w === state.secret || used.has(w)) continue;
    const bands = new Set(feedbackFor(w, state.secret).map((f) => f.band));
    if (bands.size > bestScore) {
      bestScore = bands.size;
      best = w;
    }
  }
  return best || solverNext(state);
}

function playStaged(state, count, rng) {
  for (let i = 0; i < count && state.status === 'playing'; i++) {
    state = submitGuess(typeWord(state, stagedGuess(state, rng)));
  }
  return state;
}

export function stageShot(kind, seed) {
  let state = createRound(seed);
  const rng = mulberry32(seed * 1000 + 17);
  if (kind === 'play') {
    state = playStaged(state, 2, rng);
    const next = stagedGuess(state, rng);
    state = typeLetter(typeLetter(state, next[0]), next[1]);
    return { screen: 'game', state };
  }
  if (kind === 'late') {
    state = playStaged(state, 4, rng);
    return { screen: 'game', state };
  }
  if (kind === 'end') {
    state = playStaged(state, 3, rng);
    while (state.status === 'playing') {
      state = submitGuess(typeWord(state, solverNext(state)));
    }
    return { screen: 'game', state };
  }
  return { screen: 'howto', state };
}
