// What is drawn for the current state: the note of the idea box or of a letter, a free
// note, an invitation, a template. A set (coupons, place cards, treasure hunt) has one
// card per entry; a batch (the next seven nights, the four letters) is a list of notes.
import { messageText } from './state.js';
import { formCount, formOwnSheets, isSet } from './forms.js';
import { toolMessage } from './toolbox.js';
import { localFormat } from './formats.js';

const onModels = (s) => s.mode === 'tools' && s.toolsTab === 'models';

/** The state to hand to the renderer: its mode turned into 'note', 'invite' or 'form'. */
export function sceneState(s, card = s.card || 0) {
  if (onModels(s)) return { ...s, mode: 'form', card };
  if (s.mode === 'ideas' && s.ideasTab === 'album') return { ...s, mode: 'form', formId: 'album', card: 0 };
  if (s.mode === 'ideas' || s.mode === 'tools') return { ...s, mode: 'note', text: toolMessage(s), noteTitle: '', card: 0 };
  return { ...s, text: messageText(), card: 0 };
}

/** Whether the one card is repeated over the sheet: not for a set, which says how many cards it makes. */
export const fillsSheet = (s) => s.fillSheet && !(onModels(s) && isSet(s.formId));

/**
 * How the print fills the sheets: true repeats the one card over the sheet, 'each' gives every
 * card a sheet of its own copies (the covers, then their insides on the back), false one card per cell.
 */
export const printFill = (s) => (onModels(s) && formOwnSheets(s) ? 'each' : fillsSheet(s));

/** How many cards the current document has (1, unless it is a set). */
export const cardCount = (s) => (onModels(s) ? formCount(s) : 1);

/** One renderer state per card, for printing and saving. */
export const sceneStates = (s) => Array.from({ length: cardCount(s) }, (_, i) => sceneState(s, i));

/** A note for each of these items (ideas, letters), with the look of the current note, on cards of `format`. */
export const batchStates = (s, items, format = localFormat('a6')) =>
  items.map((item) => ({ ...s, mode: 'note', text: toolMessage(s, item), noteTitle: '', card: 0, format, orientation: 'portrait' }));
