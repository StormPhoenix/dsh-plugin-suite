import test from 'node:test';
import assert from 'node:assert/strict';
import { exportFileNameOf, buildExportEntries, detectExportConflicts } from '../src/core/export.js';

test('export filenames use the renamed title, sanitize illegal characters and keep the format extension', () => {
  assert.equal(exportFileNameOf({ id: 'n1', title: '枪炮、病菌与钢铁', format: 'epub' }), '枪炮、病菌与钢铁.epub');
  assert.equal(exportFileNameOf({ id: 'n1', title: 'Renamed: A/B*C?', format: 'PDF' }), 'Renamed_ A_B_C_.pdf');
  assert.equal(exportFileNameOf({ id: 'n1', title: '  Name.  ', format: 'txt' }), 'Name.txt');
  assert.equal(exportFileNameOf({ id: 'n1', title: 'CON', format: 'epub' }), '_CON.epub');
  assert.equal(exportFileNameOf({ id: 'n1', title: '', format: 'epub' }), 'n1.epub');
  assert.equal(exportFileNameOf({ id: 'n1', title: '📚'.repeat(130), format: 'epub' }), `${'📚'.repeat(120)}.epub`);
  assert.equal(exportFileNameOf({ id: 'n1', title: 'Book', format: 'mobi' }), null);
});

test('export planning maps selected ids to source entries and reports missing books', () => {
  const library = {
    books: [
      { id: 'a', title: 'Alpha', format: 'epub', file: 'books/a.epub' },
      { id: 'b', title: 'Beta', format: 'txt', file: null },
    ],
  };
  const { entries, missing } = buildExportEntries(library, ['a', 'b', 'ghost']);
  assert.deepEqual(missing, ['ghost']);
  assert.deepEqual(entries.map((entry) => ({ bookId: entry.bookId, kind: entry.kind, filename: entry.filename, sourceFile: entry.sourceFile })), [
    { bookId: 'a', kind: 'source', filename: 'Alpha.epub', sourceFile: 'books/a.epub' },
    { bookId: 'b', kind: 'source', filename: 'Beta.txt', sourceFile: null },
  ]);
});

test('conflict detection reports existing destination files and in-batch duplicates', () => {
  const entries = [
    { bookId: 'a', filename: 'Same.epub' },
    { bookId: 'b', filename: 'Other.epub' },
    { bookId: 'c', filename: 'Same.epub' },
    { bookId: 'd', filename: 'Existing.epub' },
    { bookId: 'e', filename: null },
  ];
  const result = detectExportConflicts(entries, new Set(['Existing.epub']));
  assert.equal(result.byBookId.get('a'), undefined);
  assert.equal(result.byBookId.get('b'), undefined);
  assert.equal(result.byBookId.get('c'), 'duplicate');
  assert.equal(result.byBookId.get('d'), 'existing');
  assert.equal(result.byBookId.get('e'), undefined);
  assert.deepEqual(result.filenames, ['Same.epub', 'Existing.epub']);

  const caseInsensitive = detectExportConflicts([{ bookId: 'x', filename: 'Same.epub' }], new Set(['same.epub']), true);
  assert.equal(caseInsensitive.byBookId.get('x'), 'existing');
  assert.deepEqual(caseInsensitive.filenames, ['Same.epub']);
});
