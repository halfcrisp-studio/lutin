import { INK_BLACK, ensureContrast } from './color.js';

// Every color reaches a contrast of at least 3:1 on white paper, except the
// pastel sets: their light fill is drawn with a thin border in a darker shade
// of the same hue (that border reaches the contrast instead). A set may give its
// own border colors (`lines`): the thieves' yellow is bordered in black, the
// duckling's yellow and orange in dark orange. A set that is not pastel may give
// `lines` too: its letters keep one color while the frame, the drawings and the
// papers take the others (Santa's office: burgundy letters, gold and green lines).
export const PALETTE_GROUPS = ['simple', 'festive', 'pastel', 'vivid', 'universe'];
export const PASTEL_LINE_CONTRAST = 3.2;

export const PALETTES = [
  { id: 'noir', group: 'simple', colors: [INK_BLACK] },
  { id: 'single', group: 'simple', colors: null },
  { id: 'custom', group: 'simple', colors: null },

  { id: 'sapin', group: 'festive', colors: ['#C62828', '#1B5E20', '#2E7D32'] },
  { id: 'pain', group: 'festive', colors: ['#8B4513', '#B71C1C', '#2E7D32', '#A0522D'] },
  { id: 'givre', group: 'festive', colors: ['#0277BD', '#283593', '#5E35B1', '#00838F'] },
  { id: 'dore', group: 'festive', colors: ['#9C7A00', '#B71C1C', '#1B5E20'] },
  { id: 'bordeaux', group: 'festive', colors: ['#7A1226'], lines: ['#7A1226', '#B8860B', '#1B4D3E'] },
  { id: 'papiercadeau', group: 'festive', colors: ['#C62828', '#B07A00', '#1565C0', '#2E7D32', '#8E24AA'] },

  { id: 'pastel', group: 'pastel', pastel: true, colors: ['#F8BBD0', '#C5CAE9', '#B2DFDB', '#FFCCBC', '#B3E5FC', '#E1BEE7'] },
  { id: 'macarons', group: 'pastel', pastel: true, colors: ['#F4A6B7', '#A8D8B9', '#FFD59E', '#A7C7E7', '#D7B8F3'] },
  { id: 'guimauve', group: 'pastel', pastel: true, colors: ['#FFC1E3', '#BDEFF5', '#FFF3B0', '#D9C8FF'] },

  { id: 'arc', group: 'vivid', colors: ['#D32F2F', '#E65100', '#B26A00', '#2E7D32', '#1565C0', '#6A1B9A'] },
  { id: 'licorne', group: 'vivid', colors: ['#D81B60', '#8E24AA', '#00838F', '#5E35B1', '#C2185B'] },
  { id: 'bonbons', group: 'vivid', colors: ['#E91E63', '#E64A19', '#00897B', '#7B1FA2'] },
  { id: 'ocean', group: 'vivid', colors: ['#01579B', '#0277BD', '#00838F', '#00695C'] },
  { id: 'foret', group: 'vivid', colors: ['#33691E', '#5D4037', '#2E7D32', '#827717'] },
  { id: 'tropical', group: 'vivid', colors: ['#D81B60', '#E65100', '#00897B', '#1565C0'] },
  { id: 'halloween', group: 'vivid', colors: ['#E65100', '#6A1B9A', '#2E7D32', INK_BLACK] },
  { id: 'chocolat', group: 'vivid', colors: ['#4E342E', '#6D4C41', '#8D6E63', '#BF360C'] },

  { id: 'heros', group: 'universe', colors: ['#D50000', '#0D47A1', '#E65100', '#212121'] },
  { id: 'araignee', group: 'universe', colors: ['#C62828', '#1565C0', INK_BLACK] },
  { id: 'grognon', group: 'universe', colors: ['#4C8C00', '#2E7D32', '#3E7B00', '#1B5E20'] },
  { id: 'magie', group: 'universe', colors: ['#7B1E2B', '#9C6B00', '#1A237E', '#00695C'] },
  { id: 'idoles', group: 'universe', colors: ['#7B1FA2', '#D6007A', '#00838F', INK_BLACK] },
  { id: 'chiots', group: 'universe', colors: ['#1E40AF', '#D32F2F', '#E65100', '#B45309'] },
  { id: 'princesse', group: 'universe', pastel: true, colors: ['#F48FB1', '#CE93D8', '#FFD54F', '#90CAF9'] },
  { id: 'police', group: 'universe', colors: ['#0D47A1', '#C62828', '#1565C0', INK_BLACK] },
  { id: 'voleurs', group: 'universe', pastel: true, colors: ['#FFD600', INK_BLACK, '#FFC400'], lines: [INK_BLACK] },
  { id: 'pyjama', group: 'universe', pastel: true, colors: ['#B39DDB', '#90CAF9', '#F8BBD0', '#FFE082'] },
  { id: 'fete', group: 'universe', colors: ['#D81B60', '#7B1FA2', '#0277BD', '#E65100', '#2E7D32'] },
  { id: 'boum', group: 'universe', colors: ['#AA00FF', '#C51162', '#00838F', '#6200EA', INK_BLACK] },
  { id: 'pirates', group: 'universe', colors: ['#5D4037', '#B71C1C', INK_BLACK, '#9C7A00'] },
  { id: 'dino', group: 'universe', colors: ['#33691E', '#E65100', '#5D4037', '#00695C'] },
  { id: 'espace', group: 'universe', colors: ['#1A237E', '#6A1B9A', '#00838F', '#C2185B'] },
  { id: 'sirenes', group: 'universe', colors: ['#00838F', '#00796B', '#7B1FA2', '#D81B60'] },
  { id: 'chevaliers', group: 'universe', colors: ['#1A237E', '#B71C1C', '#9C7A00', '#424242'] },
  { id: 'medecin', group: 'universe', colors: ['#1565C0', '#00838F', '#2E7D32', '#C2185B'] },
  { id: 'paques', group: 'universe', colors: ['#D81B60', '#2E7D32', '#B26A00', '#1565C0', '#8E24AA'] },
  { id: 'galette', group: 'universe', colors: ['#9C7A00', '#6A1B9A', '#B71C1C', '#1B5E20'] },
  { id: 'amour', group: 'universe', colors: ['#C2185B', '#D32F2F', '#AD1457', '#880E4F'] },
  { id: 'rentree', group: 'universe', colors: ['#1565C0', '#C62828', '#B26A00', '#2E7D32'] },
  { id: 'cirque', group: 'universe', colors: ['#C62828', '#B26A00', '#1565C0', '#2E7D32', '#6A1B9A'] },
  { id: 'souris', group: 'universe', colors: ['#5C6BC0', '#D81B60', '#00897B', '#8D6E63'] },
  { id: 'jardin', group: 'universe', colors: ['#2E7D32', '#C2185B', '#6A1B9A', '#E65100'] },
  { id: 'fastfood', group: 'universe', colors: ['#C62828', '#B26A00', '#2E7D32', '#5D4037'] },
  { id: 'course', group: 'universe', colors: [INK_BLACK, '#C62828', '#1565C0', '#B26A00'] },
  { id: 'cuisine', group: 'universe', colors: ['#C62828', '#2E7D32', '#1565C0', '#6D4C41'] },
  { id: 'cachecache', group: 'universe', colors: ['#5E35B1', '#00897B', '#E65100', '#37474F'] },
  { id: 'canards', group: 'universe', colors: ['#B26A00', '#0277BD', '#E65100', '#2E7D32'] },
  { id: 'caneton', group: 'universe', pastel: true, colors: ['#FFD600', '#FB8C00', '#FFC400', '#FF9800'], lines: ['#E65100', '#BF360C'] },
  { id: 'espion', group: 'universe', colors: ['#212121', '#C62828', '#455A64', '#1565C0'] },
  { id: 'ballons', group: 'universe', colors: ['#D81B60', '#1565C0', '#E65100', '#2E7D32', '#6A1B9A'] },
  { id: 'bebes', group: 'universe', colors: ['#0277BD', '#C2185B', '#00897B', '#B26A00'] },
  { id: 'lave', group: 'universe', colors: ['#BF360C', '#E65100', '#B71C1C', '#3E2723'] },
  { id: 'toxique', group: 'universe', colors: ['#2E7D32', '#33691E', '#212121', '#6A1B9A'] },
  { id: 'caca', group: 'universe', colors: ['#5D4037', '#795548', '#33691E', '#BF360C'] },
  { id: 'cinema', group: 'universe', colors: ['#B71C1C', '#212121', '#9C7A00', '#6A1B9A'] },
  { id: 'camping', group: 'universe', colors: ['#E65100', '#2E7D32', '#5D4037', '#1A237E'] },
  { id: 'spa', group: 'universe', colors: ['#00838F', '#00796B', '#7B1FA2', '#8D6E63'] },
  { id: 'boulesneige', group: 'universe', colors: ['#1565C0', '#C62828', '#00838F', '#37474F'] },
  { id: 'aviateur', group: 'universe', colors: ['#0D47A1', '#6D4C41', '#C62828', '#33691E'] },
  { id: 'voyage', group: 'universe', colors: ['#6D4C41', '#D84315', '#00838F', '#B26A00'] },
  { id: 'manege', group: 'universe', colors: ['#C2185B', '#00838F', '#B26A00', '#283593'] },
  { id: 'cowboy', group: 'universe', colors: ['#6D4C41', '#BF360C', '#B26A00', '#33691E'] },
  { id: 'catastrophe', group: 'universe', colors: ['#E65100', '#212121', '#C62828', '#1565C0'] },
  { id: 'chambreforte', group: 'universe', colors: ['#D50000', '#37474F', '#B8860B', '#263238'] },
  { id: 'bogies', group: 'universe', colors: ['#6A1B9A', '#2E7D32', '#E65100', '#00838F'] },
  { id: 'menage', group: 'universe', colors: ['#00838F', '#C2185B', '#1565C0', '#558B2F'] },
  { id: 'coiffure', group: 'universe', colors: ['#C2185B', '#6A1B9A', '#00838F', '#212121'] },
];

