// Controls panel. Built once; each control re-syncs from the state on change.
// Under the preview: one inspector with five tabs (Contenu, Thème, Style, Décor,
// Format). The same tabs for every kind of document; only "Contenu" changes with
// what is being made (see nav.js for the main navigation).
import { t } from './i18n.js';
import { PANELS, SIZE_MAX_PT, SIZE_MIN_PT, addElf, messageText, removeElf, setInvitationField, setOccasion, state, toggleSigner, update, usesElves, usesRecipients } from './state.js';
import { isSet } from './forms.js';
import { photoBlock } from './photo-ui.js';
import { OCCASIONS } from './invitation.js';
import { FORMATS, SHEET_CELLS } from './formats.js';
import { formatNames } from './signature.js';
import { PALETTES, PALETTE_GROUPS, linesOf, resolveColors, resolveInk } from './palettes.js';
import {
  DEFAULT_FONT_ID,
  FONT_GROUPS,
  allFonts,
  effectiveWeight,
  familyOf,
  getFont,
  importFontFile,
  loadAllFonts,
  removeCustomFont,
  supportsOutline,
} from './fonts.js';
import { DECOR_GROUPS, DECOR_SETS, FRAME_STYLES, PLACEMENTS, drawDecorItem, getDecorSet } from './decor.js';
import { ensureContrast } from './color.js';
import { MAGIC_MAX_TEXT, magicTooLong } from './magic.js';

import { block, field, h, onSync, segmented, showIf, slider, syncAll, tabs, toggle } from './dom.js';
import { ideasContent } from './ideas-ui.js';
import { docCard, readyTexts, toolsContent } from './tools-ui.js';
import { themePanel } from './theme-ui.js';
import { goTo, initNav, modeHeader } from './nav.js';

export { syncAll };

// ---------- content ----------

/** The elves who sign (the family's collection, tap the ones who sign today). */
function whoBlock() {
  const input = h('input', {
    type: 'text',
    class: 'text-input',
    placeholder: t('names.placeholder'),
    maxlength: 40,
    autocomplete: 'off',
    enterkeyhint: 'done',
    'aria-label': t('names.placeholder'),
  });
  const add = () => {
    if (!input.value.trim()) return;
    addElf(input.value);
    input.value = '';
    input.focus();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  });
  const list = h('div', { class: 'chips' });
  const empty = h('p', { class: 'hint' }, t('names.empty'));
  const preview = h('p', { class: 'signature-preview' });

  // Rebuild the chips only when the collection or the signers change (keeps keyboard focus).
  let lastKey = null;
  onSync(() => {
    empty.hidden = state.signers.length > 0 || !state.showSignature;
    preview.hidden = !state.showSignature || state.signers.length === 0;
    preview.textContent = `${t('signature.prefix')} ${formatNames(state.signers, t('signature.and'))}`;
    const key = `${state.collection.join('\n')}|${state.signers.join('\n')}`;
    if (key === lastKey) return;
    lastKey = key;
    list.replaceChildren(
      ...state.collection.map((name) => {
        const on = state.signers.includes(name);
        return h(
          'span',
          { class: `elf-chip${on ? ' is-on' : ''}` },
          h('button', { type: 'button', class: 'elf-btn', 'aria-pressed': String(on), title: t(on ? 'names.unsign' : 'names.sign', { name }), onclick: () => toggleSigner(name) }, on ? `✓ ${name}` : name),
          h('button', { type: 'button', class: 'icon-btn', title: t('names.remove', { name }), 'aria-label': t('names.remove', { name }), onclick: () => removeElf(name) }, '×'),
        );
      }),
    );
  });

  const elvesPart = h(
    'div',
    { class: 'block' },
    h('h3', { class: 'block-title' }, t('section.names')),
    h('div', { class: 'row' }, input, h('button', { type: 'button', class: 'btn', onclick: add }, t('names.add'))),
    h('p', { class: 'hint' }, t('names.hint')),
    list,
    empty,
    preview,
    toggle('names.showSignature', () => state.showSignature, (v) => update({ showSignature: v })),
  );
  // The ready-made messages of the boxes have forms for one or several children.
  const recipientsPart = field(
    'who.recipients',
    segmented(
      [
        { value: 1, label: t('who.recipients.one') },
        { value: 2, label: t('who.recipients.many') },
      ],
      () => state.recipients,
      (v) => update({ recipients: v }),
    ),
  );
  const el = h('section', { class: 'block who' }, showIf(elvesPart, () => usesElves(state)), showIf(recipientsPart, () => usesRecipients(state)));
  return el;
}

