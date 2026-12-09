// Templates with their own design (toolbox > Modèles): a real document (a doctor's
// prescription, a cinema ticket…), not the centered text of the elves' notes. Each design
// is laid out on a reference sheet (1000 units wide) scaled to the format chosen and
// centered in it, so the preview, the print and the picture agree. The theme gives the
// accent colours and the little elf drawing; the fonts and the layout belong to the design.
import { effectiveWeight, fontString, getFont, isLoaded, loadFont } from './fonts.js';
import { drawIcon, getDecorSet } from './decor.js';
import { hexToRgb, mulberry32, relativeLuminance, rgbToHex } from './color.js';
import { MM } from './formats.js';
import { locale, t } from './i18n.js';
import { formValue, labelNames } from './forms.js';
import { keepNumbersTogether } from './invitation.js';
import { getPhoto } from './photos.js';
import { formatNames } from './signature.js';
import { planIdea, plannedCount, shoppingList } from './plan.js';
import { dayDate, nightNumber, seasonDays, seasonOf, tonightDay } from './season.js';
import { albumImage, albumKey, albumNights } from './album.js';
import { allIdeas } from './toolbox.js';

/** The fonts of the designs (loaded with the app, so the print matches the preview). */
export const DESIGN_FONTS = ['playfair', 'andika', 'patrick', 'dancing', 'elite', 'bungee', 'cinzel', 'rye'];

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
/** A colour lightened toward white (`share` of the colour kept, 0 to 1): light backgrounds that spare the ink. */
const tint = (hex, share) => rgbToHex(hexToRgb(hex).map((c) => 255 - (255 - c) * share));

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
      for (const raw of String(text).split('\n')) {
        // French spaced punctuation stays with its word ("pas !" never leaves "!" alone on a line).
        const para = raw.replace(/ ([!?:;»…])/gu, ' $1').replace(/« /gu, '« ');
        let line = '';
        for (const word of para.split(/[ \t]+/).filter(Boolean)) {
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
      items.push({ t: 'rect', x: X(x), y: Y(y), w: w * k, h: h * k, r: (o.r || 0) * k, fill: o.fill || null, stroke: o.stroke || null, lw: (o.w || 2) * k, alpha: o.alpha ?? 1, dash: o.dash ? o.dash.map((d) => d * k) : null });
    },
    /** A wavy line (postmark, string): `periods` waves over the width. */
    wave(x, y, w, amp, lw, color, periods = 3) {
      const points = [];
      for (let i = 0; i <= 48; i++) points.push([X(x + (w * i) / 48), Y(y + amp * Math.sin((Math.PI * 2 * periods * i) / 48))]);
      items.push({ t: 'poly', points, w: lw * k, color });
    },
    /** An open line through the points (units): a crack, a stink line. */
    poly(points, lw, color, o = {}) {
      items.push({ t: 'poly', points: points.map(([px, py]) => [X(px), Y(py)]), w: lw * k, color, alpha: o.alpha ?? 1 });
    },
    /** A closed shape through the points (units), filled and/or outlined. */
    shape(points, o = {}) {
      items.push({ t: 'shape', points: points.map(([px, py]) => [X(px), Y(py)]), fill: o.fill || null, stroke: o.stroke || null, lw: (o.w || 2) * k, alpha: o.alpha ?? 1 });
    },
    /** A pennant: a flag with a straight top and a pointed bottom, lightly tinted. */
    flag(x, y, w, h, color, lw) {
      items.push({ t: 'flag', x: X(x), y: Y(y), w: w * k, h: h * k, color, lw: lw * k });
    },
    /** A door with an arched top. */
    arch(x, y, w, h, color, lw) {
      items.push({ t: 'arch', x: X(x), y: Y(y), w: w * k, h: h * k, color, lw: lw * k });
    },
    /** An arrow-shaped sign pointing right (or left). */
    arrowSign(x, y, w, h, right, color, lw) {
      items.push({ t: 'arrowSign', x: X(x), y: Y(y), w: w * k, h: h * k, right, color, lw: lw * k });
    },
    /** A striped "caution" band. */
    stripes(x, y, w, h, color, step = 0) {
      items.push({ t: 'stripes', x: X(x), y: Y(y), w: w * k, h: h * k, color, step: step * k });
    },
    /** A gift tag: a card whose left end is cut to a point. */
    tag(x, y, w, h, point, color, lw) {
      items.push({ t: 'tag', x: X(x), y: Y(y), w: w * k, h: h * k, point: point * k, r: 24 * k, color, lw: lw * k });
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
    /** A seal with ribbons (certificates, diplomas): a serrated disc, two rings; the drawing goes on top. */
    seal(x, y, r, color) {
      items.push({ t: 'seal', x: X(x), y: Y(y), r: r * k, color });
    },
    /** The elf's photo cropped to fill a frame, or a dashed frame with a line to stick one in. */
    photo(x, y, w, h, o = {}) {
      items.push({ t: 'photo', x: X(x), y: Y(y), w: w * k, h: h * k, r: (o.r || 0) * k, color: o.color || DARK, lw: (o.w || 3) * k, label: o.label || '', font: o.font || 'andika', size: (o.size || 24) * k, key: o.key ?? undefined, flip: !!o.flip, sepia: o.sepia || null });
    },
    /** A square code (only a drawing: it is not read by phones), always the same for the same seed. */
    matrix(x, y, size, n, seed, color) {
      items.push({ t: 'matrix', x: X(x), y: Y(y), size: size * k, n, seed, color });
    },
    /** A ticked box. */
    checkbox(x, y, size, color, ink) {
      s.rect(x, y, size, size, { r: size * 0.15, stroke: color, w: size * 0.09 });
      s.line(x + size * 0.2, y + size * 0.55, x + size * 0.42, y + size * 0.78, size * 0.12, ink);
      s.line(x + size * 0.42, y + size * 0.78, x + size * 0.85, y + size * 0.22, size * 0.12, ink);
    },
    /** A flight arrow from (x1, y) to (x2, y). */
    arrow(x1, x2, y, w, color) {
      s.line(x1, y, x2, y, w, color);
      s.line(x2 - w * 4, y - w * 3, x2, y, w, color);
      s.line(x2 - w * 4, y + w * 3, x2, y, w, color);
    },
    /** A ticket: a rounded card with a half-circle notch at the top and bottom of the tear line. */
    ticket(x, y, w, h, r, tear, notch, color, lw) {
      items.push({ t: 'ticket', x: X(x), y: Y(y), w: w * k, h: h * k, r: r * k, tear: X(tear), notch: notch * k, color, lw: lw * k });
    },
  };
  return s;
}

// ---------- The designs ----------

// The theme's little sparkle: mini ducks for the duck invasion, sparkles everywhere else.
const sparkOf = (state) => getDecorSet(state.decorSet).spark || 'sparkles';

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
  s.icon(sparkOf(state), 935, 78, 38, accent2, { stroke: 2 });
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
    // "Renouvelable" stands a little apart from the last remedy, like a line of its own.
    const renewal = v('renewal');
    const end = yy + (renewal ? 72 * f : 0);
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
        s.text(t('design.rx.renewal'), L, yy + 58 * f, 23, 'andika', { color: GRAY });
        s.text(renewal, L + lw + 14, yy + 58 * f, 34 * f, 'patrick', { color: PEN, maxW: R - L - lw - 14 });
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

/** A fine slip from the elf police: the band of the authority, the title and the number, the offender, place, date and time filled in by hand, the offence ticked among other boxes, the fine in a frame, the agent's signature and a stamp. */
function fineNotice(state, page, ink, v) {
  const s = sheet(page, 700, 990);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const n = Math.max(0, state.card || 0);
  const L = 46;
  const R = 654;
  const list = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

  // The slip: a frame, the band of the authority with its siren, the title and the number over a double rule.
  s.rect(16, 16, 668, 958, { r: 14, stroke: accent, w: 3 });
  s.rect(36, 36, 628, 96, { r: 10, fill: accent });
  s.text(v('authority').toLocaleUpperCase(locale), 58, 98, 36, 'bungee', { color: WHITE, maxW: 480 });
  s.icon('siren', 608, 84, 60, WHITE, { stroke: 2.2 });
  s.text(v('title').toLocaleUpperCase(locale), 350, 186, 40, 'bungee', { color: DARK, align: 'center', maxW: 600 });
  s.text(`${t('design.ticket.number')} ${ticketNumber(v('number'), n)}`, 350, 222, 24, 'elite', { color: accent, align: 'center' });
  s.line(L, 242, R, 242, 2.5, accent);
  s.line(L, 249, R, 249, 1, accent, { alpha: 0.6 });

  // Who, where and when: a printed label, the answer written by hand on a dotted rule.
  const filled = (label, value, x, y, end) => {
    const lw = s.width(label, 18, 'andika');
    s.text(label, x, y, 18, 'andika', { color: GRAY });
    s.line(x + lw + 8, y + 8, end, y + 8, 1.5, GRAY, { dash: [2, 7], alpha: 0.7 });
    s.text(value, x + lw + 14, y, 32, 'patrick', { color: PEN, maxW: end - x - lw - 18 });
  };
  filled(t('design.fine.offender'), v('offender'), L + 4, 298, R);
  filled(t('design.fine.place'), v('place'), L + 4, 350, R);
  filled(t('design.fine.date'), v('date'), L + 4, 402, 340);
  filled(t('design.fine.time'), v('time'), 366, 402, R);

  // The offences: the ones noted, ticked, then the other boxes of the pad, left empty; six lines at most.
  s.text(t('design.fine.offences'), L + 4, 454, 20, 'bungee', { color: accent, maxW: R - L - 8 });
  const boxes = [...list(v('reason')).map((text) => [text, true]), ...list(v('others')).map((text) => [text, false])].slice(0, 6);
  const step = Math.min(62, 296 / Math.max(1, boxes.length));
  const B = 28;
  boxes.forEach(([text, ticked], i) => {
    const y = 474 + i * step;
    if (ticked) s.checkbox(L + 4, y, B, DARK, PEN);
    else s.rect(L + 4, y, B, B, { r: B * 0.15, stroke: DARK, w: B * 0.09 });
    s.text(text, L + 46, y + 23, 25, 'andika', { color: DARK, alpha: ticked ? 1 : 0.7, maxW: R - L - 50 });
  });

  // The fine in its frame (on two lines when it is long); beside it the stamp, slightly turned.
  s.rect(L, 782, 400, 96, { r: 10, stroke: accent, w: 3 });
  s.text(t('design.fine.toPay'), L + 16, 807, 15, 'andika', { color: GRAY, spacing: 2 });
  const fine = v('fine');
  if (s.width(fine, 40, 'bungee') <= 368) s.text(fine, L + 200, 860, 40, 'bungee', { color: accent, align: 'center' });
  else s.wrap(fine, 27, 'bungee', 368).slice(0, 2).forEach((line, i, all) => s.text(line, L + 200, (all.length === 1 ? 856 : 842) + i * 30, 27, 'bungee', { color: accent, align: 'center', maxW: 368 }));
  const ring = `${v('authority').toLocaleUpperCase(locale)} ✦ `;
  s.circle(566, 838, 70, { stroke: accent2, w: 4, alpha: 0.8 });
  s.circle(566, 838, 46, { stroke: accent2, w: 1.6, alpha: 0.8 });
  s.ring(ring, 566, 838, 58, Math.min(14, (2 * Math.PI * 58) / [...ring].length / 0.68), 'andika', accent2, { rot: -0.2, alpha: 0.85 });
  s.icon(elf, 566, 838, 46, accent2, { stroke: 2, alpha: 0.85, rot: -0.2 });

  // The agent signs under the fine; the small print at the very bottom.
  const agent = t('design.fine.agent');
  const aw = s.width(agent, 18, 'andika');
  s.text(agent, L + 4, 912, 18, 'andika', { color: GRAY });
  s.line(L + aw + 12, 920, 446, 920, 1.5, GRAY, { dash: [2, 7], alpha: 0.7 });
  s.text(v('agent'), L + aw + 20, 916, 30, 'dancing', { weight: 700, color: PEN, maxW: 446 - L - aw - 24 });
  s.wrap(v('note'), 15, 'andika', 600).slice(0, 2).forEach((line, i) => s.text(line, 350, 942 + i * 18, 15, 'andika', { color: GRAY, align: 'center' }));
  return { items: s.items, overflow: false };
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
  s.icon(sparkOf(state), 952, 40, 26, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A train ticket: the railway band with its locomotive, the route from one station to the other, date, time, platform, car and seat, the class and the fare, a stub with three circles to punch. */
function trainTicket(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const n = Math.max(0, state.card || 0);
  const tear = 735;
  s.ticket(10, 10, 980, 555, 34, tear, 26, accent, 5);
  s.line(tear, 44, tear, 531, 3, accent, { dash: [10, 9], alpha: 0.7 });

  // The main part: the band with the railway and its locomotive, the route, the boxes of the trip, the class, the fare and the number.
  s.rect(32, 32, 682, 88, { r: 18, fill: accent });
  s.text(v('company').toLocaleUpperCase(locale), 58, 92, 44, 'bungee', { color: WHITE, maxW: 540 });
  s.icon('steam-locomotive', 668, 76, 58, WHITE, { stroke: 2.2 });
  // The route: each station centred in its half, the arrow between them.
  const stations = [
    ['design.train.from', v('from'), 191],
    ['design.train.to', v('to'), 574],
  ];
  for (const [label, name, cx] of stations) {
    s.text(t(label), cx, 165, 19, 'andika', { color: GRAY, align: 'center', spacing: 3 });
    s.text(name, cx, 250, 58, state.fontId, { color: DARK, align: 'center', maxW: 285 });
  }
  s.arrow(352, 414, 230, 5, accent);

  const seat = ticketSeat(v('seat'), n);
  const cells = [
    ['design.train.date', v('date')],
    ['design.train.time', v('time')],
    ['design.train.platform', v('platform')],
    ['design.train.coach', v('coach')],
    ['design.train.seat', seat],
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
  // The class, then the fare on the same line, and the number at the right end.
  const classLine = v('travelClass') ? t('design.train.classLine', { travelClass: v('travelClass') }) : '';
  const classW = classLine ? Math.min(210, s.width(classLine, 26, 'elite')) : 0;
  if (classLine) s.text(classLine, 50, 492, 26, 'elite', { color: DARK, maxW: 210 });
  const priceX = classLine ? 50 + classW + 28 : 50;
  s.text(t('design.ticket.priceLine', { price: v('price') }), priceX, 492, 26, 'elite', { color: DARK, maxW: 545 - priceX });
  const number = ticketNumber(v('number'), n);
  s.text(`${t('design.ticket.number')} ${number}`, 712, 492, 24, 'elite', { color: DARK, align: 'right' });
  s.wrap(v('note'), 16, 'andika', 660).slice(0, 2).forEach((line, i) => s.text(line, 50, 524 + i * 21, 16, 'andika', { color: GRAY }));

  // The stub: the conductor's word along the edge, the trip again, three circles to punch and the number.
  s.text(t('design.train.stub'), 778, 287, 30, 'bungee', { color: accent, align: 'center', rot: -Math.PI / 2, baseline: 'middle', maxW: 470 });
  const stub = [
    [t('design.train.date'), v('date')],
    [t('design.train.time'), v('time')],
    [`${t('design.train.coach')} · ${t('design.train.seat')}`, `${v('coach')} · ${seat}`],
  ];
  stub.forEach(([label, value], i) => {
    s.text(label, 885, 80 + i * 92, 15, 'andika', { color: GRAY, align: 'center', spacing: 2, maxW: 165 });
    s.text(value, 885, 115 + i * 92, 28, 'bungee', { color: i === 2 ? accent : DARK, align: 'center', maxW: 160 });
  });
  s.text(t('design.train.punch'), 885, 378, 14, 'andika', { color: GRAY, align: 'center', spacing: 2, maxW: 165 });
  // A rounded square whose corners are half its side: a dashed circle.
  for (const cx of [829, 885, 941]) s.rect(cx - 24, 414, 48, 48, { r: 24, stroke: GRAY, w: 2, dash: [6, 6] });
  s.text(number, 885, 530, 17, 'elite', { color: DARK, align: 'center' });
  s.icon(sparkOf(state), 952, 40, 26, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A show ticket (concert, circus, race), long like a concert ticket: the stub on the left with zone, row and seat, two rows of marquee bulbs, the venue between two stars, the show in big letters, the facts in a row, a medallion with the theme's drawing. */
function showTicket(state, page, ink, v) {
  const s = sheet(page, 1000, 460);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const n = Math.max(0, state.card || 0);
  const tear = 200;
  const seat = ticketSeat(v('seat'), n);
  const number = ticketNumber(v('number'), n);
  s.ticket(10, 10, 980, 440, 30, tear, 24, accent, 5);
  s.line(tear, 42, tear, 418, 3, accent, { dash: [10, 9], alpha: 0.7 });

  // The stub: the word along the edge, then zone, row and seat one above the other, the barcode of the number.
  s.text(t('design.show.stub'), 48, 230, 26, 'bungee', { color: accent, align: 'center', rot: -Math.PI / 2, baseline: 'middle', maxW: 360 });
  const stub = [
    ['design.show.zone', v('zone')],
    ['design.show.row', v('row')],
    ['design.show.seat', seat],
  ];
  stub.forEach(([label, value], i) => {
    s.text(t(label), 130, 76 + i * 76, 14, 'andika', { color: GRAY, align: 'center', spacing: 2 });
    s.text(value, 130, 108 + i * 76, 26, 'bungee', { color: i === 2 ? accent : DARK, align: 'center', maxW: 108 });
  });
  s.bars(82, 296, 96, 60, Number(number.replace(/\D/g, '')) || 1, DARK);
  s.text(number, 130, 386, 15, 'elite', { color: DARK, align: 'center', maxW: 108 });

  // The main part, between two rows of marquee bulbs.
  for (let i = 0; i < 28; i++) {
    s.circle(236 + i * 27, 40, 5, { fill: i % 2 ? accent : accent2 });
    s.circle(236 + i * 27, 420, 5, { fill: i % 2 ? accent2 : accent });
  }
  // The venue between two stars, the show in big letters (on two even lines when it is long), its tagline.
  const x0 = 236;
  const W = 560;
  const cx = x0 + W / 2;
  const venue = v('venue').toLocaleUpperCase(locale);
  if (venue) {
    const size = s.text(venue, cx, 92, 20, 'andika', { color: accent, align: 'center', spacing: 4, maxW: 430 });
    const half = s.width(venue, size, 'andika', null, 4) / 2 + 26;
    for (const dx of [-half, half]) s.icon('star', cx + dx, 85, 20, accent2, { stroke: 2 });
  }
  // French spaced punctuation stays with its word ("Bravo !" never leaves "!" alone on a line).
  const show = v('show').trim().replace(/ ([!?:;»…])/gu, ' $1').replace(/« /gu, '« ');
  const words = show.split(/[ \t\n]+/).filter(Boolean);
  if (words.length < 2 || s.width(show, 64, state.fontId) <= (W - 12) * 1.2) {
    s.text(words.join(' '), cx, 178, 64, state.fontId, { color: DARK, align: 'center', maxW: W - 12 });
  } else {
    let lines = [show, ''];
    let widest = Infinity;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const w = Math.max(...pair.map((line) => s.width(line, 46, state.fontId)));
      if (w < widest) [lines, widest] = [pair, w];
    }
    lines.forEach((line, i) => s.text(line, cx, 150 + i * 48, 46, state.fontId, { color: DARK, align: 'center', maxW: W - 12 }));
  }
  s.text(v('tagline'), cx, 228, 20, 'andika', { color: GRAY, align: 'center', maxW: W - 12 });

  // The facts in a row, thin rules between them.
  const cells = [
    ['design.show.date', v('date')],
    ['design.show.time', v('time')],
    ['design.show.zone', v('zone')],
    ['design.show.row', v('row')],
    ['design.show.seat', seat],
  ];
  const cw = W / cells.length;
  s.line(x0, 248, x0 + W, 248, 2, accent, { alpha: 0.5 });
  s.line(x0, 332, x0 + W, 332, 2, accent, { alpha: 0.5 });
  cells.forEach(([label, value], i) => {
    const mx = x0 + cw * i + cw / 2;
    if (i) s.line(x0 + cw * i, 260, x0 + cw * i, 320, 1.5, accent, { alpha: 0.4 });
    s.text(t(label), mx, 272, 14, 'andika', { color: GRAY, align: 'center', spacing: 2 });
    s.text(value, mx, 316, 30, 'bungee', { color: i === 4 ? accent : DARK, align: 'center', maxW: cw - 14 });
  });
  // The price and the number, the fine print.
  s.text(t('design.show.priceLine', { price: v('price') }), x0 + 6, 366, 22, 'elite', { color: DARK, maxW: 370 });
  s.text(`${t('design.show.number')} ${number}`, x0 + W - 6, 366, 22, 'elite', { color: DARK, align: 'right' });
  s.wrap(v('note'), 14, 'andika', W - 12).slice(0, 2).forEach((line, i) => s.text(line, x0 + 6, 388 + i * 17, 14, 'andika', { color: GRAY }));

  // The medallion at the right end: the theme's drawing, a sparkle above and under it.
  s.circle(884, 230, 72, { fill: accent });
  s.circle(884, 230, 61, { stroke: WHITE, w: 2 });
  s.icon(elf, 884, 230, 68, WHITE, { stroke: 2.2 });
  for (const y of [116, 344]) s.icon(sparkOf(state), 884, y, 26, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A boarding pass from the North Pole: airline band, route with airport codes, passenger, flight, gate, seat, a stub with a code. */
function boarding(state, page, ink, v) {
  const s = sheet(page, 1000, 520);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const tear = 720;
  s.ticket(10, 10, 980, 500, 30, tear, 22, accent, 5);
  s.line(tear, 40, tear, 480, 3, accent, { dash: [10, 9], alpha: 0.7 });
  s.rect(30, 30, 670, 80, { r: 16, fill: accent });
  s.text(v('airline').toLocaleUpperCase(locale), 55, 84, 40, 'bungee', { color: WHITE, maxW: 540 });
  s.icon(elf, 662, 70, 46, WHITE, { stroke: 2.2 });
  s.text(t('design.board.pass'), 40, 142, 16, 'andika', { color: GRAY, spacing: 3 });

  // The route: two airport codes and an arrow.
  s.text(v('from'), 40, 232, 82, 'bungee', { color: DARK, maxW: 200 });
  s.text(v('fromCity'), 40, 264, 21, 'andika', { color: GRAY, maxW: 210 });
  s.arrow(262, 428, 200, 4, accent);
  s.icon(sparkOf(state), 345, 172, 34, accent2, { stroke: 2 });
  s.text(v('to'), 452, 232, 82, 'bungee', { color: DARK, maxW: 240 });
  s.text(v('toCity'), 452, 264, 21, 'andika', { color: GRAY, maxW: 250 });

  const cell = (label, value, x, w, y, o = {}) => {
    s.text(t(label), x, y, 15, 'andika', { color: GRAY, spacing: 2, maxW: w - 14 });
    s.text(value, x, y + 34, o.size || 28, o.font || 'bungee', { color: o.color || DARK, maxW: w - 12 });
  };
  s.line(40, 288, 700, 288, 2, accent, { alpha: 0.4 });
  cell('design.board.passenger', v('passenger'), 40, 400, 314, { font: 'elite', size: 30 });
  cell('design.board.class', v('travelClass'), 450, 250, 314, { font: 'elite', size: 24 });
  // The seat is big on the stub; the main part has the flight, the date, the boarding time and the gate.
  const row = [
    ['design.board.flight', v('flight'), 0.8],
    ['design.board.date', v('date'), 1.15],
    ['design.board.boarding', v('boarding'), 1.15],
    ['design.board.gate', v('gate'), 0.9],
  ];
  let x = 40;
  row.forEach(([label, value, share]) => {
    const w = (660 * share) / 4;
    cell(label, value, x, w, 384, { size: 26 });
    x += w;
  });
  s.wrap(v('mission'), 16, 'andika', 650).slice(0, 2).forEach((line, i) => s.text(line, 40, 460 + i * 21, 16, 'andika', { color: GRAY }));

  // The stub.
  s.text(v('airline').toLocaleUpperCase(locale), 855, 58, 15, 'andika', { color: accent, align: 'center', spacing: 2, maxW: 230 });
  const stub = [
    ['design.board.passenger', v('passenger'), 'elite', 24],
    ['design.board.flight', v('flight'), 'bungee', 26],
    ['design.board.seat', v('seat'), 'bungee', 34],
  ];
  stub.forEach(([label, value, font, size], i) => {
    s.text(t(label), 855, 100 + i * 78, 14, 'andika', { color: GRAY, align: 'center', spacing: 2 });
    s.text(value, 855, 132 + i * 78, size, font, { color: i === 2 ? accent : DARK, align: 'center', maxW: 230 });
  });
  s.matrix(800, 355, 110, 21, v('flight').length * 97 + 11, DARK);
  return { items: s.items, overflow: false };
}

/** A double frame with little stars in its corners (certificate, diploma). */
function honourFrame(s, w, h, accent, accent2) {
  s.rect(30, 30, w - 60, h - 60, { stroke: accent, w: 7 });
  s.rect(52, 52, w - 104, h - 104, { stroke: accent, w: 2 });
  s.rect(68, 68, w - 136, h - 136, { stroke: accent2, w: 1.5, alpha: 0.5 });
  for (const [x, y] of [[52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52]]) {
    s.circle(x, y, 26, { fill: WHITE, stroke: accent, w: 3 });
    s.icon('star', x, y, 28, accent2, { stroke: 2 });
  }
}

/** A signature: the name in a handwritten script on a line, a small word under it. */
function signature(s, name, x, y, width, label) {
  s.text(name, x, y, 46, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: width, rot: -0.05 });
  s.line(x - width / 2, y + 18, x + width / 2, y + 18, 1.8, GRAY);
  s.text(label, x, y + 46, 18, 'andika', { color: GRAY, align: 'center' });
}

/** An official adoption certificate: number, the elf's name, the family, the date, ticked promises, seal, signatures, photo. */
function certificate(state, page, ink, v) {
  const s = sheet(page, 1414, 1000);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  honourFrame(s, 1414, 1000, accent, accent2);
  s.text(`${t('design.cert.number')} ${v('number')}`, 1300, 118, 22, 'elite', { align: 'right', color: DARK });
  s.text(v('title'), 707, 190, 66, 'cinzel', { weight: 700, color: accent, align: 'center', maxW: 1100 });
  s.text(v('office'), 707, 238, 26, 'andika', { color: GRAY, align: 'center', maxW: 1000 });
  s.photo(118, 300, 230, 280, { r: 14, color: accent, w: 4, label: t('photo.placeholder'), size: 22 });

  const cx = 820;
  s.text(t('design.cert.certify'), cx, 330, 28, 'andika', { color: GRAY, align: 'center' });
  s.text(v('elf'), cx, 420, 84, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 760 });
  s.line(cx - 330, 440, cx + 330, 440, 1.8, accent, { alpha: 0.6 });
  s.text(t('design.cert.family'), cx, 494, 28, 'andika', { color: GRAY, align: 'center' });
  s.text(v('family'), cx, 556, 46, 'patrick', { color: PEN, align: 'center', maxW: 760 });
  s.line(cx - 330, 572, cx + 330, 572, 1.8, accent, { alpha: 0.6 });
  s.text(t('design.cert.since', { date: v('date') }), cx, 618, 28, 'andika', { color: DARK, align: 'center', maxW: 760 });

  s.text(t('design.cert.promises'), 118, 668, 20, 'andika', { color: accent, spacing: 4 });
  v('promises').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4).forEach((line, i) => {
    s.checkbox(118, 690 + i * 48, 30, accent, PEN);
    s.text(line, 166, 716 + i * 48, 30, 'patrick', { color: PEN, maxW: 440 });
  });
  s.seal(800, 800, 74, accent2);
  s.icon(elf, 800, 800, 58, WHITE, { stroke: 2.4 });
  signature(s, v('sign1'), 1030, 830, 210, t('design.sign'));
  signature(s, v('sign2'), 1220, 830, 170, t('design.sign'));
  return { items: s.items, overflow: false };
}

/** A diploma: frame of honour, the elf drawing in a medal, title, mention, the name, why, the date, seal and two signatures. */
function diploma(state, page, ink, v) {
  const s = sheet(page, 1414, 1000);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  honourFrame(s, 1414, 1000, accent, accent2);
  s.circle(707, 128, 50, { stroke: accent, w: 4 });
  s.icon(elf, 707, 128, 58, accent, { stroke: 2 });
  s.text(v('title'), 707, 285, 108, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 10, maxW: 1100 });
  s.text(v('subtitle'), 707, 362, 56, 'dancing', { weight: 700, color: accent2, align: 'center', maxW: 1000 });
  s.text(t('design.diploma.to'), 707, 432, 26, 'andika', { color: GRAY, align: 'center' });
  s.text(v('to'), 707, 528, 84, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 900 });
  s.line(330, 552, 1084, 552, 1.8, accent, { alpha: 0.6 });
  s.wrap(v('text'), 28, 'andika', 920).slice(0, 3).forEach((line, i) => s.text(line, 707, 612 + i * 40, 28, 'andika', { color: DARK, align: 'center' }));
  s.seal(707, 762, 66, accent2);
  s.icon('star', 707, 762, 48, WHITE, { stroke: 2.4 });
  signature(s, v('sign1'), 330, 820, 260, t('design.sign'));
  signature(s, v('sign2'), 1084, 820, 260, t('design.sign'));
  s.text(v('date'), 707, 928, 24, 'andika', { color: GRAY, align: 'center', maxW: 700 });
  return { items: s.items, overflow: false };
}

// The western wanted poster: an old sheet of paper with torn edges, printed in brown ink.
const PAPER = ['#cda96f', '#e2c892', '#f2e4c2']; // its edge, a band inside it, the middle
const INK = '#3a2414';
const INK_SOFT = '#6e4c2c';
const RUST = '#8c2a14';

/** The outline of a sheet torn all around, `inset` units inside the box, always the same for a seed. */
function tornEdge(x, y, w, h, inset, seed) {
  const rng = mulberry32(seed);
  const tear = () => inset + rng() * 9;
  const step = 16;
  const points = [];
  for (let px = x; px < x + w; px += step) points.push([px, y + tear()]);
  for (let py = y; py < y + h; py += step) points.push([x + w - tear(), py]);
  for (let px = x + w; px > x; px -= step) points.push([px, y + h - tear()]);
  for (let py = y + h; py > y; py -= step) points.push([x + tear(), py]);
  return points;
}

/** A sheriff's star: six points, each ending in a ball. */
function sheriffStar(s, cx, cy, r, color, rot) {
  const at = (i, radius) => [cx + radius * Math.cos(rot - Math.PI / 2 + (i * Math.PI) / 6), cy + radius * Math.sin(rot - Math.PI / 2 + (i * Math.PI) / 6)];
  s.shape(Array.from({ length: 12 }, (_, i) => at(i, i % 2 ? r * 0.6 : r)), { fill: PAPER[2], stroke: color, w: 5 });
  for (let i = 0; i < 12; i += 2) {
    const [bx, by] = at(i, r);
    s.circle(bx, by, r * 0.12, { fill: color });
  }
}

/** A western "WANTED" poster: torn old paper, the big title in wood type, the portrait as an old photograph, the sheriff's star, the reward. */
function wanted(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  // The old paper, darker at its torn edges, with a few stains; without it (to spare the ink, or
  // on kraft paper) only its torn outline.
  if (v('paper') === 'sans') s.shape(tornEdge(18, 18, 964, 1378, 0, 11), { stroke: INK_SOFT, w: 2.5 });
  else {
    [[0, 11], [12, 23], [30, 37]].forEach(([inset, seed], i) => s.shape(tornEdge(18, 18, 964, 1378, inset, seed), { fill: PAPER[i] }));
    const rng = mulberry32(41);
    for (let i = 0; i < 6; i++) {
      // A soft stain: darker in its middle, fading out.
      const [sx, sy, sr] = [130 + rng() * 740, 150 + rng() * 1120, 40 + rng() * 80];
      for (let j = 0; j < 5; j++) s.circle(sx, sy, sr * (1 - j * 0.18), { fill: '#9b6f35', alpha: 0.018 });
    }
  }
  // The nail it hangs from.
  s.circle(500, 62, 12, { fill: '#5b4630' });
  s.circle(496, 58, 4, { fill: '#b9a285' });
  const rule = (y) => {
    s.line(120, y, 455, y, 3, INK);
    s.icon('star', 500, y, 30, INK, { stroke: 2.4 });
    s.line(545, y, 880, y, 3, INK);
  };
  s.text(v('title').toLocaleUpperCase(locale), 500, 215, 150, 'rye', { color: INK, align: 'center', spacing: 4, maxW: 840 });
  rule(250);
  s.text(v('subtitle').toLocaleUpperCase(locale), 500, 304, 42, 'playfair', { color: INK, align: 'center', weight: 800, spacing: 3, maxW: 820 });
  s.line(120, 330, 880, 330, 3, INK);
  s.line(120, 338, 880, 338, 1.5, INK);
  // The portrait, an old photograph in its frame.
  s.rect(286, 362, 428, 446, { stroke: INK, w: 5 });
  s.photo(300, 376, 400, 418, { color: INK, w: 2, label: t('photo.placeholder'), size: 28, sepia: '#8b6a45' });
  // The sheriff's star stamped beside it, in the colour of the theme, with its elf drawing.
  const cx = 795;
  const cy = 712;
  s.circle(cx, cy, 102, { stroke: accent, w: 4, alpha: 0.85 });
  s.circle(cx, cy, 78, { stroke: accent, w: 2, alpha: 0.85 });
  s.ring(`${v('stamp').toLocaleUpperCase(locale)} ★ `, cx, cy, 88, 16, 'playfair', accent, { rot: -0.25, alpha: 0.9 });
  sheriffStar(s, cx, cy, 64, accent, -0.25);
  s.icon(elf, cx, cy, 34, accent, { stroke: 2.4 });
  s.text(v('elf').toLocaleUpperCase(locale), 500, 885, 72, 'rye', { color: INK, align: 'center', maxW: 840 });
  let y = 940;
  for (const [label, key] of [['design.wanted.seen', 'seen'], ['design.wanted.traits', 'traits']]) {
    s.text(t(label), 500, y, 24, 'playfair', { color: INK_SOFT, align: 'center', weight: 700 });
    const lines = s.wrap(v(key), 30, 'playfair', 800, 400).slice(0, 2);
    lines.forEach((line, i) => s.text(line, 500, y + 36 + i * 34, 30, 'playfair', { color: INK, align: 'center', weight: 400 }));
    y += 116;
  }
  rule(1168);
  s.text(t('design.wanted.reward'), 500, 1246, 72, 'rye', { color: RUST, align: 'center', spacing: 3, maxW: 760 });
  s.text(v('reward'), 500, 1298, 42, 'playfair', { color: INK, align: 'center', weight: 800, maxW: 780 });
  s.wrap(v('warning'), 21, 'playfair', 800, 400).slice(0, 2).forEach((line, i) => s.text(line, 500, 1336 + i * 25, 21, 'playfair', { color: INK_SOFT, align: 'center', weight: 400 }));
  return { items: s.items, overflow: false };
}

/** A coupon from the elves: dashed cut line, the offer, its validity and fine print, a stub with its number. */
function coupon(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const n = Math.max(0, state.card || 0);
  const items = v('items').split('\n').map((l) => l.trim()).filter(Boolean);
  const item = items[Math.min(n, items.length - 1)] || '';
  s.rect(12, 12, 976, 551, { r: 24, stroke: accent, w: 3 });
  s.line(700, 30, 700, 545, 3, accent, { dash: [12, 10], alpha: 0.7 });
  s.rect(48, 48, 620, 74, { r: 14, fill: accent });
  s.text(v('title').toLocaleUpperCase(locale), 72, 99, 36, 'bungee', { color: WHITE, maxW: 570 });
  s.text(v('lead'), 52, 190, 28, 'andika', { color: GRAY, maxW: 620 });
  const lines = s.wrap(item, 64, state.fontId, 620).slice(0, 2);
  if (lines.length === 1) s.text(lines[0], 52, 290, 72, state.fontId, { color: DARK, maxW: 620 });
  else lines.forEach((line, i) => s.text(line, 52, 262 + i * 70, 60, state.fontId, { color: DARK, maxW: 620 }));
  s.text(v('closing'), 52, 444, 26, 'elite', { color: DARK, maxW: 620 });
  s.wrap(v('fine'), 16, 'andika', 620).slice(0, 2).forEach((line, i) => s.text(line, 52, 490 + i * 21, 16, 'andika', { color: GRAY }));
  s.text(`${t('design.ticket.number')} ${ticketNumber(v('number'), n)}`, 845, 110, 30, 'elite', { color: DARK, align: 'center' });
  s.icon(elf, 845, 270, 150, accent, { stroke: 1.8 });
  s.icon(sparkOf(state), 935, 175, 40, accent2, { stroke: 2 });
  const signer = state.signers?.[0];
  if (signer) s.text(signer, 845, 450, 38, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 240, rot: -0.06 });
  return { items: s.items, overflow: false };
}

