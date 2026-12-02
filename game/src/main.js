// main.js — Letterloom's bootstrap: builds the grid, wires input and
// buttons, runs the round timer and renders every frame. A ?shot=howto|play|
// weave|end query freezes one staged scene for screenshots instead.
import { newGame, startRound, submitWord, tick, endRound, SCREEN_PLAY } from './game.js';
import { buildGrid, renderAll } from './render.js';
import { wireInput } from './input.js';
import { playWeave, playReject, playComplete, setMuted, isMuted } from './sound.js';
import { stageShot } from './shots.js';

let state = newGame();
let path = [];
let shotMode = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  shotMode = true;
  const screen = stageShot(shotName, state);
  state.screen = screen;
}

function draw() {
  renderAll(state, path);
}

function submitCurrentPath() {
  if (path.length === 0) return;
  const result = submitWord(state, path);
  path = [];
  if (result.ok) {
    if (result.loomComplete) {
      playComplete();
      const round = state.round;
      const captured = state;
      window.setTimeout(() => {
        if (captured.screen === SCREEN_PLAY && captured.round === round) endRound(captured);
        draw();
      }, 1400);
    } else {
      playWeave();
    }
  } else {
    playReject();
  }
  draw();
}

const input = wireInput({
  getState: () => state,
  getPath: () => path,
  setPath: (next) => { path = next; draw(); },
  clearPath: () => { path = []; draw(); },
  isPlaying: () => state.screen === SCREEN_PLAY && !shotMode,
  submit: (p) => { path = p; submitCurrentPath(); },
  onEnterWhenIdle: () => {
    if (state.screen === 'howto') document.getElementById('btn-start').click();
    else if (state.screen === 'roundEnd') document.getElementById('btn-next-round').click();
    else if (state.screen === 'gameEnd') document.getElementById('btn-play-again').click();
  },
});

buildGrid(input.onTileDown, input.onTileEnter);

document.getElementById('btn-start').addEventListener('click', () => {
  state = newGame();
  startRound(state, 1);
  path = [];
  draw();
});

document.getElementById('btn-next-round').addEventListener('click', () => {
  startRound(state, state.round + 1);
  path = [];
  draw();
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  state = newGame();
  startRound(state, 1);
  path = [];
  draw();
});

document.getElementById('btn-submit').addEventListener('click', submitCurrentPath);

document.getElementById('btn-clear').addEventListener('click', () => {
  path = [];
  draw();
});

document.getElementById('btn-mute').addEventListener('click', () => {
  setMuted(!isMuted());
  document.getElementById('btn-mute').textContent = isMuted() ? 'Sound: off' : 'Sound: on';
});

document.getElementById('btn-restart').addEventListener('click', () => {
  state = newGame();
  startRound(state, 1);
  path = [];
  draw();
});

// Note: there is deliberately no M/R keyboard shortcut here. Typing a word
// uses the letter keys, so a shortcut on M or R would fire in the middle of
// a word (R restarts the game); mute and restart live on their buttons.

// The round timer: real time while playing, frozen in staged scenes.
let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.25, (now - lastNow) / 1000);
  lastNow = now;
  if (!shotMode && tick(state, dt)) draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

draw();

// Play-test hook: the live state, for headless checks and debugging.
window.__letterloom = {
  get screen() { return state.screen; },
  get round() { return state.round; },
  get score() { return state.score; },
  get totalScore() { return state.totalScore; },
  get timeLeft() { return state.timeLeft; },
  get woven() { return state.woven.map((w) => w.word); },
  get warpLetters() { return state.warpLetters.slice(); },
  get warpCovered() { return [...state.warpCovered]; },
  get lastLetter() { return state.lastLetter; },
  get message() { return state.message; },
  get grid() { return state.grid.map((row) => row.join('')); },
  get path() { return path.map(([r, c]) => `${r},${c}`); },
};
