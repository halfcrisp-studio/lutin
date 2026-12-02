// Templates with their own design (toolbox > Modèles): a real document (a doctor's
// prescription, a cinema ticket…), not the centered text of the elves' notes. Each design
// is laid out on a reference sheet (1000 units wide) scaled to the format chosen and
// centered in it, so the preview, the print and the picture agree. The theme gives the
// accent colours and the little elf drawing; the fonts and the layout belong to the design.
import { effectiveWeight, fontString, getFont, isLoaded, loadFont } from './fonts.js';
import { drawIcon, getDecorSet } from './decor.js';
import { mulberry32 } from './color.js';
import { locale, t } from './i18n.js';
import { formValue } from './forms.js';
import { keepNumbersTogether } from './invitation.js';

/** The fonts of the designs (loaded with the app, so the print matches the preview). */
export const DESIGN_FONTS = ['playfair', 'andika', 'patrick', 'dancing', 'elite', 'bungee'];

/** True when every font of the designs is there; otherwise starts loading them. */
export function designFontsReady() {
  const missing = DESIGN_FONTS.map(getFont).filter((f) => !isLoaded(f));
  missing.forEach(loadFont);
  return missing.length === 0;
}

const PEN = '#1f3a8a'; // a ballpoint pen: what the doctor writes by hand
const DARK = '#24262b';
const GRAY = '#666b75';
const WHITE = '#ffffff';

const mctx = document.createElement('canvas').getContext('2d');
function measure(text, fontId, size, weight = null, spacing = 0) {
  const f = getFont(fontId);
  mctx.font = fontString(f, effectiveWeight(f, weight), size);
  return mctx.measureText(text).width + spacing * Math.max(0, [...text].length - 1);
}

/** A reference sheet of refW x refH units, scaled and centered in the page; collects drawing items in sheet pixels. */
function sheet(page, refW, refH) {
  const k = Math.min(page.w / refW, page.h / refH);
  const ox = (page.w - refW * k) / 2;
  const oy = (page.h - refH * k) / 2;
  const X = (x) => ox + x * k;
  const Y = (y) => oy + y * k;
  const items = [];
  const s = {
    items,
    /** Width of a text in units. */
    width: (text, size, font, weight = null, spacing = 0) => measure(text, font, size * k, weight, spacing * k) / k,
    /** A line of text; with maxW it shrinks to fit. Returns the size used (units). */
    text(text, x, y, size, font, o = {}) {
      if (!text) return size;
      let sz = size;
      if (o.maxW) {
        const w = s.width(text, sz, font, o.weight, o.spacing || 0);
        if (w > o.maxW) sz *= o.maxW / w;
      }
      items.push({ t: 'text', text, x: X(x), y: Y(y), size: sz * k, font, weight: o.weight ?? null, color: o.color || DARK, align: o.align || 'left', rot: o.rot || 0, alpha: o.alpha ?? 1, spacing: (o.spacing || 0) * k, baseline: o.baseline || 'alphabetic' });
      return sz;
    },
    /** A text broken into lines no wider than maxW (units). */
    wrap(text, size, font, maxW, weight = null) {
      const lines = [];
      for (const para of String(text).split('\n')) {
        let line = '';
        for (const word of para.split(/\s+/).filter(Boolean)) {
          const next = line ? `${line} ${word}` : word;
          if (line && s.width(next, size, font, weight) > maxW) {
            lines.push(line);
            line = word;
          } else line = next;
        }
        if (line) lines.push(line);
      }
      return lines;
    },
    line(x1, y1, x2, y2, w, color, o = {}) {
      items.push({ t: 'line', x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2), w: w * k, color, dash: o.dash ? o.dash.map((d) => d * k) : null, alpha: o.alpha ?? 1 });
    },
    rect(x, y, w, h, o = {}) {
      items.push({ t: 'rect', x: X(x), y: Y(y), w: w * k, h: h * k, r: (o.r || 0) * k, fill: o.fill || null, stroke: o.stroke || null, lw: (o.w || 2) * k, alpha: o.alpha ?? 1 });
    },
    circle(x, y, r, o = {}) {
      items.push({ t: 'circle', x: X(x), y: Y(y), r: r * k, fill: o.fill || null, stroke: o.stroke || null, lw: (o.w || 2) * k, alpha: o.alpha ?? 1 });
    },
    icon(icon, x, y, size, color, o = {}) {
      items.push({ t: 'icon', icon, x: X(x), y: Y(y), size: size * k, color, stroke: o.stroke || 2, rot: o.rot || 0, alpha: o.alpha ?? 1 });
    },
    /** Text around a circle (the ring of a stamp), starting at the top. */
    ring(text, x, y, r, size, font, color, o = {}) {
      items.push({ t: 'ring', text, x: X(x), y: Y(y), r: r * k, size: size * k, font, color, rot: o.rot || 0, alpha: o.alpha ?? 1 });
    },
    /** A barcode made from a seed (the ticket number): always the same bars for the same number. */
    bars(x, y, w, h, seed, color) {
      const rng = mulberry32(seed * 2654435761 + 7);
      let cx = 0;
      const list = [];
      while (cx < w) {
        const bw = 2 + Math.floor(rng() * 3) * 2;
        if (cx + bw > w) break;
        list.push([cx, bw]);
        cx += bw + 2 + Math.floor(rng() * 3) * 2;
      }
      for (const [bx, bw] of list) items.push({ t: 'rect', x: X(x + bx), y: Y(y), w: bw * k, h: h * k, r: 0, fill: color, stroke: null, lw: 0, alpha: 1 });
    },
    /** A ticket: a rounded card with a half-circle notch at the top and bottom of the tear line. */
    ticket(x, y, w, h, r, tear, notch, color, lw) {
      items.push({ t: 'ticket', x: X(x), y: Y(y), w: w * k, h: h * k, r: r * k, tear: X(tear), notch: notch * k, color, lw: lw * k });
    },
  };
  return s;
}