/** A postage stamp (dotted edge, the elf drawing, a value) and its round postmark with wavy lines. */
function postage(s, x, y, w, h, accent, accent2, elf, label, value) {
  s.rect(x, y, w, h, { stroke: accent, w: 6, dash: [1, 12] });
  s.rect(x + 12, y + 12, w - 24, h - 24, { stroke: accent, w: 2.5 });
  s.icon(elf, x + w / 2, y + h * 0.45, h * 0.42, accent, { stroke: 2 });
  s.text(value, x + w / 2, y + h - 26, 20, 'bungee', { color: accent, align: 'center', maxW: w - 30 });
  s.circle(x - 40, y + h * 0.62, 66, { stroke: accent2, w: 3, alpha: 0.7 });
  s.ring(`${label} ✦ `, x - 40, y + h * 0.62, 50, 14, 'andika', accent2, { alpha: 0.75, rot: 0.3 });
  for (let i = 0; i < 3; i++) s.wave(x - 120, y + h * 0.42 + i * 22, 210, 6, 3, accent2);
}

/** The letter to Santa: address, stamp and postmark, a red margin and writing lines, the goodbye and the signature line. */
function santaLetter(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  v('address').split('\n').filter(Boolean).slice(0, 3).forEach((line, i) => s.text(line, 90, 120 + i * 38, i ? 28 : 34, i ? 'elite' : 'patrick', { color: i ? DARK : PEN, maxW: 520 }));
  postage(s, 790, 70, 140, 170, accent, accent2, elf, t('design.letter.postmark'), t('design.letter.stamp'));
  s.text(v('title'), 500, 330, 72, 'dancing', { weight: 700, color: accent, align: 'center', maxW: 820 });
  s.text(v('hello'), 150, 440, 42, 'patrick', { color: PEN, maxW: 760 });
  // School paper: a red margin and grey lines to write on.
  s.line(120, 400, 120, 1300, 2, '#d64545', { alpha: 0.8 });
  for (let i = 0; i < 12; i++) s.line(80, 510 + i * 58, 920, 510 + i * 58, 1.3, '#9aa3ad', { alpha: 0.8 });
  s.text(v('bye'), 150, 1250, 38, 'patrick', { color: PEN, maxW: 600 });
  s.text(t('design.letter.signed'), 560, 1330, 22, 'andika', { color: GRAY });
  s.line(660, 1334, 920, 1334, 1.5, '#9aa3ad');
  s.icon(elf, 80, 1350, 44, accent2, { stroke: 2, alpha: 0.8 });
  return { items: s.items, overflow: false };
}

/** The wish list: name and age to fill, "this year I was…" boxes, wishes and gifts to give with boxes and lines, a drawing frame. */
function wishList(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.icon(elf, 110, 120, 80, accent2, { stroke: 2 });
  s.icon(elf, 890, 120, 80, accent2, { stroke: 2 });
  s.text(v('title'), 500, 150, 80, 'dancing', { weight: 700, color: accent, align: 'center', maxW: 640 });
  s.text(v('subtitle'), 500, 205, 30, 'patrick', { color: GRAY, align: 'center', maxW: 760 });
  // A printed word and its line; what was typed goes on the line, as if written with a pen.
  const label = (text, value, x, y, lineTo) => {
    const w = text ? s.width(text, 24, 'andika') + 10 : 0;
    s.text(text, x, y, 24, 'andika', { color: DARK });
    s.line(x + w, y + 4, lineTo, y + 4, 1.4, '#9aa3ad');
    if (value) s.text(value, x + w + 12, y - 2, 34, 'patrick', { color: PEN, maxW: lineTo - x - w - 20 });
  };
  // The name, the age and the "I was" boxes may each be left out: the rows left move up.
  const withName = v('nameShow') !== 'no';
  const withAge = v('ageShow') !== 'no';
  let y = 290;
  if (withName || withAge) {
    if (withName) label(v('nameLabel'), v('name'), 90, y, withAge ? 620 : 910);
    if (withAge) label(v('ageLabel'), v('age'), withName ? 650 : 90, y, withName ? 910 : 420);
    y += 70;
  }
  if (v('wasShow') !== 'no') {
    const was = v('wasLabel');
    s.text(was, 90, y, 24, 'andika', { color: DARK });
    let x = 90 + (was ? s.width(was, 24, 'andika') + 24 : 0);
    for (const option of v('sage').split('/').map((o) => o.trim()).filter(Boolean).slice(0, 3)) {
      s.rect(x, y - 24, 28, 28, { r: 5, stroke: accent, w: 2.5 });
      s.text(option, x + 40, y, 26, 'patrick', { color: PEN });
      x += 40 + s.width(option, 26, 'patrick') + 34;
    }
    y += 70;
  }
  const top = y + 20;
  const withDrawing = v('drawingShow') !== 'no';
  // Lists to tick, as many lines as chosen (closer together when there are many), the wishes
  // already typed on the first lines; the lines that reach the drawing frame (if any) stop before it.
  const wantRows = Number(v('wantLines')) || 8;
  const giveRows = Number(v('giveLines')) || 0;
  const rowH = Math.min(62, (1370 - top - 58 - (giveRows ? 98 : 0)) / (wantRows + giveRows));
  const box = Math.min(30, rowH * 0.55);
  const section = (title, typed, y, rows) => {
    s.text(title, 90, y, 34, 'patrick', { color: accent, maxW: 820 });
    const written = typed.split('\n').map((l) => l.trim()).filter(Boolean);
    for (let i = 0; i < rows; i++) {
      const ry = y + 58 + i * rowH;
      const right = withDrawing && ry + 4 > 1180 ? 600 : 910;
      s.rect(90, ry + 4 - box, box, box, { r: box * 0.2, stroke: accent, w: 2.5 });
      s.line(140, ry + 4, right, ry + 4, 1.4, '#9aa3ad');
      if (written[i]) s.text(written[i], 150, ry - 2, Math.min(30, rowH * 0.62), 'patrick', { color: PEN, maxW: right - 155 });
    }
    return y + 58 + rows * rowH;
  };
  const end = section(v('want'), v('wantItems'), top, wantRows);
  if (giveRows) section(v('give'), v('giveItems'), end + 40, giveRows);
  if (!withDrawing) return { items: s.items, overflow: false };
  s.rect(620, 1190, 290, 170, { r: 14, stroke: accent2, w: 2.5, dash: [10, 8] });
  // One line while it fits (a little smaller if needed), otherwise up to three lines.
  const drawingText = v('drawing');
  const drawing = s.width(drawingText, 20, 'andika') <= 310 ? [drawingText] : s.wrap(drawingText, 20, 'andika', 250).slice(0, 3);
  drawing.forEach((line, i) => s.text(line, 765, 1282 + (i - (drawing.length - 1) / 2) * 26, 20, 'andika', { color: GRAY, align: 'center', maxW: 260 }));
  return { items: s.items, overflow: false };
}

/** Santa's reply on the letterhead of his office: seal, date, the letter in handwriting, signature, "approved" stamp, address. */
function santaReply(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  s.seal(500, 110, 54, accent);
  s.icon('star', 500, 110, 40, WHITE, { stroke: 2.4 });
  s.text(v('header').toLocaleUpperCase(locale), 500, 245, 34, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 3, maxW: 820 });
  s.line(120, 272, 880, 272, 2.5, accent);
  s.line(120, 281, 880, 281, 1, accent, { alpha: 0.6 });
  s.text(v('date'), 880, 340, 26, 'andika', { color: GRAY, align: 'right', maxW: 500 });
  s.text(v('hello'), 120, 410, 46, 'patrick', { color: PEN, maxW: 760 });
  let y = 480;
  let size = 36;
  const body = v('body');
  for (const f of [1, 0.9, 0.8, 0.72]) {
    const lines = s.wrap(body, 36 * f, 'patrick', 760);
    if (480 + lines.length * 36 * f * 1.35 <= 1010 || f === 0.72) {
      size = 36 * f;
      for (const line of lines) {
        s.text(line, 120, y, size, 'patrick', { color: PEN });
        y += size * 1.35;
      }
      break;
    }
  }
  s.text(v('closing'), 120, Math.max(y + 40, 1060), 36, 'patrick', { color: PEN, maxW: 600 });
  s.text(v('signer'), 690, 1170, 76, 'dancing', { weight: 700, color: accent, align: 'center', rot: -0.08, maxW: 420 });
  s.circle(250, 1200, 78, { stroke: accent2, w: 4, alpha: 0.7 });
  s.ring(`${t('design.reply.approved')} ✦ `, 250, 1200, 60, 16, 'andika', accent2, { rot: -0.4, alpha: 0.75 });
  s.icon(sparkOf(state), 250, 1200, 48, accent2, { stroke: 2, alpha: 0.75 });
  s.wrap(v('ps'), 26, 'patrick', 760).slice(0, 2).forEach((line, i) => s.text(line, 120, 1300 + i * 34, 26, 'patrick', { color: PEN }));
  s.line(120, 1362, 880, 1362, 1, accent, { alpha: 0.5 });
  s.text(t('design.reply.address'), 500, 1390, 18, 'andika', { color: GRAY, align: 'center' });
  return { items: s.items, overflow: false };
}

/** A restaurant menu: big title, subtitle, an ornament, each course ("Course : dish") with its little title, the chef. */
function menuCard(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(40, 40, 920, 1334, { r: 20, stroke: accent, w: 4 });
  s.rect(58, 58, 884, 1298, { r: 12, stroke: accent, w: 1.5, alpha: 0.6 });
  s.text(v('title'), 500, 225, 84, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 6, maxW: 740 });
  s.text(v('subtitle'), 500, 300, 46, 'dancing', { weight: 700, color: accent2, align: 'center', maxW: 780 });
  const ornament = (y) => {
    s.line(250, y, 450, y, 2, accent, { alpha: 0.7 });
    s.line(550, y, 750, y, 2, accent, { alpha: 0.7 });
    s.icon(elf, 500, y, 52, accent, { stroke: 2 });
  };
  ornament(370);
  let y = 480;
  for (const key of ['starter', 'main', 'dessert', 'drinks']) {
    const [course, dish] = split(v(key));
    if (!course) continue;
    if (dish) s.text(course.toLocaleUpperCase(locale), 500, y, 24, 'andika', { color: accent2, align: 'center', spacing: 5 });
    s.wrap(dish || course, 46, 'playfair', 760).slice(0, 2).forEach((line, i) => s.text(line, 500, y + 62 + i * 54, 46, 'playfair', { color: DARK, align: 'center' }));
    y += 210;
    if (key !== 'drinks') s.icon('star', 500, y - 60, 22, accent, { stroke: 2, alpha: 0.6 });
  }
  ornament(1270);
  s.text(v('chef'), 500, 1325, 30, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 760 });
  return { items: s.items, overflow: false };
}

/** A place card to fold in two: the name upright below the fold, upside down above it, so it reads from both sides. */
function placeCard(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const names = v('names').split('\n').map((l) => l.trim()).filter(Boolean);
  const name = names[Math.min(Math.max(0, state.card || 0), names.length - 1)] || '';
  s.rect(14, 14, 972, 547, { r: 20, stroke: accent, w: 3 });
  s.line(30, 287, 970, 287, 2, GRAY, { dash: [12, 10], alpha: 0.6 });
  s.text(t('design.place.fold'), 500, 280, 14, 'andika', { color: GRAY, align: 'center', alpha: 0.7 });
  const half = (cy, rot) => {
    const flip = rot ? -1 : 1;
    s.text(v('top'), 500, cy - 70 * flip, 26, 'andika', { color: accent2, align: 'center', rot, baseline: 'middle', maxW: 700, spacing: 2 });
    s.text(name, 500, cy + 18 * flip, 92, state.fontId, { color: accent, align: 'center', rot, baseline: 'middle', maxW: 760 });
    s.icon(elf, 90, cy, 56, accent2, { stroke: 2, rot });
    s.icon(elf, 910, cy, 56, accent2, { stroke: 2, rot });
  };
  half(150, Math.PI);
  half(425, 0);
  return { items: s.items, overflow: false };
}

