// Frames and decorations: line drawings only (no solid areas), to save ink and
// to stay colorable. Geometry is built in sheet units, drawing works at any scale.
import { ICON_BOX, ICONS } from './decor-icons.js';
import { GLYPHS } from './glyphs.js';
import { colorSequence, mulberry32 } from './color.js';
import { MM } from './formats.js';

// `spark`: the little drawing the papers scatter as sparkles (sparkles when absent).
// `group`: its family in the Habillage tab, by what the drawings show (not the themes' families).
export const DECOR_GROUPS = ['noel', 'fetes', 'annee', 'miam', 'nature', 'aventure', 'magie', 'soins', 'farces'];

export const DECOR_SETS = [
  { id: 'lutins', group: 'noel', icons: ['christmas-tree', 'sack', 'gift', 'star'] },
  { id: 'sapins', group: 'noel', icons: ['tree-pine', 'star', 'sparkles'] },
  { id: 'flocons', group: 'noel', icons: ['snowflake', 'sparkles', 'star'] },
  { id: 'cadeaux', group: 'noel', icons: ['gift', 'candy-cane', 'bell'] },
  { id: 'bureaupn', group: 'noel', icons: ['sealed-letter', 'quill', 'holly', 'reindeer', 'scroll-text', 'bauble', 'postage-stamp', 'round-glasses', 'sleigh'] },
  { id: 'paquets', group: 'noel', icons: ['gift', 'ribbon-bow', 'gift-bag', 'tag', 'teddy-bear', 'rocking-horse', 'toy-robot', 'spinning-top', 'toy-brick', 'package', 'sack'] },
  { id: 'anniversaire', group: 'fetes', icons: ['balloon', 'cake', 'party-popper', 'gift', 'star'] },
  { id: 'empreintes', group: 'noel', icons: ['footprints'] },
  { id: 'grognon', group: 'noel', icons: ['santa-hat', 'christmas-stocking', 'sack', 'angry'] },
  { id: 'magie', group: 'magie', icons: ['book-open', 'owl', 'book-marked', 'wand-sparkles', 'flask-round', 'scroll', 'feather', 'moon-star'] },
  { id: 'conte', group: 'magie', icons: ['crown', 'castle', 'wand', 'heart', 'gem', 'sparkles'] },
  { id: 'musique', group: 'magie', icons: ['music', 'mic-vocal', 'star', 'sparkles'] },
  { id: 'pattes', group: 'nature', icons: ['paw-print', 'pet-bowl', 'bone', 'heart'] },
  { id: 'heros', group: 'magie', icons: ['zap', 'shield', 'star'] },
  { id: 'police', group: 'aventure', icons: ['siren', 'handcuffs', 'shield', 'fingerprint', 'search', 'key-round', 'car-front'] },
  { id: 'voleurs', group: 'aventure', icons: ['venetian-mask', 'gem', 'sack', 'flashlight', 'lock-open', 'key-round', 'footprints'] },
  { id: 'medecin', group: 'soins', icons: ['stethoscope', 'nurse-cap', 'bandage', 'thermometer', 'heart-pulse', 'briefcase-medical', 'ambulance', 'syringe', 'teddy-bear'] },
  { id: 'pyjama', group: 'fetes', icons: ['pillow', 'teddy-bear', 'moon-star', 'bed', 'star', 'cloud'] },
  { id: 'deguisee', group: 'fetes', icons: ['venetian-mask', 'crown', 'wand-sparkles', 'party-popper', 'sparkles'] },
  { id: 'boum', group: 'fetes', icons: ['disco-ball', 'music', 'mic-vocal', 'disc-3', 'sparkles'] },
  { id: 'pirates', group: 'aventure', icons: ['pirate-flag', 'treasure-chest', 'anchor', 'skull', 'compass', 'tree-palm', 'map'] },
  { id: 'dino', group: 'nature', icons: ['dinosaur', 'dino-egg', 'volcano', 'leaf'] },
  { id: 'espace', group: 'aventure', icons: ['rocket', 'planet', 'ufo', 'astronaut', 'star', 'moon-star'] },
  { id: 'sirenes', group: 'nature', icons: ['sea-shell', 'starfish', 'fish', 'waves', 'shell', 'gem'] },
  { id: 'chevaliers', group: 'aventure', icons: ['dragon', 'sword', 'castle', 'shield', 'crown', 'flag'] },
  { id: 'toile', group: 'magie', icons: ['star'], web: true },
  { id: 'licorne', group: 'magie', icons: ['rainbow', 'heart', 'sparkles', 'gem', 'cloud'] },
  { id: 'bonbons', group: 'miam', icons: ['lollipop', 'candy-cane', 'cookie', 'heart'] },
  { id: 'fleurs', group: 'nature', icons: ['flower-2', 'heart', 'sparkles'] },
  { id: 'retablissement', group: 'soins', icons: ['heart', 'flower-2', 'teddy-bear', 'bandage', 'sun', 'rainbow'] },
  { id: 'halloween', group: 'annee', icons: ['pumpkin', 'ghost', 'bat', 'witch-hat', 'skull', 'cauldron', 'spider', 'candy'] },
  { id: 'souris', group: 'soins', icons: ['tooth', 'mouse', 'moon-star', 'star', 'sparkles', 'coins', 'heart'] },
  { id: 'paques', group: 'annee', icons: ['egg', 'rabbit', 'bell', 'flower-2', 'carrot', 'sprout', 'sun'] },
  { id: 'galette', group: 'annee', icons: ['crown', 'cookie', 'bean', 'star', 'gem', 'sparkles'] },
  { id: 'amour', group: 'annee', icons: ['heart', 'mail', 'flower-2', 'gift', 'sparkles'] },
  { id: 'rentree', group: 'annee', icons: ['backpack', 'pencil-ruler', 'book-open', 'apple', 'graduation-cap', 'school', 'pencil'] },
  { id: 'cirque', group: 'fetes', icons: ['circus-tent', 'star', 'drum', 'popcorn', 'ticket', 'balloon', 'party-popper'] },
  { id: 'jardin', group: 'nature', icons: ['flower-2', 'butterfly', 'ladybug', 'sprout', 'leaf', 'sun', 'bird', 'droplets'] },
  { id: 'gourmandises', group: 'miam', icons: ['ice-cream-cone', 'donut', 'cupcake', 'lollipop', 'candy', 'cherry', 'cake-slice', 'cookie'] },
  { id: 'fastfood', group: 'miam', icons: ['hamburger', 'french-fries', 'cup-soda', 'pizza', 'hot-dog', 'ice-cream-cone', 'sandwich'] },
  { id: 'course', group: 'aventure', icons: ['trophy', 'sleigh', 'race-car', 'flag-checkered', 'go-kart', 'medal', 'sled', 'timer'] },
  { id: 'cuisine', group: 'miam', icons: ['chef-hat', 'whisk', 'cooking-pot', 'rolling-pin', 'oven-mitt', 'utensils', 'egg-fried', 'croissant', 'soup'] },
  { id: 'cachecache', group: 'aventure', icons: ['binoculars', 'eye', 'door-open', 'footprints', 'package-open', 'flashlight', 'eye-closed', 'circle-help', 'sofa'] },
  { id: 'canards', group: 'nature', icons: ['rubber-duck', 'duck', 'duckling', 'duck-pet', 'duck-sharp'], spark: 'duckling' },
  { id: 'espion', group: 'aventure', icons: ['spy-hat', 'laser-grid', 'search', 'fingerprint', 'binoculars', 'key-round', 'flashlight', 'eye', 'lock-open'] },
  { id: 'ballons', group: 'fetes', icons: ['balloon', 'balloon-bunch', 'balloon-star', 'hot-air-balloon', 'party-popper', 'star', 'sparkles', 'heart'] },
  { id: 'bebes', group: 'soins', icons: ['baby', 'baby-bottle', 'pacifier', 'baby-cot', 'baby-bib', 'baby-shoes', 'teddy-bear', 'moon-star'] },
  { id: 'lave', group: 'farces', icons: ['volcano', 'flame', 'stone', 'footprints', 'thermometer', 'triangle-alert', 'sofa', 'skull'] },
  { id: 'toxique', group: 'farces', icons: ['biohazard', 'radiation', 'skull', 'wind', 'flask-round', 'triangle-alert', 'cloud', 'toilet'] },
  { id: 'caca', group: 'farces', icons: ['poop', 'toilet', 'toilet-paper', 'wind', 'bug', 'droplets', 'cloud', 'sparkles'] },
  { id: 'cinema', group: 'fetes', icons: ['clapperboard', 'popcorn', 'ticket', 'film', 'armchair', 'camera', 'projector', 'star'] },
  { id: 'camping', group: 'nature', icons: ['tent', 'campfire', 'moon-star', 'tree-pine', 'backpack', 'compass', 'flashlight', 'footprints'] },
  { id: 'spa', group: 'soins', icons: ['bath', 'lotus', 'droplets', 'candle', 'towel-rolled', 'cucumber', 'leaf', 'sparkles'] },
  { id: 'coiffure', group: 'soins', icons: ['scissors', 'comb', 'hair-brush', 'hair-dryer', 'hair-spray', 'mirror-round', 'barber-pole', 'sparkles'] },
  { id: 'boulesneige', group: 'noel', icons: ['snowman', 'mitten', 'snow-fort', 'snowflake', 'igloo', 'snow-angel', 'cloud-snow', 'trophy'] },
  { id: 'aviateur', group: 'aventure', icons: ['biplane', 'parachute', 'plane', 'aviator-goggles', 'cloud', 'paper-plane-toy', 'compass', 'helicopter'] },
  { id: 'voyage', group: 'aventure', icons: ['suitcase', 'plane', 'earth', 'luggage', 'passport', 'tickets-plane', 'camera', 'map', 'sunglasses', 'beach-umbrella', 'luggage-tag'] },
  { id: 'manege', group: 'fetes', icons: ['carousel', 'carousel-horse', 'ferris-wheel', 'cotton-candy', 'bumper-cars', 'ticket', 'candy-apple', 'roller-coaster'] },
  { id: 'cowboy', group: 'aventure', icons: ['cowboy-hat', 'steam-locomotive', 'cactus', 'sheriff-star', 'horseshoe', 'cowboy-boot', 'campfire', 'horse-head', 'banjo'] },
  { id: 'catastrophe', group: 'aventure', icons: ['tornado', 'siren', 'volcano', 'flood', 'meteor', 'cracked-house', 'megaphone', 'life-buoy', 'hard-hat'] },
  { id: 'chambreforte', group: 'aventure', icons: ['vault', 'laser-grid', 'gold-bars', 'gem', 'cctv', 'key-round', 'bell-ring', 'fingerprint', 'scan-eye'] },
  { id: 'bogies', group: 'farces', icons: ['monster', 'monster-antenna', 'imp', 'ghost', 'spider', 'bat', 'claw-marks', 'eye', 'footprints'] },
  { id: 'menage', group: 'soins', icons: ['vacuum', 'broom', 'feather-duster', 'mop', 'stick-vacuum', 'mop-bucket', 'spray-bottle', 'dustpan', 'cleaning-gloves'] },
];
export const FRAME_STYLES = ['candy', 'simple', 'double', 'dots', 'festive', 'damier', 'vichy', 'traces', 'lasers', 'bulles', 'ornements', 'valise', 'ruban'];
export const PLACEMENTS = ['corners', 'edges', 'scatter', 'swarm'];

