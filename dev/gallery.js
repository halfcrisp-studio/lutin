// Development sheet: renders several combinations side by side (same code as the app).
import { buildScene, drawScene } from '../js/render.js';
import { DEFAULTS } from '../js/state.js';
import { universePatch } from '../js/universes.js';
import { loadAllFonts } from '../js/fonts.js';
import { t } from '../js/i18n.js';
import { OCCASIONS, OCCASION_THEME, exampleInvitation } from '../js/invitation.js';

const example = t('message.example');
const base = { ...DEFAULTS, text: example, frame: true, decor: true, signers: ['Lutin Farceur', 'Biscotte'] };

const variants = [
  ['Lutins de Noël', { ...base, ...universePatch('lutins') }],
  ['Père Noël', { ...base, ...universePatch('perenoel') }],
  ['Neige et Givre', { ...base, ...universePatch('neige') }],
  ["Pain d'épices", { ...base, ...universePatch('painepices') }],
  ['Jour du Grincheux', { ...base, ...universePatch('grognon'), signers: ['Grincheux'] }],
  ...OCCASIONS.map((o) => [`Invitation : ${t(`invite.occasion.${o}`)}`, { ...base, ...universePatch(OCCASION_THEME[o]), mode: 'invite', occasion: o, invitation: exampleInvitation(o, { signers: 2, recipients: 2 }), format: 'a5' }]),
  ['Invitation A6 paysage, un lutin, un enfant', { ...base, ...universePatch('lutins'), mode: 'invite', occasion: 'petitdej', invitation: exampleInvitation('petitdej', { signers: 1, recipients: 1 }), signers: ['Biscotte'], recipients: 1, format: 'a6', orientation: 'landscape' }],
  ['Ordonnance du Docteur Lutin, un enfant', { ...base, ...universePatch('lutins'), mode: 'form', formId: 'ordonnance', forms: {}, recipients: 1, signers: ['Docteur Lutin'] }],
  ['Étiquette cadeau, Lutins de Noël', { ...base, ...universePatch('lutins'), mode: 'form', formId: 'etiquette', forms: { etiquette: { top: 'Pour', name: 'Mamie', bottom: 'De la part des lutins' } }, format: 'etiquette', orientation: 'landscape' }],
  ['Étiquette crottes de renne, Père Noël', { ...base, ...universePatch('perenoel'), mode: 'form', formId: 'etiquette', forms: { etiquette: { top: 'Attention !', name: 'Crottes de renne', bottom: 'Ramassées au Pôle Nord' } }, format: 'etiquette', orientation: 'landscape' }],
  ['Mot A6 paysage, Lutins de Noël', { ...base, ...universePatch('lutins'), format: 'a6', orientation: 'landscape' }],
  ["Contour à colorier, cadre sucre d'orge", { ...base, outline: true, frameStyle: 'candy' }],
  ["Cadre sucre d'orge bleu, paysage", { ...base, orientation: 'landscape', frameStyle: 'candy', frameColor: '#1565C0', paletteId: 'givre', decorSet: 'flocons' }],
  ['A5 paysage, Pacifico, arc-en-ciel par mot', { ...base, format: 'a5', orientation: 'landscape', fontId: 'pacifico', paletteId: 'arc', colorMode: 'word', decorSet: 'cadeaux', decorPlacement: 'edges', frame: false }],
  ['Andika MAJUSCULES, noir, sans décor', { ...base, fontId: 'andika', uppercase: true, paletteId: 'noir', decor: false, frame: false, handmade: false }],
  ['Pas de lutin, haut et bas', { ...base, decorSet: 'empreintes', decorPlacement: 'edges', frameStyle: 'dots', fontId: 'patrick' }],
  ['Pastel, Titan One, sucre d’orge', { ...base, paletteId: 'pastel', frameStyle: 'candy', decorSet: 'sapins' }],
  ['Macarons, Chewy, contour', { ...base, paletteId: 'macarons', fontId: 'chewy', outline: true, frame: false, decorSet: 'bonbons' }],
  ['Texte long, A4 paysage', { ...base, orientation: 'landscape', fontId: 'christmas', text: `${example}\n\nIndice : regardez près de quelque chose qui brille… et n'oubliez pas de dire merci au sapin !`, frameStyle: 'double' }],
];

async function main() {
  await loadAllFonts();
  const grid = document.getElementById('grid');
  for (const [label, s] of variants) {
    const scene = buildScene(s);
    const c = document.createElement('canvas');
    const w = 600;
    c.width = w;
    c.height = Math.round((w * scene.page.h) / scene.page.w);
    drawScene(c.getContext('2d'), scene, w / scene.page.w);
    const fig = document.createElement('figure');
    const cap = document.createElement('figcaption');
    cap.textContent = label + (scene.overflow ? ' (DÉPASSE)' : '');
    fig.append(c, cap);
    grid.append(fig);
  }
  document.body.dataset.ready = '1';
}

main();
