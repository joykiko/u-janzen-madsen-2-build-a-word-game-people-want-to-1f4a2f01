// render.js — draws Warm Words into #app.
// Screens: 'howto' (title + rules, the first thing a judge sees) and 'game'
// (the board). Everything is rebuilt from state on each render; flip-in
// animations replay for the newest row via per-tile animation delays.

import { MAX_GUESSES, WORD_LENGTH, keyboardBands } from './game.js';

const ARROW = { up: '▲', down: '▼' };

const LEGEND = [
  { band: 'exact', text: 'Exact letter, right spot' },
  { band: 'hot', text: 'Hot — 1–2 letters away' },
  { band: 'warm', text: 'Warm — 3–5 away' },
  { band: 'cool', text: 'Cool — 6–10 away' },
  { band: 'freezing', text: 'Freezing — 11+ away' },
];

function tileHtml(letter, band, arrow, delay) {
  const cls = band ? `tile filled band-${band}` : letter ? 'tile filled current' : 'tile';
  const style = delay != null ? ` style="animation-delay:${delay}ms"` : '';
  const arrowHtml = arrow ? `<span class="arrow">${ARROW[arrow]}</span>` : '';
  return `<div class="${cls}"${style}>${letter ? letter.toUpperCase() : ''}${arrowHtml}</div>`;
}

function exampleRowHtml() {
  // A worked example against the secret PLANT: guess CRANE.
  const cells = [
    { l: 'C', band: 'freezing', arrow: 'up' },
    { l: 'R', band: 'cool', arrow: 'down' },
    { l: 'A', band: 'exact', arrow: null },
    { l: 'N', band: 'exact', arrow: null },
    { l: 'E', band: 'freezing', arrow: 'up' },
  ];
  return `<div class="row example">${cells
    .map((c) => tileHtml(c.l, c.band, c.arrow, null))
    .join('')}</div>`;
}

export function renderHowto(root, ui) {
  root.innerHTML = `
  <div class="screen howto">
    <header class="masthead">
      <h1><span class="w-warm">Warm</span> <span class="w-words">Words</span></h1>
      <p class="tagline">The word game with a thermometer.</p>
    </header>
    <section class="card">
      <h2>How to play</h2>
      <p>Guess the secret <strong>5-letter word</strong> in <strong>6 tries</strong>.
      Every tile tells you how far its letter sits from the secret letter
      <em>in the alphabet</em> — plus an arrow pointing the way.</p>
      ${exampleRowHtml()}
      <p class="example-note">Secret word <strong>PLANT</strong>, guess <strong>CRANE</strong>:
      C is freezing (11+ away) and ▲ means the real letter comes later.
      A and N are exact. E is freezing too, ▲ much later — it is a <strong>T</strong>.</p>
      <ul class="legend">
        ${LEGEND.map((l) => `<li><span class="chip band-${l.band}"></span>${l.text}</li>`).join('')}
      </ul>
      <p class="twist">No letter is ever just “wrong” — every guess narrows all
      five positions at once. Think binary search, one letter at a time.</p>
      <button class="btn primary" data-action="start">Start playing</button>
    </section>
    <footer class="foot">Score: win fast for up to 1,125 points · sound on the board screen</footer>
  </div>`;
}

function boardHtml(state) {
  const rows = [];
  for (let r = 0; r < MAX_GUESSES; r++) {
    const g = state.guesses[r];
    let cells = '';
    if (g) {
      cells = g.feedback
        .map((f, i) => tileHtml(f.letter, f.band, f.arrow, i * 90))
        .join('');
      rows.push(`<div class="row revealed">${cells}</div>`);
    } else if (r === state.guesses.length && state.status === 'playing') {
      for (let c = 0; c < WORD_LENGTH; c++) {
        cells += tileHtml(state.current[c] || '', null, null, null);
      }
      rows.push(`<div class="row active">${cells}</div>`);
    } else {
      for (let c = 0; c < WORD_LENGTH; c++) cells += tileHtml('', null, null, null);
      rows.push(`<div class="row">${cells}</div>`);
    }
  }
  return rows.join('');
}

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function keyboardHtml(state) {
  const bands = keyboardBands(state);
  const rows = KEY_ROWS.map((row, ri) => {
    const keys = row
      .split('')
      .map((k) => {
        const band = bands[k];
        return `<button class="key${band ? ` band-${band}` : ''}" data-key="${k}">${k.toUpperCase()}</button>`;
      })
      .join('');
    if (ri === 2) {
      return `<div class="krow"><button class="key wide" data-key="enter">Enter</button>${keys}<button class="key wide" data-key="back">⌫</button></div>`;
    }
    return `<div class="krow">${keys}</div>`;
  }).join('');
  return `<div class="keyboard">${rows}</div>`;
}

export function renderGame(root, state, ui) {
  const over = state.status !== 'playing';
  const banner = over
    ? `<div class="banner ${state.status}">
         <div class="banner-title">${state.status === 'won' ? '🎉 You cracked it!' : '❄️ Out of guesses'}</div>
         <div class="banner-sub">The word was <strong>${state.secret.toUpperCase()}</strong> ·
           Round score <strong>${state.score}</strong> · Total <strong>${ui.totalScore}</strong></div>
         <button class="btn primary" data-action="again">Play again</button>
       </div>`
    : '';
  root.innerHTML = `
  <div class="screen game">
    <header class="topbar">
      <div class="logo"><span class="w-warm">Warm</span> <span class="w-words">Words</span></div>
      <div class="hud">
        <span class="hud-chip">Round ${ui.round}</span>
        <span class="hud-chip">Score ${ui.totalScore}</span>
        <button class="icon-btn" data-action="sound" title="Toggle sound">${ui.muted ? '🔇' : '🔊'}</button>
        <button class="icon-btn" data-action="help" title="How to play">?</button>
      </div>
    </header>
    <div class="board">${boardHtml(state)}</div>
    <div class="message">${state.message || '&nbsp;'}</div>
    ${banner}
    ${over ? '' : keyboardHtml(state)}
    <div class="mini-legend">${LEGEND.map((l) => `<span class="mini"><span class="chip band-${l.band}"></span>${l.band}</span>`).join('')}</div>
  </div>`;
}
