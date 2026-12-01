// Key logic checks, run in a browser: open dev/tests.html (the page prints ALL OK or the failures).
import { layoutText, tokenize } from '../js/layout.js';
import { formatNames, signatureUnits } from '../js/signature.js';
import { PALETTES, linesOf } from '../js/palettes.js';
import { colorSequence, contrastWithWhite, ensureContrast } from '../js/color.js';
import { renderTemplate } from '../js/templates.js';
import { EXCUSES, FORM_EXAMPLES, IDEAS, LETTERS } from '../js/toolbox-fr.js';
import { IDEAS_TABS, TOOLS_TABS, remindersIcs, seasonInfo } from '../js/toolbox.js';
import { LOOK_KEYS, SLOTS, pickLook, slotOf, splitLook, startLook } from '../js/looks.js';
import { UNIVERSES, UNIVERSE_GROUPS, universePatch } from '../js/universes.js';
import { FORMATS, SHEET_CELLS } from '../js/formats.js';
import { DECOR_SETS } from '../js/decor.js';
import { FONTS, loadAllFonts } from '../js/fonts.js';
import { FORMS, FORM_IDS } from '../js/forms.js';
import { OCCASIONS } from '../js/invitation.js';
import { MODES, PANELS } from '../js/state.js';
import { buildScene } from '../js/render.js';
import fr from '../js/strings-fr.js';
import { slotState } from './slots.js';

const failures = [];
const check = (name, ok) => {
  if (!ok) failures.push(name);
};

// Fake font: every character is 0.6 em wide.
const measure = (s) => [...s].length * 600;
const metrics = { ascent: 0.8, descent: 0.2 };
const base = { signature: [], measure, metrics, lineHeight: 1.2, align: 'center', fixedSize: null, minSize: 10, maxSize: 400 };

// Words are never split: every placed token is a whole input token.
const text = 'Coucou les enfants ! Cette nuit, nous avons préparé une petite surprise… Saurez-vous la trouver ?';
const tokens = tokenize(text);
check('punctuation glued to its word', tokens.includes('enfants !') && tokens.includes('trouver ?'));
for (const w of [300, 600, 1200, 2400]) {
  const r = layoutText({ ...base, paragraphs: [text], box: { x: 0, y: 0, w, h: 3000 } });
  const placed = r.lines.flatMap((l) => l.tokens.map((t) => t.text));
  check(`no split word (width ${w})`, placed.join('|') === tokens.join('|'));
  check(`fits the box (width ${w})`, r.fits && r.height <= 3000 + 0.01);
  check(`lines inside the box (width ${w})`, r.lines.every((l) => l.width <= w + 0.01));
}

// A word longer than the line makes the text smaller instead of being cut.
const long = layoutText({ ...base, paragraphs: ['Abracadabrantesque'], box: { x: 0, y: 0, w: 500, h: 3000 } });
check('long word shrinks the size', long.fits && long.lines.length === 1 && long.lines[0].width <= 500.01);

// Signature.
check('one name', formatNames(['Biscotte']) === 'Biscotte');
check('two names', formatNames(['Farceur', 'Biscotte']) === 'Farceur et Biscotte');
check('three names', formatNames(['A', 'B', 'C']) === 'A, B et C');
check('signature units', signatureUnits(['Lutin Farceur', 'Biscotte']).join('|') === 'Signé Lutin Farceur|et Biscotte');

// Colors.
// Pastel fills are light on purpose: their border (pastelLine) must reach the contrast.
for (const p of PALETTES) if (p.colors) (p.pastel ? linesOf(p) : p.colors).forEach((c, i) => check(`contrast ${p.id} ${p.colors[i]}`, contrastWithWhite(c) >= 3));
check('light color darkened', contrastWithWhite(ensureContrast('#ffee58')) >= 3);
const next = colorSequence(['#a00000', '#00a000', '#0000a0'], 42);
let prev = '';
let repeat = false;
for (let i = 0; i < 500; i++) {
  const c = next();
  if (c === prev) repeat = true;
  prev = c;
}
check('no color twice in a row', !repeat);

