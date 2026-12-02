// The state that draws one kind of document ("slot") in one universe, for the
// development pages: its own usual format unless `overrides` says otherwise.
import { DEFAULTS } from '../js/state.js';
import { startLook } from '../js/looks.js';
import { universePatch } from '../js/universes.js';
import { exampleInvitation } from '../js/invitation.js';
import { t } from '../js/i18n.js';

export function slotState(slot, universe, overrides = {}) {
  const base = {
    ...DEFAULTS,
    ...startLook(slot, { occasion: 'petitdej' }),
    ...universePatch(universe),
    signers: ['Lutin Farceur', 'Biscotte'],
    showSignature: true,
    text: t('message.example'),
    ...overrides,
  };
  if (slot === 'invite') return { ...base, mode: 'invite', occasion: 'petitdej', invitation: exampleInvitation('petitdej', { signers: 2, recipients: 2 }) };
  if (slot === 'note') return { ...base, mode: 'note' };
  return { ...base, mode: 'form', formId: slot, forms: overrides.forms || {} };
}
