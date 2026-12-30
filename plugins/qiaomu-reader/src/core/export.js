/**
 * 书籍导出：文件名解析、导出条目规划与冲突检测。
 *
 * 首版只导出源文件。未来扩展「用户编辑后的属性、笔记」时，
 * 在 buildExportEntries 中追加对应条目即可，命名清洗与冲突检测逻辑复用。
 */

const FORMATS = ['epub', 'pdf', 'txt'];

/** Windows 保留设备名，不能作为文件名主干。 */
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/**
 * 由书名与格式生成安全导出文件名：已重命名取 book.title，否则取原书名。
 * @param {object} book { id, title, format }
 * @returns {string|null} 文件名；格式不可用时返回 null
 */
export function exportFileNameOf(book) {
  const format = typeof book?.format === 'string' ? book.format.toLowerCase() : '';
  if (!FORMATS.includes(format)) return null;
  const raw = String(book?.title || book?.id || '未命名').normalize('NFC');
  let stem = raw
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  stem = [...stem].slice(0, 120).join('').replace(/[. ]+$/g, '');
  if (!stem) stem = String(book?.id || 'book');
  if (RESERVED.test(stem)) stem = `_${stem}`;
  return `${stem}.${format}`;
}

/**
 * 规划导出条目：每本书产出一条待写文件。
 * 未来扩展（编辑后的属性、笔记）在此追加 kind 不同的条目，其余流程不变。
 * @param {object} library 书库（含 books）
 * @param {string[]} bookIds 请求的书 id 列表
 * @returns {{entries:Array<{bookId:string, filename:string|null, kind:string, sourceFile:string|null, title:string}>, missing:string[]}}
 */
export function buildExportEntries(library, bookIds) {
  const books = Array.isArray(library?.books) ? library.books : [];
  const byId = new Map(books.map((book) => [String(book.id), book]));
  const entries = [];
  const missing = [];
  for (const id of bookIds) {
    const book = byId.get(String(id));
    if (!book) { missing.push(String(id)); continue; }
    entries.push({
      bookId: String(book.id),
      kind: 'source',
      filename: exportFileNameOf(book),
      sourceFile: typeof book.file === 'string' ? book.file : null,
      title: typeof book.title === 'string' ? book.title : String(book.id),
    });
  }
  return { entries, missing };
}

/**
 * 检测文件名冲突：目标目录已存在同名文件，或本批次内部重名。
 * @param {Array<{bookId:string, filename:string|null}>} entries
 * @param {Set<string>} existingNames 目标目录中已存在的文件名集合
 * @param {boolean} [caseInsensitive] Windows/macOS 文件名大小写不敏感
 * @returns {{byBookId:Map<string,'existing'|'duplicate'>, filenames:string[]}}
 */
export function detectExportConflicts(entries, existingNames, caseInsensitive = false) {
  const norm = (value) => (caseInsensitive ? String(value).toLowerCase() : value);
  const existing = new Set([...existingNames].map(norm));
  const seen = new Set();
  const filenames = new Set();
  const byBookId = new Map();
  for (const entry of entries) {
    const name = entry.filename;
    if (!name) continue;
    const key = norm(name);
    if (existing.has(key)) {
      byBookId.set(entry.bookId, 'existing');
      filenames.add(name);
    } else if (seen.has(key)) {
      byBookId.set(entry.bookId, 'duplicate');
      filenames.add(name);
    }
    seen.add(key);
  }
  return { byBookId, filenames: [...filenames] };
}
