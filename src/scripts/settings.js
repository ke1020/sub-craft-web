/* 设置项：存储键、默认值、ASS 样式定义与读写（无 DOM 依赖） */

export const STORE = {
  theme: 'subeditor-theme',
  lang: 'subeditor-lang',
  linebreaks: 'subeditor-linebreaks',
  ass: 'subeditor-ass',
  panelW: 'subeditor-panel-w',
  tlH: 'subeditor-tl-h',
  snap: 'subeditor-snap'
};

export const DEFAULT_PANEL_W = 460;
export const DEFAULT_TL_H = 172;

export const ASS_SCHEMES = [
  { id: 'white-black', primary: '#FFFFFF', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'white-black-flat', primary: '#FFFFFF', outline: '#000000', back: '#000000', alpha: 128, shadow: 0 },
  { id: 'yellow-black', primary: '#FFFF00', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'yellow-red', primary: '#FFFF00', outline: '#FF0000', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'white-red', primary: '#FFFFFF', outline: '#FF0000', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'white-blue', primary: '#FFFFFF', outline: '#0000FF', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'black-white', primary: '#000000', outline: '#FFFFFF', back: '#000000', alpha: 128, shadow: 1 },
  { id: 'green-black', primary: '#00FF00', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 }
];

export const FONT_CHOICES = [
  'Microsoft YaHei', '微软雅黑', 'SimHei', '黑体', 'SimSun', '宋体', 'KaiTi', '楷体',
  'FangSong', '仿宋', 'DengXian', '等线', 'Segoe UI', 'Arial', 'Calibri', 'Tahoma',
  'Verdana', 'Georgia', 'Times New Roman', 'PingFang SC', 'Hiragino Sans GB',
  'Noto Sans CJK SC', 'Source Han Sans CN', 'Roboto', 'Helvetica Neue', 'Noto Sans'
];

export const getScheme = id => ASS_SCHEMES.find(s => s.id === id) || ASS_SCHEMES[0];

export function defaultFontName() {
  const ua = navigator.userAgent || '';
  if (/Windows/i.test(ua)) return 'Microsoft YaHei';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'PingFang SC';
  return 'Noto Sans CJK SC';
}

export function defaultAss() {
  return {
    font: defaultFontName(), size: 54, scheme: 'white-black',
    outline: 2.5, shadow: 1, margin: 48, align: 'Bottom', bold: false
  };
}

/* 站点版本判定：hostname 为 xkapp.dev 或其子域时为国际版，其余为国内版 */
export const isInternationalSite = () =>
  /(^|\.)xkapp\.dev$/i.test((typeof location !== 'undefined' && location.hostname) || '');

/* 默认语言按站点版本：国际版默认英文，国内版默认中文（用户可在设置里切换并记住） */
export const defaultLang = () => isInternationalSite() ? 'en-US' : 'zh-CN';

export const clampNum = (v, lo, hi, fb) => {
  const n = Number(v);
  return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
};

export function sanitizeAss(raw) {
  const d = defaultAss();
  if (!raw || typeof raw !== 'object') return d;
  return {
    font: typeof raw.font === 'string' && raw.font.trim() ? raw.font.trim() : d.font,
    size: Math.round(clampNum(raw.size, 24, 96, d.size)),
    scheme: ASS_SCHEMES.some(s => s.id === raw.scheme) ? raw.scheme : d.scheme,
    outline: clampNum(raw.outline, 0, 8, d.outline),
    shadow: clampNum(raw.shadow, 0, 10, d.shadow),
    margin: Math.round(clampNum(raw.margin, 0, 200, d.margin)),
    align: ['Bottom', 'Middle', 'Top'].includes(raw.align) ? raw.align : d.align,
    bold: !!raw.bold
  };
}

export const readStore = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
export const writeStore = (key, val) => { try { localStorage.setItem(key, val); } catch (e) {} };
export const removeStore = key => { try { localStorage.removeItem(key); } catch (e) {} };

export function loadSettings() {
  const theme = readStore(STORE.theme);
  const language = readStore(STORE.lang);
  const ass = readStore(STORE.ass);
  let parsedAss = defaultAss();
  if (ass) {
    try { parsedAss = sanitizeAss(JSON.parse(ass)); } catch (e) {}
  }
  return {
    theme: theme === 'light' ? 'light' : 'dark',
    lang: (language === 'zh-CN' || language === 'en-US') ? language : defaultLang(),
    preserveLineBreaks: readStore(STORE.linebreaks) !== '0',
    ass: parsedAss
  };
}
