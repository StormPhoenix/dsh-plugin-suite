/**
 * 阅读器正文区：章节渲染、翻页（分页 / 连续滚动）、进度、键盘、选中菜单、搜索命中高亮。
 *
 * 分页实现：正文容器用 CSS 多列（column-width = 视口正文宽），通过 transform 平移整页，
 * 宽屏 + 设置里开启「双页」时每页并排两列。连续滚动模式退化为普通 overflow 容器。
 */
import * as React from 'react';
import { prepareImageResources } from './image-resources.js';
import { fitPageImages } from './image-pagination.js';
import {
  fontStackOf,
  readerThemeVars,
} from './theme.js';
import { chapterIndexForHref, chapterLabelMap, formatPercent } from './format.js';
import { detectSectionAnchor, flattenToc } from './toc-locate.js';
import { useMediaQuery } from './hooks.js';
import { zoomValue, FONT_MIN, FONT_MAX, PDF_ZOOM_MIN, PDF_ZOOM_MAX, wheelPixels, createWheelIntent, createZoomIntent } from '../core/reader-input.js';
import {
  IconBack,
  IconClose,
  IconFullscreen,
  IconHighlight,
  IconNext,
  IconPrev,
  IconSearch,
  IconSettings,
  IconSparkles,
  IconToc,
} from './icons.js';
import { CompanionPanel } from './companion.js';
import { SelectionMenu } from './selection-menu.js';
import { TocPanel } from './toc.js';
import { HighlightsPanel } from './panel-highlights.js';
import { SearchPanel } from './panel-search.js';
import { SettingsPanel } from './panel-settings.js';
import { PromptManager } from './prompt-manager.js';

const h = React.createElement;
/** 相邻两列之间的间距 */
const COLUMN_GAP = 56;

/** 取章节 href */
function chapterHrefOf(engine, index) {
  try {
    const chapters = (engine && engine.book && engine.book.chapters) || [];
    const chapter = chapters[index];
    return chapter ? String(chapter.href || '') : '';
  } catch (_error) {
    return '';
  }
}

/**
 * 文本位置 → 正文内的字符序号（按文档顺序累加文本节点长度）。
 * 重新排版（面板开合、字号变化）会重建节点，持有节点引用在下一次布局就失效；
 * 字符序号只依赖文字本身，重排后仍能找回同一段文字。
 * @param {HTMLElement} flow - 正文容器。
 * @param {Text} node - 文本节点。
 * @param {number} offset - 节点内偏移。
 * @returns {number|null} 字符序号；节点不属于该正文时返回 null。
 */
export function textOffsetOf(flow, node, offset) {
  const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT, null);
  let seen = 0;
  let current = walker.nextNode();
  while (current) {
    if (current === node) return seen + offset;
    seen += (current.nodeValue || '').length;
    current = walker.nextNode();
  }
  return null;
}

/**
 * 字符序号 → 文本位置。
 * @param {HTMLElement} flow - 正文容器。
 * @param {number} index - 字符序号。
 * @returns {{node: Text, offset: number}|null} 文本位置；正文没有文字时返回 null。
 */
export function caretAtTextOffset(flow, index) {
  const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT, null);
  let seen = 0;
  let last = null;
  let current = walker.nextNode();
  while (current) {
    const length = (current.nodeValue || '').length;
    if (length > 0) {
      if (index < seen + length) return { node: current, offset: index - seen };
      last = current;
    }
    seen += length;
    current = walker.nextNode();
  }
  if (last === null) return null;
  return { node: last, offset: Math.max(0, (last.nodeValue || '').length - 1) };
}

/**
 * 收集容器内文本节点，生成「空白折叠后的文本」与「归一化下标 -> DOM 位置」映射。
 * 跨节点补一个空格，保证跨 <em>/<a> 的选区也能整段匹配。
 * @param {HTMLElement} container
 * @returns {{text:string, map:Array<{node:Text,offset:number}>}}
 */
function buildTextIndex(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
  const map = [];
  let text = '';
  let node = walker.nextNode();
  while (node) {
    const value = node.nodeValue || '';
    for (let i = 0; i < value.length; i += 1) {
      const ch = value[i];
      if (/\s/.test(ch)) {
        if (text && !text.endsWith(' ')) {
          text += ' ';
          map.push({ node, offset: i });
        }
        continue;
      }
      text += ch;
      map.push({ node, offset: i });
    }
    node = walker.nextNode();
    if (node && text && !text.endsWith(' ')) {
      text += ' ';
      map.push({ node, offset: 0, synthetic: true });
    }
  }
  return { text, map };
}