// Templates (future message bank).
check('template plural', renderTemplate("{s:j'ai|nous avons} un cadeau pour {d:toi|vous}", { signers: 2, recipients: 1 }) === 'nous avons un cadeau pour toi');

// Toolbox texts: every form (1 or several elves x 1 or several children) renders cleanly.
const formItems = Object.entries(FORM_EXAMPLES).flatMap(([id, f]) => Object.entries(f).map(([k, msg]) => ({ id: `${id}.${k}`, msg })));
for (const item of [...IDEAS, ...EXCUSES, ...LETTERS, ...formItems]) {
  for (const signers of [1, 2]) for (const recipients of [1, 2]) {
    const text = renderTemplate(item.msg, { signers, recipients });
    if (/[{}|]/.test(text)) failures.push(`template ${item.id} s${signers} d${recipients}: ${text}`);
  }
}
const ics = remindersIcs({ hour: 21, now: new Date(2026, 10, 27), title: 'T', description: 'D' });
check('reminders from 1 December, 24 days', ics.count === 24 && ics.text.includes('DTSTART:20261201T210000') && ics.text.includes('COUNT=24'));
check('reminders from today in December', remindersIcs({ hour: 20, now: new Date(2026, 11, 10), title: 'T', description: 'D' }).count === 15);

// ---- One look per document (looks.js) ----
check('slots: note, invitation and every template', SLOTS.join() === ['note', 'invite', ...FORM_IDS].join());
check('slot of a note, idea box, letters, reminders', ['note', 'ideas'].every((m) => slotOf({ mode: m }) === 'note') && slotOf({ mode: 'tools', toolsTab: 'letters' }) === 'note' && slotOf({ mode: 'tools', toolsTab: 'reminders' }) === 'note');
check('slot of an invitation', slotOf({ mode: 'invite' }) === 'invite');
check('slot of each template', FORM_IDS.every((id) => slotOf({ mode: 'tools', toolsTab: 'models', formId: id }) === id));
for (const slot of SLOTS) check(`start look of ${slot} has every look setting`, LOOK_KEYS.every((k) => k in startLook(slot, { occasion: 'pyjama', universe: 'pirates' })));
check('invitation starts with its party universe, A6, four per sheet', (() => { const l = startLook('invite', { occasion: 'pyjama' }); return l.universe === 'pyjama' && l.format === 'a6' && l.fillSheet; })());
check('prescription starts with its suggested universe', startLook('ordonnance').universe === 'medecin');
check('get-well card starts with its universe, A5', (() => { const l = startLook('retablissement'); return l.universe === 'retablissement' && l.format === 'a5'; })());
check('label adopts the look in use, as a landscape sheet of ten', (() => { const l = startLook('etiquette', { ...startLook('note'), ...universePatch('pirates') }); return l.universe === 'pirates' && l.format === 'etiquette' && l.orientation === 'landscape' && l.fillSheet; })());
check('a look copy does not share its color list', (() => { const a = startLook('note'); const b = pickLook(a); b.customColors.push('#000000'); return a.customColors.length === 3; })());
check('patch split: look settings apart', (() => { const [look, rest] = splitLook({ mode: 'invite', fontId: 'chewy', format: 'a5' }); return look.fontId === 'chewy' && look.format === 'a5' && rest.mode === 'invite' && !('mode' in look); })());

// ---- Universes, formats, names ----
check('every universe has its palette, font, drawings and names', UNIVERSES.every((u) => {
  const p = universePatch(u.id);
  return PALETTES.some((x) => x.id === p.paletteId) && FONTS.some((f) => f.id === p.fontId) && DECOR_SETS.some((d) => d.id === p.decorSet) && fr[`universe.${u.id}`] && UNIVERSE_GROUPS.includes(u.group);
}));
check('every universe group has a name and members', UNIVERSE_GROUPS.every((g) => fr[`universe.group.${g}`] && UNIVERSES.some((u) => u.group === g)));
check('universe ids are unique', new Set(UNIVERSES.map((u) => u.id)).size === UNIVERSES.length);
check('each party kind has its universe', OCCASIONS.every((o) => UNIVERSES.some((u) => u.id === o)));
check('four formats, each with a name and a sheet layout', FORMATS.length === 4 && FORMATS.every((f) => fr[`layout.format.${f}`] && fr[`layout.format.short.${f}`] && SHEET_CELLS[f]));