// ---------- The designs ----------

/** "Name : detail" (or "Name: detail") -> [name, detail]. */
const split = (line) => {
  const m = String(line).match(/^(.+?)\s*:\s+(.+)$/u);
  return m ? [m[1], m[2]] : [line, ''];
};

function prescription(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const L = 80;
  const R = 920;

  // A faint elf drawing behind the page, like the watermark of a real prescription pad.
  s.icon(elf, 500, 830, 520, accent, { alpha: 0.07, stroke: 1.2 });

  // Letterhead: the doctor, the specialty, the address; the emblem on the right.
  s.text(v('doctor'), L, 130, 56, 'playfair', { weight: 700, color: accent, maxW: 640 });
  s.text(v('specialty'), L, 182, 27, 'andika', { color: GRAY, maxW: 640 });
  let y = 222;
  for (const line of v('address').split('\n').filter(Boolean).slice(0, 4)) {
    s.text(line, L, y, 23, 'andika', { color: GRAY, maxW: 640 });
    y += 33;
  }
  s.circle(858, 148, 74, { stroke: accent, w: 5 });
  s.circle(858, 148, 62, { stroke: accent, w: 2 });
  s.icon('stethoscope', 858, 148, 72, accent, { stroke: 2 });
  s.icon('sparkles', 935, 78, 38, accent2, { stroke: 2 });
  const y0 = Math.max(300, y + 30);
  s.text(v('date'), R, y0, 28, 'andika', { align: 'right', maxW: 420 });
  s.line(L, y0 + 30, R, y0 + 30, 3, accent);
  s.line(L, y0 + 39, R, y0 + 39, 1.2, accent, { alpha: 0.6 });

  // The patient, written by hand.
  const field = (label, value, yy, size) => {
    const lw = s.width(label, 24, 'andika');
    s.text(label, L, yy, 24, 'andika', { color: GRAY });
    s.text(value, L + lw + 16, yy, size, 'patrick', { color: PEN, maxW: R - L - lw - 16 });
  };
  const y1 = y0 + 108;
  field(t('design.rx.patient'), v('patient'), y1, 44);
  field(t('design.rx.age'), v('age'), y1 + 58, 36);
  s.text(t('design.rx.title'), 500, y1 + 160, 40, 'playfair', { weight: 700, color: accent, align: 'center', spacing: 9 });
  s.line(440, y1 + 180, 560, y1 + 180, 2.5, accent2);

  // The treatment, line by line: the remedy, and how to take it underneath. It gets smaller to fit.
  const top = y1 + 245;
  const bottom = 1110;
  const lines = v('treatment').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 8);
  let overflow = false;
  for (const f of [1, 0.9, 0.8, 0.72, 0.65]) {
    const nameSize = 42 * f;
    const doseSize = 32 * f;
    const plan = [];
    let yy = top;
    lines.forEach((line, i) => {
      const [name, dose] = split(line);
      const nameLines = s.wrap(name, nameSize, 'patrick', 760);
      const doseLines = dose ? s.wrap(dose, doseSize, 'patrick', 730) : [];
      plan.push({ i, nameLines, doseLines, y: yy });
      yy += nameLines.length * nameSize * 1.05 + doseLines.length * doseSize * 1.1 + 26 * f;
    });
    const renewal = v('renewal');
    const end = yy + (renewal ? 50 * f : 0);
    if (end <= bottom || f === 0.65) {
      overflow = end > bottom;
      for (const p of plan) {
        let ly = p.y + nameSize;
        s.text(`${p.i + 1}.`, L + 10, ly, nameSize, 'patrick', { color: PEN });
        for (const nl of p.nameLines) {
          s.text(nl, L + 60, ly, nameSize, 'patrick', { color: PEN });
          ly += nameSize * 1.05;
        }
        for (const dl of p.doseLines) {
          s.text(dl, L + 90, ly - nameSize * 0.05 + doseSize * 0.15, doseSize, 'patrick', { color: PEN, alpha: 0.85 });
          ly += doseSize * 1.1;
        }
      }
      if (renewal) {
        const lw = s.width(t('design.rx.renewal'), 23, 'andika');
        s.text(t('design.rx.renewal'), L, yy + 30 * f, 23, 'andika', { color: GRAY });
        s.text(renewal, L + lw + 14, yy + 30 * f, 34 * f, 'patrick', { color: PEN, maxW: R - L - lw - 14 });
      }
      break;
    }
  }

  // Signature and stamp, bottom right; the footer under a thin line.
  s.text(t('design.rx.sign'), R, 1132, 21, 'andika', { align: 'right', color: GRAY });
  const stamp = v('stamp').toLocaleUpperCase(locale);
  s.circle(615, 1232, 96, { stroke: accent2, w: 5, alpha: 0.8 });
  s.circle(615, 1232, 64, { stroke: accent2, w: 2, alpha: 0.8 });
  s.ring(`${stamp} ✦ `, 615, 1232, 78, 19, 'andika', accent2, { rot: -0.2, alpha: 0.85 });
  s.icon(elf, 615, 1232, 64, accent2, { stroke: 2, alpha: 0.85, rot: -0.2 });
  const name = v('doctor').replace(/^\s*(Dr\.?|Docteur|Doctor)\s+/iu, '');
  s.text(name, 790, 1262, 62, 'dancing', { weight: 700, color: PEN, rot: -0.1, maxW: 260, align: 'center' });
  s.line(L, 1322, R, 1322, 1.5, accent, { alpha: 0.6 });
  s.wrap(v('footer'), 19, 'andika', 840).slice(0, 2).forEach((line, i) => s.text(line, 500, 1356 + i * 26, 19, 'andika', { color: GRAY, align: 'center' }));
  return { items: s.items, overflow };
}