function noteContent() {
  // An optional title above the message ("Mission du jour"…).
  const titleInput = h('input', { type: 'text', class: 'text-input', autocomplete: 'off', maxlength: 80, placeholder: t('note.title.placeholder'), oninput: (e) => update({ noteTitle: e.target.value }) });
  titleInput.value = state.noteTitle || '';
  onSync(() => {
    if (document.activeElement !== titleInput) titleInput.value = state.noteTitle || '';
  });
  const ta = h('textarea', {
    class: 'textarea',
    rows: 6,
    placeholder: t('message.placeholder'),
    'aria-label': t('section.message'),
    oninput: (e) => update({ text: e.target.value }),
  });
  ta.value = messageText();
  onSync(() => {
    if (document.activeElement !== ta) ta.value = messageText();
  });
  // The magic code keeps only the beginning of a long message: say so while it is on.
  const qrTooLong = h('p', { class: 'hint error', role: 'status' }, t('note.qr.long', { max: MAGIC_MAX_TEXT }));
  onSync(() => {
    qrTooLong.hidden = !(state.noteQr && magicTooLong(messageText()));
  });
  const clear = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-quiet',
      onclick: () => {
        update({ text: '' });
        ta.value = '';
        ta.focus();
      },
    },
    t('message.clear'),
  );
  return h(
    'div',
    { class: 'box' },
    block(
      'section.message',
      h('label', { class: 'field' }, h('span', { class: 'field-label' }, t('note.title')), titleInput),
      ta,
      h(
        'div',
        { class: 'row space' },
        h('p', { class: 'hint' }, `${t('note.inspire')} `, h('button', { type: 'button', class: 'link-btn', onclick: () => goTo({ mode: 'ideas' }) }, t('note.inspire.open'))),
        clear,
      ),
      toggle('note.qr', () => state.noteQr, (v) => update({ noteQr: v })),
      h('p', { class: 'hint' }, t('note.qr.hint')),
      qrTooLong,
    ),
    readyTexts(),
  );
}

function inviteContent() {
  const inputs = [];
  const fieldInput = (key, opts = {}) => {
    const id = `invite-${key}`;
    const input = opts.multiline
      ? h('textarea', { id, class: 'textarea textarea-small', rows: 2 })
      : h('input', { id, type: 'text', class: 'text-input', autocomplete: 'off', inputmode: opts.numeric ? 'numeric' : null, maxlength: opts.max || 120 });
    input.addEventListener('input', () => setInvitationField(key, input.value));
    inputs.push([key, input]);
    return h('label', { class: `field${opts.small ? ' field-small' : ''}`, for: id }, h('span', { class: 'field-label' }, t(`invite.${key}`)), input);
  };
  onSync(() => {
    for (const [key, input] of inputs) if (document.activeElement !== input) input.value = state.invitation[key] || '';
  });
  return h(
    'div',
    { class: 'box' },
    block(
      null,
      field(
        'invite.occasion',
        segmented(
          OCCASIONS.map((o) => ({ value: o, label: t(`invite.occasion.${o}`) })),
          () => state.occasion,
          (v) => setOccasion(v),
        ),
      ),
      fieldInput('title'),
      fieldInput('event'),
      fieldInput('message', { multiline: true }),
      fieldInput('date'),
      fieldInput('time'),
      fieldInput('place'),
      fieldInput('rsvp'),
      h('p', { class: 'hint' }, t('invite.privacy')),
    ),
  );
}

