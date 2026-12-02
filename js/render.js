// Scene building (state -> positioned text, frame, decor) and drawing.
// The scene is computed once in sheet units (300 dpi) and drawn at any scale,
// so the preview, the print sheet and the PNG are the same picture.
import { REF_SIZE, layoutText, messageBlocks } from './layout.js';
import { invitationBlocks } from './invitation.js';
import { formBlocks, formMirror } from './forms.js';
import { effectiveWeight, familyOf, fontString, getFont, isLoaded, supportsOutline } from './fonts.js';
import { resolveInk } from './palettes.js';
import { colorSequence, ensureContrast, mulberry32 } from './color.js';
import { signatureUnits } from './signature.js';
import { buildDecor, buildFrame, drawArt, drawDecorItem, drawFrame, getDecorSet } from './decor.js';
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
    blocks = invitationBlocks(state.invitation || {}, (v) => prepare(v.normalize('NFC')), state.occasion);
  } else if (state.mode === 'form') {
    blocks = formBlocks(state, { prepare: (v) => prepare(v.normalize('NFC')), signature: signature(), align: state.align });
  } else {
    const text = prepare((state.text || '').normalize('NFC'));
    const paragraphs = trimEmpty(text.replace(/\r\n?/g, '\n').split('\n').map((p) => p.trim()));
    blocks = messageBlocks({ paragraphs, signature: signature(), align: state.align, photo: state.notePhoto ? NOTE_PHOTO : null });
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
  // album (by its key), a big drawing to colour in, or the grid of the 24 nights.
  const elfPhoto = getPhoto();
  const photos = runs.photos.map((r) => ({
    ...r,
    image: r.art || r.grid ? null : r.key ? albumImage(r.key) : elfPhoto,
    grid: r.grid ? { ...r.grid, items: r.grid.items.map((it) => ({ ...it, image: albumImage(it.key) })) } : null,
    color: ink.lines[0],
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
      const { ratio, h, key, art, grid } = line.photo;
      let w = h * ratio;
      let ph = h;
      if (w > line.width * 0.92) {
        w = line.width * 0.92;
        ph = w / ratio;
      }
      photos.push({ x: line.x + (line.width - w) / 2, y: line.top + (h - ph) / 2, w, h: ph, key, art, grid });
      continue;
    }
    const s = line.size;
    const k = s / REF_SIZE;
    for (const tok of line.tokens) {
      if (tok.icon) {
        // Small line icon in front of a detail (date, time, place…), centered on the letters.
        const color = o.iconColors[icons.length % o.iconColors.length];
        icons.push({ type: 'icon', icon: tok.icon, x: tok.x + tok.width * 0.42, y: line.baseline - s * 0.33, size: s * 0.95, rot: 0, color, stroke: 2 });
        continue;
      }
      const wordColor = perLetter ? null : (lastColor = nextColor());
      if (!perLetter && !jitterLetters) {
        const rot = o.handmade ? (rng() - 0.5) * 2 * 0.035 : 0;
        const dy = o.handmade ? (rng() - 0.5) * 2 * 0.03 * s : 0;
        runs.push({ text: tok.text, x: tok.x, y: line.baseline + dy, w: tok.width, size: s, color: wordColor, rot });
        continue;
      }
      let prefix = '';
      for (const g of graphemes(tok.text)) {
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
        runs.push({ text: g, x: tok.x + x0, y: line.baseline + dy, w: x1 - x0, size: s, color, rot });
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

/** The photos of the 24 nights as a grid of cells: the picture, or an empty frame with the number of the night. */
function drawGrid(ctx, p, scene) {
  const { cols, rows, cell: ratio = 1, items } = p.grid;
  const gap = Math.min(p.w / (cols * ratio), p.h / rows) * 0.07;
  const ch = Math.min((p.h - gap * (rows - 1)) / rows, (p.w - gap * (cols - 1)) / (cols * ratio));
  const cw = ch * ratio;
  const x0 = p.x + (p.w - (cw * cols + gap * (cols - 1))) / 2;
  const y0 = p.y + (p.h - (ch * rows + gap * (rows - 1))) / 2;
  items.forEach((it, i) => {
    const rect = { x: x0 + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, image: it.image, color: p.color, label: String(it.night) };
    drawPhoto(ctx, rect, scene);
  });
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
