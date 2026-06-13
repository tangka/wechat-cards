// 风格(皮肤):配色 + 排版语言。white 是苹果 release-notes 风(• 圆点 / 无关注栏 / 大标题),
// green/light/indigo 是卡片风(› 箭头 / 有关注栏 / 淡网格)。新增皮肤照抄一份改值即可。
export interface Theme {
  bg: string; grid: boolean; gridColor: string; // 背景 + 是否铺网格 + 网格线色(深底用白、浅底用黑)
  frame?: string; // 可选:米白外边框色(纯色底风用,如 orange);不设则无边框
  kicker: string; title: string; w: string; sub: string; line: string; accent: string; ver: string;
  code: string; codeBg: string; codeBorder: string;
  tagBg: string; tagBorder: string; tagText: string;
  foot: string; footBorder: string;
  pillBg: string; pillText: string; // 顶部 pill 标签(实底)
  bullet: string; showFoot: boolean; titleSize: number; lineSize: number; // 排版语言
}

const G_BG = "radial-gradient(760px 460px at 95% -4%, rgba(40,170,115,.40), transparent 60%),radial-gradient(560px 480px at -8% 106%, rgba(120,92,224,.30), transparent 55%),#070b09";

export const THEMES: Record<string, Theme> = {
  green: {
    bg: G_BG, grid: true, gridColor: "rgba(255,255,255,.035)", kicker: "#36d399", title: "#fff", w: "#fff", sub: "#aeb4b2", line: "#c9d1d9",
    accent: "#36d399", ver: "#7e8a85", code: "#7ee7b4", codeBg: "rgba(255,255,255,.05)", codeBorder: "rgba(255,255,255,.12)",
    tagBg: "rgba(255,255,255,.06)", tagBorder: "rgba(255,255,255,.10)", tagText: "#e6edf3", foot: "#5f6b66", footBorder: "rgba(255,255,255,.08)", pillBg: "#1f7a52", pillText: "#d8ffe9",
    bullet: "›", showFoot: true, titleSize: 60, lineSize: 34,
  },
  light: {
    bg: "radial-gradient(820px 460px at 100% -6%, rgba(20,140,90,.12), transparent 60%), #f6f4ee", grid: true, gridColor: "rgba(0,0,0,.035)", kicker: "#1f9d63", title: "#16110c", w: "#16110c", sub: "#5c5750", line: "#2c2823",
    accent: "#1f9d63", ver: "#9a9488", code: "#0f7a45", codeBg: "rgba(0,0,0,.05)", codeBorder: "rgba(0,0,0,.12)",
    tagBg: "rgba(0,0,0,.04)", tagBorder: "rgba(0,0,0,.10)", tagText: "#2c2823", foot: "#9a9488", footBorder: "rgba(0,0,0,.10)", pillBg: "#1f9d63", pillText: "#ffffff",
    bullet: "›", showFoot: true, titleSize: 60, lineSize: 34,
  },
  indigo: {
    bg: "radial-gradient(780px 460px at 95% -4%, rgba(99,102,241,.42), transparent 60%),radial-gradient(560px 480px at -8% 106%, rgba(217,70,160,.30), transparent 55%),#0a0a14", grid: true, gridColor: "rgba(255,255,255,.045)", kicker: "#a5b4fc", title: "#fff", w: "#fff", sub: "#b9bce0", line: "#d6d8ea",
    accent: "#a5b4fc", ver: "#7b7d9c", code: "#c4b5fd", codeBg: "rgba(255,255,255,.05)", codeBorder: "rgba(255,255,255,.12)",
    tagBg: "rgba(255,255,255,.06)", tagBorder: "rgba(255,255,255,.12)", tagText: "#e7e8f5", foot: "#7b7d9c", footBorder: "rgba(255,255,255,.08)", pillBg: "#4f46e5", pillText: "#e7e8f5",
    bullet: "›", showFoot: true, titleSize: 60, lineSize: 34,
  },
  white: {
    bg: "#ffffff", grid: false, gridColor: "transparent", kicker: "#8e8e93", title: "#1d1d1f", w: "#1d1d1f", sub: "#4b4b50", line: "#1d1d1f",
    accent: "#c7c7cc", ver: "#8e8e93", code: "#1d1d1f", codeBg: "#ececec", codeBorder: "#ececec",
    tagBg: "#f2f2f4", tagBorder: "#e2e2e6", tagText: "#1d1d1f", foot: "#8e8e93", footBorder: "#ececec", pillBg: "#1d1d1f", pillText: "#ffffff",
    bullet: "•", showFoot: false, titleSize: 70, lineSize: 33, // release notes:圆点 / 无关注栏 / 大标题
  },
  // Claude / Anthropic 官网风:浅米白底(#f0eee6)+ 赤陶橙(#d97757)+ 近黑字,温暖克制。给 ClaudeDevs 号用
  claude: {
    bg: "radial-gradient(820px 480px at 100% -6%, rgba(217,119,87,.16), transparent 62%), #f0eee6", grid: true, gridColor: "rgba(0,0,0,.04)", kicker: "#c2410c", title: "#1f1e1d", w: "#1f1e1d", sub: "#6b6058", line: "#2c2823",
    accent: "#d97757", ver: "#9a9488", code: "#b5481f", codeBg: "rgba(0,0,0,.05)", codeBorder: "rgba(0,0,0,.12)",
    tagBg: "rgba(0,0,0,.04)", tagBorder: "rgba(0,0,0,.10)", tagText: "#2c2823", foot: "#9a9488", footBorder: "rgba(0,0,0,.10)", pillBg: "#d97757", pillText: "#ffffff",
    bullet: "›", showFoot: true, titleSize: 60, lineSize: 34,
  },
  // Claude 纯橙:整块赤陶橙底 + 米白外边框 + 近黑字(杂志风,呼应 Anthropic 手册类封面)
  orange: {
    bg: "#c06a4b", grid: false, gridColor: "transparent", frame: "#f0eee6", kicker: "#3a241a", title: "#1f1410", w: "#1f1410", sub: "#3a241a", line: "#2a1a12",
    accent: "#1f1410", ver: "#7a4a36", code: "#1f1410", codeBg: "rgba(255,255,255,.16)", codeBorder: "rgba(0,0,0,.22)",
    tagBg: "rgba(255,255,255,.14)", tagBorder: "rgba(0,0,0,.30)", tagText: "#1f1410", foot: "#5a3424", footBorder: "rgba(0,0,0,.20)", pillBg: "#1f1410", pillText: "#f0eee6",
    bullet: "›", showFoot: true, titleSize: 64, lineSize: 34,
  },
};
