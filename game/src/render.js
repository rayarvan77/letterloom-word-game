// render.js — draws Letterloom's state into the DOM: the letter grid, the
// HUD, the tapestry of woven words and the how-to / end screens.
import { SCREEN_HOWTO, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_GAME_END, TOTAL_ROUNDS } from './game.js';
import { pathWord } from './game.js';
import { GRID_SIZE } from './board.js';

const $ = (id) => document.getElementById(id);

function fmtTime(seconds) {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Build the 25 tile buttons once; later renders only update their classes. */
export function buildGrid(onTileDown, onTileEnter) {
  const gridEl = $('grid');
  gridEl.innerHTML = '';
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        onTileDown(row, col);
      });
      tile.addEventListener('pointerenter', () => onTileEnter(row, col));
      gridEl.appendChild(tile);
    }
  }
}

export function renderAll(state, path) {
  renderHud(state);
  renderGrid(state, path);
  renderCurrentWord(state, path);
  renderTapestry(state);
  renderWarp(state);
  renderScreens(state);
  const status = $('status');
  if (status) status.textContent = state.message;
}

function renderHud(state) {
  $('hud-round').textContent = `Round ${state.round} of ${TOTAL_ROUNDS}`;
  $('hud-score').textContent = `Score ${state.score}`;
  $('hud-total').textContent = `Total ${state.totalScore}`;
  const timer = $('hud-timer');
  timer.textContent = fmtTime(state.timeLeft);
  timer.classList.toggle('low', state.timeLeft <= 15 && state.screen === SCREEN_PLAY);
}

function renderGrid(state, path) {
  const tiles = $('grid').children;
  const pathKeys = new Set((path || []).map(([r, c]) => `${r},${c}`));
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      const tile = tiles[row * GRID_SIZE + col];
      tile.textContent = (state.grid[row] && state.grid[row][col] ? state.grid[row][col] : '').toUpperCase();
      const inPath = pathKeys.has(`${row},${col}`);
      tile.classList.toggle('picked', inPath);
      const order = (path || []).findIndex(([r, c]) => r === row && c === col);
      tile.classList.toggle('last-picked', order === (path || []).length - 1 && order >= 0);
    }
  }
}

function renderCurrentWord(state, path) {
  const word = path && path.length > 0 ? pathWord(state, path) : '';
  const wordEl = $('current-word');
  wordEl.textContent = word ? word.toUpperCase() : '—';
  wordEl.classList.toggle('empty', !word);
  const hint = $('chain-hint');
  if (state.screen === SCREEN_PLAY) {
    hint.textContent = state.lastLetter
      ? `Chain: next word must start with "${state.lastLetter.toUpperCase()}"`
      : 'First word of the round: any word, 3 letters or more.';
  } else {
    hint.textContent = '';
  }
  const msg = $('message');
  msg.textContent = state.message;
  msg.className = `message ${state.messageKind}`;
}

function renderTapestry(state) {
  const list = $('tapestry');
  list.innerHTML = '';
  if (state.woven.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'tapestry-empty';
    empty.textContent = 'No threads woven yet — your words will appear here as coloured rows.';
    list.appendChild(empty);
    return;
  }
  for (const entry of state.woven) {
    const row = document.createElement('li');
    row.className = 'thread';
    row.style.setProperty('--thread-colour', entry.colour);
    const wordSpan = document.createElement('span');
    wordSpan.className = 'thread-word';
    wordSpan.textContent = entry.word.toUpperCase();
    const pointsSpan = document.createElement('span');
    pointsSpan.className = 'thread-points';
    pointsSpan.textContent = `+${entry.points}`;
    row.appendChild(wordSpan);
    row.appendChild(pointsSpan);
    list.appendChild(row);
  }
  $('woven-count').textContent = `${state.woven.length} word${state.woven.length === 1 ? '' : 's'} woven`;
}

function renderWarp(state) {
  const warp = $('warp');
  warp.innerHTML = '';
  for (const letter of state.warpLetters) {
    const chip = document.createElement('span');
    chip.className = 'warp-chip' + (state.warpCovered.has(letter) ? ' covered' : '');
    chip.textContent = letter.toUpperCase();
    warp.appendChild(chip);
  }
  const note = $('warp-note');
  const covered = state.warpCovered.size;
  note.textContent = covered === state.warpLetters.length
    ? 'All warp letters woven — round complete bonus earned!'
    : `Cover ${state.warpLetters.length - covered} more warp letter${state.warpLetters.length - covered === 1 ? '' : 's'} (+20 each).`;
}

function showOnly(id) {
  for (const screenId of ['screen-howto', 'screen-round-end', 'screen-game-end']) {
    $(screenId).classList.toggle('hidden', screenId !== id);
  }
}

function renderScreens(state) {
  if (state.screen === SCREEN_HOWTO) {
    showOnly('screen-howto');
  } else if (state.screen === SCREEN_ROUND_END) {
    showOnly('screen-round-end');
    $('round-end-title').textContent = `Round ${state.round} woven!`;
    $('round-end-score').textContent = `Round score: ${state.score}  ·  Total: ${state.totalScore}`;
    $('round-end-words').textContent = state.woven.length === 0
      ? 'No words woven this round — the loom stays empty.'
      : `Woven this round: ${state.woven.map((w) => w.word.toUpperCase()).join(', ')}`;
    $('round-end-next').textContent = state.round < TOTAL_ROUNDS
      ? `Next: Round ${state.round + 1}`
      : 'See your final tally';
  } else if (state.screen === SCREEN_GAME_END) {
    showOnly('screen-game-end');
    $('final-score').textContent = `${state.totalScore} points`;
    $('final-rounds').textContent = `Rounds: ${state.roundScores.map((s, i) => `R${i + 1} ${s}`).join('  ·  ')}`;
    const best = state.gameBestWord
      ? `Best word: "${state.gameBestWord.toUpperCase()}" (+${state.gameBestPoints})`
      : 'No words woven — the tapestry is blank.';
    $('final-best').textContent = best;
    $('final-words').textContent = `You played ${state.roundScores.length} round${state.roundScores.length === 1 ? '' : 's'} of Letterloom.`;
  } else if (state.screen === SCREEN_PLAY) {
    showOnly(null);
  }
}
