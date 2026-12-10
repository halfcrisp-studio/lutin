// Scene building (state -> positioned text, frame, decor) and drawing.
// The scene is computed once in sheet units (300 dpi) and drawn at any scale,
// so the preview, the print sheet and the PNG are the same picture.
import { REF_SIZE, layoutText, messageBlocks } from './layout.js';
import { invitationBlocks } from './invitation.js';
import { formBlocks, formDesign, formMirror } from './forms.js';
import { buildDesign, drawDesign } from './designs.js';
import { magicModules } from './magic.js';
import { effectiveWeight, familyOf, fontString, getFont, isLoaded, supportsOutline } from './fonts.js';
import { resolveInk } from './palettes.js';
import { colorSequence, ensureContrast, mulberry32 } from './color.js';
import { signatureUnits } from './signature.js';
import { buildDecor, buildFrame, drawArt, drawDecorItem, drawFrame, drawIcon, getDecorSet } from './decor.js';
import { E, MAZE_ROOM, N, S, W } from './puzzles.js';
import { noteSizePx, ptToPx } from './formats.js';
import { locale, t } from './i18n.js';
import { getPhoto } from './photos.js';
import { albumImage } from './album.js';

// ---------- Measuring ----------

const measureCtx = document.createElement('canvas').getContext('2d');
const measurers = new Map();

/** Width measuring for one font/weight, cached, at REF_SIZE. */
export function measurerFor(font, weight) {
  const key = `${familyOf(font)}|${weight}|${isLoaded(font) ? 1 : 0}`;
  let m = measurers.get(key);
  if (m) return m;
  const css = fontString(font, weight, REF_SIZE);
  const widths = new Map();
  const measure = (text) => {
    let w = widths.get(text);
    if (w === undefined) {
      measureCtx.font = css;
      w = text ? measureCtx.measureText(text).width : 0;
      widths.set(text, w);
    }
    return w;
  };
  measureCtx.font = css;
  const tm = measureCtx.measureText('Hgé');
  const ascent = (tm.fontBoundingBoxAscent || tm.actualBoundingBoxAscent || 800) / REF_SIZE;
  const descent = (tm.fontBoundingBoxDescent || tm.actualBoundingBoxDescent || 200) / REF_SIZE;
  m = { measure, metrics: { ascent, descent } };
  measurers.set(key, m);
  return m;
}

const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(locale, { granularity: 'grapheme' }) : null;
export function graphemes(s) {
  return segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s);
}

const LETTER = /[\p{L}\p{N}]/u;

// ---------- Scene ----------

const NOTE_PHOTO = { share: 0.26, ratio: 1 }; // the elf's photo on a note: a square above the text

