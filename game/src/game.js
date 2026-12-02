// game.js — Letterloom's rules: three rounds, a chain rule, warp letters,
// scoring and the timer. Pure state, no DOM here, so the same code drives
// the live game and the staged screenshot scenes.
import { WORDS, MIN_WORD_LEN } from './words.js';
import { generateRound, isAdjacent } from './board.js';

export const ROUND_SECONDS = 90;
export const TOTAL_ROUNDS = 3;
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_GAME_END = 'gameEnd';

// Tapestry thread colours, one per woven word, cycling.
export const THREAD_COLOURS = ['#c0392b', '#d4a017', '#1f7a6d', '#5b4a8a', '#b5651d', '#2e6da4'];

export function newGame() {
  return {
    screen: SCREEN_HOWTO,
    round: 1,
    score: 0,
    totalScore: 0,
    roundScores: [],
    grid: [],
    warpLetters: [],
    warpCovered: new Set(),
    loomCompleteAwarded: false,
    woven: [], // { word, points, colour } in weave order
    wovenSet: new Set(),
    lastLetter: null, // chain rule: next word must start with this
    timeLeft: ROUND_SECONDS,
    message: '',
    messageKind: 'info', // info | good | bad
    bestWord: null,
    bestPoints: 0,
    gameBestWord: null,
    gameBestPoints: 0,
    seed: 7,
    paused: false,
    muted: false,
  };
}

/** Start round `round` (1-based) on a fresh seeded board. */
export function startRound(state, round) {
  const seed = state.seed + (round - 1) * 101;
  const { grid, warpLetters } = generateRound(seed);
  state.screen = SCREEN_PLAY;
  state.round = round;
  state.score = 0;
  state.grid = grid;
  state.warpLetters = warpLetters;
  state.warpCovered = new Set();
  state.loomCompleteAwarded = false;
  state.woven = [];
  state.wovenSet = new Set();
  state.lastLetter = null;
  state.timeLeft = ROUND_SECONDS;
  state.bestWord = null;
  state.bestPoints = 0;
  state.message = `Round ${round}: weave words — cover warp letters ${warpLetters.join(' · ').toUpperCase()}!`;
  state.messageKind = 'info';
  state.paused = false;
}

/** The word spelled by a path of [row, col] tiles on the current grid. */
export function pathWord(state, path) {
  return path.map(([r, c]) => state.grid[r][c]).join('');
}

/** Check a path is a legal walk: adjacent tiles, none reused. */
export function pathIsWalk(path) {
  const seen = new Set();
  for (let i = 0; i < path.length; i += 1) {
    const key = `${path[i][0]},${path[i][1]}`;
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0 && !isAdjacent(path[i - 1], path[i])) return false;
  }
  return true;
}

/**
 * Submit a word path. Returns { ok, word, points, reason } and updates the
 * state: score, tapestry, chain letter, warp coverage, message. A rejected
 * word leaves the state untouched except for the feedback message.
 */
export function submitWord(state, path) {
  if (state.screen !== SCREEN_PLAY) return { ok: false, reason: 'The round is not running.' };
  if (!path || path.length === 0) return { ok: false, reason: 'Drag across letters to spell a word.' };
  if (!pathIsWalk(path)) return reject(state, 'Letters must touch — walk to a neighbour tile.');
  const word = pathWord(state, path);
  if (word.length < MIN_WORD_LEN) return reject(state, `"${word.toUpperCase()}" is too short — words need at least ${MIN_WORD_LEN} letters.`);
  if (state.lastLetter && word[0] !== state.lastLetter) {
    return reject(state, `Chain rule: your word must start with "${state.lastLetter.toUpperCase()}" — the last letter of "${state.woven[state.woven.length - 1].word.toUpperCase()}".`);
  }
  if (!WORDS.has(word)) return reject(state, `"${word.toUpperCase()}" is not in the loom's dictionary.`);
  if (state.wovenSet.has(word)) return reject(state, `"${word.toUpperCase()}" is already woven into this round's tapestry.`);
  return acceptWord(state, word);
}

function reject(state, reason) {
  state.message = reason;
  state.messageKind = 'bad';
  return { ok: false, reason };
}

function acceptWord(state, word) {
  let points = word.length * 10;
  const notes = [];
  if (state.lastLetter) {
    points += 15;
    notes.push('chain +15');
  }
  const freshWarp = [...new Set(word.split(''))].filter(
    (ch) => state.warpLetters.includes(ch) && !state.warpCovered.has(ch),
  );
  for (const ch of freshWarp) {
    points += 20;
    state.warpCovered.add(ch);
    notes.push(`warp ${ch.toUpperCase()} +20`);
  }
  if (word.length >= 6) {
    points += 25;
    notes.push('long word +25');
  }
  let loomComplete = false;
  if (!state.loomCompleteAwarded && state.warpCovered.size === state.warpLetters.length && state.warpLetters.length > 0) {
    points += 100;
    notes.push('loom complete +100');
    state.loomCompleteAwarded = true;
    loomComplete = true;
  }
  state.score += points;
  state.wovenSet.add(word);
  state.woven.push({
    word,
    points,
    colour: THREAD_COLOURS[state.woven.length % THREAD_COLOURS.length],
  });
  state.lastLetter = word[word.length - 1];
  if (points > state.bestPoints) {
    state.bestPoints = points;
    state.bestWord = word;
  }
  if (points > state.gameBestPoints) {
    state.gameBestPoints = points;
    state.gameBestWord = word;
  }
  const note = notes.length > 0 ? ` (${notes.join(', ')})` : '';
  state.message = `Woven! "${word.toUpperCase()}" +${points} points${note}.`
    + (loomComplete
      ? ' Every warp letter is covered — the loom is complete!'
      : ` Next word must start with "${state.lastLetter.toUpperCase()}".`);
  state.messageKind = 'good';
  return { ok: true, word, points, loomComplete };
}

/** Advance the clock; ends the round at zero. Returns true when the round ended. */
export function tick(state, dtSeconds) {
  if (state.screen !== SCREEN_PLAY || state.paused) return false;
  state.timeLeft = Math.max(0, state.timeLeft - dtSeconds);
  if (state.timeLeft <= 0) {
    endRound(state);
    return true;
  }
  return false;
}

/** Close the round: bank its score, then the next round or the game end. */
export function endRound(state) {
  state.totalScore += state.score;
  state.roundScores.push(state.score);
  if (state.round >= TOTAL_ROUNDS) {
    state.screen = SCREEN_GAME_END;
    state.message = '';
  } else {
    state.screen = SCREEN_ROUND_END;
  }
}

/** Warp progress for the HUD: how many of this round's warp letters are covered. */
export function warpProgress(state) {
  return { covered: state.warpCovered.size, total: state.warpLetters.length };
}