function contentPanel() {
  return h(
    'div',
    { class: 'box' },
    showIf(docCard(), () => state.mode !== 'ideas'),
    showIf(noteContent(), () => state.mode === 'note'),
    showIf(inviteContent(), () => state.mode === 'invite'),
    showIf(ideasContent(), () => state.mode === 'ideas'),
    showIf(toolsContent(), () => state.mode === 'tools'),
    showIf(whoBlock(), () => usesElves(state) || usesRecipients(state)),
    photoBlock(),
  );
}

// ---------- style ----------

function fontButton(font) {
  const css = { fontFamily: `"${familyOf(font)}", sans-serif`, fontWeight: String(effectiveWeight(font, null)) };
  const btn = h('button', { type: 'button', class: 'font-btn', style: css, 'data-font': font.id, onclick: () => update({ fontId: font.id, weight: null }) }, font.label);
  if (!font.custom) return btn;
  const remove = h(
    'button',
    {
      type: 'button',
      class: 'icon-btn',
      title: t('style.removeFont'),
      'aria-label': t('style.removeFont'),
      onclick: async () => {
        await removeCustomFont(font.id);
        if (state.fontId === font.id) update({ fontId: DEFAULT_FONT_ID, weight: null });
        renderFontGrid();
      },
    },
    '×',
  );
  return h('span', { class: 'font-custom' }, btn, remove);
}

const fontGroups = document.createElement('div');
fontGroups.className = 'font-groups';

function renderFontGrid() {
  fontGroups.replaceChildren(
    ...FONT_GROUPS.map((g) => {
      const fonts = allFonts().filter((f) => f.group === g);
      if (!fonts.length) return null;
      return h('div', { class: 'font-group' }, h('div', { class: 'field-label small' }, t(`style.fontGroup.${g}`)), h('div', { class: 'font-grid' }, ...fonts.map(fontButton)));
    }).filter(Boolean),
  );
  syncFontButtons();
}

function syncFontButtons() {
  for (const b of fontGroups.querySelectorAll('.font-btn')) b.setAttribute('aria-pressed', String(b.dataset.font === state.fontId));
}

function paletteSwatches(p) {
  // A set whose lines have their own colors (and is not pastel) shows them after the color of its letters.
  const colors = p.id === 'single' ? [ensureContrast(state.singleColor)] : p.id === 'custom' ? resolveColors({ ...state, paletteId: 'custom' }) : p.lines && !p.pastel ? [...new Set([...p.colors, ...p.lines])] : p.colors;
  return h(
    'span',
    { class: 'swatches' },
    ...colors.slice(0, 6).map((c, i) => h('span', { class: 'swatch', style: { background: c, boxShadow: p.pastel ? `inset 0 0 0 2px ${linesOf(p, colors)[i]}` : '' } })),
  );
}