export function buildScene(state) {
  const page = noteSizePx(state.format, state.orientation);
  const short = Math.min(page.w, page.h);
  const font = getFont(state.fontId);
  const weight = effectiveWeight(font, state.weight);
  const ink = resolveInk(state);
  // A template with its own design (a prescription, a ticket…) is drawn by it, not as centered text.
  const design = state.mode === 'form' ? formDesign(state) : null;
  if (design) {
    const d = buildDesign(state, page, ink, design);
    return { page, font, weight, outline: false, pastel: ink.pastel, runs: [], inlineIcons: [], rules: [], photos: [], frame: null, decor: [], overflow: d.overflow, size: 0, mirror: false, design: d.items, turn: !!d.turn };
  }
  const colors = ink.fills;
  const seed = state.seed | 0;
  const set = getDecorSet(state.decorSet);

  let frame = null;
  let inner;
  if (state.frame) {
    const picked = state.frameColor && state.frameColor !== 'auto' ? [ensureContrast(state.frameColor)] : null;
    frame = buildFrame({
      page,
      short,
      style: state.frameStyle,
      colors: picked || ink.lines,
      fills: picked || ink.fills,
      set,
      seed,
      outline: state.outline,
    });
    inner = frame.inner;
  } else {
    const m = short * 0.055;
    inner = { x: m, y: m, w: page.w - 2 * m, h: page.h - 2 * m };
  }
  let decor = { items: [], inset: { top: 0, right: 0, bottom: 0, left: 0 } };
  if (state.decor) decor = buildDecor({ inner, short, set, placement: state.decorPlacement, colors: ink.lines, seed });

  const pad = short * 0.01;
  const box = {
    x: inner.x + decor.inset.left + pad,
    y: inner.y + decor.inset.top + pad,
    w: inner.w - decor.inset.left - decor.inset.right - 2 * pad,
    h: inner.h - decor.inset.top - decor.inset.bottom - 2 * pad,
  };

  // Text as drawn: uppercase option, and substitutes for characters the font lacks.
  const prepare = (s) => {
    let out = state.uppercase ? s.toLocaleUpperCase(locale) : s;
    if (font.replace) for (const [missing, sub] of Object.entries(font.replace)) out = out.split(missing).join(sub);
    return out;
  };
  const signature = () =>
    state.showSignature ? signatureUnits(state.signers, t('signature.prefix'), t('signature.and')).map(prepare) : [];
  let blocks;
  if (state.mode === 'invite') {
    // The elves invite the children: their invitation is signed like their notes.
    blocks = invitationBlocks(state.invitation || {}, (v) => prepare(v.normalize('NFC')));
    const sig = signature();
    if (sig.length) blocks.push({ units: sig, scale: 0.62, align: 'right', gapBefore: 0.5, signature: true });
  } else if (state.mode === 'form') {
    blocks = formBlocks(state, { prepare: (v) => prepare(v.normalize('NFC')), signature: signature(), align: state.align });
  } else {
    const text = prepare((state.text || '').normalize('NFC'));
    const paragraphs = trimEmpty(text.replace(/\r\n?/g, '\n').split('\n').map((p) => p.trim()));
    const title = prepare(String(state.noteTitle || '').trim().normalize('NFC'));
    blocks = messageBlocks({ title, paragraphs, signature: signature(), align: state.align, photo: state.notePhoto ? NOTE_PHOTO : null });
    // The magic note: a QR code at the bottom that opens the message on a phone.
    const qr = state.noteQr ? magicModules(state) : null;
    if (qr) blocks.push({ photo: { share: 0.17, ratio: 1, puzzle: { kind: 'qr', modules: qr } }, gapBefore: 0.35 }, { paragraphs: [prepare(t('magic.scan'))], scale: 0.4, align: 'center', gapBefore: 0.1 });
  }

  const m = measurerFor(font, weight);
  const layout = layoutText({
    blocks,
    box,
    measure: m.measure,
    metrics: m.metrics,
    lineHeight: state.lineHeight,
    fixedSize: state.autoSize ? null : ptToPx(state.sizePt),
    minSize: ptToPx(8),
    maxSize: Math.min(box.h * 0.3, box.w * 0.45),
  });

  const runs = buildRuns(layout, {
    colors,
    border: ink.pastel ? new Map(ink.fills.map((c, i) => [c, ink.lines[i]])) : null,
    mode: state.colorMode,
    seed,
    handmade: !!state.handmade,
    connected: !!font.connected,
    measure: m.measure,
    iconColors: ink.lines,
  });
  // Each picture is drawn in the room the layout kept for it: the elf's photo, a photo of the
  // album (by its key), a big drawing to colour in, or the grid of the nights.
  const elfPhoto = getPhoto();
  const photos = runs.photos.map((r) => ({
    ...r,
    image: r.art || r.grid || r.puzzle ? null : r.key ? albumImage(r.key) : elfPhoto,
    grid: r.grid ? { ...r.grid, items: r.grid.items.map((it, i) => ({ ...it, image: it.key ? albumImage(it.key) : null, color: ink.lines[i % ink.lines.length] })) } : null,
    color: ink.lines[0],
    highlight: ink.fills[ink.fills.length > 1 ? 1 : 0],
  }));

  return {
    page,
    font,
    weight,
    outline: !!state.outline && supportsOutline(font, weight),
    pastel: ink.pastel,
    runs: runs.text,
    inlineIcons: runs.icons,
    rules: runs.rules,
    photos,
    frame,
    decor: decor.items,
    overflow: layout.overflow,
    size: layout.size,
    mirror: state.mode === 'form' && formMirror(state),
  };
}

function trimEmpty(list) {
  let a = 0;
  let b = list.length;
  while (a < b && !list[a]) a++;
  while (b > a && !list[b - 1]) b--;
  return list.slice(a, b);
}

