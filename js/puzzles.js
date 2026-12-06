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
// hard reads every way (backwards too). Expert ("very hard", for teenagers) reads every way too,
// but rather backwards or slanting than the plain way, the words cross each other as much as they
// can, the grid is bigger, and the letters around are taken from the words, with false starts
// (beginnings of words) hidden here and there; no word can be read twice.
export const WORD_LEVELS = ['easy', 'medium', 'hard', 'expert'];
const EVERY_WAY = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
const DIRECTIONS = {
  easy: [[1, 0], [0, 1]],
  medium: [[1, 0], [0, 1], [1, 1]],
  hard: EVERY_WAY,
  expert: EVERY_WAY,
};
const plainWay = (dx, dy) => (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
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
  const expert = level === 'expert';
  const list = [...new Set(words.map(gridWord).filter((w) => w.length >= 2 && w.length <= SIZE_MAX))].slice(0, WORD_MAX);
  const letters = list.reduce((n, w) => n + w.length, 0);
  const longest = list.reduce((n, w) => Math.max(n, w.length), 0);
  // Very hard: more room around the words, for the false starts.
  const start = Math.min(SIZE_MAX, Math.max(expert ? 14 : SIZE_MIN, longest + (expert ? 2 : 0), Math.ceil(Math.sqrt(letters * (expert ? 3.2 : 2.2)))));
  let best = null;
  for (let size = start; size <= SIZE_MAX; size++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const result = tryPlace(list, size, dirs, mulberry32((seed | 0) * 7919 + size * 131 + attempt), expert);
      if (!best || result.placed.length > best.placed.length) best = result;
      if (result.placed.length === list.length) return finish(result, seed, list, dirs, expert);
    }
  }
  return finish(best || tryPlace([], SIZE_MIN, dirs, mulberry32(seed | 0)), seed, list, dirs, expert);
}

function tryPlace(list, size, dirs, rng, expert = false) {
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
    // Very hard: the spot where the word crosses the most letters already there (never lying
    // entirely on another word), backwards or slanting rather than the plain way.
    const crossings = ([x, y, dx, dy]) => [...word].filter((c, i) => cells[y + dy * i][x + dx * i] === c).length;
    let spot = null;
    if (expert) {
      let best = -1;
      for (const s of shuffle(spots, rng)) {
        if (!fits(s)) continue;
        const crossed = crossings(s);
        const score = crossed * 2 + (plainWay(s[2], s[3]) ? 0 : 1);
        if (crossed < word.length && score > best) [best, spot] = [score, s];
      }
    } else spot = shuffle(spots, rng).find(fits);
    if (!spot) continue;
    const [x, y, dx, dy] = spot;
    for (let i = 0; i < word.length; i++) cells[y + dy * i][x + dx * i] = word[i];
    placed.push({ word, x, y, dx, dy });
  }
  return { size, cells, placed };
}

function finish({ size, cells, placed }, seed, list, dirs, expert = false) {
  const rng = mulberry32((seed | 0) * 104729 + 17);
  let grid;
  if (expert) {
    falseStarts(cells, list, dirs, rng);
    const pool = list.join('') + FILL; // the letters around come from the words themselves
    const rows = cells.map((row) => row.map((c) => c || pool[Math.floor(rng() * pool.length)]));
    readOnce(rows, placed, rng);
    grid = rows.map((row) => row.join(''));
  } else grid = cells.map((row) => row.map((c) => c || FILL[Math.floor(rng() * FILL.length)]).join(''));
  // In the order the parent wrote them (the list printed under the grid).
  return { size, grid, placed: placed.sort((a, b) => list.indexOf(a.word) - list.indexOf(b.word)) };
}

/** Beginnings of the words (all but the last one or two letters) hidden in the empty cells, to lead the eye astray. */
function falseStarts(cells, list, dirs, rng) {
  const size = cells.length;
  for (const word of list.filter((w) => w.length >= 4)) {
    const part = word.slice(0, word.length - 1 - Math.floor(rng() * Math.min(2, word.length - 3)));
    for (let attempt = 0; attempt < 40; attempt++) {
      const [dx, dy] = dirs[Math.floor(rng() * dirs.length)];
      const x = Math.floor(rng() * size);
      const y = Math.floor(rng() * size);
      const ex = x + dx * (part.length - 1);
      const ey = y + dy * (part.length - 1);
      if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
      if ([...part].some((_, i) => cells[y + dy * i][x + dx * i])) continue;
      [...part].forEach((c, i) => (cells[y + dy * i][x + dx * i] = c));
      break;
    }
  }
}

/** No word may be read a second time (a false start completed by chance): a letter of the extra one changes. */
function readOnce(rows, placed, rng) {
  const size = rows.length;
  const key = (word, x, y, dx, dy) => [...word].map((_, i) => `${x + dx * i},${y + dy * i}`).sort().join(' ');
  const own = new Set(placed.map(({ word, x, y, dx, dy }) => key(word, x, y, dx, dy)));
  const locked = new Set(placed.flatMap(({ word, x, y, dx, dy }) => [...word].map((_, i) => `${x + dx * i},${y + dy * i}`)));
  for (let round = 0; round < 100; round++) {
    let changed = false;
    for (const { word } of placed) {
      for (const [dx, dy] of EVERY_WAY) {
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const ex = x + dx * (word.length - 1);
            const ey = y + dy * (word.length - 1);
            if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
            if (![...word].every((c, i) => rows[y + dy * i][x + dx * i] === c) || own.has(key(word, x, y, dx, dy))) continue;
            const free = [...word].map((_, i) => [x + dx * i, y + dy * i]).filter(([cx, cy]) => !locked.has(`${cx},${cy}`));
            if (!free.length) continue;
            const [cx, cy] = free[Math.floor(rng() * free.length)];
            let c = rows[cy][cx];
            while (c === rows[cy][cx]) c = FILL[Math.floor(rng() * FILL.length)];
            rows[cy][cx] = c;
            changed = true;
          }
        }
      }
    }
    if (!changed) return;
  }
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