function colorsBlock() {
  const grid = h('div', { class: 'palette-groups' });
  const paletteButtons = [];
  for (const group of PALETTE_GROUPS) {
    const sub = h('div', { class: 'palette-grid' });
    for (const p of PALETTES.filter((x) => x.group === group)) {
      const b = h('button', { type: 'button', class: 'palette-btn', onclick: () => update({ paletteId: p.id }) }, paletteSwatches(p), h('span', { class: 'palette-name' }, t(`palette.${p.id}`)));
      sub.append(b);
      paletteButtons.push([p, b]);
    }
    grid.append(h('div', { class: 'font-group' }, h('div', { class: 'field-label small' }, t(`palette.group.${group}`)), sub));
  }
  onSync(() => {
    for (const [p, b] of paletteButtons) {
      b.setAttribute('aria-pressed', String(state.paletteId === p.id));
      if (p.id === 'single' || p.id === 'custom') b.firstChild.replaceWith(paletteSwatches(p));
    }
  });

  const single = h('input', { type: 'color', class: 'color-input', 'aria-label': t('style.singleColor'), oninput: (e) => update({ singleColor: e.target.value }) });
  onSync(() => {
    single.value = state.singleColor;
  });
  const singleRow = showIf(h('label', { class: 'row' }, single, h('span', {}, t('style.singleColor'))), () => state.paletteId === 'single');

  const customList = h('div', { class: 'row wrap' });
  const renderCustom = () => {
    const colors = state.customColors;
    customList.replaceChildren(
      ...colors.map((c, i) =>
        h(
          'span',
          { class: 'color-chip' },
          h('input', {
            type: 'color',
            class: 'color-input',
            value: c,
            'aria-label': `${t('style.customColors')} ${i + 1}`,
            onchange: (e) => update({ customColors: colors.map((x, j) => (j === i ? e.target.value : x)) }),
          }),
          colors.length > 1
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'icon-btn',
                  title: t('style.removeColor'),
                  'aria-label': t('style.removeColor'),
                  onclick: () => update({ customColors: colors.filter((_, j) => j !== i) }),
                },
                '×',
              )
            : null,
        ),
      ),
      colors.length < 5
        ? h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => update({ customColors: [...colors, '#1565C0'] }) }, `+ ${t('style.addColor')}`)
        : null,
    );
  };
  let lastCustom = '';
  onSync(() => {
    const key = state.customColors.join(',');
    if (key !== lastCustom) {
      lastCustom = key;
      renderCustom();
    }
  });
  const customRow = showIf(customList, () => state.paletteId === 'custom');
  const hint = showIf(h('p', { class: 'hint' }, t('style.contrastHint')), () => state.paletteId === 'single' || state.paletteId === 'custom');
  const pastelHint = showIf(h('p', { class: 'hint' }, t('style.pastelHint')), () => resolveInk(state).pastel);

  const multi = () => resolveColors(state).length > 1;
  const mode = showIf(
    field(
      'style.colorMode',
      h(
        'div',
        { class: 'row wrap' },
        segmented(
          [
            { value: 'letter', label: t('style.colorMode.letter') },
            { value: 'word', label: t('style.colorMode.word') },
          ],
          () => state.colorMode,
          (v) => update({ colorMode: v }),
        ),
        h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => update({ seed: Math.floor(Math.random() * 1e9) }) }, `🎲 ${t('style.shuffle')}`),
      ),
    ),
    multi,
  );

  return block('style.colors', grid, singleRow, customRow, hint, pastelHint, mode);
}

function stylePanel() {
  const fileInput = h('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2', class: 'visually-hidden', tabindex: '-1' });
  const importMsg = h('p', { class: 'hint error', hidden: true }, t('style.importError'));
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    importMsg.hidden = true;
    try {
      const font = await importFontFile(file);
      renderFontGrid();
      update({ fontId: font.id, weight: null });
    } catch {
      importMsg.hidden = false;
    }
  });
  renderFontGrid();
  onSync(syncFontButtons);

  // Font previews need every font: load them when the tab is first opened.
  let fontsRequested = false;
  onSync(() => {
    if (state.panel === 'style' && !fontsRequested) {
      fontsRequested = true;
      loadAllFonts();
    }
  });

  const currentFont = () => getFont(state.fontId);
  const weight = showIf(
    slider({
      labelKey: 'style.weight',
      min: () => (currentFont().weights || [400, 400])[0],
      max: () => (currentFont().weights || [400, 400])[1],
      step: 50,
      get: () => effectiveWeight(currentFont(), state.weight),
      set: (v) => update({ weight: v }),
    }),
    () => !!currentFont().weights,
  );

  const outlineOk = () => supportsOutline(currentFont(), state.weight);
  return h(
    'div',
    { class: 'box' },
    block('style.font', fontGroups, weight),
    colorsBlock(),
    block(
      'style.render',
      segmented(
        [
          { value: false, label: t('style.render.fill') },
          { value: true, label: t('style.render.outline') },
        ],
        () => !!state.outline && outlineOk(),
        (v) => update({ outline: v }),
      ),
      showIf(h('p', { class: 'hint' }, t('style.outlineUnavailable')), () => state.outline && !outlineOk()),
      toggle('style.uppercase', () => state.uppercase, (v) => update({ uppercase: v })),
      toggle('style.handmade', () => state.handmade, (v) => update({ handmade: v })),
    ),
    // Importing a font is rare: tucked away in a closed panel at the very end,
    // so that it is never tapped by mistake while picking a font.
    h(
      'details',
      { class: 'sub-panel' },
      h('summary', {}, t('style.ownFont')),
      h('p', { class: 'hint' }, t('style.importHint')),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => fileInput.click() }, t('style.importFont')), fileInput),
      importMsg,
    ),
  );
}