/** A gift tag: a label cut to a point with a hole and its string; "For", the name in big, "from the elves". */
function giftTag(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.tag(30, 40, 940, 495, 150, accent, 5);
  s.circle(115, 287, 26, { stroke: accent, w: 4 });
  s.wave(10, 287, 80, 10, 1.5, accent2, 4);
  s.text(v('top'), 610, 175, 34, 'andika', { color: accent2, align: 'center', maxW: 600, spacing: 2 });
  const names = labelNames({ names: v('names'), copies: v('copies') });
  const name = names[Math.min(Math.max(0, state.card || 0), names.length - 1)];
  s.text(name, 610, 320, 110, state.fontId, { color: accent, align: 'center', baseline: 'middle', maxW: 640 });
  if (!name) s.line(370, 360, 850, 360, 1.6, '#9aa3ad'); // a blank label: a line to write the name by hand
  s.text(v('bottom'), 610, 450, 30, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 600 });
  s.icon(elf, 880, 110, 50, accent2, { stroke: 2 });
  s.icon(sparkOf(state), 330, 470, 36, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A sign: a screwed plate with a medallion, the text in big, a line under it and a striped "caution" band. */
function doorSign(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(60, 110, 880, 1190, { r: 44, stroke: accent, w: 14 });
  s.rect(92, 142, 816, 1126, { r: 28, stroke: accent, w: 3 });
  for (const [x, y] of [[135, 185], [865, 185], [135, 1225], [865, 1225]]) {
    s.circle(x, y, 18, { stroke: GRAY, w: 4 });
    s.line(x - 11, y - 11, x + 11, y + 11, 4, GRAY);
  }
  s.circle(500, 330, 112, { stroke: accent, w: 8 });
  s.icon(elf, 500, 330, 132, accent, { stroke: 2 });
  // The text and the line under it, centered between the medallion and the striped band; smaller if needed.
  const sub = s.wrap(v('sub'), 40, 'andika', 720).slice(0, 2);
  let size = 130;
  let lines = s.wrap(v('text'), size, state.fontId, 740);
  const height = () => lines.length * size * 1.1 + (sub.length ? 30 + sub.length * 52 : 0);
  while ((lines.length > 3 || height() > 560) && size > 56) {
    size -= 8;
    lines = s.wrap(v('text'), size, state.fontId, 740);
  }
  let y = 465 + (575 - height()) / 2 + size * 0.85;
  for (const line of lines.slice(0, 3)) {
    s.text(line, 500, y, size, state.fontId, { color: DARK, align: 'center', maxW: 760 });
    y += size * 1.1;
  }
  sub.forEach((line, i) => s.text(line, 500, y + 18 + i * 52, 40, 'andika', { color: GRAY, align: 'center' }));
  s.stripes(92, 1090, 816, 100, accent);
  s.icon(sparkOf(state), 830, 260, 48, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A clue of the treasure hunt: a band, the number in a magnifying glass, the clue in handwriting; the last card is the treasure. */
function clueCard(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const clues = v('clues').split('\n').map((l) => l.trim()).filter(Boolean);
  const n = Math.max(0, state.card || 0);
  const final = n >= clues.length && v('final');
  s.rect(30, 30, 940, 1354, { r: 40, stroke: accent, w: 5, dash: [16, 12] });
  s.rect(70, 70, 860, 120, { r: 24, fill: accent });
  s.text(v('title').toLocaleUpperCase(locale), 500, 148, 44, 'bungee', { color: WHITE, align: 'center', maxW: 800 });
  if (final) {
    s.circle(500, 520, 240, { stroke: accent, w: 10 });
    s.icon('treasure-chest', 500, 520, 300, accent, { stroke: 1.6 });
    s.text(t('design.clue.treasure'), 500, 860, 56, 'bungee', { color: accent2, align: 'center', spacing: 6 });
  } else {
    s.circle(470, 480, 210, { stroke: accent, w: 16 });
    s.line(620, 630, 760, 770, 34, accent);
    s.text(String(n + 1), 470, 480, 260, 'bungee', { color: accent, align: 'center', baseline: 'middle' });
    s.text(`${v('step')}${n + 1}`, 500, 860, 54, 'bungee', { color: accent2, align: 'center' });
  }
  const text = final ? v('final') : clues[Math.min(n, clues.length - 1)] || '';
  let size = 60;
  let lines = s.wrap(text, size, 'patrick', 800);
  while (lines.length > 6 && size > 36) {
    size -= 4;
    lines = s.wrap(text, size, 'patrick', 800);
  }
  lines.slice(0, 6).forEach((line, i) => s.text(line, 500, 970 + i * size * 1.2, size, 'patrick', { color: PEN, align: 'center' }));
  for (let i = 0; i < 4; i++) s.icon('footprints', 160 + i * 230, 1320 - (i % 2) * 18, 48, accent2, { stroke: 2, alpha: 0.6, rot: 0.3 });
  return { items: s.items, overflow: false };
}

/** The poster of a scene: a title band, a subtitle, a big medallion, the lines with stars, a ribbon at the bottom, "hosted by" the elves. */
function eventPoster(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(30, 30, 940, 1354, { r: 30, stroke: accent, w: 6 });
  const titleLines = s.wrap(v('title').toLocaleUpperCase(locale), 92, 'bungee', 820).slice(0, 2);
  const band = 80 + titleLines.length * 100;
  s.rect(30, 30, 940, band, { r: 30, fill: accent });
  titleLines.forEach((line, i) => s.text(line, 500, 145 + i * 100, 92, 'bungee', { color: WHITE, align: 'center', maxW: 860 }));
  let y = 30 + band;
  s.text(v('sub'), 500, y + 80, 58, 'dancing', { weight: 700, color: accent2, align: 'center', maxW: 860 });
  s.circle(500, y + 300, 160, { stroke: accent, w: 8 });
  s.icon(elf, 500, y + 300, 190, accent, { stroke: 1.8 });
  for (const [dx, dy] of [[-210, -110], [210, -90], [-190, 130], [200, 120]]) s.icon(sparkOf(state), 500 + dx, y + 300 + dy, 50, accent2, { stroke: 2 });
  y += 540;
  for (const line of v('details').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5)) {
    const lines = s.wrap(line, 40, 'andika', 720).slice(0, 2);
    s.icon('star', 120, y - 13, 30, accent, { stroke: 2.2 });
    lines.forEach((l, i) => s.text(l, 160, y + i * 46, 40, 'andika', { color: DARK }));
    y += lines.length * 46 + 26;
  }
  const bottom = v('bottom');
  if (bottom) {
    s.rect(110, 1190, 780, 90, { r: 45, fill: accent2 });
    s.text(bottom, 500, 1248, 38, 'andika', { color: WHITE, align: 'center', maxW: 720 });
  }
  if (state.signers?.length) s.text(t('design.poster.by', { names: formatNames(state.signers, t('signature.and')) }), 500, 1340, 34, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 860 });
  return { items: s.items, overflow: false };
}

/** Little cards of a scene: each kind looks like the real thing (a museum label, an admission ticket, a banknote, an order
 * slip, a race bib, a jar label, a speech bubble, an evidence tag), or a plain card. "Name : detail" puts the detail small. */
function smallCard(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const items = v('items').split('\n').map((l) => l.trim()).filter(Boolean);
  const n = Math.max(0, state.card || 0);
  const [name, detail] = split(items[Math.min(n, items.length - 1)] || '');
  const card = { s, accent: ink.lines[0], accent2: ink.lines[1] || ink.lines[0], elf: getDecorSet(state.decorSet).icons[0] || 'star', spark: sparkOf(state), font: state.fontId, n, number: String(n + 1).padStart(3, '0'), name, detail, top: v('top'), bottom: v('bottom') };
  (SMALL_CARDS[v('kind')] || plainCard)(card);
  return { items: s.items, overflow: false };
}

/** The biggest size (from `size` down to `min`) at which the text holds in `max` lines of maxW units, and those lines. */
function fitLines(s, text, font, maxW, size, min, max = 2, weight = null) {
  let sz = size;
  let lines = s.wrap(text, sz, font, maxW, weight);
  while (lines.length > max && sz > min) {
    sz -= 4;
    lines = s.wrap(text, sz, font, maxW, weight);
  }
  return { size: sz, lines: lines.slice(0, max) };
}

/** Lines one under the other, centred on (x, cy). */
function centredLines(s, { size, lines }, x, cy, font, o = {}) {
  const step = size * 1.1;
  lines.forEach((line, i) => s.text(line, x, cy + (i - (lines.length - 1) / 2) * step + size * 0.35, size, font, { align: 'center', ...o }));
}

/** A plain card: a header line, the name in big, the detail, a number and a footer. */
function plainCard({ s, accent, accent2, elf, n, name, detail, top, bottom }) {
  s.rect(14, 14, 972, 547, { r: 16, stroke: accent, w: 3 });
  s.text(top.toLocaleUpperCase(locale), 60, 92, 26, 'andika', { color: accent, spacing: 4, maxW: 760 });
  s.line(60, 112, 940, 112, 2, accent, { alpha: 0.6 });
  s.icon(elf, 905, 70, 50, accent2, { stroke: 2 });
  const nameLines = s.wrap(name, 66, 'playfair', 860, 700).slice(0, 2);
  nameLines.forEach((line, i) => s.text(line, 60, 200 + i * 74, 66, 'playfair', { weight: 700, color: DARK, maxW: 880 }));
  if (detail) s.wrap(detail, 34, 'playfair', 860).slice(0, 2).forEach((line, i) => s.text(line, 60, 220 + nameLines.length * 74 + i * 42, 34, 'playfair', { color: GRAY, maxW: 880 }));
  s.line(60, 470, 940, 470, 1.5, accent, { alpha: 0.4 });
  s.text(`${t('design.ticket.number')} ${String(n + 1).padStart(3, '0')}`, 60, 520, 22, 'elite', { color: GRAY });
  s.text(bottom, 940, 520, 26, 'andika', { color: accent, align: 'right', maxW: 640 });
}

/** A museum label: cream card with a fine double frame, the museum and its emblem, the work in bold serif, the inventory number, "do not touch". */
function museumCard({ s, accent, elf, number, name, detail, top, bottom }) {
  s.rect(14, 14, 972, 547, { r: 4, fill: '#fbf8f1', stroke: DARK, w: 2 });
  s.rect(30, 30, 940, 515, { stroke: accent, w: 1.5 });
  s.circle(96, 96, 40, { stroke: accent, w: 3 });
  s.icon(elf, 96, 96, 46, accent, { stroke: 2 });
  s.text(top.toLocaleUpperCase(locale), 156, 108, 30, 'cinzel', { weight: 700, color: accent, spacing: 3, maxW: 780 });
  s.line(56, 158, 944, 158, 1.5, DARK, { alpha: 0.45 });
  // The work and its detail, together in the middle of the card.
  const title = fitLines(s, name, 'playfair', 880, 64, 40, 2, 700);
  const notes = s.wrap(detail, 32, 'playfair', 880).slice(0, 2);
  const height = title.size * 0.72 + (title.lines.length - 1) * title.size * 1.12 + (notes.length ? 50 + (notes.length - 1) * 40 : 0);
  let y = 299 - height / 2 + title.size * 0.72;
  title.lines.forEach((line, i) => {
    if (i) y += title.size * 1.12;
    s.text(line, 56, y, title.size, 'playfair', { weight: 700, color: DARK, maxW: 888 });
  });
  notes.forEach((line, i) => s.text(line, 56, y + 50 + i * 40, 32, 'playfair', { color: GRAY, maxW: 888 }));
  s.line(56, 440, 944, 440, 1, DARK, { alpha: 0.3 });
  s.text(`${t('design.card.inventory')} PN-${number}`, 56, 500, 22, 'elite', { color: GRAY });
  if (bottom) {
    const label = bottom.toLocaleUpperCase(locale);
    const w = Math.min(560, s.width(label, 22, 'andika', 700, 1) + 84);
    s.rect(944 - w, 466, w, 50, { r: 25, fill: accent });
    s.icon('hand', 944 - w + 32, 491, 28, WHITE, { stroke: 2.2 });
    s.text(label, 920, 499, 22, 'andika', { weight: 700, color: WHITE, align: 'right', spacing: 1, maxW: w - 76 });
  }
}

/** An admission ticket, like the movie ticket: the band, the name in big, a stub with "admit one", the number and a barcode. */
function admissionCard({ s, accent, accent2, elf, spark, font, n, number, name, detail, top, bottom }) {
  const tear = 760;
  s.ticket(10, 10, 980, 555, 34, tear, 26, accent, 5);
  s.line(tear, 44, tear, 531, 3, accent, { dash: [10, 9], alpha: 0.7 });
  s.rect(32, 32, 706, 92, { r: 18, fill: accent });
  s.text(top.toLocaleUpperCase(locale), 58, 94, 40, 'bungee', { color: WHITE, maxW: 580 });
  s.icon(elf, 694, 78, 54, WHITE, { stroke: 2.2 });
  centredLines(s, fitLines(s, name, font, 680, 80, 44), 385, detail ? 245 : 270, font, { color: DARK, maxW: 690 });
  s.wrap(detail, 28, 'andika', 660).slice(0, 2).forEach((line, i) => s.text(line, 385, 362 + i * 34, 28, 'andika', { color: GRAY, align: 'center', maxW: 680 }));
  s.line(40, 425, 740, 425, 2, accent, { alpha: 0.5 });
  s.text(bottom, 50, 484, 28, 'elite', { color: DARK, maxW: 470 });
  s.text(`${t('design.ticket.number')} ${number}`, 735, 484, 26, 'elite', { color: DARK, align: 'right' });
  s.text(t('design.ticket.stub'), 802, 287, 28, 'bungee', { color: accent, align: 'center', rot: -Math.PI / 2, baseline: 'middle', maxW: 470 });
  s.text(number, 902, 140, 48, 'bungee', { color: DARK, align: 'center', maxW: 140 });
  s.icon(elf, 902, 262, 78, accent2, { stroke: 2 });
  s.bars(836, 372, 132, 86, n + 1, DARK);
  s.text(number, 902, 498, 18, 'elite', { color: DARK, align: 'center' });
  s.icon(spark, 952, 40, 26, accent2, { stroke: 2 });
}

/** A banknote: fine waves on a light tint, the value in the four corners, a medallion with the elf drawing and the bank around it, a serial number. */
function banknoteCard({ s, accent, accent2, elf, font, n, number, name, detail, top, bottom }) {
  s.rect(14, 14, 972, 547, { r: 12, fill: tint(accent, 0.07), stroke: accent, w: 5 });
  s.rect(34, 34, 932, 507, { r: 8, stroke: accent, w: 1.5 });
  const fine = tint(accent, 0.22);
  for (let i = 0; i < 10; i++) s.wave(44, 66 + i * 49, 912, 11, 1.2, fine, 6 + (i % 3));
  // The value the line starts with ("1 hug"), or a star, in the corners.
  const value = (name.match(/^\d+/) || [''])[0];
  for (const [x, y] of [[92, 92], [908, 92], [92, 483], [908, 483]]) {
    s.circle(x, y, 44, { fill: WHITE, stroke: accent, w: 3 });
    if (value) s.text(value, x, y + 16, 44, 'bungee', { color: accent, align: 'center', maxW: 70 });
    else s.icon('star', x, y, 44, accent, { stroke: 2.2 });
  }
  s.circle(262, 290, 128, { fill: WHITE, stroke: accent, w: 4 });
  s.circle(262, 290, 94, { stroke: accent2, w: 1.5 });
  s.icon(elf, 262, 290, 112, accent, { stroke: 1.8 });
  if (bottom) {
    let ring = `${bottom.toLocaleUpperCase(locale)} ✦ `;
    if ([...ring].length < 24) ring += ring;
    s.ring(ring, 262, 290, 111, Math.min(18, (2 * Math.PI * 111) / [...ring].length / 0.8), 'andika', accent);
  }
  s.text(top.toLocaleUpperCase(locale), 640, 120, 30, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 3, maxW: 420 });
  centredLines(s, fitLines(s, name, font, 440, 84, 40), 640, detail ? 265 : 290, font, { color: DARK, maxW: 450 });
  s.wrap(detail, 26, 'andika', 430).slice(0, 2).forEach((line, i) => s.text(line, 640, 380 + i * 32, 26, 'andika', { color: GRAY, align: 'center', maxW: 440 }));
  s.text(`${t('design.ticket.number')} PN ${number} ${'ABCDEFGHJK'[n % 10]}`, 640, 488, 22, 'elite', { color: accent2, align: 'center' });
}

/** An order slip from a diner: receipt paper torn in zigzags, the shop in big, the order in type, the dish written by hand, a barcode. */
function orderCard({ s, accent, elf, n, number, name, detail, top, bottom }) {
  const teeth = 46;
  const edge = [];
  for (let i = 0; i <= teeth; i++) edge.push([30 + (940 * i) / teeth, i % 2 ? 32 : 18]);
  for (let i = teeth; i >= 0; i--) edge.push([30 + (940 * i) / teeth, i % 2 ? 543 : 557]);
  s.shape(edge, { fill: WHITE, stroke: DARK, w: 2 });
  s.icon(elf, 110, 102, 60, accent, { stroke: 2 });
  s.icon(elf, 890, 102, 60, accent, { stroke: 2 });
  s.text(top.toLocaleUpperCase(locale), 500, 120, 50, 'bungee', { color: accent, align: 'center', maxW: 640 });
  s.line(60, 160, 940, 160, 2, DARK, { dash: [10, 8], alpha: 0.7 });
  // "Order #1 : a burger": the order in type, the dish by hand; a line without detail is the dish.
  const [head, dish] = detail ? [name, detail] : [`${t('design.ticket.number')} ${number}`, name];
  s.text(head.toLocaleUpperCase(locale), 500, 222, 36, 'elite', { color: DARK, align: 'center', maxW: 860 });
  centredLines(s, fitLines(s, dish, 'patrick', 840, 62, 36), 500, 312, 'patrick', { color: PEN, maxW: 860 });
  s.line(60, 398, 940, 398, 2, DARK, { dash: [10, 8], alpha: 0.7 });
  s.text(bottom, 70, 470, 28, 'elite', { color: DARK, maxW: 580 });
  s.bars(712, 420, 206, 62, n + 1, DARK);
  s.text(number, 815, 512, 18, 'elite', { color: DARK, align: 'center' });
}

/** A race bib: the race on a coloured band over a checkered strip, the number huge, the four safety-pin holes, the footer band. */
function raceBibCard({ s, accent, accent2, font, n, name, detail, top, bottom }) {
  s.rect(14, 14, 972, 547, { r: 22, fill: WHITE });
  s.rect(14, 14, 972, 104, { r: 22, fill: accent });
  s.rect(14, 70, 972, 48, { fill: accent });
  s.text(top.toLocaleUpperCase(locale), 500, 86, 40, 'bungee', { color: WHITE, align: 'center', maxW: 800 });
  for (let i = 0; i < 81; i++) for (let r = 0; r < 2; r++) if ((i + r) % 2 === 0) s.rect(14 + i * 12, 118 + r * 12, 12, 12, { fill: DARK });
  for (const [x, y] of [[62, 184], [938, 184], [62, 450], [938, 450]]) s.circle(x, y, 13, { fill: WHITE, stroke: GRAY, w: 3 });
  // The number of the line ("Bib #3: …"), else the card's; the rest under it.
  const num = (name.match(/\d+/) || [String(n + 1)])[0];
  s.text(num, 500, 400, 240, 'bungee', { color: DARK, align: 'center', maxW: 760 });
  s.text(/\d/.test(name) ? detail : [name, detail].filter(Boolean).join(' · '), 500, 460, 40, font, { color: accent, align: 'center', maxW: 780 });
  s.rect(14, 486, 972, 75, { r: 22, fill: accent2 });
  s.rect(14, 486, 972, 30, { fill: accent2 });
  s.text(bottom.toLocaleUpperCase(locale), 500, 536, 28, 'bungee', { color: WHITE, align: 'center', maxW: 800 });
  s.rect(14, 14, 972, 547, { r: 22, stroke: DARK, w: 3 });
}

/** A jar label: a scalloped oval, the shop in small capitals, the magic name in script, the real ingredient on a ribbon. */
function jarCard({ s, accent, accent2, elf, spark, name, detail, top, bottom }) {
  const oval = (rx, ry, bump = 0) =>
    Array.from({ length: 216 }, (_, i) => {
      const a = (i / 216) * Math.PI * 2;
      const b = bump * Math.abs(Math.sin(a * 18));
      return [500 + (rx + b) * Math.cos(a), 287 + (ry + b) * Math.sin(a)];
    });
  s.shape(oval(456, 250, 14), { fill: tint(accent, 0.12), stroke: accent, w: 4 });
  s.shape(oval(420, 216), { fill: WHITE, stroke: accent2, w: 2 });
  s.icon(elf, 500, 106, 46, accent, { stroke: 2 });
  s.text(top.toLocaleUpperCase(locale), 500, 162, 24, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 3, maxW: 520 });
  centredLines(s, fitLines(s, name, 'dancing', 600, 78, 44, 2, 700), 500, 256, 'dancing', { weight: 700, color: accent, maxW: 620 });
  if (detail) {
    const w = Math.min(560, s.width(detail, 28, 'andika') + 70);
    s.rect(500 - w / 2, 330, w, 50, { r: 25, fill: accent });
    s.text(detail, 500, 364, 28, 'andika', { color: WHITE, align: 'center', maxW: w - 40 });
  }
  s.text(bottom.toLocaleUpperCase(locale), 500, 434, 20, 'cinzel', { color: GRAY, align: 'center', spacing: 2, maxW: 480 });
  s.icon(spark, 140, 287, 40, accent2, { stroke: 2 });
  s.icon(spark, 860, 287, 40, accent2, { stroke: 2 });
}

/** A speech bubble: the elf of the theme says the line in big, the detail beside it. */
function bubbleCard({ s, accent, accent2, elf, font, name, detail, top, bottom }) {
  const fill = tint(accent, 0.1);
  s.rect(14, 14, 972, 547, { r: 18, stroke: accent, w: 3 });
  s.text(top.toLocaleUpperCase(locale), 160, 70, 22, 'andika', { weight: 700, color: accent, spacing: 3, maxW: 760 });
  s.shape([[250, 360], [175, 470], [345, 360]], { fill, stroke: accent, w: 5 });
  s.rect(150, 92, 800, 278, { r: 70, fill, stroke: accent, w: 5 });
  s.shape([[254, 355], [336, 355], [317, 375], [245, 375]], { fill }); // the tail joins the bubble without a line
  s.icon(elf, 110, 480, 92, accent2, { stroke: 2 });
  centredLines(s, fitLines(s, name, font, 700, 96, 48), 550, 231, font, { color: DARK, maxW: 720 });
  s.wrap(detail, 30, 'andika', 560).slice(0, 2).forEach((line, i) => s.text(line, 380, 436 + i * 38, 30, 'andika', { color: DARK, maxW: 570 }));
  s.text(bottom, 940, 532, 24, 'andika', { color: accent, align: 'right', maxW: 520 });
}

/** An evidence tag: kraft paper with clipped corners, a hole and its string, the police on a black band, the evidence typed and described by hand, a crooked stamp. */
function evidenceCard({ s, number, name, detail, top, bottom }) {
  s.shape([[120, 36], [968, 36], [968, 539], [120, 539], [30, 449], [30, 125]], { fill: '#ead9b6', stroke: DARK, w: 3 });
  s.circle(100, 287, 30, { fill: WHITE, stroke: DARK, w: 3 });
  s.circle(100, 287, 46, { stroke: DARK, w: 1.5, alpha: 0.5 });
  s.wave(0, 287, 70, 8, 2, DARK, 3);
  s.rect(170, 56, 778, 74, { r: 6, fill: DARK });
  s.text(top.toLocaleUpperCase(locale), 559, 107, 36, 'bungee', { color: WHITE, align: 'center', maxW: 740 });
  const [head, text] = detail ? [name, detail] : [`${t('design.ticket.number')} ${number}`, name];
  s.text(head.toLocaleUpperCase(locale), 180, 192, 34, 'elite', { color: DARK, maxW: 760 });
  for (const y of [276, 346]) s.line(180, y, 940, y, 1.5, DARK, { alpha: 0.45 });
  s.wrap(text, 40, 'patrick', 740).slice(0, 2).forEach((line, i) => s.text(line, 186, 268 + i * 70, 40, 'patrick', { color: PEN, maxW: 750 }));
  s.icon('fingerprint', 868, 446, 110, DARK, { stroke: 1.6, alpha: 0.35 });
  if (bottom) {
    const label = bottom.toLocaleUpperCase(locale);
    const w = Math.min(560, s.width(label, 34, 'bungee') + 50);
    const [cx, cy, h, a] = [190 + w / 2, 458, 66, -0.06];
    const corner = (dx, dy) => [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
    s.shape([corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2)], { stroke: RUST, w: 4, alpha: 0.85 });
    s.text(label, cx, cy, 34, 'bungee', { color: RUST, align: 'center', baseline: 'middle', rot: a, alpha: 0.85, maxW: w - 30 });
  }
}

const SMALL_CARDS = { musee: museumCard, ticket: admissionCard, billet: banknoteCard, commande: orderCard, dossard: raceBibCard, bocal: jarCard, bulle: bubbleCard, scelle: evidenceCard, simple: plainCard };