const ICON_STROKE = 1.6; // line width inside the 24-unit icon box
const DEG = Math.PI / 180;

export function getDecorSet(id) {
  return DECOR_SETS.find((d) => d.id === id) || DECOR_SETS[0];
}

// ---------- Geometry ----------

/**
 * Frame around the sheet. `colors` are the frame colors (the text palette or the
 * color picked for the frame). Returns the frame and the inner area left for content.
 */
export function buildFrame({ page, short, style, colors, fills, set, seed, outline }) {
  // At least 7 mm from the edge: home printers cannot print the last few millimeters.
  const inset = Math.max(short * 0.035, 7 * MM);
  const rect = { x: inset, y: inset, w: page.w - 2 * inset, h: page.h - 2 * inset };
  const lw = short * 0.0045;
  const frame = { style, rect, lw, radius: short * 0.03, color: colors[0], icons: [] };
  if (style === 'candy') {
    // Candy cane: diagonal stripes in a band, colored stripes between white ones.
    frame.band = short * 0.024;
    // Stripes take the fill colors (pastels stay soft), edges the line color.
    frame.stripes = (fills || colors).slice(0, 2);
    frame.stripeLines = colors.slice(0, 2);
    frame.edge = colors[0];
    frame.outline = !!outline;
    const pad = frame.band + short * 0.035;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'damier') {
    // Checkered flag: two rows of squares around the sheet, the dark ones in the first
    // color. The counts are rounded so whole squares fill each side.
    const cell = short * 0.016;
    const nx = Math.max(6, Math.round(rect.w / cell));
    const ny = Math.max(6, Math.round(rect.h / cell));
    frame.cells = [nx, ny];
    frame.ink = colors[0];
    frame.outline = !!outline;
    frame.band = 2 * Math.max(rect.w / nx, rect.h / ny);
    const pad = frame.band + short * 0.035;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'vichy') {
    // Gingham tablecloth: three rows of squares around the sheet. A square is dark where a
    // colored row crosses a colored column, light where only one of them is colored; odd
    // counts, so both ends of a side match.
    const cell = short * 0.017;
    const odd = (n) => (n % 2 ? n : n + 1);
    const nx = odd(Math.max(9, Math.round(rect.w / cell)));
    const ny = odd(Math.max(9, Math.round(rect.h / cell)));
    frame.cells = [nx, ny];
    frame.rows = 3;
    frame.ink = colors[0];
    frame.outline = !!outline;
    frame.band = 3 * Math.max(rect.w / nx, rect.h / ny);
    const pad = frame.band + short * 0.035;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'lasers') {
    // Laser beams of a vault: two rails with sensors, the beams criss-crossing between them,
    // a box at each corner. The beams take the first color, rails and sensors the second.
    frame.band = short * 0.032;
    frame.beam = colors[0];
    frame.steel = colors[1] || colors[0];
    frame.outline = !!outline;
    const pad = frame.band + short * 0.035;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'ornements') {
    // An elegant certificate frame: a strong line and a fine one with scooped corners, a little
    // star in each corner, a lozenge in the middle of each side. The strong line takes the first
    // color, the fine line and the ornaments the second.
    frame.gap = lw * 3;
    frame.scoop = short * 0.05;
    frame.ink = colors[0];
    frame.gold = colors[1] || colors[0];
    frame.outline = !!outline;
    const pad = short * 0.058;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'ruban') {
    // A wrapped present: a satin ribbon all around the sheet, tied in a big bow at the top.
    // The ribbon takes the first color, the bow the second.
    frame.band = short * 0.02;
    frame.bow = short * 0.085; // length of one loop of the bow
    const rise = frame.bow * 0.6 - frame.band / 2; // how far the loops stand above the ribbon
    frame.body = { x: rect.x, y: rect.y + rise, w: rect.w, h: rect.h - rise };
    frame.ink = colors[0];
    frame.second = colors[1] || colors[0];
    frame.outline = !!outline;
    const pad = frame.band + short * 0.035;
    frame.inner = { x: frame.body.x + pad, y: frame.body.y + pad, w: frame.body.w - 2 * pad, h: frame.body.h - 2 * pad };
    return frame;
  }
  if (style === 'valise') {
    // A suitcase seen from the front: a rounded body with a stitched seam, a guard on each corner,
    // a handle and two clasps on top. Body and guards take the first color, seam, handle and
    // clasps the second.
    const handle = short * 0.036;
    frame.handle = handle;
    frame.body = { x: rect.x, y: rect.y + handle, w: rect.w, h: rect.h - handle };
    frame.radius = short * 0.04;
    frame.ink = colors[0];
    frame.second = colors[1] || colors[0];
    frame.outline = !!outline;
    const pad = short * 0.055;
    frame.inner = { x: frame.body.x + pad, y: frame.body.y + pad, w: frame.body.w - 2 * pad, h: frame.body.h - 2 * pad };
    return frame;
  }
  if (style === 'bulles') {
    // Soap bubbles all around the sheet: rings of every size inside a band, a big one in each
    // corner, now and then a tiny one escaping inwards; each takes a color of the palette.
    const b = short * 0.034;
    const rng = mulberry32(seed + 404);
    const n = colors.length;
    let last = -1;
    const add = (x, y, r) => {
      let k = n > 1 ? Math.floor(rng() * (n - 1)) : 0;
      if (n > 1 && last >= 0 && k >= last) k += 1;
      last = k;
      frame.bubbles.push({ x, y, r, color: colors[k], fill: (fills || colors)[k] || colors[k] });
    };
    frame.bubbles = [];
    frame.outline = !!outline;
    const { x, y, w, h } = rect;
    // One side: `at(t, depth)` gives a point along it (depth 0 on the edge of the sheet, b inside).
    const side = (len, at) => {
      let t = b * 1.05;
      for (;;) {
        const r = b * (0.2 + rng() * 0.28);
        if (t + 2 * r > len - b * 1.05) break;
        add(...at(t + r, r + rng() * (b - 2 * r)), r);
        if (rng() < 0.22) add(...at(t + r * (0.5 + rng()), b * 1.3), b * (0.08 + rng() * 0.06));
        t += 2 * r + b * (0.08 + rng() * 0.12);
      }
    };
    side(w, (t, d) => [x + t, y + d]);
    side(h, (t, d) => [x + w - d, y + t]);
    side(w, (t, d) => [x + w - t, y + h - d]);
    side(h, (t, d) => [x + d, y + h - t]);
    for (const [cx, cy] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
      add(cx + Math.sign(x + w / 2 - cx) * b * 0.5, cy + Math.sign(y + h / 2 - cy) * b * 0.5, b * 0.5);
    }
    const pad = b + short * 0.035;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'traces') {
    // A trail of footprints all around the sheet, as if someone had tiptoed round it.
    const size = short * 0.05;
    const m = size * 0.6;
    const walk = (x0, y0, x1, y1, rot) => {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 1.7)));
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        frame.icons.push({ type: 'icon', icon: 'footprints', x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, size, rot, color: colors[0] });
      }
    };
    const { x, y, w, h } = rect;
    walk(x + m, y + m, x + w - m, y + m, 90 * DEG);
    walk(x + w - m, y + m, x + w - m, y + h - m, 180 * DEG);
    walk(x + w - m, y + h - m, x + m, y + h - m, 270 * DEG);
    walk(x + m, y + h - m, x + m, y + m, 0);
    const pad = size * 1.2 + short * 0.02;
    frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
    return frame;
  }
  if (style === 'festive') {
    const size = short * 0.05;
    const next = colorSequence(colors, seed + 303);
    const names = set.web ? ['star', 'sparkles'] : set.icons;
    const along = (x0, y0, x1, y1, startIndex) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(2, Math.round(len / (size * 3.4)));
      for (let i = 1; i < n; i++) {
        const f = i / n;
        frame.icons.push({
          type: 'icon',
          icon: names[(startIndex + i) % names.length],
          x: x0 + (x1 - x0) * f,
          y: y0 + (y1 - y0) * f,
          size,
          rot: 0,
          color: next(),
          knockout: size * 0.62,
        });
      }
    };
    const { x, y, w, h } = rect;
    along(x, y, x + w, y, 0);
    along(x + w, y, x + w, y + h, 1);
    along(x + w, y + h, x, y + h, 2);
    along(x, y + h, x, y, 3);
  }
  const pad = short * (style === 'festive' ? 0.06 : 0.04);
  frame.inner = { x: rect.x + pad, y: rect.y + pad, w: rect.w - 2 * pad, h: rect.h - 2 * pad };
  return frame;
}

