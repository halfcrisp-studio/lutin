// Universes (themes) are plain configuration. Picking one sets everything at once
// (font, colors, frame, decorations); every setting can be changed afterwards.
// Every universe works for every kind of document: notes, invitations,
// prescription, labels, cards (the interface never hides or forces one).
// Adding one (Halloween, Petite Souris…) means adding an entry here and its label.
export const UNIVERSE_GROUPS = ['noel', 'saisons', 'fete', 'aventure', 'heros', 'attentions'];

// `more`: what a universe sets apart from the usual (straight letters: { handmade: false }).
const u = (id, group, palette, font, decorSet, placement, frame, frameStyle, more = {}) => ({
  id, group, palette, font, decor: true, decorSet, placement, frame, frameStyle, frameColor: 'auto', handmade: true, ...more,
});

export const UNIVERSES = [
  u('lutins', 'noel', 'sapin', 'titan', 'lutins', 'corners', true, 'candy'),
  u('perenoel', 'noel', 'dore', 'christmas', 'cadeaux', 'corners', true, 'candy'),
  u('bureaupn', 'noel', 'bordeaux', 'charm', 'bureaupn', 'corners', true, 'ornements', { handmade: false }),
  u('cadeaux', 'noel', 'papiercadeau', 'lobster', 'paquets', 'scatter', true, 'ruban'),
  u('neige', 'noel', 'givre', 'cinzel', 'flocons', 'scatter', true, 'double'),
  u('painepices', 'noel', 'pain', 'chewy', 'bonbons', 'corners', true, 'dots'),
  u('grognon', 'noel', 'grognon', 'freckle', 'grognon', 'corners', true, 'simple'),
  u('boulesneige', 'noel', 'boulesneige', 'bangers', 'boulesneige', 'scatter', true, 'dots'),

  u('halloween', 'saisons', 'halloween', 'freckle', 'halloween', 'scatter', true, 'dots'),
  u('paques', 'saisons', 'paques', 'sniglet', 'paques', 'corners', true, 'festive'),
  u('galette', 'saisons', 'galette', 'playfair', 'galette', 'corners', true, 'double'),
  u('amour', 'saisons', 'amour', 'dancing', 'amour', 'scatter', true, 'festive'),
  u('rentree', 'saisons', 'rentree', 'andika', 'rentree', 'corners', true, 'simple'),

  u('anniversaire', 'fete', 'arc', 'chewy', 'anniversaire', 'corners', true, 'festive'),
  u('pyjama', 'fete', 'pyjama', 'chewy', 'pyjama', 'corners', true, 'dots'),
  u('deguisee', 'fete', 'fete', 'bungee', 'deguisee', 'scatter', false, 'simple'),
  u('boum', 'fete', 'boum', 'righteous', 'boum', 'edges', true, 'simple'),
  u('cirque', 'fete', 'cirque', 'bungee', 'cirque', 'edges', true, 'candy'),
  u('manege', 'fete', 'manege', 'lobster', 'manege', 'scatter', true, 'dots'),
  u('gourmandises', 'fete', 'bonbons', 'lobster', 'gourmandises', 'scatter', true, 'festive'),
  u('fastfood', 'fete', 'fastfood', 'bungee', 'fastfood', 'edges', true, 'candy'),
  u('cuisine', 'fete', 'cuisine', 'pacifico', 'cuisine', 'edges', true, 'vichy'),
  u('menage', 'fete', 'menage', 'sniglet', 'menage', 'scatter', true, 'bulles'),
  u('cachecache', 'fete', 'cachecache', 'freckle', 'cachecache', 'corners', true, 'traces'),
  u('canards', 'fete', 'caneton', 'sniglet', 'canards', 'swarm', true, 'dots'),
  u('ballons', 'fete', 'ballons', 'chewy', 'ballons', 'scatter', true, 'festive'),
  u('caca', 'fete', 'caca', 'freckle', 'caca', 'scatter', true, 'dots'),

  u('pirates', 'aventure', 'pirates', 'pirata', 'pirates', 'corners', true, 'dots'),
  u('dino', 'aventure', 'dino', 'sniglet', 'dino', 'edges', false, 'simple'),
  u('espace', 'aventure', 'espace', 'orbitron', 'espace', 'scatter', false, 'simple'),
  u('sirenes', 'aventure', 'sirenes', 'pacifico', 'sirenes', 'corners', true, 'festive'),
  u('chevaliers', 'aventure', 'chevaliers', 'almendra', 'chevaliers', 'corners', true, 'double'),
  u('police', 'aventure', 'police', 'elite', 'police', 'corners', true, 'candy'),
  u('voleurs', 'aventure', 'voleurs', 'bungee', 'voleurs', 'corners', true, 'candy'),
  u('medecin', 'aventure', 'medecin', 'patrick', 'medecin', 'corners', true, 'simple'),
  u('course', 'aventure', 'course', 'bangers', 'course', 'edges', true, 'damier'),
  u('espion', 'aventure', 'espion', 'elite', 'espion', 'corners', true, 'double'),
  u('lave', 'aventure', 'lave', 'bungee', 'lave', 'edges', true, 'candy'),
  u('toxique', 'aventure', 'toxique', 'bungee', 'toxique', 'corners', true, 'candy'),
  u('aviateur', 'aventure', 'aviateur', 'righteous', 'aviateur', 'scatter', true, 'double'),
  u('voyage', 'aventure', 'voyage', 'pacifico', 'voyage', 'scatter', true, 'valise'),
  u('cowboy', 'aventure', 'cowboy', 'rye', 'cowboy', 'scatter', true, 'double'),
  u('catastrophe', 'aventure', 'catastrophe', 'bungee', 'catastrophe', 'scatter', true, 'candy'),
  u('chambreforte', 'aventure', 'chambreforte', 'orbitron', 'chambreforte', 'corners', true, 'lasers'),
  u('bogies', 'aventure', 'bogies', 'sniglet', 'bogies', 'scatter', true, 'dots'),

  u('magie', 'heros', 'magie', 'hennypenny', 'magie', 'corners', true, 'double'),
  u('princesse', 'heros', 'princesse', 'yeseva', 'conte', 'corners', true, 'festive'),
  u('licorne', 'heros', 'licorne', 'pacifico', 'licorne', 'scatter', true, 'festive'),
  u('superheros', 'heros', 'heros', 'bangers', 'heros', 'corners', true, 'simple'),
  u('araignee', 'heros', 'araignee', 'bangers', 'toile', 'corners', true, 'simple'),
  u('idoles', 'heros', 'idoles', 'bungee', 'musique', 'scatter', false, 'simple'),
  u('chiots', 'heros', 'chiots', 'titan', 'pattes', 'edges', true, 'dots'),

  u('retablissement', 'attentions', 'arc', 'chewy', 'retablissement', 'corners', true, 'dots'),
  u('souris', 'attentions', 'souris', 'patrick', 'souris', 'corners', true, 'dots'),
  u('jardin', 'attentions', 'jardin', 'sniglet', 'jardin', 'corners', true, 'festive'),
  u('bebes', 'attentions', 'bebes', 'chewy', 'bebes', 'corners', true, 'dots'),
  u('cinema', 'fete', 'cinema', 'righteous', 'cinema', 'edges', true, 'double'),
  u('coiffure', 'fete', 'coiffure', 'lobster', 'coiffure', 'corners', true, 'festive'),
  u('camping', 'aventure', 'camping', 'rye', 'camping', 'corners', true, 'vichy'),
  u('spa', 'attentions', 'spa', 'dancing', 'spa', 'scatter', true, 'dots'),
];

export function getUniverse(id) {
  return UNIVERSES.find((x) => x.id === id) || UNIVERSES[0];
}

/** Everything a universe sets when it is picked. */
export function universePatch(id) {
  const x = getUniverse(id);
  return {
    universe: x.id,
    paletteId: x.palette,
    fontId: x.font,
    weight: null,
    decor: x.decor,
    decorSet: x.decorSet,
    decorPlacement: x.placement,
    frame: x.frame,
    frameStyle: x.frameStyle,
    frameColor: x.frameColor,
    handmade: x.handmade,
  };
}