/** The plan of the nights as a planner: a box per night with its day, the idea and a tick when it is done. */
function planner(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.text(v('title'), 500, 120, 70, 'dancing', { weight: 700, color: accent, align: 'center', maxW: 820 });
  s.text(t('design.plan.year', { year: seasonOf(state) }), 500, 168, 26, 'andika', { color: GRAY, align: 'center', spacing: 3 });
  s.icon(elf, 90, 105, 64, accent2, { stroke: 2 });
  s.icon(elf, 910, 105, 64, accent2, { stroke: 2 });
  // 4 columns of 6 boxes for 24 nights; past 24, five columns and smaller boxes.
  const days = seasonDays(state);
  const cols = days.length > 24 ? 5 : 4;
  const rows = Math.ceil(days.length / cols);
  const cw = cols === 4 ? 215 : (875 - (cols - 1) * 5) / cols;
  const ch = Math.min(196, (1206 - (rows - 1) * 6) / rows);
  const k = Math.min(cw / 215, ch / 196);
  days.forEach((day, i) => {
    const x = 70 + (i % cols) * (cw + 5);
    const y = 205 + Math.floor(i / cols) * (ch + 6);
    const idea = planIdea(state, day);
    const done = idea && state.doneIdeas?.includes(idea.id);
    s.rect(x, y, cw, ch, { r: 14 * k, stroke: accent, w: 2.5 });
    s.text(String(nightNumber(state, day)), x + 16 * k, y + 52 * k, 46 * k, 'bungee', { color: accent });
    s.text(dayDate(state, day).toLocaleDateString(locale, { weekday: 'short', day: 'numeric' }), x + cw - 14 * k, y + 36 * k, 18 * Math.max(k, 0.85), 'andika', { color: GRAY, align: 'right', maxW: cw * 0.55 });
    if (idea) s.wrap(idea.title, 25 * k, 'patrick', cw - 30 * k).slice(0, 4).forEach((line, j) => s.text(line, x + 15 * k, y + (92 + j * 26) * k, 25 * k, 'patrick', { color: PEN }));
    else s.line(x + 15 * k, y + 130 * k, x + cw - 15 * k, y + 130 * k, 1.2, '#9aa3ad');
    if (done) s.checkbox(x + cw - 44 * k, y + ch - 44 * k, 30 * k, accent, PEN);
    else s.rect(x + cw - 44 * k, y + ch - 44 * k, 30 * k, 30 * k, { r: 5, stroke: accent, w: 2, alpha: 0.6 });
  });
  return { items: s.items, overflow: false };
}

/** The shopping list on a spiral notepad: what the nights to come need, a box to tick, how many, for which nights. */
function shopping(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  s.rect(60, 70, 880, 1290, { r: 26, stroke: accent, w: 4 });
  for (let i = 0; i < 12; i++) s.circle(130 + i * 67, 70, 16, { stroke: GRAY, w: 4, fill: WHITE });
  s.text(v('title'), 500, 200, 64, 'dancing', { weight: 700, color: accent, align: 'center', maxW: 780 });
  s.line(140, 230, 860, 230, 2, accent, { alpha: 0.6 });
  const list = shoppingList(state, { from: tonightDay(state) });
  if (!list.length) s.wrap(t('design.shop.empty'), 34, 'patrick', 700).forEach((line, i) => s.text(line, 500, 400 + i * 44, 34, 'patrick', { color: GRAY, align: 'center' }));
  list.slice(0, 18).forEach(({ item, count, nights }, i) => {
    const y = 300 + i * 58;
    const done = state.shopDone?.includes(item);
    if (done) s.checkbox(120, y - 26, 32, accent, PEN);
    else s.rect(120, y - 26, 32, 32, { r: 6, stroke: accent, w: 2.5 });
    s.text(count > 1 ? `${item} ×${count}` : item, 175, y, 34, 'patrick', { color: PEN, maxW: 520, alpha: done ? 0.5 : 1 });
    s.text(t('design.shop.nights', { nights: nights.join(', ') }), 870, y, 20, 'andika', { color: GRAY, align: 'right', maxW: 200 });
    s.line(175, y + 14, 870, y + 14, 1, '#c3c9d0');
  });
  s.icon('gift', 860, 1300, 50, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A pennant of the letter banner: a flag hanging from its string, the letter in big, a little drawing. */
function pennant(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const fills = ink.lines;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const chars = Array.from(String(v('text')).normalize('NFC')).filter((c) => !/\s/.test(c));
  const n = Math.min(Math.max(0, state.card || 0), Math.max(0, chars.length - 1));
  const color = fills[n % fills.length];
  s.wave(0, 120, 1000, 14, 4, GRAY, 1);
  s.flag(90, 140, 820, 1180, color, 7);
  s.circle(170, 190, 18, { stroke: color, w: 4 });
  s.circle(830, 190, 18, { stroke: color, w: 4 });
  s.text(chars[n] || '', 500, 640, 560, state.fontId, { color, align: 'center', baseline: 'middle', maxW: 640 });
  s.icon(elf, 500, 1050, 110, accent, { stroke: 2 });
  return { items: s.items, overflow: false };
}

/** A memory card as an instant photo: the night's photo with a wide white bottom, a strip of tape, the date and the caption by hand. */
// Caution tape colours: the band and what is printed on it.
const TAPE = {
  jaune: { bg: '#FFD21F', ink: '#141414' },
  rouge: { bg: '#D32F2F', ink: WHITE },
  orange: { bg: '#F57C00', ink: '#141414' },
  vert: { bg: '#8BC34A', ink: '#141414' },
  bleu: { bg: '#1565C0', ink: WHITE },
};

/** Caution tape: strips across a landscape sheet, to cut out and tape end to end; the two texts alternate. */
function tape(state, page, ink, v) {
  const s = sheet(page, 1414, 1000);
  const scheme = TAPE[v('colors')] || { bg: ink.lines[0], ink: WHITE }; // 'theme'
  const light = v('paper') === 'clair';
  // White paper (less ink): stripes keep the colour, words and lines take the dark one.
  const stripe = light ? scheme.bg : scheme.ink;
  const word = light ? (scheme.ink === WHITE ? scheme.bg : DARK) : scheme.ink;
  const drawing = v('drawing') || 'triangle-alert';
  const pattern = v('pattern');
  const texts = [v('text'), v('text2')].map((x) => String(x || '').trim().toLocaleUpperCase(locale)).filter(Boolean);
  const n = Math.min(5, Math.max(3, Number(v('strips')) || 4));
  const M = 34; // about 7 mm: home printers leave the edge blank
  const gap = 26;
  const H = (1000 - 2 * M - (n - 1) * gap) / n;
  const W = 1414 - 2 * M;
  for (let i = 0; i < n; i++) {
    const y = M + i * (H + gap);
    if (!light) s.rect(M, y, W, H, { fill: scheme.bg });
    let x0 = M;
    let x1 = M + W;
    let top = y;
    let bottom = y + H;
    if (pattern === 'bords') {
      const b = H * 0.17;
      s.stripes(M, y, W, b, stripe, b * 0.9);
      s.stripes(M, y + H - b, W, b, stripe, b * 0.9);
      s.line(M, y + b, M + W, y + b, 3, word);
      s.line(M, y + H - b, M + W, y + H - b, 3, word);
      top = y + b;
      bottom = y + H - b;
    } else if (pattern === 'blocs') {
      const b = H * 0.95;
      s.stripes(M, y, b, H, stripe, H * 0.16);
      s.stripes(M + W - b, y, b, H, stripe, H * 0.16);
      s.line(M + b, y, M + b, y + H, 3, word);
      s.line(M + W - b, y, M + W - b, y + H, 3, word);
      x0 = M + b;
      x1 = M + W - b;
    } else {
      s.line(M, y + H * 0.08, M + W, y + H * 0.08, 3, word);
      s.line(M, y + H * 0.92, M + W, y + H * 0.92, 3, word);
    }
    if (light) s.rect(M, y, W, H, { stroke: word, w: 4 });

    const mid = (top + bottom) / 2;
    const cx = (x0 + x1) / 2;
    const avail = x1 - x0 - 40;
    let size = 0.5 * (bottom - top);
    const text = texts.length ? texts[i % texts.length] : '';
    if (!text) {
      let d = size * 1.05;
      const sp = size * 0.45;
      if (d > avail) d = avail;
      const m = Math.max(1, Math.floor((avail + sp) / (d + sp)));
      const startX = cx - (m * d + (m - 1) * sp) / 2 + d / 2;
      for (let j = 0; j < m; j++) s.icon(drawing, startX + j * (d + sp), mid, d, word, { stroke: 2.2 });
      continue;
    }
    let tw = s.width(text, size, 'bungee');
    // Pattern: drawing, text, drawing, text, drawing… as many texts as fit.
    const total = (k, tws, d, sp) => (k + 1) * d + k * tws + 2 * k * sp;
    let d = size * 1.05;
    let sp = size * 0.45;
    let k = 1;
    while (total(k + 1, tw, d, sp) <= avail) k++;
    if (total(1, tw, d, sp) > avail) {
      const f = avail / total(1, tw, d, sp);
      size *= f;
      tw *= f;
      d *= f;
      sp *= f;
    }
    let x = cx - total(k, tw, d, sp) / 2;
    for (let j = 0; j <= k; j++) {
      s.icon(drawing, x + d / 2, mid, d, word, { stroke: 2.2 });
      x += d + sp;
      if (j < k) {
        s.text(text, x + tw / 2, mid, size, 'bungee', { color: word, align: 'center', baseline: 'middle' });
        x += tw + sp;
      }
    }
  }
  return { items: s.items, overflow: false };
}

// ---------- Cut-outs: stones for the floor game, stains and little poops ----------
// Shapes are cut out one by one: each lives alone in a cell of a grid inside the margin (about
// 7 mm: home printers leave the edge blank), so they never touch each other nor the page edge.
// Every shape is random but seeded by its place on the sheet: the same sheet every time.

const mix = (a, b, share) => rgbToHex(hexToRgb(a).map((c, i) => c + (hexToRgb(b)[i] - c) * share));
const shade = (hex, k) => rgbToHex(hexToRgb(hex).map((c) => c * k));
const TAU = Math.PI * 2;

/** The smallest width (mm) of a cell for each size: A4 upright holds 2, 6 or 24 of them. */
const CUT_MM = { grand: 130, moyen: 85, petit: 46 };

/** The grid of cells of a sheet of cut-outs, in units of a sheet 1000 wide (and as high as the page). */
function cutGrid(page, size) {
  const u = (1000 * MM) / page.w; // units in a millimetre
  const refH = (1000 * page.h) / page.w;
  const M = Math.min(7 * u, 50);
  const w = 1000 - 2 * M;
  const h = refH - 2 * M;
  const target = (CUT_MM[size] || CUT_MM.moyen) * u;
  const cols = Math.max(1, Math.floor(w / target + 1e-6));
  const rows = Math.max(1, Math.floor(h / target + 1e-6));
  return { refH, M, u, cols, rows, cw: w / cols, ch: h / rows, gap: 4 * u };
}

/** A closed polygon rounded off: every corner is cut (Chaikin), `times` times. */
function rounded(points, times = 1, cut = 0.25) {
  let pts = points;
  for (let t = 0; t < times; t++) {
    const out = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      out.push([p[0] + (q[0] - p[0]) * cut, p[1] + (q[1] - p[1]) * cut], [p[0] + (q[0] - p[0]) * (1 - cut), p[1] + (q[1] - p[1]) * (1 - cut)]);
    });
    pts = out;
  }
  return pts;
}

/** The points stretched so that their bounding box is exactly [-1, 1] on both axes. */
function unitBox(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return points.map(([x, y]) => [(2 * (x - x0)) / (x1 - x0 || 1) - 1, (2 * (y - y0)) / (y1 - y0 || 1) - 1]);
}

/** An ellipse (or a rounded box with `power` below 1) as a polygon. */
function ellipse(cx, cy, rx, ry, rot = 0, power = 1, n = 40) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const x = rx * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** power;
    const y = ry * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** power;
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}

/** A rock: 7 to 10 corners at uneven distances, rounded off. */
function rockShape(rng) {
  const m = 7 + Math.floor(rng() * 4);
  const pts = Array.from({ length: m }, (_, i) => {
    const a = ((i + (rng() - 0.5) * 0.55) / m) * TAU;
    const r = 0.7 + 0.3 * rng();
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  return unitBox(rounded(rounded(pts, 1, 0.3), 1, 0.18));
}

/** A puddle: a round shape with a few soft lobes. */
function puddleShape(rng) {
  const lobes = [2, 3, 4, 5].map((k) => [k, (0.3 / k) * (0.6 + rng()), rng() * TAU]);
  const n = 96;
  return unitBox(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const r = lobes.reduce((sum, [k, amp, phase]) => sum + amp * Math.cos(k * a + phase), 1);
    return [Math.cos(a) * r, Math.sin(a) * r];
  }));
}

/** A cushion: a plump square, uneven. */
function cushionShape(rng) {
  const wob = [2, 3].map((k) => [k, 0.025 * rng(), rng() * TAU]);
  const n = 64;
  return unitBox(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const r = wob.reduce((sum, [k, amp, phase]) => sum + amp * Math.cos(k * a + phase), 1);
    const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62;
    const y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.62;
    const pinch = 1 - 0.07 * Math.abs(Math.sin(2 * a)); // the corners are a little pulled in
    return [x * r * pinch, y * r * pinch];
  }));
}

const ROCKS = ['#a9a196', '#b9b1a4', '#978e81', '#b3a99b', '#a59880', '#9c9a99'];

/** Text of the stones: as big as it can be on one or two lines inside the box. */
function fitStoneText(s, text, font, maxW, maxH, start) {
  for (let size = start; size > 4; size *= 0.92) {
    const lines = s.wrap(text, size, font, maxW);
    if (lines.length <= 2 && lines.length * size * 1.1 <= maxH) return { lines, size };
  }
  return { lines: [text], size: 4 };
}

/** Stones for the floor-is-lava game: rocks, puddles of lava or cushions, to cut out and lay on the floor. */
function stones(state, page, ink, v) {
  const g = cutGrid(page, v('size'));
  const s = sheet(page, 1000, g.refH);
  const kind = v('kind');
  const light = v('paper') === 'clair';
  const mark = v('mark');
  const text = String(v('text') || '').trim().toLocaleUpperCase(locale);
  const kindIndex = ['rochers', 'lave', 'coussins'].indexOf(kind);
  const accents = ink.lines;
  let n = 0;
  for (let row = 0; row < g.rows; row++) {
    for (let col = 0; col < g.cols; col++, n++) {
      const rng = mulberry32(4001 + n * 7919 + kindIndex * 104729);
      // The stone fills most of its cell: its own size and place vary a little.
      const ax0 = g.cw / 2 - g.gap;
      const ay0 = g.ch / 2 - g.gap;
      const ax = ax0 * (0.8 + 0.2 * rng());
      const ay = ay0 * (0.8 + 0.2 * rng());
      const cx = g.M + (col + 0.5) * g.cw + (rng() - 0.5) * 2 * (ax0 - ax);
      const cy = g.M + (row + 0.5) * g.ch + (rng() - 0.5) * 2 * (ay0 - ay);
      const P = (pts) => pts.map(([x, y]) => [cx + x * ax, cy + y * ay]);
      const small = Math.min(ax, ay);
      const lw = Math.max(2.5, Math.min(6, small * 0.035));
      let markColor = '#3b342d';
      if (kind === 'lave') {
        const outline = puddleShape(rng);
        if (light) {
          s.shape(P(outline), { stroke: '#c62d14', w: lw });
          s.shape(P(outline.map(([x, y]) => [x * 0.76, y * 0.76])), { stroke: '#f08a1c', w: lw * 0.7 });
          s.shape(P(outline.map(([x, y]) => [x * 0.42, y * 0.42])), { stroke: '#f6c026', w: lw * 0.6 });
          markColor = '#c62d14';
        } else {
          s.shape(P(outline), { fill: '#e2431c', stroke: '#8f1d0c', w: lw });
          s.shape(P(outline.map(([x, y]) => [x * 0.78 - 0.02, y * 0.78 - 0.03])), { fill: '#ff8a1f' });
          s.shape(P(outline.map(([x, y]) => [x * 0.5 - 0.03, y * 0.5 - 0.04])), { fill: '#ffd23f' });
          markColor = '#4a1006';
        }
        // bubbles of hot lava
        for (let b = 0; b < 4; b++) {
          const a = rng() * TAU;
          const d = 0.42 + 0.28 * rng();
          const r = small * (0.05 + 0.05 * rng());
          const bx = cx + Math.cos(a) * d * ax * 0.85;
          const by = cy + Math.sin(a) * d * ay * 0.85;
          if (light) s.circle(bx, by, r, { stroke: '#f08a1c', w: lw * 0.6 });
          else s.circle(bx, by, r, { fill: '#ffe680', alpha: 0.9 });
        }
      } else if (kind === 'coussins') {
        const outline = cushionShape(rng);
        const color = mix(accents[(n + Math.floor(rng() * accents.length)) % accents.length], WHITE, 0.2);
        const dark = relativeLuminance(color) < 0.3;
        if (light) {
          s.shape(P(outline), { stroke: color, w: lw });
          markColor = color;
        } else {
          s.shape(P(outline), { fill: color, stroke: shade(color, 0.6), w: lw });
          markColor = dark ? WHITE : shade(color, 0.35);
        }
        // stitches all around, a little inside
        const inner = P(outline.map(([x, y]) => [x * 0.86, y * 0.86]));
        for (let i = 0; i < inner.length; i += 2) {
          const [a, b] = [inner[i], inner[(i + 1) % inner.length]];
          s.line(a[0], a[1], b[0], b[1], lw * 0.55, light ? color : dark ? mix(color, WHITE, 0.55) : shade(color, 0.6));
        }
        if (mark === 'rien' && !text) {
          // a button in the middle, with its four tufts
          const r = small * 0.07;
          s.circle(cx, cy, r, { fill: light ? WHITE : shade(color, 0.6), stroke: light ? color : null, w: lw * 0.7 });
          for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) s.line(cx + dx * r * 1.3, cy + dy * r * 1.3, cx + dx * r * 4, cy + dy * r * 4, lw * 0.5, light ? color : shade(color, 0.6));
        }
      } else {
        const outline = rockShape(rng);
        const tone = ROCKS[Math.floor(rng() * ROCKS.length)];
        if (light) {
          s.shape(P(outline), { stroke: '#555a62', w: lw });
          s.shape(P(outline.map(([x, y]) => [x * 0.8 - 0.03, y * 0.8 - 0.04])), { stroke: '#555a62', w: lw * 0.4, alpha: 0.45 });
          markColor = '#555a62';
        } else {
          s.shape(P(outline), { fill: tone, stroke: shade(tone, 0.5), w: lw });
          s.shape(P(outline.map(([x, y]) => [x * 0.8 - 0.03, y * 0.8 - 0.04])), { fill: mix(tone, WHITE, 0.35), alpha: 0.55 });
          for (let b = 0; b < 6; b++) {
            const a = rng() * TAU;
            const d = 0.35 + 0.5 * rng();
            s.circle(cx + Math.cos(a) * d * ax * 0.9, cy + Math.sin(a) * d * ay * 0.9, small * (0.012 + 0.02 * rng()), { fill: shade(tone, 0.45), alpha: 0.4 });
          }
        }
        // cracks from the edge toward the middle, a shine on the upper left
        const crackColor = light ? '#555a62' : shade(tone, 0.4);
        for (let c = 0, count = text ? 0 : 1 + Math.floor(rng() * 3); c < count; c++) {
          const a0 = rng() * TAU;
          let x = Math.cos(a0) * 0.62;
          let y = Math.sin(a0) * 0.62;
          let a = a0 + Math.PI;
          const path = [[x, y]];
          for (let j = 0, steps = 4 + Math.floor(rng() * 2); j < steps; j++) {
            a += (rng() - 0.5) * 1.3;
            x += Math.cos(a) * 0.075;
            y += Math.sin(a) * 0.075;
            path.push([x, y]);
          }
          s.poly(P(path), lw * 0.75, crackColor);
        }
        const shine = Array.from({ length: 8 }, (_, i) => {
          const a = -2.5 + (i / 7) * 0.7;
          return [Math.cos(a) * 0.66, Math.sin(a) * 0.66];
        });
        s.poly(P(shine), lw * 1.1, light ? '#555a62' : WHITE, { alpha: light ? 0.5 : 0.7 });
      }
      // a word, a number or footprints in the middle
      if (text) {
        const { lines, size } = fitStoneText(s, text, 'bungee', ax * 1.3, ay * 1.1, small * 0.5);
        lines.forEach((line, i) => s.text(line, cx, cy + (i - (lines.length - 1) / 2) * size * 1.1, size, 'bungee', { color: markColor, align: 'center', baseline: 'middle', maxW: ax * 1.5 }));
      } else if (mark === 'numero') {
        s.text(String(n + 1), cx, cy, small * 0.7, 'bungee', { color: markColor, align: 'center', baseline: 'middle', maxW: ax * 1.2, alpha: 0.9 });
      } else if (mark === 'pas') {
        s.icon('footprints', cx, cy, small * 0.8, markColor, { stroke: 2.2, rot: (rng() - 0.5) * 0.5, alpha: 0.85 });
      }
    }
  }
  return { items: s.items, overflow: false };
}

// The colours of the stains and the poops.
const STAINS = {
  marron: { main: '#7b4a22', dark: '#4a2a12', light: '#b27a45' },
  vert: { main: '#7cc23a', dark: '#4a8a1a', light: '#c6ee8a' },
  rouge: { main: '#d42a22', dark: '#8a130e', light: '#ff8272' },
};

/** A splash: a round body with long spikes, and drops beyond the tips. Fits in the unit circle. */
function splashShape(rng) {
  const soft = [2, 3, 4].map((k) => [k, 0.025 + 0.03 * rng(), rng() * TAU]);
  const count = 7 + Math.floor(rng() * 5);
  const spikes = Array.from({ length: count }, (_, i) => ({ a: ((i + rng() * 0.7) / count) * TAU, len: 0.2 + 0.3 * rng(), w: 0.14 + 0.1 * rng() }));
  const body = (a) => soft.reduce((sum, [k, amp, phase]) => sum + amp * Math.cos(k * a + phase), 0.46);
  const gap = (a, b) => ((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const radius = (a) => spikes.reduce((sum, sp) => sum + sp.len * Math.exp(-(gap(a, sp.a) ** 2) / sp.w ** 2), body(a));
  const n = 200;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const r = radius(a);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const drops = [];
  const addDrop = (a, r, d) => {
    const drop = [Math.cos(a) * d, Math.sin(a) * d, r];
    if (drops.every(([x, y, q]) => Math.hypot(x - drop[0], y - drop[1]) > q + r + 0.03)) drops.push(drop);
  };
  for (const sp of spikes) {
    if (rng() < 0.6) {
      const r = 0.035 + 0.04 * rng();
      addDrop(sp.a, r, radius(sp.a) + 0.05 + r);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = rng() * TAU;
    const r = 0.02 + 0.03 * rng();
    addDrop(a, r, radius(a) + 0.07 + r + 0.12 * rng());
  }
  const extent = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)), ...drops.map(([x, y, r]) => Math.hypot(x, y) + r));
  const minBody = Math.min(...Array.from({ length: 72 }, (_, i) => body((i / 72) * TAU)));
  return { pts: pts.map(([x, y]) => [x / extent, y / extent]), drops: drops.map(([x, y, r]) => [x / extent, y / extent, r / extent]), eye: minBody / extent };
}

/** A fly: a dark body, two pale wings. */
function drawFly(s, x, y, size, rot) {
  for (const side of [-1, 1]) s.shape(ellipse(x + side * size * 0.28, y - size * 0.34, size * 0.38, size * 0.17, side * -0.9 + rot * 0.3), { fill: '#eaf2fb', stroke: '#4b5563', w: Math.max(1.5, size * 0.07) });
  s.shape(ellipse(x, y, size * 0.34, size * 0.24, rot), { fill: '#2b2b2b' });
  s.circle(x - Math.cos(rot) * size * 0.34, y - Math.sin(rot) * size * 0.34, size * 0.17, { fill: '#2b2b2b' });
  s.circle(x - Math.cos(rot) * size * 0.4, y - Math.sin(rot) * size * 0.4 - size * 0.06, size * 0.06, { fill: '#e11d48' });
}

