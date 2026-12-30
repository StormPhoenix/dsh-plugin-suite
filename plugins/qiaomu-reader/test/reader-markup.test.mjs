import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

test('normalized highlight ranges split per text node and skip synthetic spaces', async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../src/ui/reader.js', import.meta.url))],
    bundle: true, write: false, format: 'cjs', platform: 'browser', external: ['react', 'react-dom'],
  });
  const module = { exports: {} };
  const react = { createElement: () => ({}), Fragment: 'fragment' };
  vm.runInNewContext(result.outputFiles[0].text, { module, exports: module.exports, require: name => name === 'react' ? react : {} });
  const { rangeSpansOf } = module.exports;
  const first = { nodeValue: 'abcdef' };
  const second = { nodeValue: 'XYZ' };
  const map = [
    { node: first, offset: 0 }, { node: first, offset: 1 }, { node: first, offset: 2 },
    { node: second, offset: 0, synthetic: true },
    { node: second, offset: 0 }, { node: second, offset: 1 }, { node: second, offset: 2 },
  ];
  const plain = spans => JSON.parse(JSON.stringify(Array.from(spans, span => ({ node: span.node.nodeValue, start: span.start, end: span.end }))));
  assert.deepEqual(plain(rangeSpansOf(map, { start: 0, end: 2 })), [{ node: 'abcdef', start: 0, end: 2 }]);
  assert.deepEqual(plain(rangeSpansOf(map, { start: 1, end: 7 })), [
    { node: 'abcdef', start: 1, end: 3 },
    { node: 'XYZ', start: 0, end: 3 },
  ]);
  assert.deepEqual(plain(rangeSpansOf(map, { start: 3, end: 4 })), []);
});
