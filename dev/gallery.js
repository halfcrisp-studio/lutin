// Development sheet: renders several combinations side by side (same code as the app).
import { buildScene, drawScene } from '../js/render.js';
import { DEFAULTS } from '../js/state.js';
import { universePatch } from '../js/universes.js';
import { loadAllFonts } from '../js/fonts.js';
import { t } from '../js/i18n.js';
import { exampleInvitation } from '../js/invitation.js';

const example = t('message.example');
const base = { ...DEFAULTS, text: example, frame: true, decor: true, signers: ['Lutin Farceur', 'Biscotte'] };

const variants = [
  ['Lutins de Noël', { ...base, ...universePatch('lutins') }],
  ['Jour du Grincheux', { ...base, ...universePatch('grognon'), signers: ['Grincheux'] }],
  ['École de Magie', { ...base, ...universePatch('magie') }],
  ['Idoles contre les Ombres', { ...base, ...universePatch('idoles') }],
  ['Chiots Sauveteurs', { ...base, ...universePatch('chiots'), signers: ['Pompon', 'Caramel', 'Filou'] }],
  ['Héros Araignée', { ...base, ...universePatch('araignee') }],
  ['Pirates', { ...base, ...universePatch('pirates'), signers: ['Capitaine Lutin'] }],
  ['Dinosaures', { ...base, ...universePatch('dino') }],
  ['Espace', { ...base, ...universePatch('espace') }],
  ['Sirènes', { ...base, ...universePatch('sirenes') }],
  ['Dragons et Chevaliers', { ...base, ...universePatch('chevaliers') }],
  ['Invitation pyjama', { ...base, ...universePatch('pyjama'), mode: 'invite', occasion: 'pyjama', invitation: exampleInvitation('pyjama'), format: 'a6' }],
  ['Invitation déguisée', { ...base, ...universePatch('deguisee'), mode: 'invite', occasion: 'deguisee', invitation: { ...exampleInvitation('deguisee'), age: '' }, format: 'a6' }],
  ['Invitation boum', { ...base, ...universePatch('boum'), mode: 'invite', occasion: 'boum', invitation: exampleInvitation('boum'), format: 'a6' }],
  ['Invitation A6, Anniversaire', { ...base, ...universePatch('anniversaire'), mode: 'invite', invitation: exampleInvitation(), format: 'a6' }],
  ['Invitation A5 paysage, Princesses', { ...base, ...universePatch('princesse'), mode: 'invite', invitation: { ...exampleInvitation(), name: 'Léonie', age: '5' }, format: 'a5', orientation: 'landscape' }],
  ['Princesses et Fées', { ...base, ...universePatch('princesse'), signers: ['Fée Paillette'] }],
  ['Police', { ...base, ...universePatch('police'), signers: ['Inspecteur Lutin'] }],
  ['Voleurs', { ...base, ...universePatch('voleurs'), signers: ['Lutin Masqué'] }],
  ['Médecins et Infirmiers', { ...base, ...universePatch('medecin'), signers: ['Docteur Lutin', 'Infirmier Biscotte'] }],
  ['Ordonnance, un enfant', { ...base, ...universePatch('medecin'), mode: 'form', formId: 'ordonnance', forms: {}, recipients: 1, signers: ['Docteur Lutin'] }],
  ['Ordonnance A5, champs changés', { ...base, ...universePatch('medecin'), mode: 'form', formId: 'ordonnance', forms: { ordonnance: { patient: 'Pour : Léo', diagnosis: 'Diagnostic : un gros rhume de lutin.', treatment: 'Traitement :\n2 bisous magiques\n1 histoire avant de dormir\n1 chocolat chaud' } }, format: 'a5' }],
  ['Carte de rétablissement (A5)', { ...base, ...{ fontId: 'chewy', paletteId: 'arc', decorSet: 'retablissement', decorPlacement: 'corners', frame: true, frameStyle: 'dots' }, mode: 'form', formId: 'retablissement', forms: {}, format: 'a5' }],
  ['Carte de rétablissement A6, texte changé', { ...base, ...{ fontId: 'chewy', paletteId: 'arc', decorSet: 'retablissement', decorPlacement: 'corners', frame: true, frameStyle: 'dots' }, mode: 'form', formId: 'retablissement', forms: { retablissement: { to: 'Pour Papi', message: 'Les lutins ont entendu dire que tu étais malade. Vite, guéris pour Noël !', from: 'Les lutins' } }, format: 'a6' }],
  ['Étiquette sac, Dinosaures', { ...base, ...universePatch('dino'), mode: 'form', formId: 'etiquette', forms: {}, format: 'etiquette', orientation: 'landscape' }],
  ['Étiquette cadeau, Lutins de Noël', { ...base, ...universePatch('lutins'), frame: true, mode: 'form', formId: 'etiquette', forms: { etiquette: { top: 'Pour', name: 'Mamie', bottom: 'De la part des lutins' } }, format: 'etiquette', orientation: 'landscape' }],
  ['Étiquette école, Princesses, ligne du bas', { ...base, ...universePatch('princesse'), mode: 'form', formId: 'etiquette', forms: { etiquette: { top: 'Cette trousse appartient à', name: 'Léonie', bottom: 'Classe de CP' } }, format: 'etiquette', orientation: 'landscape' }],
  ['Étiquette A6, Voleurs', { ...base, ...universePatch('voleurs'), mode: 'form', formId: 'etiquette', forms: { etiquette: { top: 'Ce coffre appartient à', name: 'Arthur' } }, format: 'a6', orientation: 'landscape' }],
  ['Mot A6, Médecins et Infirmiers', { ...base, ...universePatch('medecin'), format: 'a6', signers: ['Docteur Lutin'] }],
  ['Mot A6 paysage, Lutins de Noël', { ...base, ...universePatch('lutins'), format: 'a6', orientation: 'landscape' }],
  ["Contour à colorier, cadre sucre d'orge", { ...base, outline: true, frameStyle: 'candy' }],
  ["Cadre sucre d'orge couleurs du texte", { ...base, frameStyle: 'candy', frameColor: 'auto' }],
  ["Cadre sucre d'orge bleu, paysage", { ...base, orientation: 'landscape', frameStyle: 'candy', frameColor: '#1565C0', paletteId: 'givre', decorSet: 'flocons' }],
  ['A5 paysage, Pacifico, arc-en-ciel par mot', { ...base, format: 'a5', orientation: 'landscape', fontId: 'pacifico', paletteId: 'arc', colorMode: 'word', decorSet: 'cadeaux', decorPlacement: 'edges', frame: false }],
  ['Andika MAJUSCULES, noir, sans décor', { ...base, fontId: 'andika', uppercase: true, paletteId: 'noir', decor: false, frame: false, handmade: false }],
  ['Pas de lutin, haut et bas', { ...base, decorSet: 'empreintes', decorPlacement: 'edges', frameStyle: 'dots', fontId: 'patrick' }],
  ['Licorne tout autour, Shadows Into Light', { ...base, paletteId: 'licorne', decorSet: 'licorne', decorPlacement: 'scatter', fontId: 'shadows', frame: false }],
  ['Pastel, Titan One, sucre d’orge', { ...base, paletteId: 'pastel', frameStyle: 'candy', decorSet: 'fleurs' }],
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