function buildRuns(layout, o) {
  const nextColor = colorSequence(o.colors, o.seed);
  const rng = mulberry32(o.seed * 7 + 13);
  const perLetter = o.mode === 'letter' && o.colors.length > 1;
  const jitterLetters = o.handmade && !o.connected;
  const runs = [];
  const icons = [];
  const rules = [];
  const photos = [];
  let lastColor = o.colors[0];

  for (const line of layout.lines) {
    // Writing lines and the room for a picture are drawn as they are, not as letters.
    if (line.rule) {
      rules.push({ x1: line.x, x2: line.x + line.width, y: line.baseline, size: line.size });
      continue;
    }
    if (line.photo) {
      const { ratio, h, key, art, grid, puzzle } = line.photo;
      let w = h * ratio;
      let ph = h;
      if (w > line.width * 0.92) {
        w = line.width * 0.92;
        ph = w / ratio;
      }
      photos.push({ x: line.x + (line.width - w) / 2, y: line.top + (h - ph) / 2, w, h: ph, key, art, grid, puzzle });
      continue;
    }
    const s = line.size;
    const k = s / REF_SIZE;
    const pushWord = (text, x, width) => {
      const wordColor = perLetter ? null : (lastColor = nextColor());
      if (!perLetter && !jitterLetters) {
        const rot = o.handmade ? (rng() - 0.5) * 2 * 0.035 : 0;
        const dy = o.handmade ? (rng() - 0.5) * 2 * 0.03 * s : 0;
        runs.push({ text, x, y: line.baseline + dy, w: width, size: s, color: wordColor, rot });
        return;
      }
      let prefix = '';
      for (const g of graphemes(text)) {
        const x0 = o.measure(prefix) * k;
        prefix += g;
        const x1 = o.measure(prefix) * k;
        if (/\s/.test(g)) continue;
        let color = wordColor;
        if (perLetter) {
          if (LETTER.test(g)) lastColor = nextColor();
          color = lastColor;
        }
        const rot = jitterLetters ? (rng() - 0.5) * 2 * 0.07 : 0;
        const dy = jitterLetters ? (rng() - 0.5) * 2 * 0.035 * s : 0;
        runs.push({ text: g, x: x + x0, y: line.baseline + dy, w: x1 - x0, size: s, color, rot });
      }
    };
    for (const tok of line.tokens) {
      if (tok.icon) {
        // Small line icon in front of a detail (date, time, place…), centered on the letters.
        const color = o.iconColors[icons.length % o.iconColors.length];
        icons.push({ type: 'icon', icon: tok.icon, x: tok.x + tok.width * 0.42, y: line.baseline - s * 0.33, size: s * 0.95, rot: 0, color, stroke: 2 });
        continue;
      }
      if (!tok.parts) {
        pushWord(tok.text, tok.x, tok.width);
        continue;
      }
      // A word with drawings in it (a rebus, the pirate code): each drawing sits on the letters' middle line.
      for (const part of tok.parts) {
        if (part.draw) {
          const color = o.iconColors[icons.length % o.iconColors.length];
          icons.push({ type: 'icon', icon: part.draw, x: tok.x + part.dx + part.w / 2, y: line.baseline - s * 0.36, size: part.w * 0.86, rot: 0, color, stroke: 2.2 });
        } else if (part.text.trim()) pushWord(part.text, tok.x + part.dx, part.w);
      }
    }
  }
  // Pastel letters get a thin border in a darker shade of their own color.
  if (o.border) for (const r of runs) r.border = o.border.get(r.color) || null;
  return { text: runs, icons, rules, photos };
}

// ---------- Drawing ----------

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The photos of the nights as a grid of cells: the picture, or an empty frame with the number of the night. */
function drawGrid(ctx, p, scene) {
  const { cols, rows, cell: ratio = 1, items } = p.grid;
  const gap = Math.min(p.w / (cols * ratio), p.h / rows) * 0.07;
  const ch = Math.min((p.h - gap * (rows - 1)) / rows, (p.w - gap * (cols - 1)) / (cols * ratio));
  const cw = ch * ratio;
  const x0 = p.x + (p.w - (cw * cols + gap * (cols - 1))) / 2;
  const y0 = p.y + (p.h - (ch * rows + gap * (rows - 1))) / 2;
  items.forEach((it, i) => {
    const rect = { x: x0 + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, image: it.image, color: p.color, label: it.night ? String(it.night) : it.label };
    if (it.art) drawArtCell(ctx, rect, it, p.grid.style, scene);
    else drawPhoto(ctx, rect, scene);
  });
}

