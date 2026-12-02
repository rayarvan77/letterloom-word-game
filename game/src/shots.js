// shots.js — the staged scenes behind ?shot=howto|play|weave|end. Each one
// plays the real rules forward from a seeded board, steered by the same
// word search the keyboard uses, so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { SCREEN_PLAY } from './game.js';
import { startRound, submitWord, endRound } from './game.js';
import { findPath, spellableWords } from './board.js';

/**
 * Weave up to `count` words into the current round, always obeying the
 * chain rule: prefer the longest spellable word that starts with the
 * required letter. Returns the number woven.
 */
export function weaveWords(state, count) {
  let woven = 0;
  for (let n = 0; n < count; n += 1) {
    const spellable = spellableWords(state.grid);
    const candidates = [...spellable.keys()]
      .filter((word) => !state.wovenSet.has(word)
        && (!state.lastLetter || word[0] === state.lastLetter))
      .sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
    let placed = false;
    for (const word of candidates) {
      const path = findPath(state.grid, word);
      if (!path) continue;
      const result = submitWord(state, path);
      if (result.ok) {
        woven += 1;
        placed = true;
        break;
      }
      if (result.loomComplete) break;
    }
    if (!placed || state.loomCompleteAwarded) break;
  }
  return woven;
}

/**
 * Set `state` to the named scene and return the screen to show. Any other
 * name is the how-to screen. The timer is frozen in every scene so the
 * frame is stable.
 */
export function stageShot(name, state) {
  state.paused = true;
  if (name === 'play') {
    startRound(state, 1);
    weaveWords(state, 2);
    state.timeLeft = 62;
    state.paused = true;
    return SCREEN_PLAY;
  }
  if (name === 'weave') {
    startRound(state, 2);
    weaveWords(state, 5);
    state.timeLeft = 41;
    state.paused = true;
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    for (let round = 1; round <= 3; round += 1) {
      startRound(state, round);
      weaveWords(state, 4);
      state.timeLeft = 0;
      if (state.screen === SCREEN_PLAY) endRound(state);
      if (state.screen === 'gameEnd') break;
    }
    state.paused = true;
    return state.screen;
  }
  return 'howto';
}