/** Stains and little poops to cut out and stick on walls: splashes of mud, slime or ketchup, cute poops with flies. */
function stains(state, page, ink, v) {
  const g = cutGrid(page, v('size'));
  const s = sheet(page, 1000, g.refH);
  const kind = v('kind');
  const light = v('paper') === 'clair';
  const faces = v('faces') !== 'non';
  const main0 = ink.lines[0];
  const col = STAINS[v('color')] || { main: main0, dark: shade(main0, 0.55), light: mix(main0, WHITE, 0.45) };
  const line = light ? col.main : col.dark;
  let n = 0;
  for (let row = 0; row < g.rows; row++) {
    for (let c = 0; c < g.cols; c++, n++) {
      const rng = mulberry32(9001 + n * 7919 + ['taches', 'crottes', 'melange'].indexOf(kind) * 104729);
      const cx = g.M + (c + 0.5) * g.cw;
      const cy = g.M + (row + 0.5) * g.ch;
      const S0 = Math.min(g.cw / 2 - g.gap, g.ch / 2 - g.gap); // radius of the biggest circle of the cell
      const lw = Math.max(2.5, Math.min(6, S0 * 0.035));
      const poop = kind === 'crottes' || (kind === 'melange' && (row + c) % 2 === 1);
      if (!poop) {
        const sp = splashShape(rng);
        const R = S0 * (0.92 + 0.08 * rng());
        const P = (pts) => pts.map(([x, y]) => [cx + x * R, cy + y * R]);
        if (light) {
          s.shape(P(sp.pts), { stroke: col.main, w: lw });
          for (const [x, y, r] of sp.drops) s.circle(cx + x * R, cy + y * R, r * R, { stroke: col.main, w: lw * 0.8 });
        } else {
          s.shape(P(sp.pts), { fill: col.main, stroke: col.dark, w: lw * 0.7 });
          s.shape(P(sp.pts.map(([x, y]) => [x * 0.5 - 0.03, y * 0.5 - 0.03])), { fill: col.dark, alpha: 0.22 });
          s.shape(P(ellipse(-0.17, -0.2, 0.13, 0.06, -0.7, 1, 20)), { fill: WHITE, alpha: 0.4 });
          for (const [x, y, r] of sp.drops) s.circle(cx + x * R, cy + y * R, r * R, { fill: col.main, stroke: col.dark, w: lw * 0.6 });
        }
        if (faces) {
          // two googly eyes in the body
          const e = sp.eye * R;
          for (const side of [-1, 1]) {
            const ex = cx + side * e * 0.5;
            const ey = cy - e * 0.1;
            s.circle(ex, ey, e * 0.42, { fill: WHITE, stroke: '#222', w: lw * 0.6 });
            s.circle(ex - side * e * 0.06 + (rng() - 0.5) * e * 0.1, ey + e * 0.12, e * 0.2, { fill: '#222' });
          }
        }
        continue;
      }
      // A cute poop: three swirls and a curl, drawn from the bottom up (a box of 2 x 2 around the middle).
      const S = S0 * (0.9 + 0.05 * rng());
      const flip = rng() < 0.5 ? -1 : 1; // the curl leans one way or the other
      const P = (pts) => pts.map(([x, y]) => [cx + x * flip * S, cy + y * S]);
      const tiers = [
        ellipse(0, 0.62, 1, 0.38, 0, 0.75),
        ellipse(0.02, 0.18, 0.74, 0.3, 0, 0.75),
        ellipse(-0.02, -0.2, 0.5, 0.26, 0, 0.75),
        rounded([[-0.34, -0.3], [-0.3, -0.55], [-0.14, -0.78], [0.14, -1], [0.16, -0.84], [0.32, -0.66], [0.34, -0.3]], 2, 0.25),
      ];
      const fills = [mix(col.main, col.dark, 0.3), col.main, mix(col.main, col.light, 0.25), mix(col.main, col.light, 0.4)];
      tiers.forEach((pts, i) => s.shape(P(pts), { fill: light ? WHITE : fills[i], stroke: line, w: lw }));
      if (!light) {
        // a shine on each swirl
        s.poly(P([[-0.8, 0.45], [-0.88, 0.55], [-0.9, 0.66], [-0.84, 0.78]]), lw * 0.9, WHITE, { alpha: 0.45 });
        s.poly(P([[-0.2, -0.5], [-0.14, -0.62], [-0.06, -0.74]]), lw * 0.9, WHITE, { alpha: 0.5 });
      }
      if (faces) {
        for (const side of [-1, 1]) {
          s.circle(cx + side * 0.27 * S, cy + 0.1 * S, 0.15 * S, { fill: WHITE, stroke: '#222', w: lw * 0.7 });
          s.circle(cx + (side * 0.27 + 0.03 * flip) * S, cy + 0.13 * S, 0.075 * S, { fill: '#222' });
        }
        const smile = Array.from({ length: 12 }, (_, i) => {
          const a = 0.3 + (i / 11) * (Math.PI - 0.6);
          return [Math.cos(a) * 0.17, 0.24 + Math.sin(a) * 0.14];
        });
        s.poly(P(smile), lw * 0.9, '#222');
        if (!light) for (const side of [-1, 1]) s.circle(cx + side * 0.52 * S, cy + 0.28 * S, 0.07 * S, { fill: '#ff8fa3', alpha: 0.55 });
      }
      if (rng() < 0.65) drawFly(s, cx + 0.8 * flip * S, cy - 0.8 * S, 0.3 * S, 0.3 * flip);
      if (rng() < 0.55) {
        const x0 = cx - 0.7 * flip * S;
        for (const [dx, y1, ph] of [[0, 0.45, 0], [-0.15, 0.35, 1.5]]) {
          s.poly(Array.from({ length: 14 }, (_, i) => [x0 + dx * flip * S + Math.sin(i * 0.9 + ph) * 0.05 * S, cy - y1 * S - (i / 13) * 0.5 * S]), lw * 0.9, '#6aa84f', { alpha: 0.9 });
        }
      }
    }
  }
  return { items: s.items, overflow: false };
}

function polaroid(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const nights = albumNights(state);
  const n = Math.min(Math.max(0, state.card || 0), Math.max(0, nights.length - 1));
  const night = nights[n];
  s.text(v('title'), 500, 110, 46, 'dancing', { weight: 700, color: accent, align: 'center', maxW: 860 });
  s.rect(110, 170, 780, 1080, { r: 10, stroke: '#c9ced6', w: 3 });
  s.photo(150, 210, 700, 700, { key: night ? albumKey(night) : null, color: '#c9ced6', w: 2, label: night ? '' : t('album.cards.empty'), size: 32 });
  s.rect(380, 140, 240, 70, { fill: accent, alpha: 0.35 });
  if (night) {
    s.text(t('plan.night.date', { n: nightNumber(state, night), date: dayDate(state, night).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) }), 500, 1000, 46, 'patrick', { color: PEN, align: 'center', maxW: 700 });
    const caption = (state.albumNotes?.[night] || planIdea(state, night)?.title || '').trim();
    s.wrap(caption, 38, 'patrick', 700).slice(0, 3).forEach((line, i) => s.text(line, 500, 1070 + i * 46, 38, 'patrick', { color: PEN, align: 'center', alpha: 0.85 }));
  }
  return { items: s.items, overflow: false };
}

/** A kindness challenge card: a band, the number in a star, the challenge, "done?" with a box and three stars to colour. */
function challengeCard(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const list = v('challenges').split('\n').map((l) => l.trim()).filter(Boolean);
  const n = Math.min(Math.max(0, state.card || 0), Math.max(0, list.length - 1));
  s.rect(30, 30, 940, 1354, { r: 46, stroke: accent, w: 6 });
  s.rect(70, 70, 860, 120, { r: 26, fill: accent });
  s.text(v('title').toLocaleUpperCase(locale), 500, 148, 44, 'bungee', { color: WHITE, align: 'center', maxW: 800 });
  s.icon('star', 500, 430, 380, accent2, { stroke: 1.1 });
  s.text(String(n + 1), 500, 450, 150, 'bungee', { color: accent, align: 'center', baseline: 'middle' });
  let size = 64;
  let lines = s.wrap(list[n] || '', size, 'patrick', 820);
  while (lines.length > 5 && size > 40) {
    size -= 4;
    lines = s.wrap(list[n] || '', size, 'patrick', 820);
  }
  lines.slice(0, 5).forEach((line, i) => s.text(line, 500, 720 + i * size * 1.2, size, 'patrick', { color: PEN, align: 'center' }));
  s.line(120, 1120, 880, 1120, 2, accent, { alpha: 0.4 });
  s.rect(140, 1170, 50, 50, { r: 8, stroke: accent, w: 4 });
  s.text(v('done'), 215, 1210, 40, 'andika', { color: DARK, maxW: 400 });
  for (let i = 0; i < 3; i++) s.icon('star', 700 + i * 80, 1196, 64, accent2, { stroke: 2 });
  if (state.signers?.[0]) s.text(state.signers[0], 860, 1320, 40, 'dancing', { weight: 700, color: PEN, align: 'right', maxW: 500, rot: -0.05 });
  return { items: s.items, overflow: false };
}

/** The front page of the North Pole Gazette: masthead, date and price, headline, photo and caption, two columns with a drop cap, weather and small ads. */
function newspaper(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  s.text(v('name').toLocaleUpperCase(locale), 500, 130, 76, 'playfair', { weight: 900, color: DARK, align: 'center', maxW: 900 });
  s.line(50, 160, 950, 160, 4, DARK);
  s.line(50, 168, 950, 168, 1.5, DARK);
  const day = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  s.text(t('design.news.issue', { n: Math.max(1, Math.min(24, new Date().getDate())) }), 50, 198, 20, 'elite', { color: DARK });
  s.text(day, 500, 198, 20, 'elite', { color: DARK, align: 'center' });
  s.text(t('design.news.price', { price: v('price') }), 950, 198, 20, 'elite', { color: DARK, align: 'right' });
  s.line(50, 214, 950, 214, 1.5, DARK);
  const head = s.wrap(v('headline').toLocaleUpperCase(locale), 66, 'playfair', 900, 700).slice(0, 2);
  head.forEach((line, i) => s.text(line, 500, 295 + i * 74, 66, 'playfair', { weight: 700, color: accent, align: 'center', maxW: 900 }));
  const top = 295 + head.length * 74;
  s.photo(50, top, 560, 420, { color: DARK, w: 2, label: t('photo.placeholder'), size: 26 });
  s.wrap(v('caption'), 20, 'andika', 560).slice(0, 2).forEach((line, i) => s.text(line, 50, top + 450 + i * 26, 20, 'andika', { color: GRAY }));
  // Sidebar: weather and small ads.
  s.rect(640, top, 310, 200, { stroke: DARK, w: 2 });
  s.text(t('design.news.weather'), 795, top + 40, 24, 'bungee', { color: accent, align: 'center', spacing: 3 });
  s.icon('snowflake', 795, top + 100, 60, accent, { stroke: 2 });
  s.wrap(v('weather'), 22, 'andika', 280).slice(0, 2).forEach((line, i) => s.text(line, 795, top + 160 + i * 26, 22, 'andika', { color: DARK, align: 'center' }));
  s.rect(640, top + 220, 310, 200 + 80, { stroke: DARK, w: 2 });
  s.text(t('design.news.ads'), 795, top + 260, 22, 'bungee', { color: accent, align: 'center', spacing: 2 });
  let ay = top + 300;
  for (const ad of v('ads').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4)) {
    const lines = s.wrap(ad, 19, 'elite', 280).slice(0, 3);
    lines.forEach((line, i) => s.text(line, 655, ay + i * 23, 19, 'elite', { color: DARK }));
    ay += lines.length * 23 + 14;
  }
  // The article in two columns, a drop cap in front.
  const y0 = top + 530;
  s.line(50, y0 - 30, 950, y0 - 30, 1.5, DARK);
  const text = v('article');
  const first = text.charAt(0);
  s.text(first, 50, y0 + 70, 110, 'playfair', { weight: 900, color: accent });
  const capW = s.width(first, 110, 'playfair', 900) + 12;
  const words = text.slice(1);
  const colW = 430;
  const lh = 30;
  const maxLines = Math.floor((1360 - y0) / lh);
  const lines = [];
  // The first three lines leave room for the drop cap.
  let rest = words;
  for (let i = 0; i < 3 && rest; i++) {
    const [line, more] = takeLine(s, rest, 22, colW - capW);
    lines.push({ text: line, x: 50 + capW });
    rest = more;
  }
  while (rest && lines.length < maxLines * 2) {
    const [line, more] = takeLine(s, rest, 22, colW);
    lines.push({ text: line, x: null });
    rest = more;
  }
  lines.forEach((l, i) => {
    const col = i < maxLines ? 0 : 1;
    const row = col ? i - maxLines : i;
    const x = l.x !== null ? l.x : col ? 520 : 50;
    s.text(l.text, x, y0 + 24 + row * lh, 22, 'andika', { color: DARK });
  });
  s.line(500, y0, 500, 1360, 1, DARK, { alpha: 0.5 });
  return { items: s.items, overflow: !!rest };
}

/** The words that fit on one line of `width`, and what is left. */
function takeLine(s, text, size, width) {
  const words = text.trim().split(/[ \t]+/);
  let line = '';
  let k = 0;
  for (; k < words.length; k++) {
    const next = line ? `${line} ${words[k]}` : words[k];
    if (line && s.width(next, size, 'andika') > width) break;
    line = next;
  }
  return [line, words.slice(k).join(' ')];
}

/** Elf-sized things to cut out: a door, mini book covers, little signs or footprints. */
function miniatures(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const kind = v('kind');
  const list = (key) => v(key).split('\n').map((l) => l.trim()).filter(Boolean);
  if (kind === 'door') {
    // An arched door with its frame, panels, knob, a little window, a mat and a name plate.
    s.arch(230, 260, 540, 900, accent, 10);
    s.arch(270, 300, 460, 860, accent, 3);
    s.circle(500, 420, 70, { stroke: accent, w: 5 });
    s.line(430, 420, 570, 420, 3, accent);
    s.line(500, 350, 500, 490, 3, accent);
    for (const y of [560, 820]) s.rect(320, y, 360, 220, { r: 14, stroke: accent, w: 3 });
    s.circle(660, 800, 22, { fill: accent2 });
    s.rect(380, 1060, 240, 70, { r: 10, stroke: accent2, w: 3 });
    s.text(v('name'), 500, 1106, 34, 'dancing', { weight: 700, color: PEN, align: 'center', maxW: 220 });
    s.rect(180, 1180, 640, 110, { r: 30, stroke: accent2, w: 5 });
    s.text(t('design.mini.welcome'), 500, 1250, 44, 'bungee', { color: accent2, align: 'center', maxW: 600 });
    s.icon(elf, 500, 180, 90, accent2, { stroke: 2 });
    s.text(t('design.mini.cut'), 500, 1370, 20, 'andika', { color: GRAY, align: 'center' });
  } else if (kind === 'books') {
    // Six covers to fold around a little box: front, spine, back.
    list('books').slice(0, 6).forEach((title, i) => {
      const x = 60 + (i % 2) * 450;
      const y = 80 + Math.floor(i / 2) * 430;
      const color = ink.lines[i % ink.lines.length];
      s.rect(x, y, 420, 400, { r: 8, stroke: color, w: 4 });
      s.line(x + 180, y, x + 180, y + 400, 2, color, { dash: [8, 8] });
      s.line(x + 240, y, x + 240, y + 400, 2, color, { dash: [8, 8] });
      s.wrap(title, 30, 'playfair', 160, 700).slice(0, 4).forEach((line, k) => s.text(line, x + 330, y + 120 + k * 36, 30, 'playfair', { weight: 700, color, align: 'center', maxW: 160 }));
      s.icon(elf, x + 330, y + 320, 60, color, { stroke: 2 });
      s.text(title, x + 210, y + 200, 22, 'andika', { color, align: 'center', rot: -Math.PI / 2, baseline: 'middle', maxW: 360 });
      s.icon('star', x + 90, y + 200, 50, color, { stroke: 2, alpha: 0.5 });
    });
  } else if (kind === 'signs') {
    // Little arrow signs on a post, to stick on a toothpick.
    list('signs').slice(0, 8).forEach((text, i) => {
      const x = 60 + (i % 2) * 450;
      const y = 90 + Math.floor(i / 2) * 320;
      const color = ink.lines[i % ink.lines.length];
      s.arrowSign(x, y, 420, 150, i % 2 === 0, color, 5);
      s.text(text, x + 210, y + 92, 40, state.fontId, { color, align: 'center', maxW: 320 });
      s.line(x + 210, y + 150, x + 210, y + 270, 6, GRAY, { dash: [14, 10] });
    });
  } else {
    // Footprints to cut out, along a winding path.
    for (let i = 0; i < 14; i++) {
      const x = 180 + (i % 2) * 120 + Math.sin(i / 2) * 280 + 220;
      const y = 120 + i * 90;
      s.icon('footprints', x, y, 110, accent, { stroke: 2, rot: 0.35 * Math.cos(i / 2) });
    }
    s.text(t('design.mini.cut'), 500, 1380, 20, 'andika', { color: GRAY, align: 'center' });
  }
  return { items: s.items, overflow: false };
}

/** The elf's mission report to Santa, filled from the app: the nights, the mischief done, the photos, a verdict, a note. */
function missionReport(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const agent = state.signers?.[0] || '';
  const done = (state.doneIdeas || []).map((id) => allIdeas(state).find((i) => i.id === id)).filter(Boolean);
  const planned = plannedCount(state);
  s.rect(40, 40, 920, 1334, { stroke: DARK, w: 3 });
  s.text(v('title'), 80, 140, 64, 'bungee', { color: DARK, maxW: 580 });
  s.text(v('to'), 80, 192, 26, 'elite', { color: GRAY, maxW: 620 });
  s.rect(690, 80, 240, 90, { r: 8, stroke: accent, w: 5 });
  s.text(t('design.report.secret'), 810, 140, 34, 'bungee', { color: accent, align: 'center', rot: -0.12, maxW: 220 });
  s.line(80, 226, 920, 226, 3, DARK);
  s.text(t('design.report.agent'), 80, 280, 24, 'elite', { color: GRAY });
  s.text(agent, 300, 280, 36, 'dancing', { weight: 700, color: PEN, maxW: 600 });
  s.text(t('design.report.date', { date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }), 80, 326, 24, 'elite', { color: DARK });
  const stats = [
    [String(done.length), t('design.report.done')],
    [String(planned), t('design.report.planned')],
    [String(albumNights(state).length), t('design.report.photos')],
    [String((state.favIdeas || []).length), t('design.report.favorites')],
  ];
  stats.forEach(([n, label], i) => {
    const x = 80 + i * 212;
    s.rect(x, 370, 196, 160, { r: 14, stroke: accent, w: 3 });
    s.text(n, x + 98, 465, 72, 'bungee', { color: accent, align: 'center' });
    s.text(label, x + 98, 508, 18, 'andika', { color: GRAY, align: 'center', maxW: 180 });
  });
  s.text(t('design.report.mischief'), 80, 600, 26, 'bungee', { color: DARK, spacing: 2 });
  if (!done.length) s.text(t('design.report.none'), 80, 650, 30, 'patrick', { color: GRAY, maxW: 840 });
  done.slice(0, 9).forEach((idea, i) => {
    const x = 80 + (i % 2) * 430;
    const y = 650 + Math.floor(i / 2) * 50;
    s.checkbox(x, y - 26, 30, accent, PEN);
    s.text(idea.title, x + 44, y, 28, 'patrick', { color: PEN, maxW: 370 });
  });
  const vy = 920;
  s.text(t('design.report.verdict'), 80, vy, 26, 'bungee', { color: DARK, spacing: 2 });
  const options = v('verdict').split('/').map((o) => o.trim()).filter(Boolean).slice(0, 3);
  options.forEach((option, i) => {
    const y = vy + 56 + i * 52;
    if (i === options.length - 1) s.checkbox(80, y - 28, 32, accent, PEN);
    else s.rect(80, y - 28, 32, 32, { r: 6, stroke: accent, w: 2.5 });
    s.text(option, 130, y, 30, 'patrick', { color: PEN, maxW: 780 });
  });
  s.text(t('design.report.note'), 80, 1170, 26, 'bungee', { color: DARK, spacing: 2 });
  s.wrap(v('note'), 30, 'patrick', 840).slice(0, 3).forEach((line, i) => s.text(line, 80, 1216 + i * 38, 30, 'patrick', { color: PEN }));
  s.circle(840, 1250, 80, { stroke: accent2, w: 4, alpha: 0.7 });
  s.ring(`${t('design.report.stamp')} ✦ `, 840, 1250, 62, 15, 'andika', accent2, { rot: -0.3, alpha: 0.75 });
  s.icon('star', 840, 1250, 46, accent2, { stroke: 2, alpha: 0.75 });
  return { items: s.items, overflow: false };
}

/**
 * A little book folded from one sheet (8 pages): the cover, six photos of the album with their
 * date and caption, the back. Classic layout: top row upside down 5 4 3 2, bottom row 6 7 8 1,
 * a cut in the middle of the centre fold.
 */
function zine(state, page, ink, v) {
  const s = sheet(page, 1414, 1000);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const W = 1414 / 4;
  const H = 500;
  const nights = albumNights(state);
  const order = [[5, 4, 3, 2], [6, 7, 8, 1]];
  // A panel drawn upright, or upside down for the top row: coordinates are turned around its centre.
  const panel = (number, col, row) => {
    const flip = row === 0;
    const x0 = col * W;
    const y0 = row * H;
    const P = (x, y) => (flip ? [x0 + W - x, y0 + H - y] : [x0 + x, y0 + y]);
    const rot = flip ? Math.PI : 0;
    const text = (str, x, y, size, font, o = {}) => {
      const [px, py] = P(x, y);
      s.text(str, px, py, size, font, { ...o, rot });
    };
    const box = (x, y, w, h) => (flip ? [x0 + W - x - w, y0 + H - y - h, w, h] : [x0 + x, y0 + y, w, h]);
    if (number === 1) {
      const [cx, cy] = P(W / 2, 200);
      s.circle(cx, cy, 90, { stroke: accent, w: 5 });
      s.icon(elf, cx, cy, 110, accent, { stroke: 2, rot });
      text(v('title'), W / 2, 360, 40, 'dancing', { weight: 700, color: accent, align: 'center', maxW: W - 40 });
      text(String(seasonOf(state)), W / 2, 420, 28, 'bungee', { color: accent2, align: 'center' });
    } else if (number === 8) {
      text(v('back'), W / 2, 230, 34, 'dancing', { weight: 700, color: accent, align: 'center', maxW: W - 40 });
      const [cx, cy] = P(W / 2, 320);
      s.icon(sparkOf(state), cx, cy, 60, accent2, { stroke: 2, rot });
    } else {
      const night = nights[number - 2];
      const [bx, by, bw, bh] = box(30, 40, W - 60, 300);
      s.photo(bx, by, bw, bh, { key: night ? albumKey(night) : null, color: '#c9ced6', w: 2, label: night ? '' : t('design.zine.photo'), size: 20, flip });
      if (night) {
        text(dayDate(state, night).toLocaleDateString(locale, { day: 'numeric', month: 'long' }), W / 2, 385, 26, 'patrick', { color: PEN, align: 'center' });
        const caption = (state.albumNotes?.[night] || planIdea(state, night)?.title || '').trim();
        s.wrap(caption, 22, 'patrick', W - 50).slice(0, 2).forEach((line, i) => text(line, W / 2, 420 + i * 28, 22, 'patrick', { color: PEN, align: 'center', alpha: 0.85 }));
      }
    }
    text(String(number), W / 2, H - 14, 16, 'andika', { color: GRAY, align: 'center' });
  };
  order.forEach((row, r) => row.forEach((number, c) => panel(number, c, r)));
  // Folds (light dots) and the cut in the middle (dashed, with its scissors line).
  for (let c = 1; c < 4; c++) s.line(c * W, 0, c * W, 1000, 1, '#c3c9d0', { dash: [2, 10] });
  s.line(0, H, W, H, 1, '#c3c9d0', { dash: [2, 10] });
  s.line(3 * W, H, 1414, H, 1, '#c3c9d0', { dash: [2, 10] });
  s.line(W, H, 3 * W, H, 2.5, accent, { dash: [14, 10] });
  s.text(t('design.zine.cut'), 707, H - 10, 16, 'andika', { color: accent, align: 'center' });
  return { items: s.items, overflow: false };
}

/** A notepad to fill in by hand: a title, then lines each starting with a box, a star, a heart, a number or a dot. */
function notepad(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(60, 80, 880, 1294, { r: 40, stroke: accent, w: 5 });
  for (let i = 0; i < 12; i++) {
    const x = 120 + i * 70;
    s.line(x, 52, x, 100, 5, GRAY);
    s.circle(x, 100, 9, { fill: WHITE, stroke: GRAY, w: 3 });
  }
  s.icon(elf, 850, 215, 130, accent, { stroke: 2 });
  // The title on one line, or two smaller ones; smaller still until it fits in two.
  let tsize = 90;
  let titleLines = s.wrap(v('title'), tsize, state.fontId, 600);
  if (titleLines.length > 1) tsize = 70;
  while ((titleLines = s.wrap(v('title'), tsize, state.fontId, 600)).length > 2 && tsize > 40) tsize -= 5;
  titleLines = titleLines.slice(0, 2);
  titleLines.forEach((line, i) => s.text(line, 450, 230 + i * 85, tsize, state.fontId, { color: accent, align: 'center', maxW: 600 }));
  let y0 = 230 + (titleLines.length - 1) * 85;
  if (v('sub')) {
    y0 += 70;
    s.text(v('sub'), 450, y0, 38, 'patrick', { color: GRAY, align: 'center', maxW: 720 });
  }
  const typed = v('items').split('\n').map((l) => l.trim()).filter(Boolean);
  const count = Math.min(20, Math.max(parseInt(v('lines'), 10) || 10, typed.length));
  const top = y0 + 110;
  const step = (1320 - top) / count;
  const bullet = v('bullet');
  for (let i = 0; i < count; i++) {
    const y = top + (i + 1) * step - 12;
    s.line(210, y, 890, y, 2, GRAY, { alpha: 0.6 });
    const cy = y - 24;
    if (bullet === 'etoile') s.icon('star', 150, cy, 42, accent, { stroke: 2 });
    else if (bullet === 'coeur') s.icon('heart', 150, cy, 42, accent, { stroke: 2 });
    else if (bullet === 'numero') s.text(`${i + 1}.`, 170, y - 6, 36, 'andika', { color: accent, align: 'right' });
    else if (bullet === 'puce') s.circle(150, cy, 8, { fill: accent });
    else s.rect(130, cy - 20, 40, 40, { r: 8, stroke: accent, w: 3 });
    if (typed[i]) s.text(typed[i], 220, y - 8, Math.min(40, step * 0.6), 'patrick', { color: PEN, maxW: 660 });
  }
  return { items: s.items, overflow: false };
}