/** A cell with a drawing: to colour in (the advent calendar, with its number) or in colour (a bingo card). */
function drawArtCell(ctx, rect, it, style, scene) {
  const side = Math.min(rect.w, rect.h);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = rect.color;
  ctx.lineWidth = Math.max(2, side * 0.025);
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, side * 0.08);
  ctx.stroke();
  if (rect.label) {
    ctx.fillStyle = rect.color;
    ctx.font = fontString(scene.font, scene.weight, side * 0.22);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(rect.label, rect.x + side * 0.08, rect.y + side * 0.06);
  }
  ctx.restore();
  const size = side * (rect.label ? 0.56 : 0.68);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 + (rect.label ? side * 0.07 : 0);
  if (style === 'color') drawIcon(ctx, { icon: it.art, x: cx, y: cy, size, rot: 0, color: it.color || rect.color, stroke: 1.8 });
  else drawArt(ctx, { icon: it.art, x: cx, y: cy, size });
}

/** A game made by the app, in the room kept for it: a word search or a maze. */
function drawPuzzle(ctx, p, scene) {
  if (p.puzzle.kind === 'wordsearch') drawWordSearch(ctx, p, scene);
  else if (p.puzzle.kind === 'maze') drawMaze(ctx, p);
  else if (p.puzzle.kind === 'qr') drawQr(ctx, p);
}

/** A QR code, always dark on white with its quiet zone, so phones read it whatever the theme. */
function drawQr(ctx, p) {
  const m = p.puzzle.modules;
  const n = m.length;
  const side = Math.min(p.w, p.h);
  const cell = side / (n + 4);
  const x0 = p.x + (p.w - side) / 2 + cell * 2;
  const y0 = p.y + (p.h - side) / 2 + cell * 2;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0 - cell * 2, y0 - cell * 2, side, side);
  ctx.fillStyle = '#111111';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
  ctx.restore();
}

