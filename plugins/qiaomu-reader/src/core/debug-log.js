/**
 * 临时诊断日志通道（定位「面板开合导致位置漂移」用，定位完成后整块删除）。
 *
 * 渲染进程的 console 不方便复制，所以日志先进内存队列，按批交给宿主半
 * 追加写入 ~/.dsh-data/qmr-debug.log；没有宿主连接时只留在控制台。
 */

/** 攒一批再发，避免每次重排都跨进程往返。 */
const FLUSH_DELAY_MS = 400;
/** 单批上限，防止一次重排刷出上千行。 */
const MAX_BATCH = 200;
/** 单行上限，避免把整本书的内容打进日志。 */
const MAX_LINE = 2000;

let enabled = true;
let sink = null;
let queue = [];
let timer = null;
let flushing = false;

/**
 * 接上宿主半的落盘函数；传 null 断开（插件卸载或通道失效）。
 * @param {((request: { lines: string[] }) => Promise<unknown>) | null} next - 落盘函数。
 */
export function setDebugLogSink(next) {
  sink = typeof next === 'function' ? next : null;
  if (sink !== null && queue.length > 0) schedule();
}

/**
 * 总开关：定位结束后改成 false，日志只留在控制台、不再跨进程。
 * @param {boolean} value - 是否开启。
 */
export function setDebugLogEnabled(value) {
  enabled = value === true;
}

/** 序列化 payload：循环引用、BigInt 都不能让写日志本身抛错。 */
function stringify(payload) {
  if (payload === undefined) return '';
  try {
    return JSON.stringify(payload) ?? String(payload);
  } catch (error) {
    try {
      return String(payload);
    } catch {
      return `[无法序列化：${error?.message ?? error}]`;
    }
  }
}

/** 时分秒毫秒，够对齐一次重排。 */
function stamp() {
  const now = new Date();
  const pad = (value, width = 2) => String(value).padStart(width, '0');
  return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
}

function schedule() {
  if (timer !== null) return;
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, FLUSH_DELAY_MS);
}

/** 把当前队列整批交给宿主半；失败即断开，不重试。 */
async function flush() {
  if (sink === null || queue.length === 0 || flushing) return;
  flushing = true;
  const batch = queue.splice(0, MAX_BATCH);
  try {
    await sink({ lines: batch });
  } catch (error) {
    // 日志是辅助手段，通道断了不能反过来拖慢阅读：退回控制台并停发。
    sink = null;
    queue = [];
    try {
      console.warn('[qmr] 日志落盘失败，已退回控制台', error);
    } catch {
      /* 控制台不可用时忽略 */
    }
  } finally {
    flushing = false;
    if (queue.length > 0) schedule();
  }
}

/** 立刻冲刷队列（离页前调用）。 */
export function flushDebugLog() {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  return flush();
}

/**
 * 写一条诊断日志。
 * @param {string} tag - 短标签，控制台按 `qmr:<tag>` 过滤。
 * @param {unknown} payload - 任意可序列化内容。
 */
export function qmrLog(tag, payload) {
  if (!enabled) return;
  try {
    console.log(`[qmr:${tag}]`, payload);
  } catch {
    /* 控制台不可用时忽略 */
  }
  if (sink === null) return;
  queue.push(`${stamp()} [${tag}] ${stringify(payload)}`.slice(0, MAX_LINE));
  if (queue.length > MAX_BATCH) queue.splice(0, queue.length - MAX_BATCH);
  schedule();
}
