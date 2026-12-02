// The texts of the boxes and templates, in the language of the interface. Only this
// file picks the language of the content: everything else imports from here.
import { locale } from './i18n.js';
import * as FR from './toolbox-fr.js';
import * as EN from './toolbox-en.js';

const content = locale === 'en' ? EN : FR;

export const { MATERIALS, IDEAS, EXCUSES, LETTERS, FORM_EXAMPLES, FORM_PRESETS, REBUS_WORDS, INVITE_EXAMPLES } = content;