/** The seat on the n-th ticket: a number goes up (12, 13…), a letter stays. */
export function ticketSeat(seat, n) {
  const m = String(seat).match(/^(\D*)(\d+)(\D*)$/u);
  return m ? `${m[1]}${Number(m[2]) + n}${m[3]}` : String(seat);
}
/** The number of the n-th ticket, with its zeros ("000247", "000248"…). */
export function ticketNumber(number, n) {
  const digits = String(number).replace(/\D/g, '');
  if (!digits) return String(number);
  return String(Number(digits) + n).padStart(digits.length, '0');
}

function ticket(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const n = Math.max(0, state.card || 0);
  const tear = 735;
  s.ticket(10, 10, 980, 555, 34, tear, 26, accent, 5);
  s.line(tear, 44, tear, 531, 3, accent, { dash: [10, 9], alpha: 0.7 });

  // The main part: the band with the cinema, the film, the boxes of the show, the price and the number.
  s.rect(32, 32, 682, 88, { r: 18, fill: accent });
  s.text(v('cinema').toLocaleUpperCase(locale), 58, 92, 44, 'bungee', { color: WHITE, maxW: 540 });
  s.icon(elf, 672, 76, 54, WHITE, { stroke: 2.2 });
  s.text(t('design.ticket.film'), 50, 162, 19, 'andika', { color: GRAY, spacing: 3 });
  const film = v('film');
  const filmLines = s.wrap(film, 60, state.fontId, 650).slice(0, 2);
  if (filmLines.length === 1) s.text(filmLines[0], 50, 238, 64, state.fontId, { maxW: 650, color: DARK });
  else filmLines.forEach((line, i) => s.text(line, 50, 215 + i * 62, 54, state.fontId, { maxW: 650, color: DARK }));

  const cells = [
    ['design.ticket.date', v('date')],
    ['design.ticket.time', v('time')],
    ['design.ticket.room', v('room')],
    ['design.ticket.row', v('row')],
    ['design.ticket.seat', ticketSeat(v('seat'), n)],
  ];
  const cw = 675 / cells.length;
  s.line(40, 330, 715, 330, 2, accent, { alpha: 0.5 });
  s.line(40, 448, 715, 448, 2, accent, { alpha: 0.5 });
  cells.forEach(([label, value], i) => {
    const cx = 40 + cw * i + cw / 2;
    if (i) s.line(40 + cw * i, 345, 40 + cw * i, 433, 1.5, accent, { alpha: 0.4 });
    s.text(t(label), cx, 370, 17, 'andika', { color: GRAY, align: 'center', spacing: 2 });
    s.text(value, cx, 425, 38, 'bungee', { color: i === 4 ? accent : DARK, align: 'center', maxW: cw - 16 });
  });
  s.text(t('design.ticket.priceLine', { price: v('price') }), 50, 492, 26, 'elite', { color: DARK, maxW: 400 });
  const number = ticketNumber(v('number'), n);
  s.text(`${t('design.ticket.number')} ${number}`, 712, 492, 24, 'elite', { color: DARK, align: 'right' });
  s.wrap(v('validity'), 16, 'andika', 660).slice(0, 2).forEach((line, i) => s.text(line, 50, 524 + i * 21, 16, 'andika', { color: GRAY }));

  // The stub: "admit one" along the edge, the show again, and the barcode of the number.
  s.text(t('design.ticket.stub'), 778, 287, 30, 'bungee', { color: accent, align: 'center', rot: -Math.PI / 2, baseline: 'middle', maxW: 470 });
  const stub = [
    ['design.ticket.date', `${v('date')}`],
    ['design.ticket.time', v('time')],
    ['design.ticket.room', v('room')],
    ['design.ticket.seat', `${v('row')} · ${ticketSeat(v('seat'), n)}`],
  ];
  stub.forEach(([label, value], i) => {
    s.text(t(label), 885, 78 + i * 86, 15, 'andika', { color: GRAY, align: 'center', spacing: 2 });
    s.text(value, 885, 112 + i * 86, 28, 'bungee', { color: i === 3 ? accent : DARK, align: 'center', maxW: 160 });
  });
  s.bars(805, 440, 160, 66, Number(number.replace(/\D/g, '')) || 1, DARK);
  s.text(number, 885, 536, 17, 'elite', { color: DARK, align: 'center' });
  s.icon('sparkles', 952, 40, 26, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

const DESIGNS = { prescription, ticket };

/** The drawing items of a template with its own design (state.formId), in sheet pixels. */
export function buildDesign(state, page, ink, kind) {
  const v = (key) => keepNumbersTogether(String(formValue(state, state.formId, key) ?? '').trim());
  return DESIGNS[kind](state, page, ink, v);
}

// ---------- Drawing ----------

function drawText(ctx, it) {
  const f = getFont(it.font);
  ctx.font = fontString(f, effectiveWeight(f, it.weight), it.size);
  ctx.fillStyle = it.color;
  ctx.textBaseline = it.baseline;
  ctx.translate(it.x, it.y);
  if (it.rot) ctx.rotate(it.rot);
  if (!it.spacing) {
    ctx.textAlign = it.align;
    ctx.fillText(it.text, 0, 0);
    return;
  }
  // Spaced capitals: letter by letter.
  const chars = [...it.text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + it.spacing * (chars.length - 1);
  let x = it.align === 'center' ? -total / 2 : it.align === 'right' ? -total : 0;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, x, 0);
    x += widths[i] + it.spacing;
  });
}