/** Decorations inside `inner`. Returns the items and how much room the text must leave. */
export function buildDecor({ inner, short, set, placement, colors, seed }) {
  const s = short * 0.12;
  const next = colorSequence(colors, seed + 101);
  const rng = mulberry32(seed + 202);
  const items = [];
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const icon = (i) => set.icons[i % set.icons.length];
  const { x, y, w, h } = inner;
  // Corner drawings take room on the short axis: top/bottom in portrait, sides in landscape.
  const cornerInset = (v) => {
    if (w > h) inset.left = inset.right = v;
    else inset.top = inset.bottom = v;
  };

  if (set.web) {
    const r = s * 1.7;
    items.push({ type: 'web', x, y, r, corner: 'tl', color: next() });
    items.push({ type: 'web', x: x + w, y: y + h, r, corner: 'br', color: next() });
    cornerInset(r * 0.92);
    return { items, inset };
  }

  if (placement === 'edges') {
    const sz = s * 0.78;
    const n = Math.max(3, Math.floor(w / (sz * 1.7)));
    const step = w / n;
    const walk = set.id === 'empreintes';
    for (let i = 0; i < n; i++) {
      const cx = x + step * (i + 0.5);
      const tilt = (i % 2 ? 1 : -1) * 8 * DEG;
      const rot = walk ? 90 * DEG + tilt / 2 : tilt;
      const dy = walk ? (i % 2 ? 1 : -1) * sz * 0.12 : 0;
      items.push({ type: 'icon', icon: icon(i), x: cx, y: y + sz * 0.6 + dy, size: sz, rot, color: next() });
      items.push({ type: 'icon', icon: icon(i + 1), x: cx, y: y + h - sz * 0.6 - dy, size: sz, rot: -rot, color: next() });
    }
    inset.top = inset.bottom = sz * 1.25;
    return { items, inset };
  }

  if (placement === 'scatter') {
    const sz = s * 0.68;
    const jitter = () => (rng() - 0.5) * sz * 0.25;
    const add = (cx, cy, i) =>
      items.push({
        type: 'icon',
        icon: icon(i),
        x: cx + jitter(),
        y: cy + jitter(),
        size: sz * (0.78 + rng() * 0.32),
        rot: (rng() - 0.5) * 40 * DEG,
        color: next(),
      });
    const nx = Math.max(3, Math.floor(w / (sz * 1.9)));
    for (let i = 0; i < nx; i++) {
      const cx = x + (w / nx) * (i + 0.5);
      add(cx, y + sz * 0.6, i);
      add(cx, y + h - sz * 0.6, i + 2);
    }
    const top = y + sz * 1.6;
    const bottom = y + h - sz * 1.6;
    const ny = Math.max(1, Math.floor((bottom - top) / (sz * 1.9)));
    for (let i = 0; i < ny; i++) {
      const cy = top + ((bottom - top) / ny) * (i + 0.5);
      add(x + sz * 0.6, cy, i + 1);
      add(x + w - sz * 0.6, cy, i + 3);
    }
    inset.top = inset.bottom = inset.left = inset.right = sz * 1.3;
    return { items, inset };
  }

  if (placement === 'swarm') {
    // A swarm: two rows of tiny drawings all around the text, each one tilted its own way, half of them turned around.
    const sz = s * 0.34;
    const cols = Math.max(5, Math.round(w / (sz * 1.3)));
    const rows = Math.max(5, Math.round(h / (sz * 1.3)));
    const cw = w / cols;
    const ch = h / rows;
    const depth = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r >= depth && r < rows - depth && c >= depth && c < cols - depth) continue;
        items.push({
          type: 'icon',
          icon: set.icons[Math.floor(rng() * set.icons.length)],
          x: x + cw * (c + 0.5) + (rng() - 0.5) * cw * 0.25,
          y: y + ch * (r + 0.5) + (rng() - 0.5) * ch * 0.25,
          size: sz * (0.8 + rng() * 0.3),
          rot: (rng() - 0.5) * 50 * DEG,
          flip: rng() < 0.5,
          color: next(),
        });
      }
    }
    inset.top = inset.bottom = ch * depth;
    inset.left = inset.right = cw * depth;
    return { items, inset };
  }

  // corners (default): main icon on one diagonal, the others on the second one
  const c = s * 0.62;
  const spots = [
    [x + c, y + c, -10, 0],
    [x + w - c, y + c, 10, 1],
    [x + c, y + h - c, 8, 2],
    [x + w - c, y + h - c, -8, 0],
  ];
  for (const [cx, cy, deg, i] of spots) {
    items.push({ type: 'icon', icon: icon(i), x: cx, y: cy, size: s, rot: deg * DEG, color: next() });
  }
  cornerInset(s * 1.3);
  return { items, inset };
}