// ---- Elf season ----
const day = (m, d) => seasonInfo(new Date(2026, m, d));
check('season: none before December', day(10, 30) === null);
check('season: arrival on 1 December', day(11, 1)?.phase === 'arrival' && day(11, 1).left === 23);
check('season: during', day(11, 12)?.phase === 'during' && day(11, 12).left === 12);
check('season: last night', day(11, 23)?.left === 1);
check('season: departure on 24 December', day(11, 24)?.phase === 'departure' && day(11, 24).left === 0);
check('season: none after Christmas', day(11, 25) === null);

// ---- Interface strings: no missing key ----
const dynamicKeys = [
  ...MODES.flatMap((m) => [`mode.${m}`, `mode.${m}.short`, `mode.${m}.intro`, `map.${m}`]),
  ...PANELS.flatMap((p) => [`panel.${p}`, `map.${p}`]),
  ...IDEAS_TABS.map((x) => `ideas.tab.${x}`),
  ...TOOLS_TABS.map((x) => `tools.tab.${x}`),
  ...OCCASIONS.map((o) => `invite.occasion.${o}`),
  ...DECOR_SETS.map((d) => `decor.set.${d.id}`),
  ...PALETTES.map((p) => `palette.${p.id}`),
  ...FORM_IDS.flatMap((id) => [`tools.form.${id}`, `tools.form.${id}.desc`, ...FORMS[id].fields.map((f) => `tools.form.${id}.${f}`), `doc.${id}`]),
  'doc.note',
  'doc.invite',
];
const sources = await Promise.all(
  ['main', 'ui', 'nav', 'dom', 'theme-ui', 'box-ui', 'ideas-ui', 'tools-ui', 'state', 'invitation', 'theme', 'fonts'].map((f) => fetch(`../js/${f}.js`).then((r) => r.text())),
);
const literalKeys = sources.flatMap((src) => [...src.matchAll(/\bt\('([a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
for (const key of new Set([...literalKeys, ...dynamicKeys])) if (!(key in fr)) failures.push(`missing string: ${key}`);
for (const key of Object.keys(fr)) if (/\{\w+\}/.test(fr[key]) === false && fr[key].includes('{')) failures.push(`bad placeholder in ${key}`);

// ---- Every universe on every kind of document and every format ----
// With the real fonts: a document in its own usual format must fit (no text running
// out of the sheet); in every other format it must at least draw.
await loadAllFonts();
let drawn = 0;
for (const u of UNIVERSES) {
  for (const slot of SLOTS) {
    const usual = slotState(slot, u.id);
    try {
      const scene = buildScene(usual);
      drawn++;
      if (scene.overflow) failures.push(`overflow: ${u.id} / ${slot} in its usual format`);
    } catch (e) {
      failures.push(`error: ${u.id} / ${slot}: ${e.message}`);
    }
    for (const format of FORMATS) {
      for (const orientation of ['portrait', 'landscape']) {
        try {
          buildScene(slotState(slot, u.id, { format, orientation }));
          drawn++;
        } catch (e) {
          failures.push(`error: ${u.id} / ${slot} / ${format} ${orientation}: ${e.message}`);
        }
      }
    }
  }
}
check('matrix drawn: every universe x document x format x orientation', drawn === UNIVERSES.length * SLOTS.length * (1 + FORMATS.length * 2), String(drawn));

const out = document.getElementById('out');
out.textContent = failures.length ? `FAIL\n${failures.join('\n')}` : 'ALL OK';
if (failures.length) out.className = 'fail';
