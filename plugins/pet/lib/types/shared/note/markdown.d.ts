/** 行内节点：全部只承载纯文本，渲染时不需要再判一次安全性。 */
export type MdInline = 
/** 普通文本（原始 HTML 也走这里，永远是文本）。 */
{
    kind: 'text';
    text: string;
}
/** 行内代码。 */
 | {
    kind: 'code';
    text: string;
}
/** 粗体。 */
 | {
    kind: 'strong';
    text: string;
}
/** 斜体。 */
 | {
    kind: 'em';
    text: string;
}
/** 链接；`href` 在解析阶段就已确认是 http(s)，渲染阶段不再判断。 */
 | {
    kind: 'link';
    text: string;
    href: string;
};
/** 块级节点。 */
export type MdBlock = 
/** 段落：正文里每一行非特殊文本各成一段。 */
{
    kind: 'paragraph';
    content: MdInline[];
}
/** 标题：`level` 是作者写的 `#` 个数（1–6），渲染时才加上偏移。 */
 | {
    kind: 'heading';
    level: number;
    content: MdInline[];
}
/** 列表：连续的同类条目合成一个。 */
 | {
    kind: 'list';
    ordered: boolean;
    items: MdInline[][];
}
/** 引用：连续的 `>` 行合成一段。 */
 | {
    kind: 'quote';
    content: MdInline[];
}
/** 围栏代码块：内容原样保留，不做行内解析。 */
 | {
    kind: 'code';
    lang: string;
    text: string;
};
/**
 * 解析一行里的行内标记。
 *
 * 从左到右扫描、遇到不成对的标记就当普通字符，因此「只有一个 `*` 的文本」不会被吞掉。
 *
 * @param source - 单行文本（不含换行）。
 * @returns 行内节点列表；空行返回空数组。
 */
export declare function parseInline(source: string): MdInline[];
/**
 * 解析整篇正文。
 *
 * 每个非空、非特殊语法的行都自成一个段落，**不把连续的几行合并成一段**：
 * 笔记里常常直接粘命令行、堆栈和日志，合并会把行结构压平，而这恰恰是用户要保留的东西。
 *
 * @param source - Markdown 源码。
 * @returns 块级节点列表；空文本返回空数组。
 */
export declare function parseMarkdown(source: string): MdBlock[];
/**
 * 作者的标题级别 → 实际用的标签。
 *
 * 整体下移两级并夹到 6：面板自带标题栏，h1/h2 留给面板自身，
 * 否则用户写个 `# 标题` 会把面板的层级压下去。
 *
 * @param level - 作者写的 `#` 个数（1–6）。
 * @returns 实际使用的标题标签。
 */
export declare function headingTagFor(level: number): 'h3' | 'h4' | 'h5' | 'h6';
/**
 * 把块级节点渲染进容器。
 *
 * 调用方负责容器本身（class、滚动、尺寸），本函数只往里追加子节点。
 *
 * @param parent - 目标容器。
 * @param blocks - 块级节点列表。
 */
export declare function appendMarkdown(parent: HTMLElement, blocks: readonly MdBlock[]): void;
