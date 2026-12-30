import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

async function bundle(entry) {
  const result = await build({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: 'cjs', platform: 'browser', external: ['react', 'react-dom'] });
  return result.outputFiles[0].text;
}

test('theme CSS defines variables per theme and colored fallbacks for highlights, swatches and selection', async () => {
  const code = await bundle('../src/ui/theme.js');
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: () => ({}) });
  const { UI_CSS, highlightPaint } = module.exports;
  assert.match(UI_CSS, /\.qmr-reader\[data-qmr-theme="paper"\]\{--qmr-paper:#f8f6f0;/);
  assert.match(UI_CSS, /\.qmr-reader\[data-qmr-theme="night"\]\{--qmr-paper:#181a1b;/);
  assert.equal(highlightPaint('paper', 'green'), 'rgba(118,214,108,.42)');
  for (const color of ['yellow', 'green', 'blue', 'pink']) {
    assert.match(UI_CSS, new RegExp(`\\.qmr-hl-${color}\\{background:var\\(--qmr-hl-${color},`));
    assert.match(UI_CSS, new RegExp(`\\.qmr-swatch-${color}\\{background:var\\(--qmr-hl-${color},`));
  }
  assert.match(UI_CSS, /\.qmr-paper-body ::selection\{background:var\(--qmr-selection,/);
});

test('highlight panel swatches carry color classes for each highlight color', async () => {
  const code = await bundle('../src/ui/panel-highlights.js');
  let active; let cursor = 0;
  const instances = new Map();
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    Fragment: 'fragment',
    useState(initial) { const index = cursor++; if (!(index in active)) active[index] = typeof initial === 'function' ? initial() : initial; const owner = active; return [owner[index], value => { owner[index] = typeof value === 'function' ? value(owner[index]) : value; }]; },
    useRef(initial) { const index = cursor++; return active[index] ||= { current: initial }; },
    useMemo(fn) { const index = cursor++; if (!active[index]) active[index] = { value: fn() }; return active[index].value; },
    useEffect() {},
  };
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: name => name === 'react' ? react : {} });
  const state = {
    bookId: 'b1',
    states: { b1: { highlights: [{ id: 'h1', text: 'quote', color: 'green', note: '', chapterHref: 'c1', percent: 0.2 }] } },
    notesMode: 'list', editingHighlightId: null, focusHighlightId: null, focusToken: 0, engineVersion: 0,
  };
  const ui = {
    useSel: selector => selector(state),
    store: { set() {} },
    engineOf: () => ({ book: { chapters: [{ href: 'c1' }], toc: [] } }),
    bookOf: () => ({ title: 'Book' }),
    loadState: async () => {},
    t: (key, fallback) => fallback,
    setHighlightColor() {},
    removeHighlight() {},
  };
  const walk = node => node && typeof node === 'object' ? [node, ...node.children.flatMap(walk)] : [];
  const expand = (node, path = 'root') => {
    if (!node || typeof node !== 'object') return node;
    if (typeof node.type === 'function') {
      active = instances.get(path) || [];
      instances.set(path, active);
      cursor = 0;
      return expand(node.type({ ...node.props, children: node.children }), `${path}/component`);
    }
    return { ...node, children: node.children.map((child, i) => expand(child, `${path}/${child?.props?.key ?? i}`)) };
  };
  const root = expand(react.createElement(module.exports.HighlightsPanel, { ui }));
  const swatches = walk(root).filter(node => node.type === 'button' && String(node.props.className || '').includes('qmr-swatch '));
  assert.deepEqual(swatches.map(node => node.props.className), [
    'qmr-swatch qmr-swatch-yellow',
    'qmr-swatch qmr-swatch-green is-active',
    'qmr-swatch qmr-swatch-blue',
    'qmr-swatch qmr-swatch-pink',
  ]);
});

test('selection menu swatches carry color classes and inline paint', async () => {
  const code = await bundle('../src/ui/selection-menu.js');
  let active; let cursor = 0;
  const instances = new Map();
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    Fragment: 'fragment',
    useState(initial) { const index = cursor++; if (!(index in active)) active[index] = typeof initial === 'function' ? initial() : initial; const owner = active; return [owner[index], value => { owner[index] = typeof value === 'function' ? value(owner[index]) : value; }]; },
    useRef(initial) { const index = cursor++; return active[index] ||= { current: initial }; },
    useMemo(fn) { const index = cursor++; if (!active[index]) active[index] = { value: fn() }; return active[index].value; },
    useEffect() {},
    useLayoutEffect() {},
  };
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: name => name === 'react' ? react : {} });
  const ui = {
    useSel: selector => selector({ bookId: 'b1' }),
    settingsOf: () => ({ theme: 'paper' }),
    copy() {},
    clearSelection() {},
  };
  const selection = { text: 'quote', anchor: { top: 100, left: 100, width: 60, height: 20, bottom: 120 }, chapterHref: 'c1', percent: 0.2 };
  const walk = node => node && typeof node === 'object' ? [node, ...node.children.flatMap(walk)] : [];
  const expand = (node, path = 'root') => {
    if (!node || typeof node !== 'object') return node;
    if (typeof node.type === 'function') {
      active = instances.get(path) || [];
      instances.set(path, active);
      cursor = 0;
      return expand(node.type({ ...node.props, children: node.children }), `${path}/component`);
    }
    return { ...node, children: node.children.map((child, i) => expand(child, `${path}/${child?.props?.key ?? i}`)) };
  };
  const root = expand(react.createElement(module.exports.SelectionMenu, { ui, selection, onHighlight() {}, onNote() {}, onAsk() {} }));
  const swatches = walk(root).filter(node => node.type === 'button' && String(node.props.className || '').includes('qmr-swatch '));
  assert.deepEqual(swatches.map(node => node.props.className), [
    'qmr-swatch qmr-swatch-yellow',
    'qmr-swatch qmr-swatch-green',
    'qmr-swatch qmr-swatch-blue',
    'qmr-swatch qmr-swatch-pink',
  ]);
  assert.equal(swatches[0].props.style.background, 'rgba(255,206,64,.45)');
});