// ---------- Drawing ----------

const pathCache = new Map();
function iconPaths(name) {
  let list = pathCache.get(name);
  if (!list) {
    list = (ICONS[name] || GLYPHS[name] || []).map((d) => new Path2D(d));
    pathCache.set(name, list);
  }
  return list;
}

export function drawIcon(ctx, item) {
  ctx.save();
  if (item.knockout) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.knockout, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(item.x, item.y);
  if (item.rot) ctx.rotate(item.rot);
  if (item.flip) ctx.scale(-1, 1);
  const [left, top, w, h] = ICON_BOX[item.icon] || [0, 0, 24, 24];
  const k = item.size / Math.max(w, h);
  ctx.scale(k, k);
  ctx.translate(-(left + w / 2), -(top + h / 2));
  ctx.lineWidth = item.stroke || ICON_STROKE;
  ctx.strokeStyle = item.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of iconPaths(item.icon)) ctx.stroke(p);
  ctx.restore();
}

/** A big drawing to colour in: the icon centred in a square of `size`, with a thick outline (a share of its size). */
export function drawArt(ctx, { icon, x, y, size, color = '#2b2b2b' }) {
  const [, , w, h] = ICON_BOX[icon] || [0, 0, 24, 24];
  const line = size * 0.016; // in drawing pixels: about 2.5 mm on an A4 page
  drawIcon(ctx, { icon, x, y, size, rot: 0, color, stroke: (line * Math.max(w, h)) / size });
}

