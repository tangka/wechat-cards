// 共用小工具:转义 / 加粗 / 行内代码 / 彩字标题。
export interface Seg { t: string; c?: string } // 彩字片段:t=文本,c=w白/g绿/r红

export const esc = (s: string): string =>
  String(s).replace(/[&<>]/g, c => (({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }) as Record<string, string>)[c] ?? c);

export const bold = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

export const codeify = (s: string): string => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

/** 彩字多行标题:每行若干彩色片段。w 位取 theme 给的实际色(深底=白,浅/白底=深)。 */
export const titleHtml = (rows: Seg[][], wColor: string): string => {
  const color = (c?: string): string => (c === "g" ? "#36d399" : c === "r" ? "#ff5c5c" : wColor);
  return rows.map(r => `<div class="tl">${r.map(s => `<span style="color:${color(s.c)}">${esc(s.t)}</span>`).join("")}</div>`).join("");
};