/** A scoreboard: a column per player, a row per round, the total and the winner. */
function scoreboard(state, page, ink, v) {
  const s = sheet(page, 1414, 1000);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(30, 30, 1354, 940, { r: 30, stroke: accent, w: 5 });
  s.rect(30, 30, 1354, 130, { r: 30, fill: accent });
  s.rect(30, 100, 1354, 60, { fill: accent });
  s.text(v('title').toLocaleUpperCase(locale), 707, 118, 64, 'bungee', { color: WHITE, align: 'center', maxW: 900 });
  s.icon('trophy', 125, 95, 80, WHITE, { stroke: 2 });
  s.icon(elf, 1289, 95, 80, WHITE, { stroke: 2 });
  let ty = 190;
  if (v('game')) {
    s.text(v('game'), 707, 222, 44, 'dancing', { weight: 700, color: accent2, align: 'center', maxW: 1000 });
    ty = 250;
  }
  const names = v('players').split('\n').map((l) => l.trim()).filter(Boolean);
  const cols = Math.min(8, Math.max(names.length, parseInt(v('count'), 10) || 4));
  const rounds = Math.max(1, parseInt(v('rounds'), 10) || 8);
  const winner = v('winner');
  const bottom = winner ? 855 : 930;
  const x0 = 70;
  const x1 = 1344;
  const labelW = 230;
  const cw = (x1 - x0 - labelW) / cols;
  const headH = 80;
  const rh = Math.min(70, (bottom - ty - headH) / (rounds + 1));
  const tableH = headH + rh * (rounds + 1);
  s.rect(x0, ty, x1 - x0, headH, { fill: accent, alpha: 0.12 });
  s.rect(x0, ty + headH + rh * rounds, x1 - x0, rh, { fill: accent, alpha: 0.12 });
  for (let r = 1; r <= rounds; r++) {
    const y = ty + headH + rh * (r - 1);
    s.text(`${v('round')} ${r}`, x0 + 20, y + rh / 2 + 12, Math.min(40, rh * 0.62), 'andika', { color: DARK, maxW: labelW - 30 });
    if (r > 1) s.line(x0, y, x1, y, 1.5, GRAY, { alpha: 0.4 });
  }
  s.icon('star', x0 + labelW / 2, ty + headH / 2, 40, accent2, { stroke: 2 });
  s.text(t('design.scores.total'), x0 + 20, ty + headH + rh * rounds + rh / 2 + 14, Math.min(40, rh * 0.62), 'bungee', { color: accent, maxW: labelW - 30 });
  for (let c = 0; c < cols; c++) {
    const x = x0 + labelW + c * cw;
    if (names[c]) s.text(names[c], x + cw / 2, ty + headH / 2 + 14, 44, 'patrick', { color: PEN, align: 'center', maxW: cw - 20 });
    s.line(x, ty, x, ty + tableH, c === 0 ? 4 : 1.5, c === 0 ? accent : GRAY, { alpha: c === 0 ? 1 : 0.5 });
  }
  s.line(x0, ty + headH, x1, ty + headH, 4, accent);
  s.line(x0, ty + headH + rh * rounds, x1, ty + headH + rh * rounds, 4, accent);
  s.rect(x0, ty, x1 - x0, tableH, { stroke: accent, w: 5 });
  if (winner) {
    s.icon('crown', 130, 910, 70, accent2, { stroke: 2 });
    const size = s.text(winner, 190, 925, 48, 'dancing', { weight: 700, color: accent2, maxW: 520 });
    const wx = 190 + s.width(winner, size, 'dancing', 700) + 20;
    s.line(wx, 930, 1300, 930, 2.5, GRAY, { dash: [2, 10] });
  }
  return { items: s.items, overflow: false };
}

/** A restaurant menu written entirely: name, title, sections ("Desserts :") and dishes ("Dish : price"). */
function restaurantMenu(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  s.rect(40, 40, 920, 1334, { r: 20, stroke: accent, w: 5 });
  s.rect(60, 60, 880, 1294, { r: 12, stroke: accent, w: 1.5, alpha: 0.6 });
  const nameLines = s.wrap(v('name'), 100, state.fontId, 760).slice(0, 2);
  const nsize = nameLines.length > 1 ? 80 : 104;
  nameLines.forEach((line, i) => s.text(line, 500, 190 + i * 95, nsize, state.fontId, { color: accent, align: 'center', maxW: 760 }));
  let y = 190 + (nameLines.length - 1) * 95 + 55;
  s.line(250, y, 450, y, 2, accent2, { alpha: 0.8 });
  s.line(550, y, 750, y, 2, accent2, { alpha: 0.8 });
  s.icon(elf, 500, y, 50, accent, { stroke: 2 });
  y += 80;
  s.text(v('title').toLocaleUpperCase(locale), 500, y, 44, 'cinzel', { weight: 700, color: DARK, align: 'center', spacing: 6, maxW: 760 });
  if (v('sub')) {
    y += 55;
    s.text(v('sub'), 500, y, 38, 'dancing', { weight: 700, color: GRAY, align: 'center', maxW: 760 });
  }
  y += 40;
  const lines = v('items').split('\n').map((l) => l.trim()).filter(Boolean);
  const heads = lines.filter((l) => l.endsWith(':')).length;
  const sc = Math.min(1, (1245 - y) / Math.max(1, lines.length * 70 + heads * 40));
  const lh = 70 * sc;
  const size = 40 * sc;
  const L = 120;
  const R = 880;
  for (const line of lines) {
    if (line.endsWith(':')) {
      y += lh + 40 * sc;
      const head = line.slice(0, -1).trim().toLocaleUpperCase(locale);
      const used = s.text(head, 500, y, 34 * sc, 'cinzel', { weight: 700, color: accent, align: 'center', spacing: 4, maxW: 500 });
      const hw = s.width(head, used, 'cinzel', 700, 4) / 2;
      s.line(L, y - 10 * sc, 500 - hw - 25, y - 10 * sc, 2, accent, { alpha: 0.6 });
      s.line(500 + hw + 25, y - 10 * sc, R, y - 10 * sc, 2, accent, { alpha: 0.6 });
      continue;
    }
    y += lh;
    const [name, price] = split(line);
    const priceW = price ? s.width(price, size, 'dancing', 700) : 0;
    const nsz = s.text(name, L, y, size, 'playfair', { color: DARK, maxW: R - L - priceW - 70 });
    if (price) {
      s.text(price, R, y, size, 'dancing', { weight: 700, color: accent2, align: 'right' });
      const nx = L + s.width(name, nsz, 'playfair') + 15;
      s.line(nx, y - 4, R - priceW - 15, y - 4, 2, GRAY, { dash: [1, 12], alpha: 0.7 });
    }
  }
  s.text(v('bottom'), 500, 1315, 34, 'dancing', { weight: 700, color: accent2, align: 'center', maxW: 780 });
  return { items: s.items, overflow: false };
}

/** The child's letter to the elf: kid's writing paper, prompts with handwriting lines, a drawing frame, "Signed:". */
function elfLetter(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const L = 100;
  const R = 900;
  // Writing paper for children: a rounded frame, a dotted one inside, a star in each corner.
  s.rect(36, 36, 928, 1342, { r: 44, stroke: accent, w: 6 });
  s.rect(58, 58, 884, 1298, { r: 30, stroke: accent2, w: 3, dash: [2, 14] });
  for (const [x, y] of [[96, 96], [904, 96], [96, 1318], [904, 1318]]) s.icon('star', x, y, 30, accent2, { stroke: 2 });
  s.icon(elf, 170, 160, 92, accent2, { stroke: 2 });
  s.icon(elf, 830, 160, 92, accent2, { stroke: 2 });
  s.text(v('title'), 500, 182, 70, state.fontId, { color: accent, align: 'center', maxW: 520 });
  s.text(v('hello'), L, 282, 48, 'patrick', { color: accent, maxW: R - L });

  // Handwriting lines: a top line, a dotted middle line and the base line, as on a school exercise book.
  const ROW = 64;
  const LABEL = 54;
  const row = (base) => {
    s.line(L, base - 44, R, base - 44, 1.2, GRAY, { alpha: 0.35 });
    s.line(L, base - 22, R, base - 22, 1.2, GRAY, { dash: [6, 8], alpha: 0.45 });
    s.line(L, base, R, base, 2, accent, { alpha: 0.55 });
  };
  const prompts = v('prompts').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const top = 300;
  const bottom = 930;
  if (!prompts.length) {
    // No prompt: a free letter, lines all the way down.
    for (let i = 1; i <= Math.floor((bottom - top) / ROW); i++) row(top + i * ROW);
  } else {
    const rows = Math.max(1, Math.floor((bottom - top - prompts.length * LABEL) / (prompts.length * ROW)));
    const gap = (bottom - top - prompts.length * (LABEL + rows * ROW)) / prompts.length;
    let y = top;
    for (const prompt of prompts) {
      y += LABEL;
      s.text(prompt, L, y - 6, 34, 'patrick', { color: accent2, maxW: R - L });
      for (let i = 0; i < rows; i++) {
        y += ROW;
        row(y);
      }
      y += gap;
    }
  }

  // A big frame for a drawing; on its right, the goodbye and the line to sign.
  s.rect(L, 960, 540, 290, { r: 22, stroke: accent2, w: 3, dash: [12, 9] });
  s.text(v('drawing'), L + 24, 1002, 26, 'andika', { color: accent2, maxW: 490 });
  s.icon('pencil', L + 505, 1212, 40, accent2, { stroke: 2, alpha: 0.6 });
  const byeSize = s.text(v('bye'), 672, 1040, 40, 'patrick', { color: accent, maxW: 190 });
  if (v('bye')) s.icon('heart', Math.min(880, 672 + s.width(v('bye'), byeSize, 'patrick') + 26), 1028, 32, accent2, { stroke: 2 });
  s.text(t('design.letter.signed'), 672, 1150, 24, 'andika', { color: GRAY });
  s.line(672, 1220, R, 1220, 1.6, GRAY);
  // A little word for the child at the bottom: where to leave the letter.
  const tip = s.wrap(v('tip'), 22, 'andika', 720).slice(0, 2);
  tip.forEach((line, i) => s.text(line, 500, (tip.length > 1 ? 1292 : 1306) + i * 28, 22, 'andika', { color: GRAY, align: 'center' }));
  return { items: s.items, overflow: false };
}

/** Scissors drawn with lines (two rings and two blades), turned by `rot`, to mark a line to cut. */
function scissors(s, x, y, size, color, rot = 0) {
  const p = (dx, dy) => [x + (dx * Math.cos(rot) - dy * Math.sin(rot)) * size, y + (dx * Math.sin(rot) + dy * Math.cos(rot)) * size];
  s.circle(x, y, size * 0.62, { fill: WHITE });
  for (const side of [-1, 1]) {
    const [cx, cy] = p(-0.3, side * 0.2);
    s.circle(cx, cy, size * 0.14, { stroke: color, w: size * 0.07 });
    const [ax, ay] = p(-0.18, side * 0.12);
    const [bx, by] = p(0.5, -side * 0.1);
    s.line(ax, ay, bx, by, size * 0.07, color);
  }
}

/**
 * An elf-sized letter and its envelope on one sheet: the letter is cut out and folded in four;
 * the envelope is cut out, its flaps folded back and glued, the letter slipped in. The folded
 * letter (220 x 300) goes in sideways (300 x 220) in the pocket of the envelope (350 x 260).
 */
function miniLetter(state, page, ink, v) {
  const s = sheet(page, 1000, 1414);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const CUT = { dash: [12, 9] };
  const FOLD = { dash: [2, 9] };

  // ---- The letter (cut along the dashes, fold in two and in two again) ----
  const LX = 60;
  const LY = 60;
  const LW = 440;
  const LH = 600;
  s.rect(LX, LY, LW, LH, { stroke: GRAY, w: 2, ...CUT });
  s.rect(LX + 18, LY + 18, LW - 36, LH - 36, { r: 16, stroke: accent, w: 3 });
  // Little marks where it folds, at the edges only (the text runs across).
  for (const [x1, y1, x2, y2] of [[LX + LW / 2, LY, LX + LW / 2, LY + 16], [LX + LW / 2, LY + LH - 16, LX + LW / 2, LY + LH], [LX, LY + LH / 2, LX + 16, LY + LH / 2], [LX + LW - 16, LY + LH / 2, LX + LW, LY + LH / 2]]) {
    s.line(x1, y1, x2, y2, 2, accent2, FOLD);
  }
  s.icon(elf, LX + LW / 2, LY + 78, 62, accent2, { stroke: 2 });
  s.icon(sparkOf(state), LX + LW / 2 + 52, LY + 50, 26, accent, { stroke: 2 });
  const signer = state.showSignature ? formatNames(state.signers || [], t('signature.and')) : '';
  const signLine = signer ? `${t('signature.prefix')} ${signer}` : '';
  const textTop = LY + 140;
  const textBottom = LY + LH - (signLine ? 92 : 44);
  const textW = LW - 90;
  for (const size of [34, 31, 28, 25, 22, 20, 18]) {
    const lines = s.wrap(v('message'), size, 'patrick', textW);
    const lh = size * 1.3;
    if (lines.length * lh <= textBottom - textTop || size === 18) {
      lines.slice(0, Math.floor((textBottom - textTop) / lh)).forEach((line, i) => s.text(line, LX + 45, textTop + size + i * lh, size, 'patrick', { color: PEN }));
      break;
    }
  }
  if (signLine) s.text(signLine, LX + LW - 45, LY + LH - 50, 32, 'dancing', { weight: 700, color: accent, align: 'right', maxW: textW, rot: -0.04 });
  scissors(s, LX + 50, LY, 32, GRAY);

  // ---- How to make it, next to the letter ----
  const CX = 550;
  s.text(t('design.miniletter.how'), CX, 120, 40, 'bungee', { color: accent, maxW: 390 });
  let y = 180;
  for (let i = 1; i <= 4; i++) {
    s.circle(CX + 18, y - 8, 18, { fill: accent2 });
    s.text(String(i), CX + 18, y, 22, 'bungee', { color: WHITE, align: 'center' });
    const lines = s.wrap(t(`design.miniletter.step${i}`), 23, 'andika', 330);
    lines.forEach((line, k) => s.text(line, CX + 52, y + k * 30, 23, 'andika', { color: DARK }));
    y += Math.max(1, lines.length) * 30 + 26;
  }
  y += 10;
  s.line(CX, y, CX + 70, y, 2, GRAY, CUT);
  s.text(t('design.miniletter.cut'), CX + 90, y + 8, 22, 'andika', { color: GRAY, maxW: 300 });
  s.line(CX, y + 42, CX + 70, y + 42, 2, accent2, FOLD);
  s.text(t('design.miniletter.fold'), CX + 90, y + 50, 22, 'andika', { color: GRAY, maxW: 300 });

  // ---- The envelope: the front in the middle, four flaps folded back (cut along the dashes) ----
  const PW = 350;
  const PH = 260;
  const SF = 80; // side flaps
  const BF = 170; // bottom flap
  const TF = 175; // top flap, the one that closes
  const px = 500 - PW / 2;
  const py = 715 + TF;
  const outline = [
    [px, py], [px + 30, py - 55], [px + PW / 2, py - TF], [px + PW - 30, py - 55], [px + PW, py],
    [px + PW + SF, py + 35], [px + PW + SF, py + PH - 35], [px + PW, py + PH],
    [px + PW - 45, py + PH + BF], [px + 45, py + PH + BF], [px, py + PH],
    [px - SF, py + PH - 35], [px - SF, py + 35], [px, py],
  ];
  for (let i = 1; i < outline.length; i++) s.line(outline[i - 1][0], outline[i - 1][1], outline[i][0], outline[i][1], 2, GRAY, CUT);
  for (const [x1, y1, x2, y2] of [[px, py, px + PW, py], [px + PW, py, px + PW, py + PH], [px, py + PH, px + PW, py + PH], [px, py, px, py + PH]]) s.line(x1, y1, x2, y2, 2, accent2, FOLD);
  scissors(s, px - SF, py + 120, 32, GRAY, Math.PI / 2);
  s.icon(elf, 880, 1210, 120, accent2, { stroke: 2, alpha: 0.35 });
  s.icon(sparkOf(state), 935, 1120, 40, accent, { stroke: 2, alpha: 0.5 });
  // Where the glue goes: the side flaps, under the bottom flap.
  for (const x of [px - SF / 2, px + PW + SF / 2]) s.text(t('design.miniletter.glue'), x, py + PH - 70, 18, 'andika', { color: GRAY, align: 'center', rot: -Math.PI / 2, baseline: 'middle' });
  // The seal on the closing flap: drawn upside down, it is the right way up once the flap is folded back.
  s.circle(px + PW / 2, py - TF + 72, 30, { fill: accent });
  s.icon('heart', px + PW / 2, py - TF + 72, 30, WHITE, { stroke: 2.4, rot: Math.PI });

  // The front: a stamp with the elf drawing and its postmark, the address.
  const sx = px + PW - 92;
  const sy = py + 18;
  s.rect(sx, sy, 72, 88, { stroke: accent, w: 4, dash: [1, 8] });
  s.rect(sx + 7, sy + 7, 58, 74, { stroke: accent, w: 1.6 });
  s.icon(elf, sx + 36, sy + 38, 34, accent, { stroke: 2 });
  s.text(t('design.miniletter.stamp'), sx + 36, sy + 72, 11, 'bungee', { color: accent, align: 'center', maxW: 54 });
  s.circle(sx - 10, sy + 56, 36, { stroke: accent2, w: 2.2, alpha: 0.75 });
  s.ring(`${t('design.miniletter.postmark')} ✦ `, sx - 10, sy + 56, 27, 9, 'andika', accent2, { alpha: 0.8, rot: 0.3 });
  for (let i = 0; i < 3; i++) s.wave(sx - 130, sy + 44 + i * 13, 100, 3.5, 2, accent2, 2);
  const address = (label, value, ly) => {
    s.text(label, px + 28, ly, 18, 'andika', { color: GRAY });
    s.text(value, px + 28, ly + 34, 28, 'patrick', { color: PEN, maxW: PW - 56 });
    s.line(px + 28, ly + 42, px + PW - 28, ly + 42, 1.2, GRAY, { alpha: 0.7 });
  };
  address(t('design.miniletter.to'), v('to'), py + 132);
  address(t('design.miniletter.from'), v('from'), py + 196);
  return { items: s.items, overflow: false };
}

/** A convex shape cut to a rectangle (the bars of an airmail border stop at its corners). */
function clipToRect(points, x0, y0, x1, y1) {
  let out = points;
  for (const [axis, limit, above] of [[0, x0, true], [0, x1, false], [1, y0, true], [1, y1, false]]) {
    const src = out;
    const inside = (p) => (above ? p[axis] >= limit : p[axis] <= limit);
    out = [];
    src.forEach((a, i) => {
      const b = src[(i + 1) % src.length];
      if (inside(a)) out.push(a);
      if (inside(a) !== inside(b)) {
        const f = (limit - a[axis]) / (b[axis] - a[axis]);
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
    });
  }
  return out;
}

/** An airmail border inside the rectangle: slanted bars (L long, G apart) of the two colours, b thick. */
function airmailBorder(s, x0, y0, x1, y1, b, L, G, colors) {
  const band = (bx0, by0, bx1, by1, across) => {
    const len = across ? bx1 - bx0 : by1 - by0;
    const th = across ? by1 - by0 : bx1 - bx0;
    for (let a = -th - L - G, i = 0; a < len + L + G; a += L + G, i++) {
      const bar = across
        ? [[bx0 + a, by1], [bx0 + a + L, by1], [bx0 + a + L + th, by0], [bx0 + a + th, by0]]
        : [[bx0, by0 + a + th], [bx0, by0 + a + L + th], [bx1, by0 + a + L], [bx1, by0 + a]];
      const piece = clipToRect(bar, bx0, by0, bx1, by1);
      if (piece.length > 2) s.shape(piece, { fill: colors[i % 2] });
    }
  };
  band(x0, y0, x1, y0 + b, true);
  band(x0, y1 - b, x1, y1, true);
  band(x0, y0 + b, x0 + b, y1 - b, false);
  band(x1 - b, y0 + b, x1, y1 - b, false);
}

/** A label like an airmail one: the drawing of the theme and the words in capitals, white on the colour. */
function airmailLabel(s, text, x, y, size, color, elf, maxW) {
  const h = size * 2.75;
  const w = Math.min(maxW, s.width(text, size, 'bungee') + size * 4);
  s.rect(x, y, w, h, { r: size * 0.42, fill: color });
  s.rect(x + size * 0.25, y + size * 0.25, w - size * 0.5, h - size * 0.5, { r: size * 0.25, stroke: WHITE, w: size * 0.067 });
  s.icon(elf, x + size * 1.58, y + h / 2, size * 1.42, WHITE, { stroke: 2.2 });
  s.text(text, x + size * 2.67, y + h / 2 + size * 0.45, size, 'bungee', { color: WHITE, maxW: w - size * 3.5 });
}

/**
 * An envelope to post, cut out of one sheet and folded: 162 x 114 mm on A4 (about C6, a sheet
 * folded in four goes in); the whole width of the sheet is used, so it keeps its size on the shorter
 * US Letter. Page 1, the outside: the front in the middle (the box for the stamp, a label like an
 * airmail one, the address on writing lines kept clear of the bottom strip where the post prints
 * its codes, an airmail border in the colours of the theme) and the four flaps around it, folded
 * back; the seal of the closing flap and the sender on the bottom flap are drawn upside down, the
 * right way up once folded; how to make it in four steps under it. The closing flap comes down
 * over the bottom one: no gap shows on the back. Page 2, printed on the back of the same sheet:
 * the lining, the drawings of the theme all over (a sheet a little askew does not show), and a
 * word under the closing flap printed twice head to tail, so that one of them ends up under the
 * flap whichever way the sheet goes back through the printer.
 */
function envelope(state, page, ink, v) {
  const refH = Math.max(1294, Math.round((1000 * page.h) / page.w));
  const s = sheet(page, 1000, refH);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const icons = getDecorSet(state.decorSet).icons;
  const elf = icons[0] || 'star';
  // The front (W x H) and its flaps: the sides SF wide, the closing flap TF high (nearly straight
  // up to its shoulders at SH, then to a point), the bottom one BF high, its edge BI narrower.
  const W = 770;
  const H = 545;
  const SF = 85;
  const TF = 270;
  const SH = 195;
  const BF = 360;
  const BI = 40;
  const px = (1000 - W) / 2;
  const roomy = refH >= 1380; // A4: more room above and under than on US Letter
  const py = (roomy ? 50 : 18) + TF;

  if ((state.card || 0) === 1) {
    // ---- The lining (page 2) ----
    s.rect(0, 0, 1000, refH, { fill: tint(accent, 0.1) });
    const step = 118;
    for (let row = 0; row * step < refH + step; row++) {
      for (let col = -1; col * step < 1000 + step; col++) {
        const i = row + col + 1;
        s.icon(icons[i % icons.length] || elf, col * step + (row % 2 ? step / 2 : 0), row * step + 30, 52, i % 2 ? accent2 : accent, { stroke: 2, alpha: 0.5, rot: i % 2 ? 0.22 : -0.22 });
      }
    }
    const word = v('note');
    if (word) {
      const size = 46;
      const w = Math.min(640, s.width(word, size, 'dancing', 700) + 90);
      const my = py - 135; // under the closing flap, the right way up when it is opened
      for (const [y, rot] of [[my, 0], [refH - my, Math.PI]]) {
        s.rect(500 - w / 2, y - 48, w, 96, { r: 18, fill: WHITE, stroke: accent, w: 3 });
        s.text(word, 500, y + (rot ? -16 : 16), size, 'dancing', { weight: 700, color: accent, align: 'center', maxW: w - 50, rot });
      }
    }
    return { items: s.items, overflow: false };
  }

  // ---- The outside (page 1): cut along the dashes, fold back along the dots ----
  const outline = [
    [px, py], [px + 28, py - SH], [500, py - TF], [px + W - 28, py - SH], [px + W, py],
    [px + W + SF, py + 40], [px + W + SF, py + H - 30], [px + W, py + H],
    [px + W - BI, py + H + BF], [px + BI, py + H + BF], [px, py + H],
    [px - SF, py + H - 30], [px - SF, py + 40], [px, py],
  ];
  for (let i = 1; i < outline.length; i++) s.line(outline[i - 1][0], outline[i - 1][1], outline[i][0], outline[i][1], 2, GRAY, { dash: [12, 9] });
  for (const [x1, y1, x2, y2] of [[px, py, px + W, py], [px + W, py, px + W, py + H], [px, py + H, px + W, py + H], [px, py, px, py + H]]) s.line(x1, y1, x2, y2, 2, accent2, { dash: [2, 9] });
  scissors(s, px - SF, py + 140, 30, GRAY, Math.PI / 2);

  // The airmail border, a little inside the folds.
  if (v('border') !== 'no') airmailBorder(s, px + 5, py + 5, px + W - 5, py + H - 5, 24, 50, 16, [accent, accent2]);

  // The front: the box for the real stamp, top right.
  const sw = 120;
  const sx = px + W - 52 - sw;
  const sy = py + 50;
  s.rect(sx, sy, sw, 144, { r: 6, stroke: GRAY, w: 2.2, dash: [8, 7] });
  s.text(t('design.envelope.stamp'), sx + sw / 2, sy + 80, 22, 'andika', { color: GRAY, align: 'center', maxW: sw - 20 });
  const label = v('mention').toLocaleUpperCase(locale);
  if (label) airmailLabel(s, label, px + 52, py + 56, 24, accent, elf, 400);
  s.icon(elf, px + 165, py + 300, 160, accent2, { stroke: 2, alpha: 0.2 });
  s.icon(sparkOf(state), px + 255, py + 222, 44, accent, { stroke: 2, alpha: 0.35 });
  // The address, bottom right, above the strip the post keeps for its codes; blank lines to write on.
  const ax = px + 330;
  const aw = W - 330 - 56;
  const to = v('to').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const rows = Math.max(4, to.length);
  const gap = rows > 4 ? 46 : 54;
  const last = py + H - 92;
  s.text(t('design.envelope.to'), ax, last - (rows - 1) * gap - 50, 20, 'andika', { color: GRAY });
  for (let i = 0; i < rows; i++) {
    const ly = last - (rows - 1 - i) * gap;
    s.line(ax, ly, ax + aw, ly, 1.4, '#9aa3ad');
    if (to[i]) s.text(to[i], ax + 6, ly - 10, i ? 32 : 36, 'patrick', { color: PEN, maxW: aw - 12 });
  }

  // The back, drawn upside down: the seal on the closing flap, the sender on the bottom flap
  // (u from the left of the back, h down from its top edge, once folded).
  const sealY = py - TF + 78;
  s.circle(500, sealY, 46, { fill: accent });
  s.circle(500, sealY, 37, { stroke: WHITE, w: 1.6 });
  s.icon(elf, 500, sealY, 40, WHITE, { stroke: 2.2, rot: Math.PI });
  const bx = (u) => px + W - u;
  const by = (h) => py + 2 * H - h;
  const from = v('from').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3);
  s.text(t('design.envelope.from'), bx(170), by(328), 20, 'andika', { color: GRAY, rot: Math.PI });
  for (let i = 0; i < 3; i++) {
    const h = 380 + i * 50;
    s.line(bx(170), by(h), bx(W - 170), by(h), 1.4, '#9aa3ad');
    if (from[i]) s.text(from[i], bx(176), by(h - 10), 30, 'patrick', { color: PEN, maxW: W - 352, rot: Math.PI });
  }
  // Glue on the side flaps, where the bottom flap covers them.
  for (const gx of [px - SF + 8, px + W + 46]) {
    s.rect(gx, py + 235, 31, H - 290, { r: 8, fill: tint(accent2, 0.2) });
    s.text(t('design.envelope.glue'), gx + 15.5, py + 235 + (H - 290) / 2, 17, 'andika', { color: GRAY, align: 'center', rot: -Math.PI / 2, baseline: 'middle' });
  }

  // How to make it, in four steps under the envelope (smaller on the shorter US Letter).
  const top = py + H + BF + (roomy ? 40 : 12);
  const room = refH - (roomy ? 36 : 24) - top;
  const steps = [1, 2, 3, 4].map((i) => t(`design.envelope.step${i}`));
  let size = 20;
  let lines = [];
  for (;;) {
    lines = steps.map((text) => s.wrap(text, size, 'andika', 185));
    if (Math.max(...lines.map((l) => l.length)) * size * 1.25 <= room || size <= 13) break;
    size -= 1;
  }
  lines.forEach((ls, i) => {
    const x = 30 + i * 235;
    s.circle(x + 15, top + 13, 15, { fill: accent2 });
    s.text(String(i + 1), x + 15, top + 20, 17, 'bungee', { color: WHITE, align: 'center' });
    ls.forEach((line, k) => s.text(line, x + 40, top + size + k * size * 1.25, size, 'andika', { color: DARK }));
  });
  return { items: s.items, overflow: false };
}

