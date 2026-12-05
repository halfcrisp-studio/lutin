// Games made by the app (toolbox > Modèles > Jeux): a word search and a maze. Plain
// functions of their inputs and a seed: the same seed always gives the same grid, so the
// preview, the print and the picture agree, and "Nouvelle grille" just picks another seed.
// Nothing here draws (see render.js).
import { mulberry32 } from './color.js';

const shuffle = (list, rng) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** A word as it goes in the grid: capitals without accents, letters only ("Père Noël" -> "PERENOEL"). */
export function gridWord(word) {
  return String(word)
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

// Reading directions: easy = left to right and top to bottom; medium adds the diagonal down;
// hard reads every way (backwards too).
export const WORD_LEVELS = ['easy', 'medium', 'hard'];
const DIRECTIONS = {
  easy: [[1, 0], [0, 1]],
  medium: [[1, 0], [0, 1], [1, 1]],
  hard: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]],
};
export const WORD_MAX = 30; // words in one grid
const SIZE_MIN = 8;
const SIZE_MAX = 20; // a 20 x 20 grid still has big enough letters on an A5 sheet
const FILL = 'AAAABCDEEEEEEFGHIIIJLLMNNNOOOPQRRRSSSTTTUUUVZ'; // filler letters, roughly as frequent as in words

/**
 * A word search: the words (in any form) hidden in a square grid of letters.
 * Returns { size, grid: string[] (one per row), placed: [{ word, x, y, dx, dy }] } ; a word that
 * cannot fit (too long, too many) is left out of `placed`.
 */
export function wordSearch(words, { level = 'medium', seed = 1 } = {}) {
  const dirs = DIRECTIONS[level] || DIRECTIONS.medium;
  const list = [...new Set(words.map(gridWord).filter((w) => w.length >= 2 && w.length <= SIZE_MAX))].slice(0, WORD_MAX);
  const letters = list.reduce((n, w) => n + w.length, 0);
  const longest = list.reduce((n, w) => Math.max(n, w.length), 0);
  const start = Math.min(SIZE_MAX, Math.max(SIZE_MIN, longest, Math.ceil(Math.sqrt(letters * 2.2))));
  let best = null;
  for (let size = start; size <= SIZE_MAX; size++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const result = tryPlace(list, size, dirs, mulberry32((seed | 0) * 7919 + size * 131 + attempt));
      if (!best || result.placed.length > best.placed.length) best = result;
      if (result.placed.length === list.length) return finish(result, seed, list);
    }
  }
  return finish(best || tryPlace([], SIZE_MIN, dirs, mulberry32(seed | 0)), seed, list);
}

function tryPlace(list, size, dirs, rng) {
  const cells = Array.from({ length: size }, () => Array(size).fill(''));
  const placed = [];
  // Longest words first: they are the hardest to fit.
  for (const word of [...list].sort((a, b) => b.length - a.length)) {
    const spots = [];
    for (const [dx, dy] of dirs) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) spots.push([x, y, dx, dy]);
    const fits = ([x, y, dx, dy]) => {
      const ex = x + dx * (word.length - 1);
      const ey = y + dy * (word.length - 1);
      if (ex < 0 || ey < 0 || ex >= size || ey >= size) return false;
      for (let i = 0; i < word.length; i++) {
        const c = cells[y + dy * i][x + dx * i];
        if (c && c !== word[i]) return false;
      }
      return true;
    };
    const spot = shuffle(spots, rng).find(fits);
    if (!spot) continue;
    const [x, y, dx, dy] = spot;
    for (let i = 0; i < word.length; i++) cells[y + dy * i][x + dx * i] = word[i];
    placed.push({ word, x, y, dx, dy });
  }
  return { size, cells, placed };
}

function finish({ size, cells, placed }, seed, list) {
  const rng = mulberry32((seed | 0) * 104729 + 17);
  const grid = cells.map((row) => row.map((c) => c || FILL[Math.floor(rng() * FILL.length)]).join(''));
  // In the order the parent wrote them (the list printed under the grid).
  return { size, grid, placed: placed.sort((a, b) => list.indexOf(a.word) - list.indexOf(b.word)) };
}

// ---------- Maze ----------

export const MAZE_LEVELS = ['easy', 'medium', 'hard'];
const MAZE_SIZES = { easy: [6, 8], medium: [9, 12], hard: [13, 17] }; // columns x rows on a portrait page
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;
export const MAZE_ROOM = 2.4; // cells of room above and below a maze for the drawings of the way in and out
const MOVES = [
  [N, 0, -1, S],
  [E, 1, 0, W],
  [S, 0, 1, N],
  [W, -1, 0, E],
];

/** Columns and rows of a maze: taller than wide on a portrait page, the other way on a landscape one. */
export function mazeSize(level, orientation = 'portrait') {
  const [c, r] = MAZE_SIZES[level] || MAZE_SIZES.medium;
  return orientation === 'landscape' ? [r, c] : [c, r];
}

/**
 * A perfect maze (exactly one way between any two cells): `walls[y][x]` holds the walls still
 * standing around a cell (N, E, S, W bits). The way in is at the top of the first cell, the way
 * out at the bottom of the last one; `path` is the way through, cell by cell.
 */
export function maze(cols, rows, seed = 1) {
  const rng = mulberry32((seed | 0) * 2654435761 + cols * 97 + rows);
  const walls = Array.from({ length: rows }, () => Array(cols).fill(N | E | S | W));
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const next = shuffle(MOVES, rng).find(([, dx, dy]) => seen[y + dy]?.[x + dx] === false);
    if (!next) {
      stack.pop();
      continue;
    }
    const [wall, dx, dy, back] = next;
    walls[y][x] &= ~wall;
    walls[y + dy][x + dx] &= ~back;
    seen[y + dy][x + dx] = true;
    stack.push([x + dx, y + dy]);
  }
  return { cols, rows, walls, path: solveMaze(walls, cols, rows) };
}

/** The way from the first cell to the last one (breadth first: it is the only one). */
export function solveMaze(walls, cols, rows) {
  const from = new Map([['0,0', null]]);
  const queue = [[0, 0]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === cols - 1 && y === rows - 1) break;
    for (const [wall, dx, dy] of MOVES) {
      const key = `${x + dx},${y + dy}`;
      if (walls[y][x] & wall || from.has(key)) continue;
      from.set(key, [x, y]);
      queue.push([x + dx, y + dy]);
    }
  }
  const path = [];
  for (let cell = [cols - 1, rows - 1]; cell; cell = from.get(cell.join(','))) path.unshift(cell);
  return path;
}
