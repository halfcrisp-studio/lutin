// A document as a link, and as a history entry: its look and, if wanted, its texts. The
// link carries everything in the address after "#" (compressed), so nothing goes through
// a server; the history stays on the device.
import { INVITE_FIELDS, OCCASIONS } from './invitation.js';
import { FORMS, editableFields } from './forms.js';
import { pickLook, slotOf } from './looks.js';
import { EXCUSES, IDEAS, IDEAS_TABS, LETTERS, TOOLS_TABS, toolItem } from './toolbox.js';
import { MAX_COLLECTION, MAX_HISTORY, MODES, messageText, sanitizeLook, state, update } from './state.js';
import { t } from './i18n.js';

const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

/** The document in use, as plain data. Without `texts`, no first name, date or address goes in. */
export function snapshot(s, { texts = true } = {}) {
  const slot = slotOf(s);
  const out = { v: 1, mode: s.mode, ideasTab: s.ideasTab, toolsTab: s.toolsTab, formId: s.formId, occasion: s.occasion, recipients: s.recipients, look: pickLook(s) };
  if (s.mode === 'ideas') Object.assign(out, { ideaId: s.ideaId && !s.ideaId.startsWith('my-') ? s.ideaId : null, sosId: s.sosId });
  if (s.mode === 'tools') out.letterId = s.letterId;
  if (texts) {
    out.signers = s.signers;
    out.showSignature = s.showSignature;
    if (s.mode === 'note') Object.assign(out, { text: s.text, noteTitle: s.noteTitle || '' });
    if (s.mode === 'invite') out.invitation = s.invitation;
    if (FORMS[slot]) out.form = s.forms[slot] || {};
  }
  return out;
}

/** What a snapshot may change, checked field by field (a link comes from anywhere). Null if unreadable. */
export function patchFromSnapshot(p, s = state) {
  if (!p || typeof p !== 'object' || p.v !== 1) return null;
  const mode = oneOf(p.mode, MODES, 'note');
  const formId = oneOf(p.formId, Object.keys(FORMS), s.formId);
  const patch = {
    mode,
    ideasTab: oneOf(p.ideasTab, IDEAS_TABS, s.ideasTab),
    toolsTab: oneOf(p.toolsTab, TOOLS_TABS, s.toolsTab),
    formId,
    occasion: oneOf(p.occasion, OCCASIONS, s.occasion),
    recipients: p.recipients === 1 ? 1 : 2,
  };
  if (IDEAS.some((i) => i.id === p.ideaId)) patch.ideaId = p.ideaId;
  if ([...IDEAS, ...EXCUSES].some((i) => i.id === p.sosId)) patch.sosId = p.sosId;
  if (LETTERS.some((l) => l.id === p.letterId)) patch.letterId = p.letterId;
  Object.assign(patch, sanitizeLook({ ...pickLook(s), ...(p.look && typeof p.look === 'object' ? p.look : {}) }));
  if (Array.isArray(p.signers)) {
    const signers = [...new Set(p.signers.filter((n) => typeof n === 'string' && n.trim()).map((n) => n.replace(/\s+/g, ' ').trim().slice(0, 40)))].slice(0, 8);
    patch.collection = [...new Set([...s.collection, ...signers])].slice(0, MAX_COLLECTION);
    patch.signers = signers.filter((n) => patch.collection.includes(n));
    patch.showSignature = p.showSignature !== false;
  }
  if (typeof p.text === 'string') patch.text = p.text.slice(0, 4000);
  if (typeof p.noteTitle === 'string') patch.noteTitle = p.noteTitle.slice(0, 80);
  if (p.invitation && typeof p.invitation === 'object') patch.invitation = { ...s.invitation, ...Object.fromEntries(INVITE_FIELDS.filter((k) => typeof p.invitation[k] === 'string').map((k) => [k, p.invitation[k].slice(0, 300)])) };
  if (p.form && typeof p.form === 'object') {
    const fields = Object.fromEntries(editableFields(FORMS[formId]).filter((k) => typeof p.form[k] === 'string').map((k) => [k, p.form[k].slice(0, 2000)]));
    patch.forms = { ...s.forms, [formId]: fields };
  }
  return patch;
}

/** Open a snapshot: false if it could not be read. */
export function applySnapshot(p) {
  const patch = patchFromSnapshot(p);
  if (!patch) return false;
  update(patch);
  return true;
}

// ---- The link ----

const toBase64Url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const writer = stream.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

/** "z.…" (compressed) or "j.…" (plain, where the browser cannot compress). */
export async function encodeSnapshot(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    try {
      return `z.${toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))}`;
    } catch {
      // fall back to plain
    }
  }
  return `j.${toBase64Url(json)}`;
}

export async function decodeSnapshot(code) {
  try {
    const [kind, body] = [code.slice(0, 2), code.slice(2)];
    if (kind === 'j.') return JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (kind === 'z.' && typeof DecompressionStream === 'function') return JSON.parse(new TextDecoder().decode(await pipe(fromBase64Url(body), new DecompressionStream('deflate-raw'))));
  } catch {
    // unreadable
  }
  return null;
}

export const linkFor = (code) => `${location.origin}${location.pathname}#p=${code}`;

/** The code in the address of the page, if any. */
export const sharedCode = () => (location.hash.startsWith('#p=') ? location.hash.slice(3) : null);

// ---- History ----

/** A short name for an entry: what the document says, or what it is. */
export function titleOf(s) {
  const first = (text) => String(text).split(/\r?\n/).find((l) => l.trim())?.trim().slice(0, 60) || '';
  if (s.mode === 'invite') return [s.invitation.name, t(`invite.occasion.${s.occasion}`)].filter(Boolean).join(' · ');
  if (s.mode === 'ideas' && s.ideasTab === 'album') return t('tools.form.album');
  if (s.mode === 'ideas') return toolItem(s)?.title || t('mode.ideas');
  if (s.mode === 'tools' && s.toolsTab === 'models') return `${t(`tools.form.${s.formId}`)}`;
  if (s.mode === 'tools') return toolItem(s)?.title || t('mode.tools');
  return first(messageText()) || t('mode.note');
}

/** Add what was just printed or saved to the history (when it is on), newest first, no twice in a row. */
export function recordHistory(s = state) {
  if (!s.keepHistory) return;
  const payload = snapshot(s, { texts: true });
  const same = s.history[0] && JSON.stringify(s.history[0].payload) === JSON.stringify(payload);
  const entry = { id: `h-${Date.now().toString(36)}`, at: new Date().toISOString(), title: titleOf(s), payload };
  update({ history: [entry, ...(same ? s.history.slice(1) : s.history)].slice(0, MAX_HISTORY) });
}