// ---------- format ----------

const clampPt = (v) => Math.min(SIZE_MAX_PT, Math.max(SIZE_MIN_PT, Math.round(v)));

/** "Fill the sheet (2 or 4 copies)" for formats smaller than A4. */
function fillToggle() {
  const el = toggle('layout.fill', () => state.fillSheet, (v) => update({ fillSheet: v }));
  const label = el.querySelector('.switch-label');
  onSync(() => {
    const [cols, rows] = SHEET_CELLS[state.format] || [1, 1];
    el.hidden = cols * rows < 2 || (state.mode === 'tools' && state.toolsTab === 'models' && isSet(state.formId));
    label.textContent = t('layout.fill', { count: cols * rows });
  });
  return el;
}

function formatPanel(hooks) {
  return h(
    'div',
    { class: 'box' },
    block(
      'layout.sheet',
      // Every format works for every kind of document.
      field(
        'layout.format',
        segmented(
          FORMATS.map((f) => ({ value: f, label: t(`layout.format.${f}`) })),
          () => state.format,
          (v) => update({ format: v }),
        ),
      ),
      field(
        'layout.orientation',
        segmented(
          [
            { value: 'portrait', label: t('layout.orientation.portrait') },
            { value: 'landscape', label: t('layout.orientation.landscape') },
          ],
          () => state.orientation,
          (v) => update({ orientation: v }),
        ),
      ),
      fillToggle(),
    ),
    block(
      'layout.text',
      toggle(
        'layout.autoSize',
        () => state.autoSize,
        (v) => update(v ? { autoSize: true } : { autoSize: false, sizePt: clampPt(hooks.currentSizePt() || state.sizePt) }),
      ),
      slider({
        labelKey: 'layout.size',
        min: SIZE_MIN_PT,
        max: SIZE_MAX_PT,
        step: 1,
        get: () => (state.autoSize ? clampPt(hooks.currentSizePt() || state.sizePt) : state.sizePt),
        set: (v) => update({ sizePt: v, autoSize: false }),
        format: (v) => `${v} pt`,
        disabled: () => state.autoSize,
      }),
      slider({
        labelKey: 'layout.lineHeight',
        min: 0.9,
        max: 2,
        step: 0.05,
        get: () => state.lineHeight,
        set: (v) => update({ lineHeight: v }),
        format: (v) => `${Math.round(v * 100)} %`,
      }),
      showIf(
        field(
          'layout.align',
          segmented(
            [
              { value: 'center', label: t('layout.align.center') },
              { value: 'left', label: t('layout.align.left') },
            ],
            () => state.align,
            (v) => update({ align: v }),
          ),
        ),
        () => state.mode !== 'invite',
      ),
    ),
  );
}

// ---------- decor ----------

function setPreview(set) {
  const size = 40;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const c = h('canvas', { class: 'set-preview', width: size * dpr, height: size * dpr, 'aria-hidden': 'true' });
  const draw = () => {
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = resolveInk(state).lines;
    if (set.web) drawDecorItem(ctx, { type: 'web', x: 3, y: 3, r: 34, corner: 'tl', color: colors[0] });
    else drawDecorItem(ctx, { type: 'icon', icon: set.icons[0], x: size / 2, y: size / 2, size: 30, rot: 0, color: colors[0], stroke: 2 });
  };
  return { c, draw };
}

const FRAME_SWATCHES = ['#C62828', '#1B5E20', '#1565C0', '#9C7A00', '#D81B60', '#6A1B9A', '#111111'];

