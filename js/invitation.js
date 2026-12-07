// Invitations from the elves: the elves invite the children of the house to a North Pole
// breakfast, a Christmas movie night, a cookie workshop, and to their parties too (a birthday,
// a pajama party, a costume party, a dance party: the elves throw them). Fields -> text blocks for the
// layout engine. The fields are never saved: they live in memory only and start from an
// example (with the forms "one elf / several", "one child / several") on each visit.
import { renderTemplate } from './templates.js';
import { INVITE_EXAMPLES } from './content.js';

export const INVITE_FIELDS = ['title', 'event', 'message', 'date', 'time', 'place', 'rsvp'];
export const OCCASIONS = ['petitdej', 'cinema', 'biscuits', 'sapin', 'illuminations', 'pyjama', 'anniversaire', 'deguisee', 'boum'];
/** The elves' theme each invitation starts from. */
export const OCCASION_THEME = { petitdej: 'lutins', cinema: 'perenoel', biscuits: 'painepices', sapin: 'lutins', illuminations: 'neige', pyjama: 'perenoel', anniversaire: 'anniversaire', deguisee: 'deguisee', boum: 'boum' };

/** The example of every field for one kind of invitation, written for so many elves and children. */
export function exampleInvitation(occasion = 'petitdej', { signers = 1, recipients = 1 } = {}) {
  const out = {};
  const texts = INVITE_EXAMPLES[occasion] || INVITE_EXAMPLES.petitdej;
  for (const k of INVITE_FIELDS) out[k] = renderTemplate(k === 'title' ? INVITE_EXAMPLES.title : texts[k], { signers, recipients });
  return out;
}

// French typography: a number stays with the word after it ("7 ans", "12 décembre",
// "14 h") and phone number groups stay together ("06 00 00 00 00").
const NBSP = '\u00a0';
export const keepNumbersTogether = (s) => s.replace(/(\d)[ \t]+(?=[\p{L}\d])/gu, `$1${NBSP}`);
const clean = (v) => keepNumbersTogether(String(v || '').trim());

/** Text blocks of the card: who invites, to what (big), the note, the details with icons, good to know. */
export function invitationBlocks(inv, prepare = (s) => s) {
  const blocks = [];
  const add = (text, scale, extra = {}) => {
    if (!text) return;
    blocks.push({ paragraphs: prepare(text).split(/\r?\n/), scale, align: 'center', ...extra });
  };
  add(clean(inv.title), 0.8);
  add(clean(inv.event), 1.2, { gapBefore: 0.2 });
  add(clean(inv.message), 0.75, { gapBefore: 0.35 });
  let firstDetail = true;
  for (const [key, icon] of [['date', 'calendar'], ['time', 'clock'], ['place', 'map-pin']]) {
    const v = clean(inv[key]);
    if (!v) continue;
    add(v, 0.68, { icon, gapBefore: firstDetail ? 0.55 : 0.05 });
    firstDetail = false;
  }
  add(clean(inv.rsvp), 0.6, { icon: 'sparkles', gapBefore: 0.45 });
  return blocks;
}
