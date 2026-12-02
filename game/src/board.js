// board.js — the letter loom's grid: seeded generation, adjacency paths and
// the word search that proves a board is playable.
import { WORD_LIST } from './words.js';

export const GRID_SIZE = 5;

// English letter frequencies, weighted so common letters turn up more often.
const LETTER_BAG =
  'eeeeeeeeeeeeaaaaaaaaaaiiiiiiiiioooooooonnnnnnrrrrrrttttttllllssssuuuu' +
  'ddddggggbbccmmppffhhvvwwyykjxqz';

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

/** Small deterministic PRNG (mulberry32) so a seed always grows the same board. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One random 5x5 grid of letters from the rng. */
export function randomGrid(rng) {
  const grid = [];
  for (let row = 0; row < GRID_SIZE; row += 1) {
    const line = [];
    for (let col = 0; col < GRID_SIZE; col += 1) {
      line.push(LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)]);
    }
    grid.push(line);
  }
  return grid;
}

/** All dictionary prefixes, for pruning the depth-first word search. */
const PREFIXES = new Set();
for (const word of WORD_LIST) {
  for (let len = 1; len < word.length; len += 1) PREFIXES.add(word.slice(0, len));
}

/**
 * Every dictionary word spellable on this grid by walking adjacent tiles
 * (including diagonals) without reusing a tile. Returns a Map from the word
 * to one path that spells it, as a list of [row, col] pairs.
 */
export function spellableWords(grid) {
  const found = new Map();
  const seen = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));

  function walk(row, col, word, path) {
    if (word.length >= 3 && WORD_LIST.includes(word)) {
      if (!found.has(word)) found.set(word, path.slice());
    }
    if (word.length >= 10) return;
    for (const [dr, dc] of DIRS) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE || seen[nr][nc]) continue;
      const next = word + grid[nr][nc];
      if (!PREFIXES.has(next) && !WORD_LIST.includes(next)) continue;
      seen[nr][nc] = true;
      path.push([nr, nc]);
      walk(nr, nc, next, path);
      path.pop();
      seen[nr][nc] = false;
    }
  }

  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      seen[row][col] = true;
      walk(row, col, grid[row][col], [[row, col]]);
      seen[row][col] = false;
    }
  }
  return found;
}

/**
 * Find one path spelling `word` on the grid, or null. Used by the keyboard
 * path-finder and by the staged screenshot scenes.
 */
export function findPath(grid, word) {
  const lower = word.toLowerCase();
  const seen = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));

  function walk(row, col, index, path) {
    if (index === lower.length - 1) return path;
    for (const [dr, dc] of DIRS) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE || seen[nr][nc]) continue;
      if (grid[nr][nc] !== lower[index + 1]) continue;
      seen[nr][nc] = true;
      path.push([nr, nc]);
      const hit = walk(nr, nc, index + 1, path);
      if (hit) return hit;
      path.pop();
      seen[nr][nc] = false;
    }
    return null;
  }

  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (grid[row][col] !== lower[0]) continue;
      seen[row][col] = true;
      const hit = walk(row, col, 0, [[row, col]]);
      if (hit) return hit;
      seen[row][col] = false;
    }
  }
  return null;
}

/** Two tiles are neighbours when they touch, including diagonally. */
export function isAdjacent(a, b) {
  return Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1
    && !(a[0] === b[0] && a[1] === b[1]);
}

/**
 * Grow a playable round board from a seed: retry nearby seeds until the grid
 * holds at least 12 spellable words, then pick three warp letters — letters
 * that appear in the grid and in at least one spellable word — as the round's
 * targets. Returns { grid, seed, spellable, warpLetters }.
 */
export function generateRound(seed) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const trySeed = seed + attempt * 7919;
    const rng = makeRng(trySeed);
    const grid = randomGrid(rng);
    const spellable = spellableWords(grid);
    if (spellable.size < 12) continue;
    const letters = [...new Set([...spellable.keys()].join(''))];
    const warpPool = letters.filter((ch) => grid.flat().includes(ch));
    if (warpPool.length < 3) continue;
    const warpLetters = [];
    while (warpLetters.length < 3) {
      const pick = warpPool[Math.floor(rng() * warpPool.length)];
      if (!warpLetters.includes(pick)) warpLetters.push(pick);
    }
    return { grid, seed: trySeed, spellable, warpLetters };
  }
  // Fallback: a plain random board (unreachable in practice; the loop above
  // finds a rich board within a handful of tries for every seed we use).
  const rng = makeRng(seed);
  const grid = randomGrid(rng);
  return { grid, seed, spellable: spellableWords(grid), warpLetters: ['e', 'a', 't'] };
}
