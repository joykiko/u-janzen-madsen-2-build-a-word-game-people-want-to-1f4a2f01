// main.js — boot: wire state, rendering, input and sound together.
// Normal visit: how-to screen first, then rounds with a running total.
// Screenshot staging (?shot=...) renders one deterministic frame instead.

import { createRound, typeLetter, backspace, submitGuess } from './game.js';
import { renderHowto, renderGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import * as sound from './sound.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

const ui = { round: 1, totalScore: 0, muted: false, banked: false };
let screen = 'howto';
let state = createRound((Date.now() % 100000) | 0);

function render() {
  if (screen === 'howto') renderHowto(root, ui);
  else renderGame(root, state, ui);
}

function bankScore() {
  if (!ui.banked && state.status !== 'playing') {
    ui.totalScore += state.score;
    ui.banked = true;
  }
}

function newRound() {
  state = createRound(((Date.now() + ui.round * 7919) % 100000) | 0);
  ui.banked = false;
  screen = 'game';
  render();
}

const handlers = {
  onLetter(letter) {
    if (screen !== 'game') return;
    const next = typeLetter(state, letter);
    if (next !== state) {
      state = next;
      sound.playKey();
      render();
    }
  },
  onBackspace() {
    if (screen !== 'game') return;
    state = backspace(state);
    render();
  },
  onEnter() {
    if (screen !== 'game') return;
    const before = state.guesses.length;
    state = submitGuess(state);
    if (state.guesses.length > before) {
      const last = state.guesses[state.guesses.length - 1];
      last.feedback.forEach((f, i) => setTimeout(() => sound.playBand(f.band), i * 90));
      if (state.status === 'won') setTimeout(() => sound.playWin(), 550);
      if (state.status === 'lost') setTimeout(() => sound.playLose(), 550);
    } else if (state.message) {
      sound.playInvalid();
    }
    bankScore();
    render();
  },
  onAction(action) {
    if (action === 'start') {
      ui.round = 1;
      newRound();
    } else if (action === 'again') {
      ui.round += 1;
      newRound();
    } else if (action === 'help') {
      screen = 'howto';
      render();
    } else if (action === 'sound') {
      ui.muted = !ui.muted;
      sound.setMuted(ui.muted);
      render();
    }
  },
};

attachInput(root, handlers);

const shot = params.get('shot');
if (shot) {
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const staged = stageShot(shot, seed);
  screen = staged.screen;
  state = staged.state;
  bankScore();
  render();
} else {
  render();
}