function drawWordSearch(ctx, p, scene) {
  const { size, grid, placed } = p.puzzle;
  const side = Math.min(p.w, p.h);
  const cell = side / size;
  const x0 = p.x + (p.w - side) / 2;
  const y0 = p.y + (p.h - side) / 2;
  const center = (x, y) => [x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell];
  ctx.save();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = Math.max(2, side * 0.005);
  roundRectPath(ctx, x0 - cell * 0.12, y0 - cell * 0.12, side + cell * 0.24, side + cell * 0.24, cell * 0.35);
  ctx.stroke();
  if (placed) {
    // The solution: each word under a soft band of colour.
    ctx.lineCap = 'round';
    ctx.lineWidth = cell * 0.72;
    ctx.strokeStyle = p.highlight;
    ctx.globalAlpha = 0.4;
    for (const { word, x, y, dx, dy } of placed) {
      ctx.beginPath();
      ctx.moveTo(...center(x, y));
      ctx.lineTo(...center(x + dx * (word.length - 1), y + dy * (word.length - 1)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = p.color;
  ctx.font = fontString(scene.font, scene.weight, cell * 0.6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  grid.forEach((row, y) => [...row].forEach((c, x) => {
    const [cx, cy] = center(x, y);
    ctx.fillText(c, cx, cy + cell * 0.04);
  }));
  ctx.restore();
}

function drawMaze(ctx, p) {
  const { cols, rows, walls, path, startIcon, endIcon } = p.puzzle;
  const c = Math.min(p.w / cols, p.h / (rows + MAZE_ROOM));
  const mw = c * cols;
  const mh = c * rows;
  const x0 = p.x + (p.w - mw) / 2;
  const y0 = p.y + (p.h - mh) / 2;
  ctx.save();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = Math.max(2, c * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const w = walls[y][x];
      const X = x0 + x * c;
      const Y = y0 + y * c;
      // The way in (top of the first cell) and the way out (bottom of the last one) stay open.
      if (w & N && (x || y)) ctx.moveTo(X, Y), ctx.lineTo(X + c, Y);
      if (w & W) ctx.moveTo(X, Y), ctx.lineTo(X, Y + c);
      if (x === cols - 1 && w & E) ctx.moveTo(X + c, Y), ctx.lineTo(X + c, Y + c);
      if (y === rows - 1 && w & S && x !== cols - 1) ctx.moveTo(X, Y + c), ctx.lineTo(X + c, Y + c);
    }
  }
  ctx.stroke();
  if (path) {
    // The solution: the way through, cell by cell.
    ctx.strokeStyle = p.highlight;
    ctx.lineWidth = c * 0.18;
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(x0 + c / 2, y0 - c * 0.3);
    for (const [x, y] of path) ctx.lineTo(x0 + (x + 0.5) * c, y0 + (y + 0.5) * c);
    ctx.lineTo(x0 + mw - c / 2, y0 + mh + c * 0.3);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (startIcon) drawIcon(ctx, { icon: startIcon, x: x0 + c / 2, y: y0 - c * 0.7, size: c * 1.1, rot: 0, color: p.color, stroke: 2 });
  if (endIcon) drawIcon(ctx, { icon: endIcon, x: x0 + mw - c / 2, y: y0 + mh + c * 0.72, size: c * 1.15, rot: 0, color: p.color, stroke: 2 });
}

/** The elf's photo in a rounded frame (cropped to fill it), or an empty dashed frame to stick one in. */
function drawPhoto(ctx, p, scene) {
  if (p.art) {
    drawArt(ctx, { icon: p.art, x: p.x + p.w / 2, y: p.y + p.h / 2, size: Math.min(p.w, p.h) });
    return;
  }
  if (p.grid) {
    drawGrid(ctx, p, scene);
    return;
  }
  if (p.puzzle) {
    drawPuzzle(ctx, p, scene);
    return;
  }
  const lw = Math.max(2, Math.min(p.w, p.h) * 0.012);
  const radius = Math.min(p.w, p.h) * 0.06;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = p.color;
  ctx.lineWidth = lw;
  if (p.image) {
    roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
    ctx.save();
    ctx.clip();
    const k = Math.max(p.w / p.image.width, p.h / p.image.height);
    const iw = p.image.width * k;
    const ih = p.image.height * k;
    ctx.drawImage(p.image, p.x + (p.w - iw) / 2, p.y + (p.h - ih) / 2, iw, ih);
    ctx.restore();
    roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
    ctx.stroke();
    if (p.label) drawBadge(ctx, p, scene);
  } else {
    roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
    ctx.setLineDash([lw * 4, lw * 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.color;
    ctx.font = fontString(scene.font, scene.weight, p.label ? p.h * 0.42 : Math.min(p.h * 0.1, p.w * 0.13));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label || t('photo.placeholder'), p.x + p.w / 2, p.y + p.h / 2);
  }
  ctx.restore();
}

/** The number of a night on its photo: a small round badge in the corner. */
function drawBadge(ctx, p, scene) {
  const r = p.w * 0.17;
  const cx = p.x + r * 1.15;
  const cy = p.y + r * 1.15;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.strokeStyle = p.color;
  ctx.stroke();
  ctx.fillStyle = p.color;
  ctx.font = fontString(scene.font, scene.weight, r * 1.15);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.label, cx, cy + r * 0.05);
}

export function drawScene(ctx, scene, scale) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, scene.page.w, scene.page.h);
  if (scene.design) {
    // A back side that must come out the right way up behind its front (see miniatures).
    if (scene.turn) {
      ctx.translate(scene.page.w, scene.page.h);
      ctx.rotate(Math.PI);
    }
    drawDesign(ctx, scene.design);
    ctx.restore();
    return;
  }
  if (scene.mirror) {
    // Mirror writing: the whole card is flipped, as seen in a mirror.
    ctx.translate(scene.page.w, 0);
    ctx.scale(-1, 1);
  }
  if (scene.frame) drawFrame(ctx, scene.frame);
  for (const item of scene.decor) drawDecorItem(ctx, item);
  for (const item of scene.inlineIcons || []) drawDecorItem(ctx, item);
  for (const p of scene.photos || []) drawPhoto(ctx, p, scene);
  if (scene.rules && scene.rules.length) {
    ctx.save();
    ctx.strokeStyle = '#9a9a9a';
    ctx.lineCap = 'round';
    for (const r of scene.rules) {
      ctx.lineWidth = Math.max(1.5, r.size * 0.012);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y);
      ctx.lineTo(r.x2, r.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  let size = -1;
  for (const r of scene.runs) {
    if (r.size !== size) {
      size = r.size;
      ctx.font = fontString(scene.font, scene.weight, size);
      ctx.lineWidth = Math.max(2, size * 0.045);
    }
    let x = r.x;
    let y = r.y;
    if (r.rot) {
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y);
      ctx.rotate(r.rot);
      x = -r.w / 2;
      y = 0;
    }
    if (scene.outline) {
      ctx.strokeStyle = r.border || r.color;
      ctx.strokeText(r.text, x, y);
    } else {
      ctx.fillStyle = r.color;
      ctx.fillText(r.text, x, y);
      if (r.border) {
        const width = ctx.lineWidth;
        ctx.lineWidth = Math.max(1.5, size * 0.024);
        ctx.strokeStyle = r.border;
        ctx.strokeText(r.text, x, y);
        ctx.lineWidth = width;
      }
    }
    if (r.rot) ctx.restore();
  }
  ctx.restore();
}