export function getPalette(id) {
  return PALETTES.find((p) => p.id === id) || PALETTES.find((p) => p.id === 'sapin');
}

/** Fill colors of the letters for the current state (pastels stay light). */
export function resolveColors(state) {
  if (state.paletteId === 'single') return [ensureContrast(state.singleColor)];
  if (state.paletteId === 'custom') {
    const list = (state.customColors || []).filter(Boolean).map((c) => ensureContrast(c));
    return list.length ? list : [INK_BLACK];
  }
  return getPalette(state.paletteId).colors;
}

/** Darker shade used to border a pastel color (and to draw lines: decor, frame). */
export function pastelLine(color) {
  return ensureContrast(color, PASTEL_LINE_CONTRAST);
}

/** Line colors (borders, decor, frame) matching `fills`: the set's own, pastel shades or the fills. */
export function linesOf(palette, fills = palette.colors) {
  if (palette.lines) return palette.pastel ? fills.map((_, i) => palette.lines[i % palette.lines.length]) : palette.lines;
  return palette.pastel ? fills.map(pastelLine) : fills;
}

/**
 * Everything the renderer needs: `fills` for the letters, `lines` for strokes
 * (decorations, frame, pastel borders) and whether the set is pastel.
 */
export function resolveInk(state) {
  const fills = resolveColors(state);
  const palette = PALETTES.find((p) => p.id === state.paletteId) || {};
  return { fills, lines: linesOf(palette, fills), pastel: !!palette.pastel };
}