function drawRing(ctx, it) {
  const f = getFont(it.font);
  ctx.font = fontString(f, effectiveWeight(f, null), it.size);
  ctx.fillStyle = it.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(it.x, it.y);
  ctx.rotate(it.rot);
  const chars = [...it.text];
  const step = (Math.PI * 2) / chars.length;
  chars.forEach((c, i) => {
    ctx.save();
    ctx.rotate(i * step);
    ctx.fillText(c, 0, -it.r);
    ctx.restore();
  });
}

function ticketPath(ctx, it) {
  const { x, y, w, h, r, tear, notch } = it;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(tear - notch, y);
  ctx.arc(tear, y, notch, Math.PI, 0, true);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(tear + notch, y + h);
  ctx.arc(tear, y + h, notch, 0, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function drawDesign(ctx, items) {
  for (const it of items) {
    ctx.save();
    ctx.globalAlpha = it.alpha ?? 1;
    if (it.t === 'text') drawText(ctx, it);
    else if (it.t === 'ring') drawRing(ctx, it);
    else if (it.t === 'icon') drawIcon(ctx, { icon: it.icon, x: it.x, y: it.y, size: it.size, rot: it.rot, color: it.color, stroke: it.stroke });
    else if (it.t === 'line') {
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.w;
      ctx.lineCap = 'round';
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(it.x1, it.y1);
      ctx.lineTo(it.x2, it.y2);
      ctx.stroke();
    } else if (it.t === 'rect' || it.t === 'circle') {
      ctx.beginPath();
      if (it.t === 'circle') ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      else if (it.r) ctx.roundRect ? ctx.roundRect(it.x, it.y, it.w, it.h, it.r) : ctx.rect(it.x, it.y, it.w, it.h);
      else ctx.rect(it.x, it.y, it.w, it.h);
      if (it.fill) {
        ctx.fillStyle = it.fill;
        ctx.fill();
      }
      if (it.stroke) {
        ctx.strokeStyle = it.stroke;
        ctx.lineWidth = it.lw;
        ctx.stroke();
      }
    } else if (it.t === 'ticket') {
      ticketPath(ctx, it);
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }
}