/**
 * A large envelope made of two whole sheets taped back to back, printed sides out, big enough for
 * the elf (or a present). Page 1, the front: airmail border, the box for the stamp, the label, a
 * rubber stamp a little askew ("FRAGILE" and, under it, what is inside), the address. Page 2, the
 * back: the flaps drawn as on a real envelope, a seal at the tip of the top one, the sender on
 * the bottom one. Laid out on the page as it is, upright or across.
 */
function bigEnvelope(state, page, ink, v) {
  const H = Math.round((1000 * page.h) / page.w);
  const s = sheet(page, 1000, H);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const M = 36; // printers leave the last millimetres blank
  const [x0, y0, x1, y1] = [M, M, 1000 - M, H - M];
  const tall = H > 1000;
  const lines = (text, n) => text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, n);

  if ((state.card || 0) === 1) {
    // ---- The back: the top flap down to its seal, the bottom one up to meet it ----
    s.rect(x0, y0, x1 - x0, y1 - y0, { stroke: accent2, w: 2.5, alpha: 0.6 });
    const tipY = y0 + (y1 - y0) * 0.48;
    const baseY = y0 + (y1 - y0) * 0.56;
    s.line(x0, y1, 500, baseY, 2.5, accent2, { alpha: 0.6 });
    s.line(x1, y1, 500, baseY, 2.5, accent2, { alpha: 0.6 });
    s.shape([[x0, y0], [500, tipY], [x1, y0]], { fill: tint(accent, 0.12), stroke: accent2, w: 2.5 });
    s.circle(500, tipY, 62, { fill: accent });
    s.circle(500, tipY, 51, { stroke: WHITE, w: 2 });
    s.icon(elf, 500, tipY, 56, WHITE, { stroke: 2.2 });
    // The sender, on the bottom flap (f: from its tip to the bottom edge).
    const from = lines(v('from'), 3);
    const at = (f) => baseY + (y1 - baseY) * f;
    const size = Math.min(40, (at(0.76) - at(0.62)) * 0.62);
    const half = (0.62 * (x1 - x0)) / 2 - 30;
    s.text(t('design.envelope.from'), 500, at(0.5), Math.min(24, size * 0.65), 'andika', { color: GRAY, align: 'center' });
    [0.62, 0.76, 0.9].forEach((f, i) => {
      s.line(500 - half, at(f), 500 + half, at(f), 1.4, '#9aa3ad');
      if (from[i]) s.text(from[i], 506 - half, at(f) - size * 0.28, size, 'patrick', { color: PEN, maxW: 2 * half - 12 });
    });
    return { items: s.items, overflow: false };
  }

  // ---- The front ----
  if (v('border') !== 'no') airmailBorder(s, x0, y0, x1, y1, 30, 62, 20, [accent, accent2]);
  else s.rect(x0, y0, x1 - x0, y1 - y0, { stroke: accent2, w: 2.5, alpha: 0.6 });
  const pad = 70;
  s.rect(x1 - pad - 150, y0 + pad, 150, 180, { r: 8, stroke: GRAY, w: 2.6, dash: [10, 8] });
  s.text(t('design.envelope.stamp'), x1 - pad - 75, y0 + pad + 100, 28, 'andika', { color: GRAY, align: 'center', maxW: 130 });
  const label = v('mention').toLocaleUpperCase(locale);
  if (label) airmailLabel(s, label, x0 + pad, y0 + pad + 10, 32, accent, elf, 520);
  // The rubber stamp: "Fragile : lutin à l'intérieur" -> FRAGILE big, the rest under it.
  const [big, small] = split(v('fragile')).map((x) => x.toLocaleUpperCase(locale));
  if (big) {
    const [cx, cy] = tall ? [340, H * 0.42] : [310, H * 0.6];
    const rot = -0.12;
    const w = Math.min(tall ? 560 : 440, Math.max(s.width(big, 74, 'bungee'), small ? s.width(small, 30, 'bungee') : 0) + 80);
    const h = small ? 170 : 120;
    const at = (dx, dy) => [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)];
    const box = (inset) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => at(sx * (w / 2 - inset), sy * (h / 2 - inset)));
    s.shape(box(0), { stroke: accent, w: 6, alpha: 0.85 });
    s.shape(box(12), { stroke: accent, w: 2.2, alpha: 0.85 });
    const o = { color: accent, align: 'center', rot, alpha: 0.85, maxW: w - 60 };
    s.text(big, ...at(0, small ? -8 : 26), 74, 'bungee', o);
    if (small) s.text(small, ...at(0, 50), 30, 'bungee', o);
  }
  if (tall) {
    s.icon(elf, 230, H * 0.71, 250, accent2, { stroke: 2, alpha: 0.18 });
    s.icon(sparkOf(state), 370, H * 0.71 - 120, 60, accent, { stroke: 2, alpha: 0.35 });
  }
  // The address, bottom right, above the strip the post keeps for its codes.
  const to = lines(v('to'), 5);
  const rows = Math.max(4, to.length);
  const ax = tall ? 420 : 560;
  const aw = x1 - pad - ax;
  const gap = tall ? (rows > 4 ? 66 : 76) : rows > 4 ? 50 : 58;
  const last = y1 - pad - (tall ? 110 : 60);
  const size = Math.min(48, gap * 0.66);
  s.text(t('design.envelope.to'), ax, last - (rows - 1) * gap - gap * 0.85, 26, 'andika', { color: GRAY });
  for (let i = 0; i < rows; i++) {
    const ly = last - (rows - 1 - i) * gap;
    s.line(ax, ly, ax + aw, ly, 1.6, '#9aa3ad');
    if (to[i]) s.text(to[i], ax + 8, ly - gap * 0.17, i ? size * 0.92 : size, 'patrick', { color: PEN, maxW: aw - 16 });
  }
  return { items: s.items, overflow: false };
}

/**
 * A popcorn bucket to cut out, fold and glue: its flared sides side by side (a fan around the point
 * where their edges would meet), a glue tab along the last one, the square bottom under the second
 * one with its three tabs. Big: one bucket on one sheet, as large as the four sides in a row allow
 * (about 7 cm wide at the top and 10 cm high on an A4 sheet); small: two elf-sized ones (0.6 of
 * it); giant: two sheets, half of the bucket on each (two sides, lying across the sheet, standing
 * on an upright one), glued to each other by their tabs: 9 cm wide and 13 cm high.
 */
function popcornBucket(state, page, ink, v) {
  const giant = v('size') === 'geant';
  const small = v('size') === 'petit';
  const upright = giant && page.h > page.w;
  const s = upright ? sheet(page, 1000, 1414) : sheet(page, 1414, 1000);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const solid = v('look') !== 'trait';
  const label = v('text');
  // A side is TOP wide at the top, BOTTOM at the bottom and SIDE high; its edges lean by `lean`.
  // The four sides fan around the apex: their top corners are RT away from it, the bottom ones RB.
  const TOP = 320;
  const BOTTOM = 230;
  const SIDE = 470;
  const lean = Math.atan((TOP - BOTTOM) / 2 / SIDE);
  const RT = TOP / 2 / Math.sin(lean);
  const RB = BOTTOM / 2 / Math.sin(lean);
  const TAB = 44; // the glue tab of the side
  const FLAP = 38; // the glue tabs of the bottom
  const CUT = 26; // how much the ends of a tab are cut back

  // A net around its apex (ax, ay), k times the reference size, turned by `turn`: the sides `from`
  // to `to` (of 0 to 3), with or without the bottom, the words (front) and the drawing (on side back).
  const net = (ax, ay, k, { turn = 0, from = 0, to = 3, bottom = true, front = true, back = 3 } = {}) => {
    const end = to + 1;
    const ray = (j) => (j - 2) * 2 * lean + turn; // the five edges of the sides, from left to right
    const mid = (i) => ray(i) + lean; // the axis of side i
    const at = (r, b) => [ax + k * r * Math.sin(b), ay - k * r * Math.cos(b)];
    // A point of the straight top (r = RT) or bottom (RB) edge of side i, in the direction b.
    const edge = (r, i, b) => at((r * Math.cos(lean)) / Math.cos(b - mid(i)), b);
    const move = ([x, y], [dx, dy], n) => [x + dx * n * k, y + dy * n * k];
    const T = [0, 1, 2, 3, 4].map((j) => at(RT, ray(j)));
    const Bo = [0, 1, 2, 3, 4].map((j) => at(RB, ray(j)));
    const paper = tint(accent2, 0.2);

    // The stripes: six per side, one in two coloured (or only their lines, to colour in).
    for (let i = from; i <= to; i++) {
      for (let m = 0; m < 6; m++) {
        const b0 = ray(i) + (m * lean) / 3;
        const b1 = b0 + lean / 3;
        if (solid && m % 2 === 0) s.shape([edge(RB, i, b0), edge(RT, i, b0), edge(RT, i, b1), edge(RB, i, b1)], { fill: accent });
        if (!solid && m) s.line(...edge(RB, i, b0), ...edge(RT, i, b0), 1.6 * k, accent);
      }
    }

    // The glue tab along the last side.
    const out = [Math.sin(ray(end)), -Math.cos(ray(end))];
    const across = [Math.cos(ray(end)), Math.sin(ray(end))];
    const tab = [T[end], move(move(T[end], across, TAB), out, -CUT), move(move(Bo[end], across, TAB), out, CUT), Bo[end]];
    s.shape(tab, { fill: paper });
    const [gx, gy] = move(move(Bo[end], out, SIDE / 2), across, TAB / 2);
    s.text(t('design.envelope.glue'), gx, gy, Math.max(13, 17 * k), 'andika', { color: GRAY, align: 'center', rot: ray(end) - Math.PI / 2, baseline: 'middle' });

    // The bottom, a square under the second side, and its three tabs.
    const down = [-Math.sin(mid(1)), Math.cos(mid(1))];
    const along = [Math.cos(mid(1)), Math.sin(mid(1))];
    const [P1, P2] = [Bo[1], Bo[2]];
    const P3 = move(P2, down, BOTTOM);
    const P4 = move(P1, down, BOTTOM);
    const right = [P2, move(move(P2, down, CUT), along, FLAP), move(move(P3, down, -CUT), along, FLAP), P3];
    const under = [P3, move(move(P3, along, -CUT), down, FLAP), move(move(P4, along, CUT), down, FLAP), P4];
    const left = [P4, move(move(P4, down, -CUT), along, -FLAP), move(move(P1, down, CUT), along, -FLAP), P1];
    if (bottom) {
      for (const flap of [right, under, left]) s.shape(flap, { fill: paper });
      const [bx, by] = move(move(P1, along, BOTTOM / 2), down, BOTTOM / 2);
      s.text(t('design.bucket.base'), bx, by, Math.max(14, 22 * k), 'andika', { color: GRAY, align: 'center', rot: mid(1), baseline: 'middle', alpha: 0.8 });
    }

    // Cut along the dashes, fold back along the dots.
    const outline = [];
    for (let j = from; j <= end; j++) outline.push(T[j]);
    outline.push(tab[1], tab[2]);
    for (let j = end; j >= from; j--) {
      outline.push(Bo[j]);
      if (bottom && j === 2) outline.push(right[1], right[2], P3, under[1], under[2], P4, left[1], left[2]);
    }
    outline.push(T[from]);
    for (let i = 1; i < outline.length; i++) s.line(...outline[i - 1], ...outline[i], 2, GRAY, { dash: [12, 9] });
    const folds = [];
    for (let j = from + 1; j <= end; j++) folds.push([Bo[j], T[j]]);
    if (bottom) folds.push([P1, P2], [P2, P3], [P3, P4], [P4, P1]);
    for (const [a, b] of folds) s.line(...a, ...b, 2, accent2, { dash: [2, 9] });
    const [sx, sy] = move(Bo[from], [Math.sin(ray(from)), -Math.cos(ray(from))], SIDE * 0.42);
    scissors(s, sx, sy, Math.max(22, 30 * k), GRAY, Math.PI / 2 + ray(from));

    // The front (the side above the bottom): the words in a round label; the side opposite it: popcorn.
    const centre = (i) => at(((RT + RB) / 2) * Math.cos(lean), mid(i));
    if (front) {
      const [lx, ly] = centre(1);
      s.circle(lx, ly, 116 * k, { fill: WHITE, stroke: accent, w: 5 * k });
      s.circle(lx, ly, 104 * k, { stroke: accent2, w: 1.6 * k });
      const size = 50 * k;
      const words = s.wrap(label, size, state.fontId, 190 * k).slice(0, 3);
      const rot = mid(1);
      words.forEach((line, i) => {
        const off = (i - (words.length - 1) / 2) * size * 1.08 + size * 0.34;
        s.text(line, lx - Math.sin(rot) * off, ly + Math.cos(rot) * off, size, state.fontId, { color: accent, align: 'center', rot, maxW: 190 * k });
      });
    }
    if (back !== null) {
      const [ix, iy] = centre(back);
      s.circle(ix, iy, 88 * k, { fill: WHITE, stroke: accent, w: 5 * k });
      s.icon('popcorn', ix, iy, 112 * k, accent, { stroke: 1.8, rot: mid(back) });
    }
  };

  // The notes: [words, x, y, width, number or 0].
  const steps = [1, 2, 3, 4].map((i) => t(`design.bucket.step${i}`));
  let notes;
  if (giant) {
    // Half of the bucket on each sheet: the front and the bottom on the first one, the back on the second one.
    const K = 1.35;
    const second = (state.card || 0) === 1;
    const half = { from: 1, to: 2, bottom: !second, front: !second, back: second ? 1 : null };
    if (upright) net(471, 40 + RT * K, K, half);
    else net(1374 - RT * K, 471, K, { ...half, turn: Math.PI / 2 });
    steps[2] = t('design.bucket.glueHalves');
    const [x, y, w, gap] = upright ? [60, second ? 800 : 1090, 880, 58] : [60, second ? 400 : 600, 580, 72];
    s.text(t('design.bucket.half', { i: second ? 2 : 1 }), x, y + 26, 30, 'bungee', { color: accent });
    notes = second ? [[t('design.bucket.half2'), x, y + 56, w, 0]] : steps.map((text, i) => [text, x, y + 56 + i * gap, w, i + 1]);
  } else if (small) {
    // Two small ones, the steps beside them.
    for (const top of [36, 507]) net(435, top + RT * 0.6, 0.6);
    notes = steps.map((text, i) => [text, 885, 230 + i * 150, 470, i + 1]);
  } else {
    // One big one, as wide as the sheet, the steps in the corners under it.
    net(691, 36 + RT * 1.045, 1.045);
    notes = steps.map((text, i) => [text, i < 2 ? 60 : 800, 700 + (i % 2) * 110, i < 2 ? 330 : 520, i + 1]);
  }
  for (const [text, x, y, w, number] of notes) {
    if (number) {
      s.circle(x + 15, y + 13, 15, { fill: accent2 });
      s.text(String(number), x + 15, y + 20, 17, 'bungee', { color: WHITE, align: 'center' });
    }
    const left = number ? x + 42 : x;
    s.wrap(text, 21, 'andika', x + w - left).forEach((line, n) => s.text(line, left, y + 21 + n * 27, 21, 'andika', { color: DARK }));
  }
  return { items: s.items, overflow: false };
}

/** A fairground ticket, as torn off a roll: punched ends with the number, a ring of bulbs, what it is good for in big letters, the ride, the price. */
function rideTicket(state, page, ink, v) {
  const s = sheet(page, 1000, 575);
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const number = ticketNumber(v('number'), Math.max(0, state.card || 0));
  s.rect(14, 14, 972, 547, { r: 26, fill: tint(accent, 0.1), stroke: accent, w: 5 });
  // The punched ends: half holes bitten out of both short edges, as on a roll of tickets.
  for (let y = 62; y < 540; y += 50) for (const x of [14, 986]) s.circle(x, y, 15, { fill: WHITE });
  // Both ends: the drawing of the theme and the number, turned along the tear line.
  for (const x of [180, 820]) s.line(x, 34, x, 541, 3, accent, { dash: [10, 9], alpha: 0.7 });
  for (const [x, rot] of [[108, -Math.PI / 2], [892, Math.PI / 2]]) {
    s.circle(x, 108, 46, { fill: WHITE, stroke: accent, w: 4 });
    s.icon(elf, x, 108, 52, accent, { stroke: 2.2 });
    s.text(`${t('design.ticket.number')} ${number}`, x, 350, 34, 'elite', { color: DARK, align: 'center', rot, baseline: 'middle', maxW: 330 });
  }
  // The bulbs: a ring of dots around the middle, one in two of each colour.
  const [x0, x1, y0, y1] = [222, 778, 52, 523];
  for (let i = 0; i <= 12; i++) for (const y of [y0, y1]) s.circle(x0 + ((x1 - x0) * i) / 12, y, 7, { fill: i % 2 ? accent : accent2 });
  for (let i = 1; i < 10; i++) for (const x of [x0, x1]) s.circle(x, y0 + ((y1 - y0) * i) / 10, 7, { fill: i % 2 ? accent2 : accent });
  // The middle: the fair, what the ticket is good for, the ride, the price, the small print.
  s.text(v('fair').toLocaleUpperCase(locale), 500, 118, 24, 'andika', { color: DARK, align: 'center', spacing: 3, maxW: 420 });
  s.line(340, 142, 660, 142, 2, accent, { alpha: 0.5 });
  // Two lines at most: long words get smaller letters instead of losing their end.
  const offer = v('offer').toLocaleUpperCase(locale);
  const size = [74, 60, 50, 42, 36].find((sz) => s.wrap(offer, sz, 'bungee', 480).length <= 2) || 36;
  const big = s.wrap(offer, size, 'bungee', 480).slice(0, 2);
  big.forEach((line, i) => s.text(line, 500, (big.length === 1 ? 262 : 262 - size * 0.54) + i * size * 1.08, size, 'bungee', { color: accent, align: 'center', maxW: 480 }));
  s.text(v('ride'), 500, 384, 46, state.fontId, { color: DARK, align: 'center', maxW: 480 });
  s.text(t('design.ticket.priceLine', { price: v('price') }), 500, 440, 26, 'elite', { color: DARK, align: 'center', maxW: 470 });
  s.text(v('note'), 500, 486, 18, 'andika', { color: GRAY, align: 'center', maxW: 470 });
  for (const x of [262, 738]) s.icon(sparkOf(state), x, 110, 26, accent2, { stroke: 2 });
  return { items: s.items, overflow: false };
}

// ---------- The shrinking machine: a chip tube lying down, and the belt that brings the elf out ----------

const TUBE_AROUND_MM = 235; // around a chip tube (about 7.5 cm across)
const STEEL = '#e8ebef';
const STEEL_DARK = '#c9d0d7';
const STEEL_EDGE = '#6b7682';
const GAUGE = ['#43a047', '#f2b705', '#fb8c00', '#d32f2f'];
const SCREEN = '#16221b';
const SCREEN_INK = '#8cf5a8';
const SCREEN_SOFT = '#5fbf7a';
const SCREEN_ALERT = '#f5c518';

/** The corners of a rectangle turned by `rot` around its centre, as the points of a shape. */
const turnedBox = (cx, cy, w, h, rot) =>
  [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dy]) => [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)]);

/** A short text in lines: one sentence a line when they fit, otherwise as few lines as at maxW but as even as possible. */
function evenLines(s, text, size, font, maxW) {
  const sentences = String(text).trim().split(/(?<=[.!?…])\s+/u);
  if (sentences.length > 1 && sentences.length <= 3 && sentences.every((x) => s.width(x, size, font) <= maxW)) return sentences;
  let lines = s.wrap(text, size, font, maxW);
  for (let w = maxW - 5; w > maxW * 0.4; w -= 5) {
    const next = s.wrap(text, size, font, w);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
}

/** An arc as the points of a line; angles as on a dial (radians, counter-clockwise from the right). */
const arcPoints = (cx, cy, r, from, to, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  });

