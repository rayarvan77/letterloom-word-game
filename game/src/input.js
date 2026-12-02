// input.js — how the player threads the loom: drag across tiles with the
// mouse (or a finger), or type letters on the keyboard. Both feed the same
// current path, which the game submits on release or on Enter.
import { findPath, isAdjacent } from './board.js';

/**
 * Wire the grid tiles and the keyboard. `hooks` supplies the live state and
 * the callbacks the game needs:
 *   getState() -> state, getPath() -> current path, setPath(path),
 *   submit(path), clearPath(), isPlaying() -> bool.
 * Returns a detach function (unused by the game, kept for completeness).
 */
export function wireInput(hooks) {
  let dragging = false;

  function tileFromEvent(event) {
    const el = document.elementFromPoint(event.clientX, event.clientY);
    if (!el || !el.classList || !el.classList.contains('tile')) return null;
    return [Number(el.dataset.row), Number(el.dataset.col)];
  }

  function tryAdd(row, col) {
    if (!hooks.isPlaying()) return;
    const path = hooks.getPath();
    if (path.length === 0) {
      hooks.setPath([[row, col]]);
      return;
    }
    const last = path[path.length - 1];
    if (last[0] === row && last[1] === col) return;
    const back = path.length > 1 && path[path.length - 2][0] === row && path[path.length - 2][1] === col;
    if (back) {
      hooks.setPath(path.slice(0, -1));
      return;
    }
    if (path.some(([r, c]) => r === row && c === col)) return;
    if (!isAdjacent(last, [row, col])) return;
    hooks.setPath([...path, [row, col]]);
  }

  function onTileDown(row, col) {
    if (!hooks.isPlaying()) return;
    dragging = true;
    hooks.setPath([[row, col]]);
  }

  function onTileEnter(row, col) {
    if (dragging) tryAdd(row, col);
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    const path = hooks.getPath();
    if (path.length > 0) hooks.submit(path);
    hooks.clearPath();
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (!hooks.isPlaying()) {
      if (event.key === 'Enter' && hooks.onEnterWhenIdle) hooks.onEnterWhenIdle();
      return;
    }
    if (event.key === 'Escape') {
      hooks.clearPath();
      return;
    }
    if (event.key === 'Backspace') {
      const path = hooks.getPath();
      if (path.length > 0) hooks.setPath(path.slice(0, -1));
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter') {
      const path = hooks.getPath();
      if (path.length > 0) hooks.submit(path);
      hooks.clearPath();
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      const state = hooks.getState();
      const path = hooks.getPath();
      const typed = path.map(([r, c]) => state.grid[r][c]).join('') + event.key.toLowerCase();
      const found = findPath(state.grid, typed);
      if (found) hooks.setPath(found);
    }
  });

  return {
    onTileDown,
    onTileEnter,
    endDrag,
    detach() {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    },
  };
}