const CORNER_ANGLE = { tl: 0, tr: 90, br: 180, bl: 270 };

function drawWeb(ctx, item) {
  const { x, y, r } = item;
  const base = CORNER_ANGLE[item.corner] * DEG;
  const spokes = 6;
  const rings = [0.28, 0.46, 0.64, 0.82, 1];
  const pt = (a, rad) => [x + Math.cos(a) * rad, y + Math.sin(a) * rad];
  ctx.save();
  ctx.strokeStyle = item.color;
  ctx.lineWidth = r * 0.016;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= spokes; i++) {
    const a = base + (i / spokes) * 90 * DEG;
    ctx.moveTo(x, y);
    ctx.lineTo(...pt(a, r * 1.04));
  }
  for (const f of rings) {
    const rad = r * f;
    for (let i = 0; i < spokes; i++) {
      const a0 = base + (i / spokes) * 90 * DEG;
      const a1 = base + ((i + 1) / spokes) * 90 * DEG;
      const [x0, y0] = pt(a0, rad);
      const [x1, y1] = pt(a1, rad);
      const [cx, cy] = pt((a0 + a1) / 2, rad * 0.84);
      if (i === 0) ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function drawDecorItem(ctx, item) {
  if (item.type === 'web') drawWeb(ctx, item);
  else drawIcon(ctx, item);
}

function addRoundRect(ctx, { x, y, w, h }, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRectPath(ctx, rect, r) {
  ctx.beginPath();
  addRoundRect(ctx, rect, r);
}

function drawCandy(ctx, f) {
  const { rect, radius, band } = f;
  const inner = { x: rect.x + band, y: rect.y + band, w: rect.w - 2 * band, h: rect.h - 2 * band };
  const innerRadius = Math.max(0, radius - band);
  const stripe = band * 0.85; // horizontal width of one stripe
  ctx.save();
  ctx.beginPath();
  addRoundRect(ctx, rect, radius);
  addRoundRect(ctx, inner, innerRadius);
  ctx.clip('evenodd');
  ctx.lineWidth = f.lw * 0.6;
  ctx.lineJoin = 'round';
  let i = 0;
  for (let k = -rect.h; k < rect.w + stripe; k += stripe * 2) {
    const x0 = rect.x + k;
    ctx.beginPath();
    ctx.moveTo(x0, rect.y);
    ctx.lineTo(x0 + stripe, rect.y);
    ctx.lineTo(x0 + stripe + rect.h, rect.y + rect.h);
    ctx.lineTo(x0 + rect.h, rect.y + rect.h);
    ctx.closePath();
    const n = i++;
    if (f.outline) {
      const lines = f.stripeLines || f.stripes;
      ctx.strokeStyle = lines[n % lines.length];
      ctx.stroke();
    } else {
      ctx.fillStyle = f.stripes[n % f.stripes.length];
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = f.edge || f.stripes[0];
  ctx.lineWidth = f.lw * 0.6;
  roundRectPath(ctx, rect, radius);
  ctx.stroke();
  roundRectPath(ctx, inner, innerRadius);
  ctx.stroke();
  ctx.restore();
}

/** Checkered flag band: dark squares filled (or every square outlined, to color in). */
function drawChecker(ctx, f) {
  const { rect, lw } = f;
  const [nx, ny] = f.cells;
  const cw = rect.w / nx;
  const ch = rect.h / ny;
  ctx.save();
  ctx.lineWidth = lw * 0.5;
  ctx.strokeStyle = f.ink;
  ctx.fillStyle = f.ink;
  ctx.beginPath();
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      if (i >= 2 && i < nx - 2 && j >= 2 && j < ny - 2) continue; // the band only
      if (f.outline || (i + j) % 2 === 0) ctx.rect(rect.x + i * cw, rect.y + j * ch, cw, ch);
    }
  }
  if (f.outline) ctx.stroke();
  else ctx.fill();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.rect(rect.x + 2 * cw, rect.y + 2 * ch, rect.w - 4 * cw, rect.h - 4 * ch);
  ctx.stroke();
  ctx.restore();
}

/** Gingham band: light and dark squares (or every square outlined, to color in). */
function drawGingham(ctx, f) {
  const { rect, lw, rows } = f;
  const [nx, ny] = f.cells;
  const cw = rect.w / nx;
  const ch = rect.h / ny;
  const light = new Path2D();
  const dark = new Path2D();
  const all = new Path2D();
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      if (i >= rows && i < nx - rows && j >= rows && j < ny - rows) continue; // the band only
      const x = rect.x + i * cw;
      const y = rect.y + j * ch;
      all.rect(x, y, cw, ch);
      const colored = (i % 2 === 0) + (j % 2 === 0);
      if (colored === 2) dark.rect(x, y, cw, ch);
      else if (colored === 1) light.rect(x, y, cw, ch);
    }
  }
  ctx.save();
  ctx.lineWidth = lw * 0.5;
  ctx.strokeStyle = f.ink;
  ctx.fillStyle = f.ink;
  if (f.outline) ctx.stroke(all);
  else {
    ctx.globalAlpha = 0.35;
    ctx.fill(light);
    ctx.globalAlpha = 1;
    ctx.fill(dark);
  }
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.rect(rect.x + rows * cw, rect.y + rows * ch, rect.w - 2 * rows * cw, rect.h - 2 * rows * ch);
  ctx.stroke();
  ctx.restore();
}

/** Laser band: beams criss-crossing between two rails of sensors, a sensor box at each corner. */
function drawLasers(ctx, f) {
  const { rect, lw, band: b } = f;
  const step = b * 2.4;
  const beams = new Path2D();
  const sensors = [];
  // One side, from corner box to corner box: `at(t, depth)` gives a point along it (depth 0 outside, 1 inside).
  const side = (len, at) => {
    const n = Math.max(2, Math.round((len - 2 * b) / step));
    for (const parity of [0, 1]) {
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(b + ((len - 2 * b) * i) / n, (i + parity) % 2);
        if (i === 0) beams.moveTo(x, y);
        else beams.lineTo(x, y);
        if (parity === 0) sensors.push(at(b + ((len - 2 * b) * i) / n, 0), at(b + ((len - 2 * b) * i) / n, 1));
      }
    }
  };
  const { x, y, w, h } = rect;
  side(w, (t, d) => [x + t, y + d * b]);
  side(w, (t, d) => [x + t, y + h - d * b]);
  side(h, (t, d) => [x + d * b, y + t]);
  side(h, (t, d) => [x + w - d * b, y + t]);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the rails
  ctx.strokeStyle = f.steel;
  ctx.lineWidth = lw * 0.5;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeRect(x + b, y + b, w - 2 * b, h - 2 * b);
  // the beams: a soft glow under a thin bright line (only the line, to color in)
  ctx.strokeStyle = f.beam;
  if (!f.outline) {
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = lw * 1.7;
    ctx.stroke(beams);
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = lw * 0.5;
  ctx.stroke(beams);
  // the sensors on the rails, the boxes in the corners with their red eye
  const r = lw * 1.05;
  ctx.fillStyle = f.outline ? '#ffffff' : f.steel;
  ctx.strokeStyle = f.steel;
  ctx.lineWidth = lw * 0.4;
  for (const [sx, sy] of sensors) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (f.outline) ctx.stroke();
  }
  for (const [cx, cy] of [[x, y], [x + w - b, y], [x, y + h - b], [x + w - b, y + h - b]]) {
    ctx.beginPath();
    ctx.rect(cx, cy, b, b);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + b / 2, cy + b / 2, b * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = f.beam;
    if (f.outline) ctx.stroke();
    else ctx.fill();
    ctx.fillStyle = f.outline ? '#ffffff' : f.steel;
  }
  ctx.restore();
}