function frameColorField() {
  const row = h('div', { class: 'row wrap' });
  const auto = h('button', { type: 'button', class: 'seg-btn', onclick: () => update({ frameColor: 'auto' }) }, t('decor.frameColor.auto'));
  row.append(auto);
  const swatches = FRAME_SWATCHES.map((c) => {
    const b = h('button', { type: 'button', class: 'swatch-btn', style: { background: c }, title: c, 'aria-label': c, onclick: () => update({ frameColor: c }) });
    row.append(b);
    return [c, b];
  });
  const custom = h('input', { type: 'color', class: 'color-input', title: t('decor.frameColor.custom'), 'aria-label': t('decor.frameColor.custom'), oninput: (e) => update({ frameColor: e.target.value.toUpperCase() }) });
  row.append(custom);
  onSync(() => {
    const v = state.frameColor;
    auto.setAttribute('aria-pressed', String(v === 'auto'));
    for (const [c, b] of swatches) b.setAttribute('aria-pressed', String(v.toUpperCase() === c));
    const isCustom = v !== 'auto' && !FRAME_SWATCHES.includes(v.toUpperCase());
    custom.classList.toggle('is-on', isCustom);
    if (v !== 'auto') custom.value = v.toLowerCase();
  });
  return field('decor.frameColor', row);
}

function decorPanel() {
  // The drawings by family.
  const previews = [];
  const buttons = [];
  const setGroups = h(
    'div',
    { class: 'font-groups' },
    ...DECOR_GROUPS.map((group) => {
      const grid = h('div', { class: 'set-grid' });
      for (const set of DECOR_SETS.filter((s) => s.group === group)) {
        const p = setPreview(set);
        previews.push(p);
        const b = h('button', { type: 'button', class: 'set-btn', onclick: () => update({ decorSet: set.id }) }, p.c, h('span', {}, t(`decor.set.${set.id}`)));
        grid.append(b);
        buttons.push([set.id, b]);
      }
      return h('div', { class: 'font-group' }, h('div', { class: 'field-label small' }, t(`decor.group.${group}`)), grid);
    }),
  );
  let lastColors = '';
  onSync(() => {
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(state.decorSet === id));
    const key = resolveColors(state).join(',');
    if (key !== lastColors) {
      lastColors = key;
      for (const p of previews) p.draw();
    }
  });

  return h(
    'div',
    { class: 'box' },
    block(
      null,
      toggle('decor.frame', () => state.frame, (v) => update({ frame: v })),
      showIf(
        segmented(
          FRAME_STYLES.map((s) => ({ value: s, label: t(`decor.frame.${s}`) })),
          () => state.frameStyle,
          (v) => update({ frameStyle: v }),
        ),
        () => state.frame,
      ),
      showIf(frameColorField(), () => state.frame),
    ),
    block(
      null,
      toggle('decor.decor', () => state.decor, (v) => update({ decor: v })),
      showIf(field('decor.set', setGroups), () => state.decor),
      showIf(
        field(
          'decor.placement',
          segmented(
            PLACEMENTS.map((p) => ({ value: p, label: t(`decor.placement.${p}`) })),
            () => state.decorPlacement,
            (v) => update({ decorPlacement: v }),
          ),
        ),
        () => state.decor && !getDecorSet(state.decorSet).web,
      ),
    ),
  );
}

/** Rebuild the font list (after imported fonts are restored). */
export function refreshFonts() {
  renderFontGrid();
}

export function initUI(root, hooks) {
  initNav();
  const panelOf = (id) => `panel-${id}`;
  const panel = (id, content) =>
    showIf(h('div', { class: 'panel', role: 'tabpanel', id: panelOf(id), 'aria-labelledby': `tab-${id}` }, content), () => state.panel === id);
  root.replaceChildren(
    h(
      'div',
      { class: 'inspector', id: 'inspector' },
      tabs(
        PANELS.map((v) => ({ value: v, label: t(`panel.${v}`) })),
        () => state.panel,
        (v) => update({ panel: v }),
        { label: t('panel.label'), idOf: (v) => `tab-${v}`, panelOf },
      ),
      panel('content', contentPanel()),
      panel('theme', themePanel()),
      panel('style', stylePanel()),
      panel('decor', decorPanel()),
      panel('format', formatPanel(hooks)),
    ),
  );
}