/**
 * The machine that shrinks an elf: a label to roll around a chip tube lying down, the width of the
 * sheet along the tube. The tube is seen from one side only (its back may stand against a wall, an
 * elf may stand in front), so the whole story sits in one control panel facing the room: the name,
 * a gauge stuck on "pocket size", a screen, the shrink button and the broken "enlarge" one, a
 * warning strip. Striped rings mark the two ends (in, out); the band under the label is glued under
 * the other edge. The rest is plain metal: it does not matter if it is hidden.
 */
function shrinkMachine(state, page, ink, v) {
  const refH = (1000 * page.h) / page.w;
  const s = sheet(page, 1000, refH);
  const u = (1000 * MM) / page.w; // units in a millimetre
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const solid = v('look') !== 'trait';
  const elf = getDecorSet(state.decorSet).icons[0] || 'star';
  const around = Math.min(TUBE_AROUND_MM * u, refH - 30 * u);
  const ring = 11 * u;
  const H = Math.min(88 * u, around * 0.42);
  const top = (around - H) / 2;
  const bottom = top + H;

  // The body: plain metal, seams with rivets, air vents (decoration only).
  if (solid) s.rect(0, 0, 1000, around, { fill: STEEL });
  const seam = (y) => {
    s.line(ring, y, 1000 - ring, y, 2, STEEL_EDGE, { alpha: 0.5 });
    for (const x of [ring + 40, 500, 1000 - ring - 40]) s.circle(x, y, 8, { fill: solid ? STEEL_DARK : null, stroke: STEEL_EDGE, w: 2 });
  };
  const vent = (y) => {
    for (let i = 0; i < 4; i++) s.rect(380, y + i * 22, 240, 10, { r: 5, fill: solid ? STEEL_DARK : null, stroke: solid ? null : STEEL_EDGE, w: 1.5 });
  };
  if (top > 180) {
    vent(top / 2 - 44);
    seam(top - 50);
  }
  if (around - bottom > 180) {
    seam(bottom + 50);
    vent((bottom + around) / 2 - 22);
  }

  // The striped rings at the two ends of the tube: the elf goes in on one side, out on the other.
  const stripeInk = relativeLuminance(accent) < 0.18 ? SCREEN_ALERT : DARK; // dark stripes vanish on a dark theme colour
  for (const x of [0, 1000 - ring]) {
    if (solid) s.rect(x, 0, ring, around, { fill: accent });
    s.stripes(x, 0, ring, around, solid ? stripeInk : tint(accent, 0.45), ring * 0.8);
  }
  for (const [x, rot, key] of [[ring / 2, -Math.PI / 2, 'in'], [1000 - ring / 2, Math.PI / 2, 'out']]) {
    const word = t(`design.machine.${key}`);
    const len = Math.min(around * 0.4, s.width(word, 24, 'bungee') + 44);
    s.rect(x - 17, around / 2 - len / 2, 34, len, { r: 8, fill: DARK });
    s.text(word, x, around / 2, 24, 'bungee', { color: WHITE, align: 'center', baseline: 'middle', rot, maxW: len - 24 });
  }

  // The glue band: it slides under the other edge of the label.
  if (solid) s.rect(0, around, 1000, refH - around, { fill: tint(GRAY, 0.1) });
  s.line(0, around, 1000, around, 2, GRAY, { dash: [2, 9] });
  const gy = around + (refH - around) / 2;
  s.text(t('design.machine.glue'), 500, gy - 6, 24, 'andika', { weight: 700, color: GRAY, align: 'center', maxW: 900 });
  s.text(t('design.machine.roll'), 500, gy + 28, 20, 'andika', { color: GRAY, align: 'center', maxW: 900 });

  // The control panel, drawn on a 848 x 419 panel scaled into its place.
  const x0 = ring + 5 * u;
  const W = 1000 - 2 * x0;
  s.rect(x0, top, W, H, { r: 26, fill: solid ? STEEL_DARK : WHITE, stroke: STEEL_EDGE, w: 5 });
  const f = Math.min(W / 848, H / 419);
  const ox = x0 + (W - 848 * f) / 2;
  const oy = top + (H - 419 * f) / 2;
  const X = (x) => ox + x * f;
  const Y = (y) => oy + y * f;
  const text = (words, x, y, size, font, o = {}) => s.text(words, X(x), Y(y), size * f, font, { ...o, maxW: o.maxW ? o.maxW * f : undefined, spacing: o.spacing ? o.spacing * f : 0 });

  // The name, its model number, who made it, and the note scribbled by the elf who tried it.
  s.icon(elf, X(44), Y(46), 34 * f, accent2, { stroke: 2 });
  text(v('brand').toLocaleUpperCase(locale), 72, 56, 22, 'elite', { color: GRAY, spacing: 3, maxW: 470 });
  const model = v('model').toLocaleUpperCase(locale);
  const badgeW = model ? s.width(model, 34, 'bungee') + 28 : 0;
  const name = v('name').toLocaleUpperCase(locale);
  const nameMax = 560 - (model ? badgeW + 14 : 0);
  const nameSize = text(name, 24, 112, 62, 'bungee', { color: DARK, maxW: nameMax }) / f;
  if (model) {
    const bx = 24 + Math.min(s.width(name, nameSize, 'bungee'), nameMax) + 14;
    s.rect(X(bx), Y(68), badgeW * f, 48 * f, { r: 8 * f, fill: accent });
    text(model, bx + badgeW / 2, 92, 34, 'bungee', { color: WHITE, align: 'center', baseline: 'middle' });
  }
  const noteRot = -0.1;
  const note = evenLines(s, v('note'), 30, 'patrick', 230).slice(0, 3);
  note.forEach((line, i) => {
    const off = (i - (note.length - 1) / 2) * 32;
    text(line, 709 - Math.sin(noteRot) * off, 72 + Math.cos(noteRot) * off, 30, 'patrick', { color: accent2, align: 'center', rot: noteRot, maxW: 240 });
  });

  // The gauge, its needle stuck on "pocket size".
  const [gx, gcy, R] = [131, 238, 105];
  s.circle(X(gx), Y(gcy), R * f, { fill: solid ? '#9aa5b1' : null, stroke: STEEL_EDGE, w: 3 * f });
  s.circle(X(gx), Y(gcy), 0.9 * R * f, { fill: '#f6f7f9', stroke: STEEL_EDGE, w: 2 * f });
  GAUGE.forEach((color, i) => {
    const from = ((210 - i * 60) * Math.PI) / 180;
    const points = arcPoints(gx, gcy, 0.73 * R, from, from - Math.PI / 3).map(([px, py]) => [X(px), Y(py)]);
    s.poly(points, 0.14 * R * f, solid ? color : tint(color, 0.45));
  });
  text(t('design.machine.pocket'), gx + 40, gcy - 4, 17, 'elite', { weight: 700, color: DARK, align: 'center', maxW: 52 });
  text(t('design.machine.size'), gx, gcy + 64, 19, 'elite', { weight: 700, color: DARK, align: 'center', maxW: 120 });
  const needle = (-15 * Math.PI) / 180;
  s.line(X(gx), Y(gcy), X(gx + 0.645 * R * Math.cos(needle)), Y(gcy - 0.645 * R * Math.sin(needle)), 0.05 * R * f, DARK);
  s.circle(X(gx), Y(gcy), 0.1 * R * f, { fill: DARK });
  s.circle(X(gx), Y(gcy), 0.04 * R * f, { fill: accent });

  // The screen: who went in, how big before and after.
  const [sx, sy, sw, sh] = [253, 131, 315, 214];
  s.rect(X(sx), Y(sy), sw * f, sh * f, { r: 16 * f, fill: solid ? SCREEN : WHITE, stroke: '#8f9aa6', w: 9 * f });
  const screenInk = solid ? SCREEN_INK : DARK;
  text(t('design.machine.os'), sx + 22, sy + 37, 17, 'elite', { color: solid ? SCREEN_SOFT : GRAY, maxW: sw - 44 });
  const rows = [
    [t('design.machine.target'), v('target').toLocaleUpperCase(locale)],
    [t('design.machine.before'), t('design.machine.normal')],
    [t('design.machine.after'), t('design.machine.pocket')],
    [t('design.machine.status'), t('design.machine.done')],
  ];
  rows.forEach(([label, value], i) => {
    const color = i === rows.length - 1 ? (solid ? SCREEN_ALERT : accent) : screenInk;
    text(`> ${label}`, sx + 22, sy + 74 + i * 29, 22, 'elite', { color, maxW: 140 });
    text(value, sx + sw - 22, sy + 74 + i * 29, 22, 'elite', { color, align: 'right', maxW: 140 });
  });
  text('> _', sx + 22, sy + 190, 22, 'elite', { color: screenInk });

  // The buttons: shrink (it works), enlarge (out of order, taped over).
  const shrinkFill = solid ? accent : WHITE;
  s.circle(X(643), Y(203), 50 * f, { fill: shrinkFill, stroke: solid ? shade(accent, 0.65) : accent, w: 7 * f });
  text(t('design.machine.go'), 643, 203, 30, 'bungee', { color: solid ? WHITE : accent, align: 'center', baseline: 'middle', maxW: 80 });
  text(t('design.machine.shrink'), 643, 283, 17, 'elite', { weight: 700, color: DARK, align: 'center', maxW: 118 });
  s.circle(X(764), Y(203), 40 * f, { fill: solid ? '#aab4bf' : null, stroke: STEEL_EDGE, w: 6 * f });
  text('+', 764, 205, 40, 'bungee', { color: '#2b333b', align: 'center', baseline: 'middle' });
  text(t('design.machine.enlarge'), 764, 283, 17, 'elite', { weight: 700, color: DARK, align: 'center', maxW: 118 });
  const tapeRot = -0.38;
  s.shape(turnedBox(X(764), Y(203), 124 * f, 32 * f, tapeRot), { fill: '#f1e4c3', stroke: '#c9b98f', w: 1.5 * f });
  text(t('design.machine.broken'), 764, 205, 22, 'patrick', { color: accent2, align: 'center', baseline: 'middle', rot: tapeRot, maxW: 112 });
  text(t('design.machine.power'), 583, 330, 16, 'elite', { color: DARK, maxW: 105 });
  GAUGE.concat(GAUGE[3]).forEach((color, i) => s.rect(X(693 + i * 26), Y(318), 20 * f, 13 * f, { fill: solid ? color : null, stroke: DARK, w: 1.5 * f }));

  // The warning strip.
  s.rect(X(24), Y(357), 800 * f, 38 * f, { r: 10 * f, fill: solid ? tint(accent, 0.3) : WHITE, stroke: DARK, w: 3 * f });
  s.icon('triangle-alert', X(46), Y(376), 24 * f, DARK, { stroke: 2.4 });
  const warnings = v('warnings').split('\n').map((l) => l.trim()).filter(Boolean).join(' · ');
  text(`${t('design.machine.warning')} ${warnings}`, 68, 376, 19, 'andika', { weight: 700, color: DARK, baseline: 'middle', maxW: 742 });
  return { items: s.items, overflow: false };
}

/**
 * The conveyor belt that brings the shrunk elf out of the tube: a flat band 5 cm wide, so it slides
 * into the tube and follows its curve; outside, two flaps folded back lift it by 1 cm. Beside it, a
 * "quality control" sign folded like a tent and the tag of the pocket-size elf. To glue on thin card
 * (a cereal box) before cutting out.
 */
function conveyor(state, page, ink, v) {
  const refH = (1000 * page.h) / page.w;
  const s = sheet(page, 1000, refH);
  const u = (1000 * MM) / page.w; // units in a millimetre
  const accent = ink.lines[0];
  const accent2 = ink.lines[1] || accent;
  const solid = v('look') !== 'trait';
  const L = Math.max(120, Math.min(260, page.h / MM - 26)) * u;
  const IN = 70 * u; // the part that goes into the tube
  const F = 10 * u; // the flaps
  const B = 50 * u; // the belt
  const x0 = 10 * u;
  const xb = x0 + F;
  const xe = xb + B;
  const x3 = xe + F;
  const yt = (refH - L) / 2;
  const yi = yt + IN;
  const yb = yt + L;
  const cx = (xb + xe) / 2;

  // The belt: rubber slats, dashed edges, the part for the tube, arrows toward the way out.
  const onBelt = solid ? (relativeLuminance(accent) > 0.2 ? accent : tint(accent, 0.5)) : accent;
  if (solid) s.rect(xb, yt, B, L, { fill: '#3a3f45' });
  for (let y = yt + 20; y < yb - 10; y += 40) s.line(xb, y, xe, y, solid ? 6 : 1.5, solid ? '#555b62' : GRAY, { alpha: solid ? 1 : 0.5 });
  for (const x of [xb + 12, xe - 12]) s.line(x, yt + 12, x, yb - 12, 4, onBelt, { dash: [16, 12] });
  s.poly([[cx - 40, yt + 112], [cx, yt + 72], [cx + 40, yt + 112]], 10, onBelt);
  evenLines(s, t('design.conveyor.inside'), 22, 'elite', B - 60).slice(0, 3).forEach((line, i) => s.text(line, cx, yt + 162 + i * 28, 22, 'elite', { color: onBelt, align: 'center', maxW: B - 40 }));
  s.line(xb, yi, xe, yi, 5, onBelt);
  s.text(t('design.conveyor.edge'), cx, yi + 32, 17, 'elite', { color: onBelt, align: 'center', maxW: B - 40 });
  const room = yb - yi - 150;
  for (let i = 0; i < 3; i++) {
    const y = yi + 80 + (room * (i + 0.5)) / 3;
    s.poly([[cx - 52, y - 28], [cx, y + 20], [cx + 52, y - 28]], 14, onBelt);
  }
  s.text(t('design.conveyor.out'), cx, yb - 42, 38, 'bungee', { color: onBelt, align: 'center', maxW: B - 40 });

  // The flaps: metal with rollers, a striped edge.
  for (const [x, edge, roller] of [[x0, x0, x0 + F / 2 + 6], [xe, x3 - 12, xe + F / 2 - 6]]) {
    if (solid) s.rect(x, yi, F, yb - yi, { fill: STEEL_DARK });
    s.stripes(edge, yi, 12, yb - yi, solid ? accent : tint(accent, 0.45), 10);
    for (let y = yi + 45; y < yb - 30; y += 75) s.circle(roller, y, 13, { fill: solid ? '#9aa5b1' : null, stroke: STEEL_EDGE, w: 3 });
  }

  // Cut along the dashes, fold back along the dots.
  const cut = (a, b, c, d) => s.line(a, b, c, d, 2, GRAY, { dash: [12, 9] });
  cut(xb, yt, xe, yt);
  cut(xb, yt, xb, yi);
  cut(xe, yt, xe, yi);
  cut(x0, yi, xb, yi);
  cut(xe, yi, x3, yi);
  cut(x0, yi, x0, yb);
  cut(x3, yi, x3, yb);
  cut(x0, yb, x3, yb);
  for (const x of [xb, xe]) s.line(x, yi, x, yb, 2, accent2, { dash: [2, 9] });
  scissors(s, xb - 4, yt + IN / 2, 26, GRAY, Math.PI / 2);

  // The "quality control" sign, folded in two like a tent: the top half upside down.
  const RX = x3 + 14 * u;
  const RW = 1000 - 10 * u - RX;
  const ph = 26 * u;
  const tentY = yt;
  if (solid) s.rect(RX, tentY, RW, 2 * ph, { fill: tint(accent, 0.3) });
  for (const [a, b, c, d] of [[RX, tentY, RX + RW, tentY], [RX + RW, tentY, RX + RW, tentY + 2 * ph], [RX + RW, tentY + 2 * ph, RX, tentY + 2 * ph], [RX, tentY + 2 * ph, RX, tentY]]) cut(a, b, c, d);
  s.line(RX, tentY + ph, RX + RW, tentY + ph, 2, accent2, { dash: [2, 9] });
  const sign = v('sign').toLocaleUpperCase(locale);
  const sign2 = v('sign2');
  for (const [cy, flip] of [[tentY + ph / 2, true], [tentY + 1.5 * ph, false]]) {
    const at = (dy) => (flip ? cy - dy : cy + dy);
    const rot = flip ? Math.PI : 0;
    s.text(sign, RX + RW / 2, at(sign2 ? 2 : 14), 40, 'bungee', { color: DARK, align: 'center', rot, maxW: RW - 40 });
    if (sign2) s.text(sign2, RX + RW / 2, at(36), 22, 'elite', { color: DARK, align: 'center', rot, maxW: RW - 40 });
  }

  // The tag of the pocket-size elf.
  const ty = tentY + 2 * ph + 14 * u;
  const th = 60 * u;
  s.tag(RX, ty, RW, th, 60, DARK, 3);
  s.circle(RX + 42, ty + th / 2, 12, { stroke: DARK, w: 3 });
  const lx = RX + 80;
  const lw = RW - 100;
  s.text(v('target').toLocaleUpperCase(locale), lx, ty + 72, 56, 'bungee', { color: DARK, maxW: lw });
  s.text(t('design.conveyor.edition'), lx, ty + 106, 24, 'bungee', { color: accent, maxW: lw });
  v('details').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 3).forEach((line, i) => s.text(line, lx, ty + 140 + i * 26, 20, 'elite', { color: DARK, maxW: lw }));
  s.bars(lx, ty + th - 54, 200, 30, 1, DARK);
  s.text('N° 0001', lx + 214, ty + th - 30, 18, 'elite', { color: DARK, maxW: lw - 214 });

  // The steps.
  let y = ty + th + 18 * u;
  [1, 2, 3, 4].forEach((i) => {
    s.circle(RX + 15, y + 13, 15, { fill: accent2 });
    s.text(String(i), RX + 15, y + 20, 17, 'bungee', { color: WHITE, align: 'center' });
    const lines = s.wrap(t(`design.conveyor.step${i}`), 21, 'andika', RW - 42);
    lines.forEach((line, n) => s.text(line, RX + 42, y + 21 + n * 27, 21, 'andika', { color: DARK }));
    y += Math.max(1, lines.length) * 27 + 26;
  });
  return { items: s.items, overflow: false };
}

const DESIGNS = { shrinkMachine, conveyor, popcornBucket, rideTicket, showTicket, fineNotice, prescription, ticket, trainTicket, boarding, certificate, diploma, wanted, coupon, santaLetter, wishList, santaReply, menuCard, placeCard, giftTag, doorSign, clueCard, eventPoster, smallCard, planner, shopping, pennant, polaroid, challengeCard, newspaper, miniatures, missionReport, zine, tape, stones, stains, notepad, scoreboard, restaurantMenu, elfLetter, miniLetter, envelope, bigEnvelope };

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

function drawSeal(ctx, { x, y, r, color }) {
  // Two ribbon tails under the seal, then the serrated disc and its rings.
  ctx.fillStyle = color;
  ctx.globalAlpha *= 0.9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * r * 0.25, y + r * 0.5);
    ctx.lineTo(x + side * r * 0.75, y + r * 1.75);
    ctx.lineTo(x + side * r * 0.5, y + r * 1.5);
    ctx.lineTo(x + side * r * 0.25, y + r * 1.8);
    ctx.lineTo(x + side * r * 0.02, y + r * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  const teeth = 28;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r * 0.9 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.04;
  for (const f of [0.74, 0.66]) {
    ctx.beginPath();
    ctx.arc(x, y, r * f, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function roundPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (r && ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawPhotoFrame(ctx, frame) {
  // Upside down (the top row of the folded book): turned around its centre.
  let it = frame;
  if (frame.flip) {
    ctx.translate(frame.x + frame.w / 2, frame.y + frame.h / 2);
    ctx.rotate(Math.PI);
    it = { ...frame, x: -frame.w / 2, y: -frame.h / 2 };
  }
  // A photo of the album (by its key), or the elf's photo.
  const image = it.key !== undefined ? (it.key ? albumImage(it.key) : null) : getPhoto();
  ctx.strokeStyle = it.color;
  ctx.lineWidth = it.lw;
  if (image) {
    roundPath(ctx, it.x, it.y, it.w, it.h, it.r);
    ctx.save();
    ctx.clip();
    const k = Math.max(it.w / image.width, it.h / image.height);
    ctx.drawImage(image, it.x + (it.w - image.width * k) / 2, it.y + (it.h - image.height * k) / 2, image.width * k, image.height * k);
    if (it.sepia) {
      // An old photograph: the picture keeps its light and darks, in the colour given.
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = it.sepia;
      ctx.fillRect(it.x, it.y, it.w, it.h);
    }
    ctx.restore();
    roundPath(ctx, it.x, it.y, it.w, it.h, it.r);
    ctx.stroke();
    return;
  }
  roundPath(ctx, it.x, it.y, it.w, it.h, it.r);
  ctx.setLineDash([it.lw * 3, it.lw * 2.5]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!it.label) return;
  const f = getFont(it.font);
  ctx.font = fontString(f, effectiveWeight(f, null), it.size);
  ctx.fillStyle = it.color;
  ctx.globalAlpha *= 0.7;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(it.label, it.x + it.w / 2, it.y + it.h / 2);
}

function drawMatrix(ctx, { x, y, size, n, seed, color }) {
  const c = size / n;
  const rng = mulberry32(seed * 7919 + 13);
  ctx.fillStyle = color;
  const finder = (fx, fy) => {
    ctx.fillRect(x + fx * c, y + fy * c, c * 3, c * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + (fx + 0.5) * c, y + (fy + 0.5) * c, c * 2, c * 2);
    ctx.fillStyle = color;
    ctx.fillRect(x + (fx + 1) * c, y + (fy + 1) * c, c, c);
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const inFinder = (i < 3 && j < 3) || (i >= n - 3 && j < 3) || (i < 3 && j >= n - 3);
      if (!inFinder && rng() < 0.48) ctx.fillRect(x + i * c, y + j * c, c * 1.02, c * 1.02);
    }
  }
  finder(0, 0);
  finder(n - 3, 0);
  finder(0, n - 3);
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
        if (it.dash) {
          ctx.setLineDash(it.dash);
          ctx.lineCap = 'round';
        }
        ctx.stroke();
      }
    } else if (it.t === 'seal') {
      drawSeal(ctx, it);
    } else if (it.t === 'photo') {
      drawPhotoFrame(ctx, it);
    } else if (it.t === 'matrix') {
      drawMatrix(ctx, it);
    } else if (it.t === 'arch') {
      const r = it.w / 2;
      ctx.beginPath();
      ctx.moveTo(it.x, it.y + it.h);
      ctx.lineTo(it.x, it.y + r);
      ctx.arc(it.x + r, it.y + r, r, Math.PI, 0);
      ctx.lineTo(it.x + it.w, it.y + it.h);
      ctx.closePath();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else if (it.t === 'arrowSign') {
      const { x, y, w, h } = it;
      const tip = h * 0.45;
      ctx.beginPath();
      if (it.right) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w - tip, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w - tip, y + h);
        ctx.lineTo(x, y + h);
      } else {
        ctx.moveTo(x + w, y);
        ctx.lineTo(x + tip, y);
        ctx.lineTo(x, y + h / 2);
        ctx.lineTo(x + tip, y + h);
        ctx.lineTo(x + w, y + h);
      }
      ctx.closePath();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else if (it.t === 'flag') {
      ctx.beginPath();
      ctx.moveTo(it.x, it.y);
      ctx.lineTo(it.x + it.w, it.y);
      ctx.lineTo(it.x + it.w / 2, it.y + it.h);
      ctx.closePath();
      ctx.fillStyle = it.color;
      ctx.globalAlpha *= 0.12;
      ctx.fill();
      ctx.globalAlpha /= 0.12;
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else if (it.t === 'stripes') {
      ctx.beginPath();
      ctx.rect(it.x, it.y, it.w, it.h);
      ctx.clip();
      ctx.fillStyle = it.color;
      const step = it.step || it.h * 0.9;
      for (let sx = it.x - it.h; sx < it.x + it.w + it.h; sx += step * 2) {
        ctx.beginPath();
        ctx.moveTo(sx, it.y + it.h);
        ctx.lineTo(sx + it.h, it.y);
        ctx.lineTo(sx + it.h + step, it.y);
        ctx.lineTo(sx + step, it.y + it.h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (it.t === 'shape') {
      ctx.beginPath();
      it.points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.lineJoin = 'round';
      if (it.fill) {
        ctx.fillStyle = it.fill;
        ctx.fill();
      }
      if (it.stroke) {
        ctx.strokeStyle = it.stroke;
        ctx.lineWidth = it.lw;
        ctx.stroke();
      }
    } else if (it.t === 'poly') {
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      it.points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
    } else if (it.t === 'tag') {
      const { x, y, w, h, point, r } = it;
      ctx.beginPath();
      ctx.moveTo(x + point, y);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + point, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw;
      ctx.lineJoin = 'round';
      ctx.stroke();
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