/** Soap bubbles: a ring with its little shine, lightly tinted (only the lines, to color in). */
function drawBubbles(ctx, f) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = f.lw * 0.5;
  for (const { x, y, r, color, fill } of f.bubbles) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (!f.outline) {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = color;
    ctx.stroke();
    if (r > f.lw * 4) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.66, Math.PI * 1.1, Math.PI * 1.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A rectangle whose corners are scooped out by a circle of radius `R` centred `d` outside each corner. */
function addScoopedRect(ctx, { x, y, w, h }, R, d = 0) {
  const s = Math.sqrt(R * R - d * d);
  const a = Math.asin(d / R);
  const q = Math.PI / 2;
  ctx.moveTo(x - d + s, y);
  ctx.lineTo(x + w + d - s, y);
  ctx.arc(x + w + d, y - d, R, Math.PI - a, q + a, true);
  ctx.lineTo(x + w, y + h + d - s);
  ctx.arc(x + w + d, y + h + d, R, -q - a, -Math.PI + a, true);
  ctx.lineTo(x - d + s, y + h);
  ctx.arc(x - d, y + h + d, R, -a, -q + a, true);
  ctx.lineTo(x, y - d + s);
  ctx.arc(x - d, y - d, R, q - a, a, true);
  ctx.closePath();
}

/** Elegant frame: two lines with scooped corners, a four-pointed star in each corner, a lozenge on each side. */
function drawOrnate(ctx, f) {
  const { rect, lw, gap: g, scoop: R } = f;
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = lw * 1.25;
  ctx.beginPath();
  addScoopedRect(ctx, rect, R);
  ctx.stroke();
  ctx.strokeStyle = f.gold;
  ctx.lineWidth = lw * 0.55;
  ctx.beginPath();
  addScoopedRect(ctx, { x: x + g, y: y + g, w: w - 2 * g, h: h - 2 * g }, R + g, g);
  ctx.stroke();
  // the ornaments: filled, or white with their line to color in
  ctx.fillStyle = f.outline ? '#ffffff' : f.gold;
  ctx.lineWidth = lw * 0.5;
  const shape = (points) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
    if (f.outline) ctx.stroke();
  };
  const c = R * 0.33; // the star sits in the scooped corner
  const ro = R * 0.27;
  const ri = ro * 0.36;
  for (const [cx, cy] of [[x + c, y + c], [x + w - c, y + c], [x + w - c, y + h - c], [x + c, y + h - c]]) {
    shape(Array.from({ length: 8 }, (_, i) => {
      const r = i % 2 ? ri : ro;
      const t = (i * Math.PI) / 4;
      return [cx + Math.sin(t) * r, cy - Math.cos(t) * r];
    }));
  }
  // a lozenge across the strong line in the middle of each side, a small one on either side of it
  const along = lw * 3.4;
  const across = lw * 2;
  for (const [mx, my, dx, dy] of [[x + w / 2, y, 1, 0], [x + w / 2, y + h, 1, 0], [x, y + h / 2, 0, 1], [x + w, y + h / 2, 0, 1]]) {
    for (const [k, size] of [[-1.75, 0.45], [1.75, 0.45], [0, 1]]) {
      const px = mx + dx * along * k;
      const py = my + dy * along * k;
      const a = along * size;
      const b = across * size;
      shape([[px - dx * a, py - dy * a], [px - dy * b, py - dx * b], [px + dx * a, py + dy * a], [px + dy * b, py + dx * b]]);
    }
  }
  ctx.restore();
}

