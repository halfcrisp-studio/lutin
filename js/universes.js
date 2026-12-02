// Universes (themes) are plain configuration. Picking one sets everything at once
// (font, colors, frame, decorations); every setting can be changed afterwards.
// Every universe works for every kind of document: notes, invitations, templates
// (the interface never hides or forces one). The site is about the elves only (02/12):
// the other themes (parties, adventures, seasons…) were set aside, see the git tag
// avant-recentrage-lutins. Adding one means adding an entry here and its label.
export const UNIVERSE_GROUPS = ['noel'];

const u = (id, group, palette, font, decorSet, placement, frame, frameStyle) => ({
  id, group, palette, font, decor: true, decorSet, placement, frame, frameStyle, frameColor: 'auto',
});

export const UNIVERSES = [
  u('lutins', 'noel', 'sapin', 'titan', 'lutins', 'corners', true, 'candy'),
  u('perenoel', 'noel', 'dore', 'christmas', 'cadeaux', 'corners', true, 'candy'),
  u('neige', 'noel', 'givre', 'cinzel', 'flocons', 'scatter', true, 'double'),
  u('painepices', 'noel', 'pain', 'chewy', 'bonbons', 'corners', true, 'dots'),
  u('grognon', 'noel', 'grognon', 'freckle', 'grognon', 'corners', true, 'simple'),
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
  };
}