/** 在归一化文本里找所有匹配下标 */
function findRanges(text, needle, limit) {
  const hay = String(text || '').toLowerCase();
  const need = String(needle || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const out = [];
  if (!need) return out;
  let from = 0;
  while (out.length < limit) {
    const at = hay.indexOf(need, from);
    if (at < 0) break;
    out.push({ start: at, end: at + need.length });
    from = at + Math.max(1, need.length);
  }
  return out;
}

/**
 * 把归一化区间拆成按文本节点的连续偏移片段（跳过跨节点补出的合成空格）。
 * 按文本节点拆分才能保持段落结构：若把 <p> 等块级元素塞进行内 <mark>，
 * 浏览器不会为块级内容绘制 mark 的背景色。
 * @param {Array<{node:Text, offset:number, synthetic?:boolean}>} map 归一化文本索引
 * @param {{start:number, end:number}} range 归一化文本区间（end 不含）
 * @returns {Array<{node:Text, start:number, end:number}>} 按文本节点的偏移片段（start 含、end 不含）
 */
export function rangeSpansOf(map, range) {
  const spans = new Map();
  if (!Array.isArray(map) || !range) return [];
  for (let i = range.start; i < range.end; i += 1) {
    const entry = map[i];
    if (!entry || !entry.node || entry.synthetic) continue;
    const span = spans.get(entry.node);
    if (span) {
      if (entry.offset < span.start) span.start = entry.offset;
      if (entry.offset + 1 > span.end) span.end = entry.offset + 1;
    } else {
      spans.set(entry.node, { node: entry.node, start: entry.offset, end: entry.offset + 1 });
    }
  }
  return [...spans.values()];
}

/**
 * 把一个归一化区间按文本节点包裹成若干行内 <mark>。
 * @param {Array<{node:Text, offset:number, synthetic?:boolean}>} map 归一化文本索引
 * @param {{start:number, end:number}} range 归一化文本区间
 * @param {string} className 标记样式类
 * @param {object} [attributes] 额外属性
 * @returns {HTMLElement[]} 生成的 mark 列表
 */
function applyRange(map, range, className, attributes) {
  const marks = [];
  for (const span of rangeSpansOf(map, range)) {
    const node = span.node;
    try {
      if (!node || !node.parentNode || typeof node.nodeValue !== 'string') continue;
      const length = node.nodeValue.length;
      const start = Math.max(0, Math.min(span.start, length));
      if (start >= length) continue;
      const end = Math.max(start + 1, Math.min(span.end, length));
      let target = node;
      if (start > 0) target = target.splitText(start);
      if (end - start < target.nodeValue.length) target.splitText(end - start);
      const mark = document.createElement('mark');
      mark.className = className;
      for (const key of Object.keys(attributes || {})) mark.setAttribute(key, attributes[key]);
      target.parentNode.insertBefore(mark, target);
      mark.appendChild(target);
      marks.push(mark);
    } catch (_error) {
      /* 单个文本节点失败不影响其它节点着色 */
    }
  }
  return marks;
}

/**
 * 把容器内所有匹配串包成 <mark class=...>，返回文档顺序的 mark 列表。
 * @param {HTMLElement} container
 * @param {string} needle
 * @param {string} className
 * @param {object} [attributes]
 * @returns {HTMLElement[]}
 */
export function wrapTextMatches(container, needle, className, attributes) {
  const { text, map } = buildTextIndex(container);
  const ranges = findRanges(text, needle, 80);
  const marks = [];
  for (let i = ranges.length - 1; i >= 0; i -= 1) {
    const created = applyRange(map, ranges[i], className, { ...(attributes || {}), 'data-qmr-hit': String(i) });
    if (created.length) marks.unshift(...created);
  }
  return marks;
}

/**
 * 给本章划线打标记（贪心去重：同一段文字只用一次，互不重叠）。
 * @param {HTMLElement} container
 * @param {object[]} highlights
 * @returns {HTMLElement[]}
 */
function wrapHighlights(container, highlights) {
  const { text, map } = buildTextIndex(container);
  const taken = [];
  const plan = [];
  for (const highlight of highlights) {
    const needle = String((highlight && highlight.text) || '').trim();
    if (!needle) continue;
    const candidates = findRanges(text, needle, 200);
    if (Number.isFinite(highlight.textOffset)) {
      candidates.sort((a, b) => Math.abs(a.start - highlight.textOffset) - Math.abs(b.start - highlight.textOffset));
    }
    let chosen = null;
    for (const candidate of candidates) {
      const overlaps = taken.some((item) => candidate.start < item.end && item.start < candidate.end);
      if (!overlaps) {
        chosen = candidate;
        break;
      }
    }
    if (!chosen) continue;
    taken.push(chosen);
    plan.push({ range: chosen, highlight });
  }
  plan.sort((a, b) => b.range.start - a.range.start);
  const marks = [];
  for (const item of plan) {
    const color = item.highlight.color || 'yellow';
    const created = applyRange(map, item.range, `qmr-hl qmr-hl-${color}`, { 'data-qmr-hl': String(item.highlight.id || '') });
    if (created.length) marks.push(...created);
  }
  return marks;
}

/** 本章划线 / 搜索命中的选中状态清理 */
function clearFocusMarks(container) {
  try {
    for (const node of container.querySelectorAll('.qmr-hl.is-focused')) node.classList.remove('is-focused');
    for (const node of container.querySelectorAll('.qm-hit.is-current')) node.classList.remove('is-current');
  } catch (_error) {
    /* 忽略 */
  }
}

/**
 * 阅读视图。
 * @param {object} props
 * @param {object} props.ui 控制器
 * @returns {React.ReactElement}
 */
export function ReaderView({ ui, chatApi, SessionProvider, renderSlot }) {
  const bookId = ui.useSel((state) => state.bookId);
  const chapterIndex = ui.useSel((state) => Number(state.chapterIndex) || 0);
  const chapterCount = ui.useSel((state) => Number(state.chapterCount) || 0);
  const panel = ui.useSel((state) => state.panel);
  const promptManagerOpen = ui.useSel((state) => !!state.promptManagerOpen);
  const selection = ui.useSel((state) => state.selection);
  const searchQuery = ui.useSel((state) => state.searchQuery);
  const searchIndex = ui.useSel((state) => Number(state.searchIndex));
  const searchResults = ui.useSel((state) => state.searchResults) || [];
  const restoreScroll = ui.useSel((state) => state.restoreScroll);
  const focusHighlightId = ui.useSel((state) => state.focusHighlightId);
  const focusToken = ui.useSel((state) => state.focusToken);
  const searchFocusToken = ui.useSel((state) => state.searchFocusToken);
  const imagesVersion = ui.useSel((state) => state.imagesVersion);
  const engineVersion = ui.useSel((state) => state.engineVersion);
  const chapterBusy = ui.useSel((state) => state.chapterBusy);
  const bookState = ui.useSel((state) => (state.states || {})[bookId] || null);
  const narrow = useMediaQuery('(max-width: 900px)');
  const workareaRef = React.useRef(null);
  const companionDragging = React.useRef(false);
  const [companionWidth, setCompanionWidth] = React.useState(() => {
    const saved = Number(localStorage.getItem('qmr.companionWidth'));
    return Number.isFinite(saved) && saved >= 25 && saved <= 75 ? saved : 44;
  });
  const companionWidthRef = React.useRef(companionWidth);
  const [chromeVisible, setChromeVisible] = React.useState(true);
  const chromeTimerRef = React.useRef(null);
  const showChrome = React.useCallback(() => {
    setChromeVisible(true);
    clearTimeout(chromeTimerRef.current);
    chromeTimerRef.current = setTimeout(() => setChromeVisible(false), 2800);
  }, []);
  React.useEffect(() => {
    showChrome();
    return () => clearTimeout(chromeTimerRef.current);
  }, [showChrome]);
  const topBarRef = React.useRef(null);
  const bottomBarRef = React.useRef(null);
  // 隐藏的工具条带 pointer-events:none，收不到自身事件；边缘召唤只能在 content 层按 clientY 命中顶/底条带。
  const onReaderPointerMove = React.useCallback((event) => {
    const content = event.currentTarget;
    const topBar = topBarRef.current;
    const bottomBar = bottomBarRef.current;
    if (!content || (!topBar && !bottomBar)) return;
    const rect = content.getBoundingClientRect();
    if ((topBar && event.clientY <= rect.top + topBar.offsetHeight)
      || (bottomBar && event.clientY >= rect.bottom - bottomBar.offsetHeight)) showChrome();
  }, [showChrome]);
  React.useEffect(() => { ui.store.set({ companionSelection: null }); }, [bookId, chapterIndex]);

  const book = ui.bookOf(bookId);
  const sectionUnit = book?.format === 'pdf' ? '页' : book?.format === 'txt' ? '部分' : '章';
  const engine = ui.engineOf(bookId);
  const storedSettings = ui.settingsOf(bookId);
  const isPdf = book?.format === 'pdf';
  const settings = isPdf ? { ...storedSettings, flow: 'scroll' } : storedSettings;
  const [pdfWidth, setPdfWidth] = React.useState(0);
  const pdfWidthRef = React.useRef(0);
  const themeVars = readerThemeVars(settings.theme);
  const labels = React.useMemo(() => chapterLabelMap(engine), [engine, engineVersion]);
  const tocFragments = React.useMemo(() => {
    const byChapter = new Map();
    for (const item of flattenToc(engine?.book?.toc, engine)) {
      if (item.chapterIndex < 0 || !item.fragment) continue;
      if (!byChapter.has(item.chapterIndex)) byChapter.set(item.chapterIndex, []);
      byChapter.get(item.chapterIndex).push(item.fragment);
    }
    return byChapter;
  }, [engine, engineVersion]);

  const [rendered, setRendered] = React.useState({ html: '', key: '' });
  const html = rendered.html;
  const setHtml = (html) => setRendered({ html, key: `${bookId}:${chapterIndex}` });
  const [renderError, setRenderError] = React.useState(null);
  const [page, setPageState] = React.useState(0);
  const [pageCount, setPageCount] = React.useState(1);

  const viewportRef = React.useRef(null);
  const flowRef = React.useRef(null);
  const imageSizeOverridesRef = React.useRef(new WeakMap());
  const measureRef = React.useRef({ pages: 1, perPage: 1, columnWidth: 320, gap: COLUMN_GAP });
  const lastHtmlRef = React.useRef(null);
  const decoratedRef = React.useRef(null);
  const pendingLandLastRef = React.useRef(false);
  const [navigationVersion, setNavigationVersion] = React.useState(0);
  const chapterIntentRef = React.useRef(null);
  const lastFocusRef = React.useRef('');
  const lastSearchFocusRef = React.useRef(null);
  const scrollTimerRef = React.useRef(null);
  const positionReadyRef = React.useRef(false);
  const positionIdentityRef = React.useRef('');
  const restoreEpochRef = React.useRef(0);
  const restoredBookRef = React.useRef(null);
  const restoredIdentityRef = React.useRef('');
  const restoreAbortRef = React.useRef(null);
  const pendingRestoreRef = React.useRef(null);
  const pdfAnchorRef = React.useRef(null);
  const pdfRenderedRef = React.useRef(null);
  const textAnchorRef = React.useRef(null);
  /*
   * 重排修正把视线落到新页码后，会触发一次「页码变化」采样；
   * 那次采样会把锚点从「视线字符」改成「新页首字符」（更靠前的文字），
   * 反复开合面板就会一页页往回漂。这里记下要跳过的那次采样。
   */
  const skipCaptureRef = React.useRef(null);
  const wheelIntentRef = React.useRef(createWheelIntent());
  const zoomIntentRef = React.useRef(createZoomIntent());

  const highlights = React.useMemo(
    () => ((bookState && bookState.highlights) || []).filter(Boolean),
    [bookState],
  );
  const highlightSignature = highlights.map((item) => `${item.id}:${item.color}`).join('|');
  /** 用 ref 保存最新集合：DOM 重建只依赖签名，避免位置上报等状态写入重建正文 */
  const highlightsRef = React.useRef(highlights);
  highlightsRef.current = highlights;
  const searchResultsRef = React.useRef(searchResults);
  searchResultsRef.current = searchResults;

  /** 当前渲染用的实时快照（供 pager / 事件回调读取最新值） */
  const liveRef = React.useRef({});
  liveRef.current = {
    page,
    pageCount,
    chapterIndex,
    chapterCount,
    engine,
    settings,
    bookId,
    book,
    highlights,
    searchQuery,
    searchIndex,
    searchResults,
    focusHighlightId,
    restoreScroll,
    tocFragments,
  };

  const reportTocAnchor = React.useCallback(() => {
    const live = liveRef.current;
    if (live.bookId == null || !positionReadyRef.current ||
        positionIdentityRef.current !== `${live.bookId}:${live.chapterIndex}`) return;
    const fragment = detectSectionAnchor({
      flow: flowRef.current,
      viewport: viewportRef.current,
      fragments: live.tocFragments?.get(live.chapterIndex),
      mode: live.settings?.flow,
    });
    const previous = ui.store.get().tocAnchor;
    if (previous?.bookId === live.bookId && previous.chapterIndex === live.chapterIndex && previous.fragment === fragment) return;
    ui.store.set({ tocAnchor: { bookId: live.bookId, chapterIndex: live.chapterIndex, fragment } });
  }, [ui]);

  React.useLayoutEffect(() => {
    if (!isPdf || !viewportRef.current) return undefined;
    const viewport = viewportRef.current;
    const update = () => {
      if (pdfWidthRef.current === viewport.clientWidth) return;
      pdfWidthRef.current = viewport.clientWidth;
      const sheet = viewport.querySelector('.qmr-pdf-sheet');
      if (sheet && !pdfAnchorRef.current) {
        const x = viewport.clientWidth / 2, y = viewport.clientHeight / 2;
        const box = viewport.getBoundingClientRect(), paper = sheet.getBoundingClientRect();
        pdfAnchorRef.current = { x, y, px: (box.left + x - paper.left) / sheet.clientWidth, py: (box.top + y - paper.top) / sheet.clientWidth };
      }
      setPdfWidth(viewport.clientWidth);
    };
    update();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    observer?.observe(viewport);
    window.addEventListener('resize', update);
    return () => { observer?.disconnect(); window.removeEventListener('resize', update); };
  }, [isPdf, bookId]);

  /** Capture visible text before changing typography, without retaining a whole text index. */
  const captureTextAnchor = React.useCallback((reason = 'page') => {
    const viewport = viewportRef.current;
    const flow = flowRef.current;
    if (!viewport || !flow || isPdf) return;
    const box = viewport.getBoundingClientRect();
    const meta = measureRef.current;
    const stride = Math.max(1, (meta.perPage || 1) * ((meta.columnWidth || 320) + (meta.gap || COLUMN_GAP)));
    const flowBox = flow.getBoundingClientRect();
    /*
     * 分页模式里 flow 被 translateX 平移：它的 left 指向整章左缘，加上平移量才是当前页左缘。
     * 平移量读 inline transform，它一定对应「当前页」，不依赖尚未提交的 page 状态。
     */
    const shifted = Math.abs(parseFloat(/translateX\((-?[\d.]+)px\)/.exec(flow.style.transform || '')?.[1] ?? '0')) || 0;
    const visualPage = settings.flow === 'scroll' ? 0 : Math.round(shifted / stride);
    const contentLeft = flowBox.left + shifted;
    const content = {
      left: Math.max(box.left, contentLeft),
      top: Math.max(box.top, flowBox.top),
      right: box.right,
      bottom: box.bottom,
    };
    /** 字符落在当前页里才算有效锚点；+1 是列宽的亚像素误差容差。 */
    const pageOf = (left) => visualPage + Math.floor((left - contentLeft + 1) / stride);
    const commit = (node, offset, rect) => {
      if (settings.flow !== 'scroll' && pageOf(rect.left) !== visualPage) return false;
      const textOffset = textOffsetOf(flow, node, offset);
      textAnchorRef.current = {
        node, offset, textOffset, y: rect.top - box.top, scrollTop: viewport.scrollTop,
        chapterIndex, bookId, page: liveRef.current.page,
      };
      return true;
    };
    const caret = document.caretPositionFromPoint?.(content.left + 4, content.top + 8);
    const fallback = !caret && document.caretRangeFromPoint?.(content.left + 4, content.top + 8);
    const caretNode = caret?.offsetNode || fallback?.startContainer;
    const caretOffset = caret?.offset ?? fallback?.startOffset;
    if (caretNode?.nodeType === Node.TEXT_NODE && flow.contains(caretNode) && caretOffset < caretNode.length) {
      const range = document.createRange();
      range.setStart(caretNode, caretOffset); range.setEnd(caretNode, caretOffset + 1);
      const rect = range.getBoundingClientRect();
      if (rect.bottom > content.top && rect.top < content.bottom && rect.left < content.right && rect.right > content.left
        && commit(caretNode, caretOffset, rect)) return;
    }
    const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.bottom > content.top && rect.top < content.bottom && rect.right > content.left && rect.left < content.right) {
          let offset = 0;
          // A small range identifies the visible character, not the paragraph start.
          for (; offset < node.length; offset += 1) {
            range.setStart(node, offset); range.setEnd(node, offset + 1);
            const part = range.getBoundingClientRect();
            if (part.bottom > content.top && part.top < content.bottom && part.right > content.left && part.left < content.right
              && commit(node, offset, part)) return;
          }
        }
      }
    }
  }, [isPdf, bookId, chapterIndex, settings.flow]);

  const adjustZoom = React.useCallback((direction, point = null) => {
    const live = liveRef.current;
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (live.book?.format === 'pdf') {
      const rect = viewport.getBoundingClientRect();
      const x = point ? point.x - rect.left : viewport.clientWidth / 2;
      const y = point ? point.y - rect.top : viewport.clientHeight / 2;
      const sheet = viewport.querySelector('.qmr-pdf-sheet');
      const oldWidth = sheet?.clientWidth || viewport.clientWidth;
      const sheetRect = sheet?.getBoundingClientRect();
      pdfAnchorRef.current = { x, y, px: (point ? point.x : rect.left + x) - (sheetRect?.left ?? rect.left), py: (point ? point.y : rect.top + y) - (sheetRect?.top ?? rect.top) };
      pdfAnchorRef.current.px /= oldWidth;
      pdfAnchorRef.current.py /= oldWidth;
      const next = zoomValue('pdf', live.settings.pdfZoom, direction);
      live.settings.pdfZoom = next;
      ui.updateSettings(live.bookId, { pdfZoom: next });
    } else {
      captureTextAnchor();
      const next = zoomValue(live.book?.format, live.settings.fontSize, direction);
      live.settings.fontSize = next;
      ui.updateSettings(live.bookId, { fontSize: next });
    }
  }, [ui, captureTextAnchor]);

  React.useEffect(() => {
    const beforeSettings = () => {
      if (!isPdf) { captureTextAnchor(); return; }
      const viewport = viewportRef.current;
      const sheet = viewport?.querySelector('.qmr-pdf-sheet');
      if (!sheet) return;
      const x = viewport.clientWidth / 2, y = viewport.clientHeight / 2;
      const box = viewport.getBoundingClientRect(), paper = sheet.getBoundingClientRect();
      pdfAnchorRef.current = { x, y, px: (box.left + x - paper.left) / sheet.clientWidth, py: (box.top + y - paper.top) / sheet.clientWidth };
    };
    ui.beforeSettings = beforeSettings;
    return () => { if (ui.beforeSettings === beforeSettings) delete ui.beforeSettings; };
  }, [ui, isPdf, captureTextAnchor]);

  // ------------------------------------------------------------- 状态加载

  React.useEffect(() => {
    positionReadyRef.current = false;
    restoreAbortRef.current?.abort();
    ++restoreEpochRef.current;
    if (bookId != null) ui.loadState(bookId);
  }, [bookId, ui]);

  // ------------------------------------------------------------- 章节 HTML

  React.useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    if (!engine || bookId == null || (isPdf && !pdfWidth)) {
      setHtml('');
      return undefined;
    }
    ui.store.set({ chapterBusy: true });
    let timer;
    const delayed = new Promise((resolve) => { timer = setTimeout(resolve, isPdf ? 120 : 0); });
    delayed
      .then(async () => {
        if (cancelled) return '';
        if (!isPdf) await prepareImageResources(engine);
        if (cancelled) return '';
        return isPdf
          ? engine.renderPage(chapterIndex, { width: pdfWidth * settings.pdfZoom, pixelRatio: globalThis.devicePixelRatio || 1, signal: abort.signal })
          : engine.render(chapterIndex, ui.resourceResolver(bookId));
      })
      .then((out) => {
        if (cancelled) return;
        setHtml(typeof out === 'string' ? out : '');
        setRenderError(null);
      })
      .catch((error) => {
        if (cancelled || error.name === 'AbortError') return;
        setHtml('');
        setRenderError(ui.reportError(error, true));
      })
      .then(() => {
        if (!cancelled) ui.store.set({ chapterBusy: false });
      }, () => {});
    return () => {
      cancelled = true;
      clearTimeout(timer);
      abort.abort();
    };
  }, [engine, bookId, chapterIndex, engineVersion, imagesVersion, ui, isPdf, pdfWidth, settings.pdfZoom]);

  // ------------------------------------------------------------- 设置页码

  const setPage = React.useCallback((next) => {
    setPageState((previous) => {
      const max = Math.max(0, (measureRef.current.pages || 1) - 1);
      const raw = typeof next === 'function' ? next(previous) : next;
      const value = Math.min(Math.max(0, Number(raw) || 0), max);
      return value;
    });
  }, []);

  /** 测量并布局分页 */
  const measure = React.useCallback(() => {
    const viewport = viewportRef.current;
    const flow = flowRef.current;
    if (!viewport || !flow) return measureRef.current;
    try {
      const computed = window.getComputedStyle ? window.getComputedStyle(viewport) : null;
      const padLeft = computed ? parseFloat(computed.paddingLeft) || 0 : 0;
      const padRight = computed ? parseFloat(computed.paddingRight) || 0 : 0;
      const width = Math.max(1, viewport.clientWidth - padLeft - padRight);
      const paginated = settings.flow !== 'scroll';
      const perPage = paginated && settings.spread && width >= 900 ? 2 : 1;
      const gap = COLUMN_GAP;
      const columnWidth = (width - (perPage - 1) * gap) / perPage;
      flow.style.width = `${isPdf ? Math.max(width, width * settings.pdfZoom) : width}px`;
      const sheet = isPdf && flow.querySelector('.qmr-pdf-sheet');
      if (sheet) sheet.style.width = `${width * settings.pdfZoom}px`;
      flow.style.height = paginated ? `${Math.max(1, viewport.clientHeight)}px` : 'auto';
      if (paginated && book?.format === 'epub') {
        flow.style.setProperty('--qmr-image-page-height', `${Math.max(1, viewport.clientHeight)}px`);
        flow.style.setProperty('--qmr-image-column-width', `${columnWidth}px`);
      } else {
        flow.style.removeProperty('--qmr-image-page-height');
        flow.style.removeProperty('--qmr-image-column-width');
      }
      if (paginated) {
        flow.style.columnWidth = `${columnWidth}px`;
        flow.style.columnCount = String(perPage);
        flow.style.columnGap = `${gap}px`;
        flow.style.columnFill = 'auto';
      } else {
        flow.style.columnCount = 'auto';
        flow.style.columnWidth = 'auto';
        flow.style.transform = 'none';
      }
      fitPageImages(flow, paginated && book?.format === 'epub', imageSizeOverridesRef.current);
      let pages = 1;
      if (paginated) {
        const total = flow.scrollWidth || width;
        const columns = Math.max(1, Math.round((total + gap) / (columnWidth + gap)));
        pages = Math.max(1, Math.ceil(columns / perPage));
      }
      measureRef.current = { pages, perPage, columnWidth, gap };
      // Resize can leave the page count unchanged; always realign the current page.
      const currentPage = Math.min(liveRef.current.page || 0, pages - 1);
      flow.style.transition = 'none';
      flow.style.transform = paginated ? `translateX(${-currentPage * perPage * (columnWidth + gap)}px)` : 'none';
      if (paginated) viewport.scrollLeft = 0;
      setPageCount(pages);
      setPage((value) => value);
      return measureRef.current;
    } catch (_error) {
      return measureRef.current;
    }
  }, [settings.flow, settings.spread, settings.pdfZoom, isPdf, book?.format, setPage]);

  /** 分页定位必须翻页，不能让浏览器横向滚动裁切容器。 */
  const revealNode = React.useCallback((node) => {
    if (!node) return;
    ++restoreEpochRef.current;
    restoreAbortRef.current?.abort();
    pendingRestoreRef.current = null;
    chapterIntentRef.current = null;
    positionReadyRef.current = true;
    if (settings.flow === 'scroll') {
      node.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      return;
    }
    const flow = flowRef.current;
    const rect = node.getClientRects()[0];
    if (!flow || !rect) return;
    const meta = measureRef.current;
    const x = Math.max(0, rect.left - flow.getBoundingClientRect().left);
    const column = Math.floor((x + 1) / (meta.columnWidth + meta.gap));
    setPage(Math.floor(column / meta.perPage));
  }, [settings.flow, setPage]);

  const resetChapterPosition = React.useCallback((index, options = {}) => {
    chapterIntentRef.current = { key: `${liveRef.current.bookId}:${index}`, landLast: !!options.landLast };
    positionReadyRef.current = false;
    restoreAbortRef.current?.abort();
    ++restoreEpochRef.current;
    pendingRestoreRef.current = null;
    setPageState(0);
    liveRef.current.page = 0;
    setNavigationVersion((value) => value + 1);
  }, []);

  React.useLayoutEffect(() => {
    const identity = `${bookId}:${chapterIndex}`;
    if (positionIdentityRef.current === identity) return;
    positionReadyRef.current = false;
    restoreAbortRef.current?.abort();
    ++restoreEpochRef.current;
    pendingRestoreRef.current = null;
    positionIdentityRef.current = identity;
    setPageState(0);
    liveRef.current.page = 0;
    pdfAnchorRef.current = null;
    textAnchorRef.current = null;
    const viewport = viewportRef.current;
    if (viewport) { viewport.scrollTop = 0; viewport.scrollLeft = 0; }
    if (flowRef.current) { flowRef.current.style.transform = 'none'; flowRef.current.innerHTML = ''; }
  }, [bookId, chapterIndex]);

  // ------------------------------------------------------------- 应用 DOM（划线/搜索）

  /**
   * 重效果：只在「章节 HTML / 划线集合 / 搜索词」真正变化时重建正文 DOM。
   * 位置上报等 BookState 写入不会触发这里，避免每几秒重建 DOM（会打断用户选中与滚动）。
   */
  React.useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow || !html || rendered.key !== `${bookId}:${chapterIndex}`) return;
    const isNewHtml = lastHtmlRef.current !== rendered;
    lastHtmlRef.current = rendered;
    const decoration = `${highlightSignature}:${searchQuery}`;
    const rebuild = isNewHtml || decoratedRef.current !== decoration;
    decoratedRef.current = decoration;
    if (rebuild) {
      try {
        flow.innerHTML = html || '';
      } catch (error) {
        ui.reportError(error, true);
        return;
      }
      try {
        const chapterHref = chapterHrefOf(engine, chapterIndex);
        const forChapter = (highlightsRef.current || []).filter((item) => {
          if (!item) return false;
          if (!item.chapterHref) return true;
          if (item.chapterHref === chapterHref) return true;
          return chapterIndexForHref(engine, item.chapterHref) === chapterIndex;
        });
        if (forChapter.length) wrapHighlights(flow, forChapter);
        if (searchQuery && String(searchQuery).trim()) wrapTextMatches(flow, searchQuery, 'qm-hit', {});
      } catch (error) {
        ui.reportError(error, true);
      }
    }
    const meta = measure();

    const samePdfPage = isPdf && pdfRenderedRef.current === `${bookId}:${chapterIndex}`;
    if (isPdf && html && isNewHtml) pdfRenderedRef.current = rendered.key;
    if (isNewHtml && samePdfPage && pdfAnchorRef.current) {
      const anchor = pdfAnchorRef.current;
      const viewport = viewportRef.current;
      const width = viewport.clientWidth * settings.pdfZoom;
      viewport.scrollLeft = anchor.px * width + Math.max(0, (viewport.clientWidth - width) / 2) - anchor.x;
      viewport.scrollTop = anchor.py * width - anchor.y;
      pdfAnchorRef.current = null;
    }
    const identityChanged = restoredIdentityRef.current !== `${bookId}:${chapterIndex}`;
    const chapterIntent = chapterIntentRef.current?.key === `${bookId}:${chapterIndex}` ? chapterIntentRef.current : null;
    if ((isNewHtml && !samePdfPage && identityChanged) || (rebuild && !positionReadyRef.current) || chapterIntent) {
      positionReadyRef.current = false;
      positionIdentityRef.current = `${bookId}:${chapterIndex}`;
      pdfAnchorRef.current = null;
      if (viewportRef.current) viewportRef.current.scrollLeft = 0;
      const previousRestore = !chapterIntent && !identityChanged && pendingRestoreRef.current;
      const landLast = chapterIntent ? chapterIntent.landLast : previousRestore ? previousRestore.landLast : pendingLandLastRef.current;
      pendingLandLastRef.current = false;
      chapterIntentRef.current = null;
      const initial = chapterIntent ? false : previousRestore ? previousRestore.initial : restoredBookRef.current !== bookId;
      const navigationFraction = chapterIntent ? (landLast ? 1 : 0) : previousRestore?.navigationFraction;
      restoredBookRef.current = bookId;
      restoredIdentityRef.current = `${bookId}:${chapterIndex}`;
      pendingRestoreRef.current = { initial, landLast, navigationFraction };
      restoreAbortRef.current?.abort();
      const restoreAbort = new AbortController();
      restoreAbortRef.current = restoreAbort;
      const epoch = ++restoreEpochRef.current;
      const identity = positionIdentityRef.current;
      (async () => {
        const saved = await ui.loadState(bookId);
        const locator = saved?.locator || ui.store.get().states?.[bookId]?.locator;
        const initialFraction = locator?.chapterIndex === chapterIndex ? locator.scroll : restoreScroll;
        const fraction = Math.min(1, Math.max(0, Number(navigationFraction ?? (initial ? initialFraction : restoreScroll)) || 0));
        const images = Array.from(flow.querySelectorAll('img'));
        await Promise.all(images.map((image) => image.complete ? Promise.resolve() : new Promise((resolve) => {
          const done = () => { image.removeEventListener('load', done); image.removeEventListener('error', done); restoreAbort.signal.removeEventListener('abort', done); resolve(); };
          image.addEventListener('load', done); image.addEventListener('error', done);
          restoreAbort.signal.addEventListener('abort', done, { once: true });
          if (image.complete || restoreAbort.signal.aborted) done();
        })));
        if (restoreAbort.signal.aborted) return;
        if (typeof document !== 'undefined' && document.fonts?.ready) await document.fonts.ready;
        if (restoreEpochRef.current !== epoch || liveRef.current.bookId !== bookId || liveRef.current.chapterIndex !== chapterIndex) return;
        requestAnimationFrame(() => {
          if (restoreEpochRef.current !== epoch || positionIdentityRef.current !== identity) return;
          const measured = measure();
          if (settings.flow === 'scroll') {
            const viewport = viewportRef.current;
            if (viewport) viewport.scrollTop = (landLast ? 1 : fraction) * Math.max(0, viewport.scrollHeight - viewport.clientHeight);
          }
          setPage(landLast ? Math.max(0, measured.pages - 1) : Math.round(fraction * Math.max(0, measured.pages - 1)));
          pendingRestoreRef.current = null;
          // 落点已就位：切章早期捕获的锚点（章首第一行）必须作废，否则后续 resize 会把视口拉回章首。
          textAnchorRef.current = null;
          positionReadyRef.current = true;
          requestAnimationFrame(() => {
            if (restoreEpochRef.current === epoch && positionIdentityRef.current === identity) reportTocAnchor();
          });
        });
      })().catch((error) => { if (restoreEpochRef.current === epoch) ui.reportError(error, true); });
    }

  }, [
    html,
    rendered,
    navigationVersion,
    highlightSignature,
    searchQuery,
    chapterIndex,
    restoreScroll,
    settings.flow,
    settings.spread,
    engine,
    measure,
    setPage,
    reportTocAnchor,
    ui,
  ]);

  /**
   * 轻效果：只切换「当前搜索命中 / 当前划线」的 class 与滚动位置，不重建 DOM。
   */
  React.useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    try {
      clearFocusMarks(flow);

      // 当前搜索命中（同一命中可能拆成多个行内 mark，用 data-qmr-hit 归组）
      let current = null;
      if (searchQuery && String(searchQuery).trim()) {
        const groups = new Map();
        for (const mark of flow.querySelectorAll('.qm-hit')) {
          const groupKey = mark.getAttribute('data-qmr-hit') ?? '';
          if (!groups.has(groupKey)) groups.set(groupKey, []);
          groups.get(groupKey).push(mark);
        }
        const ordinal = (searchResultsRef.current || [])
          .slice(0, Math.max(0, searchIndex))
          .filter((hit) => hit && Number(hit.chapterIndex) === chapterIndex).length;
        const group = [...groups.values()][ordinal] || null;
        if (group) {
          for (const mark of group) mark.classList.add('is-current');
          current = group[0];
        }
      }

      // 划线定位（找不到精确 mark 时回退到与之重叠的 mark，避免「点了没反应」）
      if (focusHighlightId && html && !chapterBusy) {
        const focusKey = `${focusToken}:${focusHighlightId}`;
        const key = String(focusHighlightId).replace(/"/g, '');
        let targets = [...flow.querySelectorAll(`[data-qmr-hl="${key}"]`)];
        if (!targets.length) {
          const wanted = (highlightsRef.current || []).find((item) => item && String(item.id) === key);
          const needle = String((wanted && wanted.text) || '').replace(/\s+/g, '').slice(0, 6);
          if (needle) {
            for (const mark of flow.querySelectorAll('.qmr-hl')) {
              const markText = String(mark.textContent || '').replace(/\s+/g, '');
              if (markText && (markText.includes(needle) || needle.includes(markText.slice(0, 4)))) {
                const id = mark.getAttribute('data-qmr-hl');
                targets = id ? [...flow.querySelectorAll(`[data-qmr-hl="${String(id).replace(/"/g, '')}"]`)] : [mark];
                break;
              }
            }
          }
        }
        if (targets.length) {
          for (const target of targets) target.classList.add('is-focused');
          if (lastFocusRef.current !== focusKey) {
            lastFocusRef.current = focusKey;
            revealNode(targets[0]);
          }
        } else if (lastFocusRef.current !== focusKey) {
          requestAnimationFrame(() => {
            const settled = [...flow.querySelectorAll(`[data-qmr-hl="${key}"]`)];
            if (settled.length) {
              for (const node of settled) node.classList.add('is-focused');
              revealNode(settled[0]);
            } else if (lastFocusRef.current !== focusKey) {
              ui.toast('这条划线在当前页面找不到对应文字', 'warn');
            }
            lastFocusRef.current = focusKey;
          });
        }
      }

      // 搜索命中定位
      const searchKey = `${searchFocusToken}:${searchIndex}:${chapterIndex}:${searchQuery}`;
      if (current && lastSearchFocusRef.current !== searchKey) {
        lastSearchFocusRef.current = searchKey;
        revealNode(current);
      }
    } catch (_error) {
      /* 忽略 */
    }
  }, [
    html,
    highlightSignature,
    searchQuery,
    searchIndex,
    searchFocusToken,
    chapterIndex,
    focusToken,
    focusHighlightId,
    chapterBusy,
    revealNode,
  ]);

  // 平移当前页
  React.useEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    if (settings.flow === 'scroll') {
      flow.style.transform = 'none';
      return;
    }
    const meta = measureRef.current;
    const offset = page * (meta.perPage || 1) * ((meta.columnWidth || 320) + (meta.gap || COLUMN_GAP));
    flow.style.transform = `translateX(${-offset}px)`;
    flow.style.transition = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'none' : 'transform .18s ease';
  }, [page, settings.flow, pageCount, settings.spread, settings.fontSize, settings.margin]);

  // 尺寸变化重新测量
  React.useEffect(() => {
    const measureNow = () => {
      try {
        const pageBefore = liveRef.current.page ?? 0;
        measure();
        const meta = measureRef.current;
        const anchor = textAnchorRef.current;
        /*
         * 锚点只在「用户没离开捕获时的位置」才代表当前视线：
         * 切章瞬间会在滚动位置仍为 0 时捕获到本章第一行，异步恢复到章尾后若再按锚点回填，
         * 视口会被拉回章首。位置偏移超过一屏即视为过期，直接丢弃。
         * 分页模式的位置由页码和 translateX 决定，滚动位置恒为 0，过期判断不适用；
         * 改为「落点恢复完成前一律不回填」，否则切章早期捕获的章首锚点会把视口拉回开头。
         */
        const anchorViewport = viewportRef.current;
        const anchorMoved = !!(anchor && anchorViewport && Number.isFinite(anchor.scrollTop)
          && settings.flow === 'scroll'
          && Math.abs(anchorViewport.scrollTop - anchor.scrollTop) > Math.max(1, anchorViewport.clientHeight));
        /*
         * 锚点还必须是「当前这一页」采样到的：分页模式里页码变了但锚点没跟着变，
         * 说明它是翻页前的位置，按它回填会整页倒退。
         */
        const anchorUsable = !!anchor
          && pendingRestoreRef.current === null
          && anchor.bookId === bookId
          && anchor.chapterIndex === chapterIndex
          && (settings.flow === 'scroll' || anchor.page === pageBefore);
        let landedPage = null;
        if (anchorMoved) {
          textAnchorRef.current = null;
        } else if (anchorUsable) {
          const flow = flowRef.current;
          /*
           * 重新排版会重建正文节点，锚点里的节点引用可能已经脱离文档；
           * 按字符序号重新定位同一段文字，位置才对得上。
           */
          const caret = flow && Number.isFinite(anchor.textOffset) ? caretAtTextOffset(flow, anchor.textOffset) : null;
          const node = caret?.node ?? (anchor.node?.isConnected ? anchor.node : null);
          const offset = caret?.offset ?? anchor.offset;
          const range = node ? document.createRange() : null;
          if (range) {
            range.setStart(node, offset);
            range.setEnd(node, Math.min(node.length, offset + 1));
          }
          const rect = range?.getClientRects()[0] ?? null;
          if (rect && settings.flow === 'paginated') {
            const x = rect.left - flow.getBoundingClientRect().left;
            const colStride = (meta.perPage || 1) * ((meta.columnWidth || 320) + (meta.gap || COLUMN_GAP));
            // +1px 与 revealNode 一致：吸收列宽取整带来的亚像素误差，避免边界字符掉到上一页。
            landedPage = Math.min(
              Math.floor((Math.max(0, x) + 1) / colStride),
              Math.max(0, meta.pages - 1),
            );
            // 先无过渡地落到新页码，避免重排后先闪一帧旧位置再动画滑走。
            flow.style.transition = 'none';
            flow.style.transform = `translateX(${-landedPage * meta.perPage * (meta.columnWidth + meta.gap)}px)`;
            setPage(landedPage);
            // 同一轮重排里可能还有别的 measure()，它们读的是 liveRef，必须马上跟上新页码。
            liveRef.current = { ...liveRef.current, page: landedPage };
            // 这次页码变化是修正带来的，别让它把锚点重新采样成新页首。
            skipCaptureRef.current = { page: landedPage };
          } else if (rect) {
            const viewportNow = viewportRef.current;
            viewportNow.scrollTop += rect.top - viewportNow.getBoundingClientRect().top - anchor.y;
            /*
             * 滚动模式修正后同样续用该锚点：下一次重排（比如关闭面板）
             * 不能依赖 scroll 事件是否触发，否则修正量为 0 或事件错过时
             * 锚点丢失，位置随宽度变化漂移。
             */
            textAnchorRef.current = {
              ...anchor,
              node,
              offset,
              y: anchor.y,
              scrollTop: viewportNow.scrollTop,
            };
          }
          if (landedPage !== null) {
            /*
             * 修正后的位置就是新的视线起点：续用同一个字符序号，
             * 下一次重排（比如关闭面板）不必等重新捕获。
             */
            const viewportNow = viewportRef.current;
            textAnchorRef.current = {
              ...anchor,
              node,
              offset,
              // 同一个字符现在显示在新页码上：页码跟上，字符序号保持不变。
              page: landedPage,
              y: viewportNow ? rect.top - viewportNow.getBoundingClientRect().top : 0,
              scrollTop: viewportNow ? viewportNow.scrollTop : 0,
            };
          } else if (!rect) {
            textAnchorRef.current = null;
          }
        }
        // The next setting action captures a fresh anchor before mutation.
      } catch (_error) {
        /* 忽略 */
      }
    };
    measureNow();
    let observer = null;
    try {
      if (typeof ResizeObserver === 'function' && viewportRef.current) {
        observer = new ResizeObserver(measureNow);
        observer.observe(viewportRef.current);
      }
    } catch (_error) {
      observer = null;
    }
    window.addEventListener('resize', measureNow);
    const measuredFlow = flowRef.current;
    measuredFlow?.addEventListener('load', measureNow, true);
    return () => {
      window.removeEventListener('resize', measureNow);
      measuredFlow?.removeEventListener('load', measureNow, true);
      if (observer) {
        try {
          observer.disconnect();
        } catch (_error) {
          /* 忽略 */
        }
      }
    };
  }, [measure, html, settings.fontSize, settings.fontFamily, settings.lineHeight, settings.justify, captureTextAnchor, bookId, chapterIndex, setPage]);

  React.useEffect(() => {
    if (isPdf) return undefined;
    const viewport = viewportRef.current;
    let frame = null;
    let timer = null;
    /** 重排修正引发的那次页码变化不采样，锚点保持在原来的字符上。 */
    const runCapture = () => {
      const skip = skipCaptureRef.current;
      if (skip !== null) {
        skipCaptureRef.current = null;
        if (liveRef.current.page === skip.page) return;
      }
      captureTextAnchor();
    };
    const capture = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      if (timer !== null) clearTimeout(timer);
      if (settings.flow === 'scroll') {
        frame = requestAnimationFrame(runCapture);
        return;
      }
      /*
       * 翻页 transform 带 .18s 过渡动画：动画期间视口仍显示上一页，
       * 立即采样会把上一页首行错记为视线锚点，面板开合触发重排时
       * 整页回跳。等过渡结束再采样，锚点才代表当前页。
       */
      timer = setTimeout(runCapture, 220);
    };
    capture();
    const onScroll = () => capture();
    viewport?.addEventListener('scroll', onScroll);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      if (timer !== null) clearTimeout(timer);
      viewport?.removeEventListener('scroll', onScroll);
    };
  }, [isPdf, page, settings.flow, captureTextAnchor]);

  // ------------------------------------------------------------- 位置上报

  React.useLayoutEffect(() => {
    if (panel !== 'toc') return undefined;
    reportTocAnchor();
    const frame = requestAnimationFrame(reportTocAnchor);
    return () => cancelAnimationFrame(frame);
  }, [panel, bookId, chapterIndex, page, html, chapterBusy, reportTocAnchor]);

  const reportPosition = React.useCallback(() => {
    const live = liveRef.current;
    if (live.bookId == null || !positionReadyRef.current ||
        positionIdentityRef.current !== `${live.bookId}:${live.chapterIndex}`) return;
    let scroll = 0;
    if (live.settings && live.settings.flow === 'scroll') {
      const viewport = viewportRef.current;
      if (viewport && viewport.scrollHeight > viewport.clientHeight) {
        scroll = viewport.scrollTop / (viewport.scrollHeight - viewport.clientHeight);
      }
    } else {
      const pages = (measureRef.current && measureRef.current.pages) || 1;
      scroll = pages > 1 ? live.page / (pages - 1) : 0;
    }
    let quote = '';
    try {
      const flow = flowRef.current;
      if (flow) quote = String(flow.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    } catch (_error) {
      quote = '';
    }
    ui.reportPosition(live.bookId, {
      chapterIndex: live.chapterIndex,
      chapterHref: chapterHrefOf(live.engine, live.chapterIndex),
      scroll: Math.min(1, Math.max(0, scroll)),
      textQuote: quote,
    });
    reportTocAnchor();
  }, [ui, reportTocAnchor]);

  React.useEffect(() => {
    ui.store.set({ page, pageCount });
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      scrollTimerRef.current = null;
      reportPosition();
    }, 350);
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [page, pageCount, chapterIndex, ui, reportPosition]);

  // Capture real scroll events, including a final sample before DOM refs are detached.
  React.useLayoutEffect(() => {
    const viewport = viewportRef.current;
    let frame;
    const capture = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(reportPosition);
    };
    const interrupt = (event) => {
      if (event.type === 'keydown') return;
      if (event.type === 'wheel' && event.ctrlKey) return;
      if (chapterIntentRef.current || (pendingRestoreRef.current && !pendingRestoreRef.current.initial)) return;
      if (!positionReadyRef.current && positionIdentityRef.current === `${liveRef.current.bookId}:${liveRef.current.chapterIndex}`) {
        ++restoreEpochRef.current;
        restoreAbortRef.current?.abort();
        positionReadyRef.current = true;
      }
    };
    const hide = () => {
      if (document.visibilityState === 'hidden') { reportPosition(); void ui.flushPendingSaves?.(); }
    };
    viewport?.addEventListener('scroll', capture);
    viewport?.addEventListener('wheel', interrupt, { passive: true });
    viewport?.addEventListener('pointerdown', interrupt);
    viewport?.addEventListener('keydown', interrupt);
    document.addEventListener?.('visibilitychange', hide);
    return () => {
      cancelAnimationFrame(frame);
      reportPosition();
      void ui.flushPendingSaves?.();
      positionReadyRef.current = false;
      ++restoreEpochRef.current;
      restoreAbortRef.current?.abort();
      viewport?.removeEventListener('scroll', capture);
      viewport?.removeEventListener('wheel', interrupt);
      viewport?.removeEventListener('pointerdown', interrupt);
      viewport?.removeEventListener('keydown', interrupt);
      document.removeEventListener?.('visibilitychange', hide);
    };
  }, [ui, reportPosition]);

  // ------------------------------------------------------------- pager 注册

  React.useEffect(() => {
    const isScroll = () => {
      const live = liveRef.current;
      return !!(live.settings && live.settings.flow === 'scroll');
    };
    const ready = () => positionReadyRef.current && positionIdentityRef.current === `${liveRef.current.bookId}:${liveRef.current.chapterIndex}`;
    const next = () => {
      if (!ready()) return;
      const live = liveRef.current;
      if (isScroll()) {
        const viewport = viewportRef.current;
        if (viewport) {
          const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
          if (remaining > 8) {
            viewport.scrollTop = Math.min(viewport.scrollTop + viewport.clientHeight * 0.9, viewport.scrollHeight);
            return;
          }
        }
        if (live.chapterIndex + 1 < live.chapterCount) ui.goChapter(live.chapterIndex + 1);
        else ui.toast('已经是最后一页');
        return;
      }
      const pages = (measureRef.current && measureRef.current.pages) || 1;
      if (live.page + 1 < pages) setPage(live.page + 1);
      else if (live.chapterIndex + 1 < live.chapterCount) ui.goChapter(live.chapterIndex + 1);
      else ui.toast('已经是最后一页');
    };
    const prev = () => {
      if (!ready()) return;
      const live = liveRef.current;
      if (isScroll()) {
        const viewport = viewportRef.current;
        if (viewport && viewport.scrollTop > 0) {
          viewport.scrollTop = Math.max(0, viewport.scrollTop - viewport.clientHeight * 0.9);
          return;
        }
        if (live.chapterIndex > 0) {
          pendingLandLastRef.current = true;
          ui.goChapter(live.chapterIndex - 1, { landLast: true });
        } else {
          ui.toast('已经是第一页');
        }
        return;
      }
      if (live.page > 0) setPage(live.page - 1);
      else if (live.chapterIndex > 0) {
        pendingLandLastRef.current = true;
        ui.goChapter(live.chapterIndex - 1, { landLast: true });
      } else {
        ui.toast('已经是第一页');
      }
    };
    ui.registerPager({ next, prev, goChapter: resetChapterPosition, jump: (fraction) => ui.goPercent(fraction) });
    return () => {
      ui.registerPager({ next: () => ui.goChapter((ui.store.get().chapterIndex || 0) + 1), prev: () => ui.goChapter((ui.store.get().chapterIndex || 0) - 1), goChapter: () => {} });
    };
  }, [ui, setPage]);

  // Wheel handling is scoped to the content viewport, never the app or companion.
  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (event) => {
      const live = liveRef.current;
      const delta = wheelPixels(event, viewport.clientHeight);
      if (event.ctrlKey) {
        event.preventDefault();
        wheelIntentRef.current.reset();
        // Each wheel notch changes one unit; fine trackpad motion accumulates.
        const direction = zoomIntentRef.current.push(delta.y, performance.now());
        if (direction) adjustZoom(-direction, { x: event.clientX, y: event.clientY });
        return;
      }
      zoomIntentRef.current.reset();
      if (event.metaKey || event.altKey || event.shiftKey || Math.abs(delta.x) > Math.abs(delta.y) || !delta.y) return;
      if (ui.store.get().chapterBusy) {
        wheelIntentRef.current.observe(performance.now());
        return;
      }
      let nested = event.target;
      while (nested && nested !== viewport) {
        if (nested instanceof HTMLElement && nested.scrollHeight > nested.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(nested).overflowY)) {
          const available = delta.y > 0 ? nested.scrollTop + nested.clientHeight < nested.scrollHeight - 1 : nested.scrollTop > 1;
          if (available) { wheelIntentRef.current.observe(performance.now()); return; }
        }
        nested = nested.parentElement;
      }
      if (live.settings.flow === 'scroll') {
        const canScroll = delta.y > 0 ? viewport.scrollTop + viewport.clientHeight < viewport.scrollHeight - 2 : viewport.scrollTop > 2;
        if (canScroll) { wheelIntentRef.current.observe(performance.now()); return; }
      }
      event.preventDefault();
      const direction = wheelIntentRef.current.push(delta.y, performance.now());
      if (!direction) return;
      if (direction > 0 && live.chapterIndex + 1 >= live.chapterCount && (live.settings.flow === 'scroll' || live.page + 1 >= live.pageCount)) return;
      if (direction < 0 && live.chapterIndex === 0 && (live.settings.flow === 'scroll' || live.page === 0)) return;
      ui.turnPage(direction);
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [ui, adjustZoom]);

  React.useEffect(() => {
    wheelIntentRef.current.reset();
    zoomIntentRef.current.reset();
    pdfAnchorRef.current = null;
    textAnchorRef.current = null;
  }, [bookId]);

  // ------------------------------------------------------------- 键盘

  React.useEffect(() => {
    const onKeyDown = (event) => {
      const state = ui.store.get();
      if (!state.visible || state.view !== 'reader') return;
      const target = event.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      switch (event.key) {
        case 'ArrowLeft':
        case 'PageUp':
          ui.turnPage(-1);
          break;
        case 'ArrowRight':
        case 'PageDown':
          ui.turnPage(1);
          break;
        case ' ':
        case 'Spacebar':
          if (event.shiftKey) ui.turnPage(-1);
          else ui.turnPage(1);
          break;
        case 'Home':
          ui.goChapter(0);
          break;
        case 'End':
          ui.goChapter(Math.max(0, (Number(state.chapterCount) || 1) - 1));
          break;
        default:
          return;
      }
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ui]);

  // ------------------------------------------------------------- 选中 / 点击

  React.useEffect(() => {
    const onMouseUp = () => {
      try {
        const flow = flowRef.current;
        if (!flow) return;
        const sel = typeof window !== 'undefined' && window.getSelection ? window.getSelection() : null;
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        if (!flow.contains(range.commonAncestorContainer)) return;
        const text = String(sel.toString() || '').replace(/\s+/g, ' ').trim();
        if (!text) return;
        const before = range.cloneRange();
        before.selectNodeContents(flow);
        before.setEnd(range.startContainer, range.startOffset);
        const textOffset = before.toString().replace(/\s+/g, ' ').trim().length;
        const rect = range.getBoundingClientRect();
        if (!rect || (!rect.width && !rect.height)) return;
        const live = liveRef.current;
        const pages = (measureRef.current && measureRef.current.pages) || 1;
        const within = pages > 1 ? live.page / (pages - 1) : 0;
        const count = Number(live.chapterCount) || 0;
        ui.setSelection({
          text,
          anchor: {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            bottom: rect.bottom,
          },
          chapterHref: chapterHrefOf(live.engine, live.chapterIndex),
          textOffset,
          percent: count ? Math.min(1, (live.chapterIndex + within) / count) : 0,
        });
      } catch (_error) {
        ui.clearSelection();
      }
    };
    const onMouseDown = (event) => {
      try {
        const target = event.target;
        if (target && target.closest && target.closest('.qmr-selmenu')) return;
        const selection = ui.store.get().selection;
        if (selection) ui.clearSelection();
      } catch (_error) {
        /* 忽略 */
      }
    };
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [ui]);

  const onContentClick = (event) => {
    try {
      const target = event.target;
      if (target && target.closest) {
        const mark = target.closest('[data-qmr-hl]');
        if (mark) {
          const id = mark.getAttribute('data-qmr-hl');
          if (id) {
            // 递增 focusToken：重复点同一条也要重新定位，并让侧栏列表滚到该条。
            ui.store.set({
              focusHighlightId: id,
              focusToken: (ui.store.get().focusToken || 0) + 1,
              notesMode: 'list',
            });
            const panel = ui.store.get().panel;
            if (panel !== 'highlights' && panel !== 'notes') ui.setPanel('highlights');
            return;
          }
        }
        const anchor = target.closest('a[href]');
        if (anchor) {
          const href = String(anchor.getAttribute('href') || '');
          if (/^https?:/i.test(href)) {
            event.preventDefault();
            try {
              window.open(href, '_blank', 'noopener,noreferrer');
            } catch (_error) {
              /* 忽略 */
            }
            return;
          }
          event.preventDefault();
          const live = liveRef.current;
          let index = null;
          try {
            index = live.engine && live.engine.resolveLink ? live.engine.resolveLink(live.chapterIndex, href) : null;
          } catch (_error) {
            index = null;
          }
          if (typeof index === 'number' && index >= 0) ui.goChapter(index);
          else ui.toast('无法定位这个链接', 'warn');
        }
      }
    } catch (_error) {
      /* 忽略 */
    }
  };

  // ------------------------------------------------------------- 进度条

  const progress = chapterCount
    ? Math.min(1, Math.max(0, (chapterIndex + (pageCount > 1 ? page / (pageCount - 1) : 0)) / chapterCount))
    : 0;

  const jumpFromPointer = (clientX, element) => {
    try {
      const rect = element.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      ui.goPercent(ratio);
    } catch (_error) {
      /* 忽略 */
    }
  };

  const onTrackPointerDown = (event) => {
    try {
      const element = event.currentTarget;
      if (element.setPointerCapture) element.setPointerCapture(event.pointerId);
      element.dataset.qmrDragging = '1';
      jumpFromPointer(event.clientX, element);
    } catch (_error) {
      /* 忽略 */
    }
  };
  const onTrackPointerMove = (event) => {
    try {
      const element = event.currentTarget;
      if (element.dataset && element.dataset.qmrDragging === '1') jumpFromPointer(event.clientX, element);
    } catch (_error) {
      /* 忽略 */
    }
  };
  const onTrackPointerUp = (event) => {
    try {
      const element = event.currentTarget;
      if (element.dataset) delete element.dataset.qmrDragging;
      if (element.releasePointerCapture) element.releasePointerCapture(event.pointerId);
    } catch (_error) {
      /* 忽略 */
    }
  };

  // ------------------------------------------------------------- 选中菜单动作

  const onHighlight = (color) => {
    const current = ui.store.get().selection;
    if (!current) return;
    ui.addHighlight(bookId, {
      text: current.text,
      chapterHref: current.chapterHref,
      color,
      percent: current.percent,
      textOffset: current.textOffset,
    });
    ui.clearSelection();
    ui.toast('已划线', 'ok');
  };

  const onNote = (draft) => {
    const current = ui.store.get().selection;
    if (!current) return;
    const note = String((draft && draft.note) || '').trim();
    const color = ['yellow', 'green', 'blue', 'pink'].includes(draft && draft.color) ? draft.color : 'yellow';
    const highlight = ui.addHighlight(bookId, {
      text: current.text,
      chapterHref: current.chapterHref,
      color,
      percent: current.percent,
      textOffset: current.textOffset,
      note,
    });
    ui.clearSelection();
    if (highlight) ui.toast(note ? '已添加批注' : '已划线', 'ok');
    else ui.toast('请稍候再试', 'warn');
  };

  const onAsk = () => {
    const current = ui.store.get().selection;
    if (current && ui.store.get().panel !== 'companion') ui.store.set({ companionSelection: { text: current.text, chapterHref: current.chapterHref, id: Date.now() } });
    if (ui.store.get().panel !== 'companion') ui.setPanel('companion');
    else ui.clearSelection();
  };

  // ------------------------------------------------------------- 渲染

  const viewportClass = `qmr-page-viewport`;
  const contentStyle = settings.flow === 'scroll'
    ? { padding: `56px min(${settings.margin}px, 6vw) 48px` }
    : { padding: `64px min(${settings.margin}px, 6vw) 48px` };
  contentStyle.width = '100%';
  contentStyle.maxWidth = 'none';
  contentStyle.marginInline = 'auto';
  const flowStyle = {
    fontFamily: fontStackOf(settings.fontFamily),
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight,
    textAlign: settings.justify ? 'justify' : 'left',
    color: 'var(--qmr-ink)',
  };

  const panelNode = panel === 'toc'
    ? h(TocPanel, { ui })
    : panel === 'search'
      ? h(SearchPanel, { ui })
      : panel === 'highlights' || panel === 'notes'
        ? h(HighlightsPanel, { ui })
        : panel === 'companion'
          ? h(CompanionPanel, { ui, bookId, chapterIndex, engine, chatApi, SessionProvider, renderSlot })
        : panel === 'settings'
          ? h(SettingsPanel, { ui })
          : null;

  const title = (book && book.title) || '阅读';
  const author = (book && book.author) || '';
  const chapterLabel = labels.get(chapterIndex) || `第 ${chapterIndex + 1} 章`;

  const toolbarButton = (key, icon, label, onClick, active) => h(
    'button',
    {
      key,
      type: 'button',
      className: `qmr-btn qmr-btn-icon${active ? ' is-active' : ''}`,
      'aria-label': label,
      title: label,
      'aria-pressed': active ? 'true' : undefined,
      onClick,
    },
    icon,
  );

  const zoom = isPdf ? settings.pdfZoom : settings.fontSize;
  const zoomIcon = (direction) => h('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
    h('circle', { cx: 12, cy: 12, r: 9, stroke: 'currentColor', strokeWidth: 1.5 }),
    h('path', { d: direction > 0 ? 'M7 12h10M12 7v10' : 'M7 12h10', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
  const zoomButton = (direction) => {
    const label = ui.t(direction > 0 ? 'reader.zoomIn' : 'reader.zoomOut', direction > 0 ? '放大' : '缩小');
    return h('button', { type: 'button', className: 'qmr-btn qmr-btn-icon qmr-zoom-btn', title: label, 'aria-label': label,
      disabled: direction > 0 ? zoom >= (isPdf ? PDF_ZOOM_MAX : FONT_MAX) : zoom <= (isPdf ? PDF_ZOOM_MIN : FONT_MIN),
      onClick: () => adjustZoom(direction) }, zoomIcon(direction));
  };

  const topBar = h(
      'div',
      { className: `qmr-topbar${chromeVisible ? '' : ' qmr-chrome-hidden'}`, ref: topBarRef },
      h('button', {
        type: 'button',
        className: 'qmr-btn qmr-btn-icon',
        'aria-label': '返回书库', title: '返回书库',
        onClick: () => ui.backToLibrary(),
      }, h(IconBack, { width: 16, height: 16 })),
      h(
        'div',
        { className: 'qmr-topbar-title', title: [title, author, chapterLabel].filter(Boolean).join(' · ') },
        h('div', { className: 'qmr-title' }, title),
        h('div', { className: 'qmr-subtitle' },
          [chapterLabel !== title ? chapterLabel : '', formatPercent(progress)].filter(Boolean).join(' · ')),
      ),
      h(
        'div',
        { className: 'qmr-actions' },
        zoomButton(-1),
        h('span', { className: 'qmr-zoom-value', 'aria-label': ui.t('reader.zoom', '缩放') }, isPdf ? `${Math.round(zoom * 100)}%` : `${zoom}px`),
        zoomButton(1),
        toolbarButton('search', h(IconSearch, { width: 16, height: 16 }), '搜索', () => ui.setPanel('search'), panel === 'search'),
        toolbarButton('hl', h(IconHighlight, { width: 16, height: 16 }), '划线', () => ui.setPanel('highlights'), panel === 'highlights' || panel === 'notes'),
        toolbarButton('ai', h(IconSparkles, { width: 16, height: 16 }), 'AI 伴读', () => ui.setPanel('companion'), panel === 'companion'),
        toolbarButton('settings', h(IconSettings, { width: 16, height: 16 }), '设置', () => ui.setPanel('settings'), panel === 'settings'),
        h('button', {
          type: 'button',
          className: 'qmr-btn qmr-btn-icon',
          'aria-label': '全屏', title: '全屏',
          onClick: () => ui.toggleFullscreen(),
        }, h(IconFullscreen, { width: 16, height: 16 })),
        h('button', {
          type: 'button',
          className: 'qmr-btn qmr-btn-icon',
          'aria-label': '关闭阅读器', title: '关闭阅读器',
          onClick: () => ui.closeOverlay(),
        }, h(IconClose, { width: 16, height: 16 })),
      ),
    );
  const bottomBar = h(
      'div',
      { className: `qmr-bottombar${chromeVisible ? '' : ' qmr-chrome-hidden'}`, ref: bottomBarRef },
      h('button', {
        type: 'button', className: `qmr-icon-btn${panel === 'toc' ? ' is-active' : ''}`,
        'aria-label': '目录', 'aria-pressed': panel === 'toc', title: '目录',
        onClick: () => { reportTocAnchor(); ui.setPanel('toc'); },
      }, h(IconToc, { width: 16, height: 16 })),
      h('button', {
        type: 'button',
        className: 'qmr-icon-btn',
        'aria-label': '上一页',
        onClick: () => ui.turnPage(-1),
      }, h(IconPrev, { width: 16, height: 16 })),
      h(
        'div',
        {
          className: 'qmr-track',
          role: 'slider',
          tabIndex: 0,
          'aria-label': '阅读进度',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': Math.round(progress * 100),
          onPointerDown: onTrackPointerDown,
          onPointerMove: onTrackPointerMove,
          onPointerUp: onTrackPointerUp,
          onPointerCancel: onTrackPointerUp,
          onKeyDown: (event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              ui.turnPage(-1);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              ui.turnPage(1);
            }
          },
        },
        h('div', { className: 'qmr-track-rail' }),
        h('div', { className: 'qmr-track-fill', style: { width: `${Math.round(progress * 100)}%` } }),
        h('div', { className: 'qmr-track-knob', style: { left: `${Math.round(progress * 100)}%` } }),
      ),
      h('span', { className: 'qmr-bottom-text' }, `第 ${chapterIndex + 1} / ${chapterCount || '?'} ${sectionUnit}`),
      h('span', { className: 'qmr-bottom-text' }, formatPercent(progress)),
      h('button', {
        type: 'button',
        className: 'qmr-icon-btn',
        'aria-label': '下一页',
        onClick: () => ui.turnPage(1),
      }, h(IconNext, { width: 16, height: 16 })),
    );

  return h(
    'div',
    { className: `qmr-reader${isPdf ? ' qmr-reader-pdf' : ''}`, 'data-qmr-theme': settings.theme, style: themeVars },
    h(
      'div',
      { className: `qmr-reader-main${panel === 'companion' ? ' qmr-has-companion' : ''}`, ref: workareaRef, style: { '--qmr-companion-width': `${companionWidth}%` } },
      h(
        'div',
        {
          className: `qmr-reader-content${settings.flow === 'scroll' ? ' qmr-flow-scroll' : ''}`,
          onPointerMoveCapture: onReaderPointerMove,
          onPointerDownCapture: showChrome,
          onFocusCapture: showChrome,
          onKeyDownCapture: showChrome,
        },
        topBar,
        settings.flow !== 'scroll'
          ? h('button', {
            type: 'button',
            className: 'qmr-page-zone qmr-page-zone-prev',
            'aria-label': '上一页',
            onClick: () => ui.turnPage(-1),
          })
          : null,
        h(
          'div',
          { className: 'qmr-page-frame', style: contentStyle },
          h('div', { className: viewportClass, ref: viewportRef }, h('div', {
            className: 'qmr-page-flow qmr-paper-body',
            'data-qmr-image-pages': book?.format === 'epub' && settings.flow !== 'scroll' ? '' : undefined,
            ref: flowRef,
            style: flowStyle,
            onClick: onContentClick,
            onScroll: undefined,
          })),
        ),
        settings.flow !== 'scroll'
          ? h('button', {
            type: 'button',
            className: 'qmr-page-zone qmr-page-zone-next',
            'aria-label': '下一页',
            onClick: () => ui.turnPage(1),
          })
          : null,
        settings.flow !== 'scroll'
          ? h('div', { className: 'qmr-page-count' }, `第 ${page + 1} / ${pageCount} 页`)
          : null,
        chapterBusy ? h('div', { className: 'qmr-chapter-loading' }, '正在排版…') : null,
        renderError
          ? h('div', { className: 'qmr-errorbox' },
            h('div', { className: 'qmr-errorbox-title' }, `这一${sectionUnit}渲染失败`),
            h('div', { className: 'qmr-errorbox-text' }, renderError),
            h('button', {
              type: 'button',
              className: 'qmr-btn qmr-btn-sm',
              onClick: () => ui.store.set({ engineVersion: (ui.store.get().engineVersion || 0) + 1 }),
            }, '重试'))
          : null,
        selection ? h(SelectionMenu, { ui, selection, onHighlight, onNote, onAsk }) : null,
        bottomBar,
      ),
      panel === 'companion' ? h('div', {
        className: 'qmr-companion-divider', role: 'separator', tabIndex: 0,
        'aria-label': '调整正文与伴读宽度', 'aria-orientation': narrow ? 'horizontal' : 'vertical',
        'aria-valuemin': 25, 'aria-valuemax': 75, 'aria-valuenow': companionWidth,
        onPointerDown: (event) => { event.preventDefault(); companionDragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.dragging = 'true'; },
        onPointerMove: (event) => {
          if (!companionDragging.current) return;
          const rect = workareaRef.current?.getBoundingClientRect();
          if (!rect) return;
          const vertical = getComputedStyle(workareaRef.current).flexDirection === 'column';
          const total = vertical ? rect.height : rect.width;
          const span = vertical ? rect.bottom - event.clientY : rect.right - event.clientX;
          const minimum = Math.min(320, total * .3);
          const amount = Math.max(minimum, Math.min(span, total - minimum));
          companionWidthRef.current = Math.round(amount / total * 100);
          setCompanionWidth(companionWidthRef.current);
        },
        onPointerUp: (event) => { companionDragging.current = false; event.currentTarget.dataset.dragging = 'false'; localStorage.setItem('qmr.companionWidth', String(companionWidthRef.current)); },
        onPointerCancel: (event) => { companionDragging.current = false; event.currentTarget.dataset.dragging = 'false'; },
        onKeyDown: (event) => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          const step = event.shiftKey ? 10 : 2;
          const next = Math.max(25, Math.min(75, companionWidth + (['ArrowLeft', 'ArrowUp'].includes(event.key) ? step : -step)));
          companionWidthRef.current = next; setCompanionWidth(next); localStorage.setItem('qmr.companionWidth', String(next));
        },
        onDoubleClick: () => { companionWidthRef.current = 44; setCompanionWidth(44); localStorage.setItem('qmr.companionWidth', '44'); },
      }) : null,
      panelNode
        ? h('div', { className: `qmr-panel${panel === 'companion' ? ' qmr-panel-companion' : ''}${narrow && panel !== 'companion' ? ' qmr-panel-overlay' : ''}` }, panelNode)
        : null,
    ),
    promptManagerOpen ? h(PromptManager, { onClose: () => ui.store.set({ promptManagerOpen: false }) }) : null,

  );
}