/** Gift ribbon: a satin band all around the sheet, tied at the top in a bow (two tails, two loops, a knot). */
function drawRibbon(ctx, f) {
  const { body, band, lw, radius } = f;
  const WHITE = '#ffffff';
  const shrink = (g) => ({ x: body.x + g, y: body.y + g, w: body.w - 2 * g, h: body.h - 2 * g });
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (f.outline) {
    // only the two edges of the ribbon, to color in
    ctx.strokeStyle = f.ink;
    ctx.lineWidth = lw * 0.7;
    for (const g of [0, band]) {
      roundRectPath(ctx, shrink(g), Math.max(0, radius - g));
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = f.ink;
    ctx.lineWidth = band;
    roundRectPath(ctx, shrink(band / 2), Math.max(0, radius - band / 2));
    ctx.stroke();
    // the sheen of the satin: a fine white line near each edge
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = lw * 0.4;
    for (const g of [band * 0.22, band * 0.78]) {
      roundRectPath(ctx, shrink(g), Math.max(0, radius - g));
      ctx.stroke();
    }
  }
  // the bow, tied on the middle of the top side
  const L = f.bow;
  const H = L * 0.62;
  ctx.translate(body.x + body.w / 2, body.y + band / 2);
  ctx.lineWidth = lw * 0.9;
  const paint = () => {
    ctx.fillStyle = f.outline ? WHITE : f.second;
    ctx.fill();
    ctx.strokeStyle = f.outline ? f.second : WHITE;
    ctx.stroke();
  };
  // two tails, cut in a V
  const tw = band * 1.1;
  for (const k of [-1, 1]) {
    const ex = k * L * 0.52;
    const ey = L * 0.5;
    const len = Math.hypot(ex, ey);
    const ux = ex / len;
    const uy = ey / len;
    const nx = -uy * tw * 0.5;
    const ny = ux * tw * 0.5;
    ctx.beginPath();
    ctx.moveTo(nx * 0.6, ny * 0.6);
    ctx.lineTo(ex + nx, ey + ny);
    ctx.lineTo(ex - ux * tw * 0.55, ey - uy * tw * 0.55);
    ctx.lineTo(ex - nx, ey - ny);
    ctx.lineTo(-nx * 0.6, -ny * 0.6);
    ctx.closePath();
    paint();
  }
  // two loops, pinched at the knot, each with its hole
  for (const k of [-1, 1]) {
    ctx.save();
    ctx.scale(k, 1);
    ctx.rotate(-0.17);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.3, -H, L, -H, L, 0);
    ctx.bezierCurveTo(L, H * 0.85, L * 0.3, H * 0.85, 0, 0);
    ctx.closePath();
    paint();
    ctx.beginPath();
    ctx.moveTo(L * 0.36, 0);
    ctx.bezierCurveTo(L * 0.5, -H * 0.5, L * 0.82, -H * 0.5, L * 0.82, 0);
    ctx.bezierCurveTo(L * 0.82, H * 0.42, L * 0.5, H * 0.42, L * 0.36, 0);
    ctx.closePath();
    ctx.fillStyle = WHITE;
    ctx.fill();
    if (f.outline) ctx.stroke();
    ctx.restore();
  }
  // the knot
  const kn = band * 0.8;
  roundRectPath(ctx, { x: -kn, y: -kn, w: 2 * kn, h: 2 * kn }, kn * 0.45);
  paint();
  ctx.restore();
}

