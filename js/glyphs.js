// Letters of the pirate code (the "pigpen" cipher): each letter is drawn as the shape of its
// box in two grids (#, the second with a dot: A to I, J to R) and two crosses (X, the second
// with a dot: S to V, W to Z). They are drawn like the line icons (24 x 24 box, strokes), so
// the text engine can put them in a word ("pig-a" … "pig-z").
const GRID = ['M20 4V20H4', 'M4 4V20H20V4', 'M4 4V20H20', 'M4 4H20V20H4', 'M4 4H20V20H4Z', 'M20 4H4V20H20', 'M4 4H20V20', 'M4 20V4H20V20', 'M4 20V4H20'];
const CROSS = ['M4 5L12 15L20 5', 'M5 4L15 12L5 20', 'M19 4L9 12L19 20', 'M4 19L12 9L20 19'];
const CROSS_DOT = [
  [12, 7.5],
  [8, 12],
  [16, 12],
  [12, 16.5],
];
const dot = (x, y) => `M${x - 1.3} ${y}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0`;

export const PIGPEN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const pigpenId = (letter) => `pig-${letter.toLowerCase()}`;

export const GLYPHS = {};
[...PIGPEN_LETTERS].forEach((letter, i) => {
  let paths;
  if (i < 9) paths = [GRID[i]];
  else if (i < 18) paths = [GRID[i - 9], dot(12, 12)];
  else if (i < 22) paths = [CROSS[i - 18]];
  else paths = [CROSS[i - 22], dot(...CROSS_DOT[i - 22])];
  GLYPHS[pigpenId(letter)] = paths;
});