/** Suitcase: a rounded body with a stitched seam, corner guards with their rivet, a handle and two clasps on top. */
function drawSuitcase(ctx, f) {
  const { body, lw, radius: r, handle: hh } = f;
  const { x, y, w, h } = body;
  const cx = x + w / 2;
  const WHITE = '#ffffff';
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // the handle: a thick arch standing on the top side (hollow when outlined, to color in)
  const hw = Math.min(w * 0.28, hh * 5.5);
  const top = y - hh + lw * 1.4;
  const hr = hh * 0.5;
  const arch = new Path2D();
  arch.moveTo(cx - hw / 2, y);
  arch.arcTo(cx - hw / 2, top, cx - hw / 2 + hr, top, hr);
  arch.arcTo(cx + hw / 2, top, cx + hw / 2, top + hr, hr);
  arch.lineTo(cx + hw / 2, y);
  ctx.strokeStyle = f.second;
  ctx.lineWidth = lw * 2.6;
  ctx.stroke(arch);
  if (f.outline) {
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = lw * 1.5;
    ctx.stroke(arch);
  }
  // the body, white so the feet of the handle stop at its edge, and its stitched seam
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = lw * 1.3;
  roundRectPath(ctx, body, r);
  ctx.fill();
  ctx.stroke();
  const g = lw * 3.2;
  ctx.strokeStyle = f.second;
  ctx.lineWidth = lw * 0.6;
  ctx.setLineDash([lw * 2.4, lw * 2]);
  roundRectPath(ctx, { x: x + g, y: y + g, w: w - 2 * g, h: h - 2 * g }, Math.max(0, r - g));
  ctx.stroke();
  ctx.setLineDash([]);
  // the clasps on either side of the handle
  const cw = lw * 4.4;
  const ch = lw * 5.6;
  ctx.fillStyle = f.outline ? WHITE : f.second;
  ctx.lineWidth = lw * 0.6;
  for (const k of [-1, 1]) {
    const px = cx + k * Math.min(w * 0.3, hw * 1.15);
    roundRectPath(ctx, { x: px - cw / 2, y: y - ch * 0.35, w: cw, h: ch }, cw * 0.25);
    ctx.fill();
    ctx.stroke();
  }
  // a guard on each corner, with its rivet
  const c = r * 1.55;
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = lw * 0.8;
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, c);
    ctx.arcTo(0, 0, r, 0, r);
    ctx.lineTo(c, 0);
    ctx.arc(0, 0, c, 0, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = f.outline ? WHITE : f.ink;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c * 0.4, c * 0.4, lw * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = WHITE;
    ctx.fill();
    if (f.outline) ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawFrame(ctx, f) {
  if (f.style === 'valise') {
    drawSuitcase(ctx, f);
    return;
  }
  if (f.style === 'ruban') {
    drawRibbon(ctx, f);
    return;
  }
  if (f.style === 'ornements') {
    drawOrnate(ctx, f);
    return;
  }
  if (f.style === 'bulles') {
    drawBubbles(ctx, f);
    return;
  }
  if (f.style === 'lasers') {
    drawLasers(ctx, f);
    return;
  }
  if (f.style === 'candy') {
    drawCandy(ctx, f);
    return;
  }
  if (f.style === 'damier') {
    drawChecker(ctx, f);
    return;
  }
  if (f.style === 'vichy') {
    drawGingham(ctx, f);
    return;
  }
  if (f.style === 'traces') {
    for (const it of f.icons) drawIcon(ctx, it);
    return;
  }
  ctx.save();
  ctx.strokeStyle = f.color;
  ctx.lineJoin = 'round';
  const { rect, lw, radius } = f;
  if (f.style === 'double') {
    ctx.lineWidth = lw * 1.3;
    roundRectPath(ctx, rect, radius);
    ctx.stroke();
    const g = lw * 3.4;
    ctx.lineWidth = lw * 0.7;
    roundRectPath(ctx, { x: rect.x + g, y: rect.y + g, w: rect.w - 2 * g, h: rect.h - 2 * g }, Math.max(0, radius - g));
    ctx.stroke();
  } else if (f.style === 'dots') {
    ctx.lineWidth = lw * 1.7;
    ctx.lineCap = 'round';
    ctx.setLineDash([0.001, lw * 3.6]);
    roundRectPath(ctx, rect, radius);
    ctx.stroke();
  } else {
    ctx.lineWidth = f.style === 'festive' ? lw * 0.8 : lw;
    roundRectPath(ctx, rect, radius);
    ctx.stroke();
  }
  ctx.restore();
  for (const it of f.icons) drawIcon(ctx, it);
}
