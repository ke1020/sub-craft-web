/* SubCraft Web · 应用脚本（与 index.html 分离，构建时由 Vite 打包） */
import { APP_CONFIG } from '../config.js';

(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  function formatTime(t) {
    if (!isFinite(t) || t < 0) t = 0;
    let ms = Math.round(t * 1000);
    const h = Math.floor(ms / 3600000); ms -= h * 3600000;
    const m = Math.floor(ms / 60000);   ms -= m * 60000;
    const s = Math.floor(ms / 1000);    ms -= s * 1000;
    return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
  }
  const formatTimeDot = t => formatTime(t).replace(',', '.');
  function formatAssTime(t) {
    if (!isFinite(t) || t < 0) t = 0;
    let ms = Math.round(t * 1000);
    const h = Math.floor(ms / 3600000); ms -= h * 3600000;
    const m = Math.floor(ms / 60000);   ms -= m * 60000;
    const s = Math.floor(ms / 1000);    ms -= s * 1000;
    return `${h}:${pad(m)}:${pad(s)}.${pad(Math.floor(ms / 10), 2)}`;
  }
  function shortTime(t) {
    t = Math.max(0, t);
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return `${m}:${pad(s)}`;
  }
  function parseTime(str) {
    if (str == null) return null;
    let s = String(str).trim().replace(',', '.');
    if (!s) return null;
    let neg = false;
    if (s.startsWith('-')) { neg = true; s = s.slice(1); }
    const parts = s.split(':');
    if (parts.length > 3) return null;
    const nums = parts.map(p => p === '' ? NaN : Number(p));
    if (nums.some(n => !isFinite(n))) return null;
    let h = 0, m = 0, sec = 0;
    if (nums.length === 3) [h, m, sec] = nums;
    else if (nums.length === 2) [m, sec] = nums;
    else sec = nums[0];
    const t = h * 3600 + m * 60 + sec;
    return neg ? -t : t;
  }
  const escapeHtml = s => String(s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function autoGrow(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  }
  function download(filename, content) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  const video = $('#video');
  const videoWrap = $('#videoWrap');
  const cueList = $('#cueList');
  const blocks = $('#blocks');
  const track = $('#track');
  const playhead = $('#playhead');
  const playheadGrip = $('#playheadGrip');
  const ruler = $('#ruler');
  const overlayText = $('#overlayText');
  const timeLabel = $('#timeLabel');
  const seekBar = $('#seek');
  const playBtn = $('#playBtn');
  const cueCount = $('#cueCount');
  const emptyHint = $('#emptyHint');
  const audioHint = $('#audioHint');
  const audioName = $('#audioName');
  const timelineEl = $('#timeline');
  const zoomSlider = $('#zoomSlider');
  const zoomVal = $('#zoomVal');
  const hscroll = $('#hscroll');
  const hthumb = $('#hthumb');
  const undoBtn = $('#undoBtn');
  const redoBtn = $('#redoBtn');
  const snapBtn = $('#snapBtn');
  const tlToggleBtn = $('#tlToggleBtn');
  const saveBtn = $('#saveBtn');
  const saveAsBtn = $('#saveAsBtn');
  const saveAsMenu = $('#saveAsMenu');
  const clearBtn = $('#clearBtn');
  const clearConfirm = $('#clearConfirm');
  const clearCancelBtn = $('#clearCancelBtn');
  const clearConfirmBtn = $('#clearConfirmBtn');

  const fileNameEl = $('#fileName');
  const fileChip = $('#fileChip');
  const errorBar = $('#errorBar');

  /* ===== 本地化（与桌面版 lang/*.json 文案一致） ===== */
  const I18N = {
    'zh-CN': {
      'App.Untitled': '未命名',
      'Shell.Title': '字幕编辑器',
      'Toolbar.OpenMedia': '载入媒体',
      'Toolbar.OpenMediaTip': '载入媒体 (Ctrl+M)',
      'Toolbar.OpenSubtitle': '打开字幕',
      'Toolbar.OpenSubtitleTip': '打开字幕 (Ctrl+O)',
      'Toolbar.Save': '保存',
      'Toolbar.SaveTip': '保存 / 下载 (Ctrl+S)',
      'Toolbar.SaveAsTip': '另存为其他格式',
      'SaveAs.Srt': 'SubRip 字幕',
      'SaveAs.Vtt': 'WebVTT 字幕',
      'SaveAs.Ass': 'ASS 字幕',
      'Settings.Title': '设置',
      'Settings.ToolTip': '设置',
      'Settings.DarkTheme': '深色主题',
      'Settings.Language': '语言',
      'Settings.PreserveLineBreaks': '保留原始换行',
      'Settings.PreserveLineBreaksTip': '导入字幕时保留原文的换行；关闭后多行字幕会合并成一行。对之后再打开的字幕生效。',
      'Settings.Reset': '恢复默认设置',
      'Settings.ResetConfirmText': '将清空所有界面记忆：面板宽度、时间轴、主题、吸附、倍速、语言、换行与 ASS 样式。此操作不可撤销。',
      'Settings.ResetConfirm': '恢复默认',
      'Settings.ResetDone': '已恢复默认设置',
      'Common.Cancel': '取消',
      'Common.Close': '关闭',
      'Common.Delete': '删除',
      'Empty.DropHtml': '<b>拖入视频或音频文件</b>开始编辑',
      'Empty.ImportSubtitle': '也可以只导入字幕：点击右上角「打开字幕」',
      'Empty.KeyPlay': '播放/暂停',
      'Empty.KeyAdd': '新建下一条',
      'Empty.KeyBreak': '换行',
      'Audio.Placeholder': '仅音频文件 · 字幕叠加预览',
      'Transport.PlayPauseTip': '播放 / 暂停 (Ctrl+P)',
      'Transport.SpeedTip': '播放速度',
      'Timeline.ToggleTip': '展开 / 收起时间轴 (Alt+T)',
      'Timeline.ZoomOutTip': '缩小 (Ctrl+-)',
      'Timeline.ZoomAxisTip': '时间轴缩放',
      'Timeline.ZoomInTip': '放大 (Ctrl++)',
      'Timeline.FitAllTip': '适配全部 (Ctrl+0)',
      'Timeline.UndoTip': '撤销 (Ctrl+Z)',
      'Timeline.RedoTip': '重做 (Ctrl+Y)',
      'Timeline.SnapTip': '拖拽时吸附到相邻边界',
      'Timeline.PlayheadTip': '拖动调整播放位置',
      'Timeline.StartHandleTip': '拖动调整开始时间',
      'Timeline.EndHandleTip': '拖动调整结束时间',
      'Timeline.Snap': '吸附',
      'Timeline.Hints': '滚轮缩放 · Shift+滚轮平移 · 选中块后可拖两侧手柄 · Ctrl/Shift/Alt+←→ 微调',
      'Splitter.CueWidthTip': '拖动调整字幕列表宽度',
      'Splitter.TimelineHeightTip': '拖动调整时间轴高度',
      'Cues.Title': '字幕列表',
      'Cues.Insert': '插入',
      'Cues.InsertTip': '在播放头处插入 (Ctrl+Enter)',
      'Cues.Clear': '清空工作区',
      'Cues.ClearTip': '清空所有媒体与字幕，重置为初始状态',
      'Cues.ClearConfirmText': '将移除所有媒体与字幕并重置为初始状态，此操作不可撤销。',
      'Cues.SearchPlaceholder': '搜索字幕文本或时间…',
      'Cues.ClearSearch': '清除搜索',
      'Cues.SeekHere': '跳到此处并播放',
      'Cues.TextPlaceholder': '输入字幕文本…',
      'Cues.EndAfterStart': '结束时间需晚于开始时间',
      'Cues.NoMatch': '没有匹配的字幕',
      'Search.ShowTip': '搜索字幕 (Ctrl+F)',
      'Error.MediaLoad': '媒体加载失败，仍可继续编辑字幕。',
      'Error.ParseFailed': '未能从该文件中解析出字幕，请确认格式（SRT / VTT / ASS）。',
      'Error.NothingToExport': '还没有字幕内容可导出。',
      'About.Title': '关于',
      'About.Website': '官网',
      'About.GitHub': 'GitHub',
      'About.Gitee': 'Gitee',
      'About.Offline': '下载离线版',
      'Ass.Section': 'ASS 字幕样式',
      'Ass.Reset': '恢复默认',
      'Ass.Font': '字体',
      'Ass.FontSearchTip': '可直接输入字体名称，或从列表中选择；应用到预览与导出',
      'Ass.FontListTip': '展开全部字体',
      'Ass.FontNoMatch': '没有匹配的字体',
      'Ass.FontSize': '字号',
      'Ass.Scheme': '配色',
      'Ass.OutlineWidth': '描边宽度',
      'Ass.Shadow': '阴影',
      'Ass.Margin': '垂直边距',
      'Ass.Alignment': '对齐',
      'Ass.Bold': '粗体',
      'Ass.Align.Bottom': '底部',
      'Ass.Align.Middle': '居中',
      'Ass.Align.Top': '顶部',
      'Ass.Scheme.white-black': '白字黑边',
      'Ass.Scheme.white-black-flat': '白字黑边（无阴影）',
      'Ass.Scheme.yellow-black': '黄字黑边',
      'Ass.Scheme.yellow-red': '黄字红边',
      'Ass.Scheme.white-red': '白字红边',
      'Ass.Scheme.white-blue': '白字蓝边',
      'Ass.Scheme.black-white': '黑字白边',
      'Ass.Scheme.green-black': '绿字黑边'
    },
    'en-US': {
      'App.Untitled': 'Untitled',
      'Shell.Title': 'Subtitle Editor',
      'Toolbar.OpenMedia': 'Load media',
      'Toolbar.OpenMediaTip': 'Load media (Ctrl+M)',
      'Toolbar.OpenSubtitle': 'Open subtitles',
      'Toolbar.OpenSubtitleTip': 'Open subtitles (Ctrl+O)',
      'Toolbar.Save': 'Save',
      'Toolbar.SaveTip': 'Save / download (Ctrl+S)',
      'Toolbar.SaveAsTip': 'Save as another format',
      'SaveAs.Srt': 'SubRip subtitles',
      'SaveAs.Vtt': 'WebVTT subtitles',
      'SaveAs.Ass': 'ASS subtitles',
      'Settings.Title': 'Settings',
      'Settings.ToolTip': 'Settings',
      'Settings.DarkTheme': 'Dark theme',
      'Settings.Language': 'Language',
      'Settings.PreserveLineBreaks': 'Keep original line breaks',
      'Settings.PreserveLineBreaksTip': 'Keep line breaks from the source file when importing; turn off to merge multi-line subtitles into one line. Applies to subtitles opened afterwards.',
      'Settings.Reset': 'Restore defaults',
      'Settings.ResetConfirmText': 'This clears all UI memory: panel width, timeline, theme, snapping, speed, language, line breaks and ASS style. This cannot be undone.',
      'Settings.ResetConfirm': 'Restore',
      'Settings.ResetDone': 'Defaults restored',
      'Common.Cancel': 'Cancel',
      'Common.Close': 'Close',
      'Common.Delete': 'Delete',
      'Empty.DropHtml': '<b>Drop a video or audio file</b> to start',
      'Empty.ImportSubtitle': 'Or import subtitles only: click “Open subtitles” in the top right',
      'Empty.KeyPlay': 'Play/Pause',
      'Empty.KeyAdd': 'New cue',
      'Empty.KeyBreak': 'Line break',
      'Audio.Placeholder': 'Audio only · subtitle overlay preview',
      'Transport.PlayPauseTip': 'Play / Pause (Ctrl+P)',
      'Transport.SpeedTip': 'Playback speed',
      'Timeline.ToggleTip': 'Expand / collapse timeline (Alt+T)',
      'Timeline.ZoomOutTip': 'Zoom out (Ctrl+-)',
      'Timeline.ZoomAxisTip': 'Timeline zoom',
      'Timeline.ZoomInTip': 'Zoom in (Ctrl++)',
      'Timeline.FitAllTip': 'Fit all (Ctrl+0)',
      'Timeline.UndoTip': 'Undo (Ctrl+Z)',
      'Timeline.RedoTip': 'Redo (Ctrl+Y)',
      'Timeline.SnapTip': 'Snap to nearby edges while dragging',
      'Timeline.PlayheadTip': 'Drag to change playback position',
      'Timeline.StartHandleTip': 'Drag to change start time',
      'Timeline.EndHandleTip': 'Drag to change end time',
      'Timeline.Snap': 'Snap',
      'Timeline.Hints': 'Scroll to zoom · Shift+scroll to pan · drag block handles · Ctrl/Shift/Alt+←→ to nudge',
      'Splitter.CueWidthTip': 'Drag to resize the subtitle list',
      'Splitter.TimelineHeightTip': 'Drag to resize the timeline',
      'Cues.Title': 'Subtitle list',
      'Cues.Insert': 'Insert',
      'Cues.InsertTip': 'Insert at playhead (Ctrl+Enter)',
      'Cues.Clear': 'Clear workspace',
      'Cues.ClearTip': 'Clear all media and subtitles, reset to the initial state',
      'Cues.ClearConfirmText': 'This removes all media and subtitles and resets to the initial state. This cannot be undone.',
      'Cues.SearchPlaceholder': 'Search subtitle text or time…',
      'Cues.ClearSearch': 'Clear search',
      'Cues.SeekHere': 'Jump here and play',
      'Cues.TextPlaceholder': 'Enter subtitle text…',
      'Cues.EndAfterStart': 'End time must be later than start time',
      'Cues.NoMatch': 'No matching subtitles',
      'Search.ShowTip': 'Search subtitles (Ctrl+F)',
      'Error.MediaLoad': 'Media failed to load; you can still edit subtitles.',
      'Error.ParseFailed': 'Could not parse subtitles from this file. Check the format (SRT / VTT / ASS).',
      'Error.NothingToExport': 'There are no subtitles to export yet.',
      'About.Title': 'About',
      'About.Website': 'Website',
      'About.GitHub': 'GitHub',
      'About.Gitee': 'Gitee',
      'About.Offline': 'Download offline version',
      'Ass.Section': 'ASS subtitle style',
      'Ass.Reset': 'Restore defaults',
      'Ass.Font': 'Font',
      'Ass.FontSearchTip': 'Type a font name or pick one from the list; applies to preview and export',
      'Ass.FontListTip': 'Show all fonts',
      'Ass.FontNoMatch': 'No matching fonts',
      'Ass.FontSize': 'Font size',
      'Ass.Scheme': 'Color scheme',
      'Ass.OutlineWidth': 'Outline width',
      'Ass.Shadow': 'Shadow',
      'Ass.Margin': 'Vertical margin',
      'Ass.Alignment': 'Alignment',
      'Ass.Bold': 'Bold',
      'Ass.Align.Bottom': 'Bottom',
      'Ass.Align.Middle': 'Middle',
      'Ass.Align.Top': 'Top',
      'Ass.Scheme.white-black': 'White on black',
      'Ass.Scheme.white-black-flat': 'White on black (flat)',
      'Ass.Scheme.yellow-black': 'Yellow on black',
      'Ass.Scheme.yellow-red': 'Yellow on red',
      'Ass.Scheme.white-red': 'White on red',
      'Ass.Scheme.white-blue': 'White on blue',
      'Ass.Scheme.black-white': 'Black on white',
      'Ass.Scheme.green-black': 'Green on black'
    }
  };

  let lang = 'zh-CN';
  const t = key => {
    const dict = I18N[lang];
    if (dict && dict[key] != null) return dict[key];
    return I18N['zh-CN'][key] != null ? I18N['zh-CN'][key] : key;
  };

  function applyI18n(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    (root || document).querySelectorAll('[data-i18n-html]').forEach(el => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    (root || document).querySelectorAll('[data-i18n-title]').forEach(el => {
      const text = t(el.dataset.i18nTitle);
      el.dataset.tooltip = text;
      el.removeAttribute('title');
      if (!el.hasAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', text);
    });
    (root || document).querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    (root || document).querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });
  }

  /* ===== 设置项（对齐桌面版 AppSettings / AssStyleSettings） ===== */
  const STORE = {
    theme: 'subeditor-theme',
    lang: 'subeditor-lang',
    linebreaks: 'subeditor-linebreaks',
    ass: 'subeditor-ass',
    panelW: 'subeditor-panel-w',
    tlH: 'subeditor-tl-h',
    snap: 'subeditor-snap'
  };
  const DEFAULT_PANEL_W = 460;
  const DEFAULT_TL_H = 172;

  const ASS_SCHEMES = [
    { id: 'white-black', primary: '#FFFFFF', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'white-black-flat', primary: '#FFFFFF', outline: '#000000', back: '#000000', alpha: 128, shadow: 0 },
    { id: 'yellow-black', primary: '#FFFF00', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'yellow-red', primary: '#FFFF00', outline: '#FF0000', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'white-red', primary: '#FFFFFF', outline: '#FF0000', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'white-blue', primary: '#FFFFFF', outline: '#0000FF', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'black-white', primary: '#000000', outline: '#FFFFFF', back: '#000000', alpha: 128, shadow: 1 },
    { id: 'green-black', primary: '#00FF00', outline: '#000000', back: '#000000', alpha: 128, shadow: 1 }
  ];

  const FONT_CHOICES = [
    'Microsoft YaHei', '微软雅黑', 'SimHei', '黑体', 'SimSun', '宋体', 'KaiTi', '楷体',
    'FangSong', '仿宋', 'DengXian', '等线', 'Segoe UI', 'Arial', 'Calibri', 'Tahoma',
    'Verdana', 'Georgia', 'Times New Roman', 'PingFang SC', 'Hiragino Sans GB',
    'Noto Sans CJK SC', 'Source Han Sans CN', 'Roboto', 'Helvetica Neue', 'Noto Sans'
  ];

  const getScheme = id => ASS_SCHEMES.find(s => s.id === id) || ASS_SCHEMES[0];

  function defaultFontName() {
    const ua = navigator.userAgent || '';
    if (/Windows/i.test(ua)) return 'Microsoft YaHei';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'PingFang SC';
    return 'Noto Sans CJK SC';
  }

  function defaultAss() {
    return {
      font: defaultFontName(), size: 54, scheme: 'white-black',
      outline: 2.5, shadow: 1, margin: 48, align: 'Bottom', bold: false
    };
  }

  const defaultLang = () => /^en/i.test(navigator.language || '') ? 'en-US' : 'zh-CN';
  const clampNum = (v, lo, hi, fb) => {
    const n = Number(v);
    return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
  };

  function sanitizeAss(raw) {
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

  const settings = {
    theme: 'dark',
    lang: 'zh-CN',
    preserveLineBreaks: true,
    ass: defaultAss()
  };

  const readStore = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const writeStore = (key, val) => { try { localStorage.setItem(key, val); } catch (e) {} };
  const removeStore = key => { try { localStorage.removeItem(key); } catch (e) {} };

  function loadSettings() {
    const theme = readStore(STORE.theme);
    settings.theme = theme === 'light' ? 'light' : 'dark';
    const language = readStore(STORE.lang);
    settings.lang = (language === 'zh-CN' || language === 'en-US') ? language : defaultLang();
    settings.preserveLineBreaks = readStore(STORE.linebreaks) !== '0';
    const ass = readStore(STORE.ass);
    if (ass) {
      try { settings.ass = sanitizeAss(JSON.parse(ass)); } catch (e) {}
    }
  }

  const persistAss = () => writeStore(STORE.ass, JSON.stringify(settings.ass));

  /* ===== 设置面板 DOM ===== */
  const settingsWrap = $('#settingsWrap');
  const settingsBtn = $('#settingsBtn');
  const settingsPanel = $('#settingsPanel');
  const setTheme = $('#setTheme');
  const setLanguage = $('#setLanguage');
  const setLineBreaks = $('#setLineBreaks');
  const resetStatus = $('#resetStatus');
  const resetConfirm = $('#resetConfirm');
  const assFont = $('#assFont');
  const assFontBtn = $('#assFontBtn');
  const assSize = $('#assSize');
  const assSizeVal = $('#assSizeVal');
  const assScheme = $('#assScheme');
  const assOutline = $('#assOutline');
  const assOutlineVal = $('#assOutlineVal');
  const assShadow = $('#assShadow');
  const assShadowVal = $('#assShadowVal');
  const assMargin = $('#assMargin');
  const assMarginVal = $('#assMarginVal');
  const assAlign = $('#assAlign');
  const assBold = $('#assBold');
  const overlayEl = $('.sub-overlay');

  const fmtNum = v => String(Math.round(Number(v) * 100) / 100);

  /* ===== 下拉面板：select 与字体选择共用 ===== */
  const selPop = document.createElement('div');
  selPop.className = 'sel-pop';
  selPop.id = 'selPop';
  selPop.setAttribute('role', 'listbox');
  selPop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(selPop);

  let popAnchor = null;

  const fieldToggleOf = anchor => (anchor && anchor.querySelector ? anchor.querySelector('.set-field-btn') : null);

  function positionPop() {
    if (!popAnchor) return;
    const rect = popAnchor.getBoundingClientRect();
    const edge = 8, gap = 6;
    selPop.style.width = 'max-content';
    selPop.style.minWidth = Math.min(rect.width, 300) + 'px';
    const box = selPop.getBoundingClientRect();
    const width = Math.min(box.width, window.innerWidth - edge * 2);
    const height = box.height;
    if (width < box.width) selPop.style.width = width + 'px';
    let top = rect.bottom + gap;
    let up = false;
    if (top + height > window.innerHeight - edge && rect.top - gap - height > edge) {
      top = rect.top - gap - height;
      up = true;
    }
    if (!up) top = Math.min(top, Math.max(edge, window.innerHeight - height - edge));
    let left = rect.left;
    if (left + width > window.innerWidth - edge) left = window.innerWidth - width - edge;
    selPop.style.top = Math.max(edge, top) + 'px';
    selPop.style.left = Math.max(edge, left) + 'px';
    selPop.classList.toggle('up', up);
  }

  function hidePop(restoreFocus) {
    if (!popAnchor) return;
    const anchor = popAnchor;
    popAnchor = null;
    selPop.classList.remove('open', 'up');
    selPop.setAttribute('aria-hidden', 'true');
    selPop.innerHTML = '';
    if (anchor.tagName === 'BUTTON') anchor.setAttribute('aria-expanded', 'false');
    const toggle = fieldToggleOf(anchor);
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    if (!restoreFocus) return;
    if (anchor.tagName === 'BUTTON') anchor.focus();
    else if (anchor === fontField) focusFontQuiet();
    else if (anchor.querySelector) {
      const input = anchor.querySelector('input');
      if (input) input.focus();
    }
  }

  function openPop(anchor, items, selected, onPick, opts) {
    const options = opts || {};
    const sameAnchor = popAnchor === anchor;
    if (popAnchor && !sameAnchor) hidePop(false);
    popAnchor = anchor;

    selPop.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'sel-empty';
      empty.textContent = options.emptyText || t('Cues.NoMatch');
      selPop.appendChild(empty);
    }

    let selectedBtn = null;
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sel-opt';
      btn.setAttribute('role', 'option');
      btn.dataset.value = item.value;
      btn.setAttribute('aria-selected', item.value === selected ? 'true' : 'false');
      if (item.dot) {
        const dot = document.createElement('span');
        dot.className = 'sel-dot';
        dot.style.background = item.dot.primary;
        dot.style.borderColor = item.dot.outline;
        btn.appendChild(dot);
      }
      const label = document.createElement('span');
      label.className = 'sel-opt-label';
      label.textContent = item.label;
      if (item.font) label.style.fontFamily = `"${String(item.font).replace(/["\\]/g, '')}", sans-serif`;
      btn.appendChild(label);
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const value = item.value;
        hidePop(false);
        onPick(value);
      });
      selPop.appendChild(btn);
      if (item.value === selected) selectedBtn = btn;
    });

    selPop.classList.add('open');
    selPop.setAttribute('aria-hidden', 'false');
    if (anchor.tagName === 'BUTTON') anchor.setAttribute('aria-expanded', 'true');
    const toggle = fieldToggleOf(anchor);
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    positionPop();
    if (selectedBtn) {
      selPop.scrollTop = Math.max(0, selectedBtn.offsetTop - selPop.clientHeight / 2 + selectedBtn.offsetHeight / 2);
    }
    if (options.focusItem !== false) {
      const target = selectedBtn || selPop.querySelector('.sel-opt');
      if (target) target.focus({ preventScroll: true });
    }
  }

  selPop.addEventListener('mousedown', e => e.preventDefault());
  selPop.addEventListener('keydown', e => {
    const opts = Array.prototype.slice.call(selPop.querySelectorAll('.sel-opt'));
    const index = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!opts.length) return;
      e.preventDefault();
      e.stopPropagation();
      const next = e.key === 'ArrowDown'
        ? Math.min(opts.length - 1, index + 1)
        : Math.max(0, index < 0 ? 0 : index - 1);
      opts[next].focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      if (!opts.length) return;
      e.preventDefault();
      e.stopPropagation();
      (e.key === 'Home' ? opts[0] : opts[opts.length - 1]).focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      hidePop(true);
    }
  });

  document.addEventListener('pointerdown', e => {
    if (!popAnchor) return;
    if (e.target.closest('#selPop')) return;
    if (popAnchor.contains(e.target)) return;
    hidePop(false);
  }, true);
  document.addEventListener('scroll', e => {
    if (!popAnchor) return;
    const target = e.target;
    if (target === selPop || (target.nodeType === 1 && selPop.contains(target))) return;
    if (target === document) { hidePop(false); return; }
    positionPop();
  }, true);
  window.addEventListener('resize', () => { if (popAnchor) hidePop(false); });

  function createSelect(el, getItems, initial) {
    const valueEl = el.querySelector('.sel-value');
    let value = initial || '';
    Object.defineProperty(el, 'value', {
      configurable: true,
      get: () => value,
      set: next => {
        value = next == null ? '' : String(next);
        render();
      }
    });
    function render() {
      const hit = getItems().find(item => item.value === value);
      if (valueEl) valueEl.textContent = hit ? hit.label : '';
    }
    el._refresh = render;
    el.addEventListener('click', e => {
      e.stopPropagation();
      if (popAnchor === el) { hidePop(true); return; }
      openPop(el, getItems(), value, next => {
        if (next === value) { render(); return; }
        value = next;
        render();
        el.dispatchEvent(new Event('change'));
      });
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        el.click();
      } else if (e.key === 'Escape' && popAnchor === el) {
        e.preventDefault();
        e.stopPropagation();
        hidePop(true);
      }
    });
    render();
    return el;
  }

  const languageItems = () => [
    { value: 'zh-CN', label: '中文' },
    { value: 'en-US', label: 'English' }
  ];
  const schemeItems = () => ASS_SCHEMES.map(item => ({
    value: item.id,
    label: t('Ass.Scheme.' + item.id),
    dot: item
  }));
  const alignItems = () => [
    { value: 'Bottom', label: t('Ass.Align.Bottom') },
    { value: 'Middle', label: t('Ass.Align.Middle') },
    { value: 'Top', label: t('Ass.Align.Top') }
  ];

  createSelect(setLanguage, languageItems, 'zh-CN');
  createSelect(assScheme, schemeItems, 'white-black');
  createSelect(assAlign, alignItems, 'Bottom');

  /* ===== 字体选择面板（与 select 同一套下拉） ===== */
  const fontField = assFont.closest('.set-field') || assFont;

  /* 程序性把焦点移回输入框时，不要顺带触发 focus 打开面板 */
  let fontFocusQuiet = false;
  function focusFontQuiet() {
    if (document.activeElement === assFont) return;
    fontFocusQuiet = true;
    assFont.focus();
    fontFocusQuiet = false;
  }

  const fontItems = filter => {
    const query = String(filter || '').trim().toLowerCase();
    return FONT_CHOICES
      .filter(name => !query || name.toLowerCase().includes(query))
      .map(name => ({ value: name, label: name, font: name }));
  };

  function openFontPop(filter) {
    openPop(fontField, fontItems(filter), assFont.value, name => {
      assFont.value = name;
      commitAss({ font: name });
    }, { focusItem: false, emptyText: t('Ass.FontNoMatch') });
  }

  assFont.addEventListener('focus', () => {
    if (fontFocusQuiet) return;
    openFontPop('');
  });
  assFont.addEventListener('click', () => {
    if (popAnchor !== fontField) openFontPop('');
  });
  assFont.addEventListener('input', () => {
    settings.ass.font = assFont.value;
    persistAss();
    applySubtitlePreview();
    openFontPop(assFont.value);
  });
  assFont.addEventListener('blur', () => { if (popAnchor === fontField) hidePop(false); });
  assFont.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (popAnchor !== fontField) openFontPop(assFont.value);
      const first = selPop.querySelector('.sel-opt');
      if (first) first.focus();
    } else if (e.key === 'Enter' && popAnchor === fontField) {
      const first = selPop.querySelector('.sel-opt');
      if (first) { e.preventDefault(); first.click(); }
    }
  });

  if (assFontBtn) {
    assFontBtn.addEventListener('mousedown', e => e.preventDefault());
    assFontBtn.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') e.stopPropagation();
    });
    assFontBtn.addEventListener('click', () => {
      if (popAnchor === fontField) { hidePop(true); return; }
      focusFontQuiet();
      openFontPop('');
    });
  }

  function syncSettingsControls() {
    const a = settings.ass;
    setTheme.checked = settings.theme === 'dark';
    setLanguage.value = settings.lang;
    setLineBreaks.checked = settings.preserveLineBreaks;
    assFont.value = a.font;
    assSize.value = a.size;
    assSizeVal.textContent = String(a.size);
    assScheme.value = a.scheme;
    assOutline.value = a.outline;
    assOutlineVal.textContent = fmtNum(a.outline);
    assShadow.value = a.shadow;
    assShadowVal.textContent = fmtNum(a.shadow);
    assMargin.value = a.margin;
    assMarginVal.textContent = String(a.margin);
    assAlign.value = a.align;
    assBold.checked = a.bold;
  }

  function setSettingsOpen(open) {
    settingsPanel.classList.toggle('open', open);
    settingsBtn.classList.toggle('active', open);
    settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      syncSettingsControls();
      resetConfirm.hidden = true;
    } else {
      hidePop(false);
    }
  }

  function applyTheme() {
    document.documentElement.dataset.theme = settings.theme;
  }

  function applyLanguage() {
    lang = settings.lang;
    document.documentElement.lang = lang;
    document.title = t('Shell.Title');
    applyI18n(document);
    syncSettingsControls();
    updateFileChip();
    renderList();
  }

  /* ===== 统一提示浮层 ===== */
  const tipEl = document.createElement('div');
  tipEl.className = 'ui-tooltip';
  tipEl.id = 'uiTooltip';
  tipEl.setAttribute('role', 'tooltip');
  tipEl.hidden = true;
  document.body.appendChild(tipEl);
  let tipTimer = 0, tipHideTimer = 0, tipRepositionTimer = 0, tipTarget = null;

  function tooltipTargetOf(el) {
    return el && el.closest ? el.closest('[data-tooltip], [title]') : null;
  }
  function placeTooltip(target) {
    const r = target.getBoundingClientRect();
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    const gap = 10;
    const above = r.top;
    const below = window.innerHeight - r.bottom;
    const placement = (above >= th + gap || above >= below) ? 'top' : 'bottom';
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
    let top = placement === 'top' ? r.top - th - gap : r.bottom + gap;
    top = Math.max(8, Math.min(top, window.innerHeight - th - 8));
    tipEl.dataset.placement = placement;
    tipEl.style.left = `${left}px`;
    tipEl.style.top = `${top}px`;
    tipEl.style.setProperty('--tip-x', `${Math.max(10, Math.min(tw - 10, r.left + r.width / 2 - left))}px`);
  }
  function showTooltip(target) {
    const text = target.dataset.tooltip || target.getAttribute('title');
    if (!text) return;
    clearTimeout(tipHideTimer);
    clearTimeout(tipRepositionTimer);
    tipTarget = target;
    tipEl.textContent = text;
    tipEl.hidden = false;
    tipEl.classList.remove('show');
    placeTooltip(target);
    void tipEl.offsetWidth;
    tipEl.classList.add('show');
    tipRepositionTimer = setTimeout(() => {
      if (tipTarget === target && !tipEl.hidden) placeTooltip(target);
    }, 180);
  }
  function hideTooltip() {
    clearTimeout(tipTimer);
    clearTimeout(tipRepositionTimer);
    tipTarget = null;
    tipEl.classList.remove('show');
    tipHideTimer = setTimeout(() => {
      if (!tipEl.classList.contains('show')) tipEl.hidden = true;
    }, 150);
  }
  document.addEventListener('pointerover', e => {
    const target = tooltipTargetOf(e.target);
    if (!target || target === tipTarget || target.disabled) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTooltip(target), 320);
  });
  document.addEventListener('pointerout', e => {
    const target = tooltipTargetOf(e.target);
    if (!target || (e.relatedTarget && target.contains(e.relatedTarget))) return;
    hideTooltip();
  });
  document.addEventListener('focusin', e => {
    const target = tooltipTargetOf(e.target);
    if (target) showTooltip(target);
  });
  document.addEventListener('focusout', hideTooltip);
  document.addEventListener('pointerdown', hideTooltip);
  window.addEventListener('scroll', hideTooltip, true);
  window.addEventListener('resize', hideTooltip);
  settingsPanel.addEventListener('transitionend', () => {
    if (tipTarget && settingsPanel.contains(tipTarget)) placeTooltip(tipTarget);
  });

  /* ===== 字幕预览：与 ASS 导出样式同源 ===== */
  function mediaArea() {
    const w = videoWrap.clientWidth || 0;
    const h = videoWrap.clientHeight || 0;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (state.hasMedia && vw > 0 && vh > 0) {
      const s = Math.min(w / vw, h / vh);
      return { w: vw * s, h: vh * s, padTop: (h - vh * s) / 2, padX: (w - vw * s) / 2 };
    }
    return { w, h, padTop: 0, padX: 0 };
  }

  const rgbaOf = (hex, alpha) => {
    const text = String(hex || '#000000').replace('#', '');
    const r = parseInt(text.slice(0, 2), 16) || 0;
    const g = parseInt(text.slice(2, 4), 16) || 0;
    const b = parseInt(text.slice(4, 6), 16) || 0;
    return `rgba(${r},${g},${b},${(Math.max(0, Math.min(255, alpha)) / 255).toFixed(3)})`;
  };

  function applySubtitlePreview() {
    if (!overlayEl) return;
    const area = mediaArea();
    if (area.w < 2 || area.h < 2) return;
    const a = settings.ass;
    const scheme = getScheme(a.scheme);
    const scale = area.h / 1080;
    const padTop = Math.max(0, area.padTop);
    const side = 60 * scale;
    const margin = Math.max(0, a.margin) * scale;
    const fontSize = Math.max(9, a.size * scale);
    const family = String(a.font || defaultFontName()).replace(/["\\]/g, '');

    overlayEl.style.fontFamily =
      `"${family}", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    overlayEl.style.fontSize = fontSize.toFixed(2) + 'px';
    overlayEl.style.fontWeight = a.bold ? '700' : '500';
    overlayEl.style.color = scheme.primary;
    overlayEl.style.width = Math.max(20, area.w - side * 2).toFixed(1) + 'px';
    overlayEl.style.left = (area.padX + area.w / 2).toFixed(1) + 'px';
    overlayEl.style.transform = 'translateX(-50%)';
    overlayEl.style.textAlign = 'center';
    overlayEl.style.lineHeight = '1.32';

    if (a.align === 'Top') {
      overlayEl.style.top = (padTop + margin).toFixed(1) + 'px';
      overlayEl.style.bottom = 'auto';
    } else if (a.align === 'Middle') {
      overlayEl.style.top = (padTop + area.h / 2).toFixed(1) + 'px';
      overlayEl.style.bottom = 'auto';
      overlayEl.style.transform = 'translate(-50%, -50%)';
    } else {
      overlayEl.style.top = 'auto';
      overlayEl.style.bottom = (padTop + margin).toFixed(1) + 'px';
    }

    const shadows = [];
    const outlineWidth = Math.max(0, a.outline) * scale;
    if (outlineWidth > 0.05) {
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const angle = (Math.PI * 2 * i) / steps;
        shadows.push(`${(Math.cos(angle) * outlineWidth).toFixed(2)}px ${(Math.sin(angle) * outlineWidth).toFixed(2)}px 0 ${scheme.outline}`);
      }
    }
    const shadowOffset = Math.max(0, a.shadow) * scale;
    if (shadowOffset > 0.05) {
      shadows.push(`${shadowOffset.toFixed(2)}px ${shadowOffset.toFixed(2)}px 0 ${rgbaOf(scheme.back, scheme.alpha)}`);
    }
    overlayEl.style.textShadow = shadows.length ? shadows.join(',') : 'none';
  }

  /* ===== 设置面板交互 ===== */
  function commitAss(patch, refresh) {
    Object.assign(settings.ass, patch);
    settings.ass = sanitizeAss(settings.ass);
    persistAss();
    if (refresh) syncSettingsControls();
    applySubtitlePreview();
  }

  function bindAssRange(input, label, key, render) {
    input.addEventListener('input', () => {
      const value = Number(input.value);
      settings.ass[key] = value;
      persistAss();
      label.textContent = render ? render(value) : fmtNum(value);
      applySubtitlePreview();
    });
  }

  function resetAllSettings() {
    Object.keys(STORE).forEach(key => removeStore(STORE[key]));
    settings.theme = 'dark';
    settings.lang = defaultLang();
    settings.preserveLineBreaks = true;
    settings.ass = defaultAss();
    state.snap = true;
    document.documentElement.style.setProperty('--panelW', DEFAULT_PANEL_W + 'px');
    document.documentElement.style.setProperty('--tlH', DEFAULT_TL_H + 'px');
    const speedSelect = $('#speed');
    speedSelect.value = '1';
    state.speed = 1;
    if (state.hasMedia) { try { video.playbackRate = 1; } catch (e) {} }
    applyTheme();
    applyLanguage();
    applySubtitlePreview();
    renderTimeline();
    resetStatus.textContent = t('Settings.ResetDone');
  }

  settingsBtn.addEventListener('click', e => {
    e.stopPropagation();
    setClearConfirmOpen(false);
    setSettingsOpen(!settingsPanel.classList.contains('open'));
  });
  settingsPanel.addEventListener('click', e => e.stopPropagation());
  $('#settingsClose').addEventListener('click', () => setSettingsOpen(false));
  document.addEventListener('click', e => {
    if (e.target.closest('#settingsWrap') || e.target.closest('#selPop')) return;
    setSettingsOpen(false);
  });

  setTheme.addEventListener('change', () => {
    settings.theme = setTheme.checked ? 'dark' : 'light';
    writeStore(STORE.theme, settings.theme);
    applyTheme();
  });

  setLanguage.addEventListener('change', () => {
    settings.lang = setLanguage.value === 'en-US' ? 'en-US' : 'zh-CN';
    writeStore(STORE.lang, settings.lang);
    applyLanguage();
  });

  setLineBreaks.addEventListener('change', () => {
    settings.preserveLineBreaks = setLineBreaks.checked;
    writeStore(STORE.linebreaks, settings.preserveLineBreaks ? '1' : '0');
  });

  assFont.addEventListener('change', () => {
    if (!assFont.value.trim()) {
      assFont.value = settings.ass.font;
      return;
    }
    commitAss({ font: assFont.value.trim() });
  });

  bindAssRange(assSize, assSizeVal, 'size', v => String(Math.round(v)));
  bindAssRange(assOutline, assOutlineVal, 'outline', fmtNum);
  bindAssRange(assShadow, assShadowVal, 'shadow', fmtNum);
  bindAssRange(assMargin, assMarginVal, 'margin', v => String(Math.round(v)));

  assScheme.addEventListener('change', () => {
    const scheme = getScheme(assScheme.value);
    settings.ass.scheme = scheme.id;
    settings.ass.shadow = scheme.shadow;
    persistAss();
    assShadow.value = scheme.shadow;
    assShadowVal.textContent = fmtNum(scheme.shadow);
    applySubtitlePreview();
  });

  assAlign.addEventListener('change', () => commitAss({ align: assAlign.value }));
  assBold.addEventListener('change', () => commitAss({ bold: assBold.checked }));

  $('#assResetBtn').addEventListener('click', () => {
    settings.ass = defaultAss();
    persistAss();
    syncSettingsControls();
    applySubtitlePreview();
  });

  $('#resetAllBtn').addEventListener('click', () => {
    resetStatus.textContent = '';
    resetConfirm.hidden = false;
  });
  $('#resetCancelBtn').addEventListener('click', () => { resetConfirm.hidden = true; });
  $('#resetConfirmBtn').addEventListener('click', () => {
    resetConfirm.hidden = true;
    resetAllSettings();
  });

  /* 全局配置（public/config.js，构建后为 dist/config.js）：可覆盖「关于」里的链接 */
  (() => {
    const about = (APP_CONFIG && APP_CONFIG.about) || {};
    document.querySelectorAll('.set-links [data-link-key]').forEach(btn => {
      const href = about[btn.dataset.linkKey];
      const configured = typeof href === 'string' && href.trim();
      if (configured) btn.dataset.href = href.trim();
      if (btn.dataset.linkKey === 'offline') btn.hidden = !configured;
      btn.addEventListener('click', () => {
        if (!btn.dataset.href) return;
        window.open(btn.dataset.href, '_blank', 'noopener,noreferrer');
      });
    });
  })();

  window.addEventListener('resize', applySubtitlePreview);

  function initSettings() {
    loadSettings();
    applyTheme();
    applyLanguage();
  }

  const MAX_ZOOM = 80;
  const SNAP_PIXELS = 7;
  const FRAME = 1 / 25;
  const MIN_PANEL = 300, MAX_PANEL = 720;
  const MIN_TL = 72, MAX_TL = 320;

  const state = {
    cues: [],
    duration: 0,
    currentTime: 0,
    selectedId: null,
    seq: 1,
    hasMedia: false,
    audioOnly: false,
    mediaName: '',
    fileName: '',
    isDirty: false,
    snap: true,
    playing: false,
    speed: 1,
    query: '',
    view: { start: 0, span: 1 },
  };
  const view = state.view;

  const getCue = id => state.cues.find(c => c.id === id);
  const newId = () => 'c' + (state.seq++);
  const sortedCues = () => [...state.cues].sort((a, b) => a.start - b.start);
  const baseName = () => (state.fileName || '').replace(/\.[^.]+$/, '');

  function showError(msg) {
    if (!msg) { errorBar.hidden = true; errorBar.textContent = ''; return; }
    errorBar.textContent = msg;
    errorBar.hidden = false;
  }
  function markDirty() {
    state.isDirty = true;
    fileChip.classList.add('is-dirty');
    updateSaveEnabled();
  }
  function markClean() {
    state.isDirty = false;
    fileChip.classList.remove('is-dirty');
    updateSaveEnabled();
  }
  function updateSaveEnabled() {
    // 与桌面版一致：有字幕即可保存；未保存的改动仍由标题旁的 * 标记
    const has = state.cues.length > 0;
    saveBtn.disabled = !has;
    saveAsBtn.disabled = !has;
    // 清空工作区在只有媒体、还没有字幕时也可用
    const hasWork = has || state.hasMedia || !!state.fileName;
    clearBtn.disabled = !hasWork;
    if (!hasWork) setClearConfirmOpen(false);
  }
  function updateFileChip() {
    fileNameEl.textContent = state.fileName || t('App.Untitled');
    fileChip.classList.toggle('is-dirty', state.isDirty);
  }

  /* ===== 时间轴视图 / 缩放 ===== */
  function minSpan() {
    const d = state.duration || 1;
    return Math.min(d, Math.max(0.25, d / MAX_ZOOM));
  }
  function clampView() {
    const d = state.duration || 1;
    view.span = Math.max(minSpan(), Math.min(view.span, d));
    if (view.span >= d - 1e-6) { view.span = d; view.start = 0; return; }
    view.start = Math.max(0, Math.min(view.start, d - view.span));
  }
  const xPercent = t => (t - view.start) / view.span * 100;
  function timeAtClientX(clientX) {
    const r = track.getBoundingClientRect();
    if (!r.width) return view.start;
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return view.start + ratio * view.span;
  }
  function setZoom(newSpan, anchorTime) {
    const d = state.duration || 1;
    newSpan = Math.max(minSpan(), Math.min(newSpan, d));
    const anchor = (anchorTime == null) ? (view.start + view.span / 2) : anchorTime;
    const ratio = (anchor - view.start) / view.span;
    view.start = anchor - ratio * newSpan;
    view.span = newSpan;
    clampView();
  }
  function updateZoomUI() {
    const d = state.duration || 1;
    const z = d / view.span;
    const v = Math.round(1000 * Math.log(z) / Math.log(MAX_ZOOM));
    zoomSlider.value = Math.max(0, Math.min(1000, v));
    zoomVal.textContent = (z >= 9.95 ? String(Math.round(z)) : z.toFixed(1)) + '×';
  }
  function ensureVisible(t) {
    if (t >= view.start && t <= view.start + view.span) return;
    view.start = t - view.span * 0.5;
    clampView();
    renderRuler(); renderBlocks(); renderScrollbar(); updateZoomUI();
  }
  function autoFollow(t) {
    const end = view.start + view.span;
    if (t >= view.start && t <= end - view.span * 0.08) return;
    view.start = t - view.span * 0.15;
    clampView();
    renderRuler(); renderBlocks(); renderScrollbar();
  }

  /* ===== 渲染：列表 ===== */
  function cueMatches(cue) {
    const q = state.query;
    if (!q) return true;
    const hay = (cue.text + ' ' + formatTime(cue.start) + ' ' + formatTime(cue.end)).toLowerCase();
    return hay.includes(q);
  }

  function renderList() {
    const scrollTop = cueList.scrollTop;
    cueList.innerHTML = '';
    let shown = 0;
    state.cues.forEach((cue, i) => {
      if (!cueMatches(cue)) return;
      shown++;
      const row = document.createElement('div');
      row.className = 'cue' + (cue.id === state.selectedId ? ' active' : '');
      row.dataset.id = cue.id;
      row.innerHTML = `
        <div class="cue-top">
          <span class="idx">${i + 1}</span>
          <input class="t-time t-start" value="${formatTime(cue.start)}" spellcheck="false">
          <span class="arrow">→</span>
          <input class="t-time t-end" value="${formatTime(cue.end)}" spellcheck="false">
          <div class="cue-btns">
            <button class="mini" data-act="seek" data-tooltip="${escapeHtml(t('Cues.SeekHere'))}" aria-label="${escapeHtml(t('Cues.SeekHere'))}"><svg class="icon"><use href="#i-play"/></svg></button>
            <button class="mini danger" data-act="del" data-tooltip="${escapeHtml(t('Common.Delete'))}" aria-label="${escapeHtml(t('Common.Delete'))}"><svg class="icon"><use href="#i-dismiss"/></svg></button>
          </div>
        </div>
        <textarea class="t-text" rows="1" spellcheck="false" placeholder="${escapeHtml(t('Cues.TextPlaceholder'))}">${escapeHtml(cue.text)}</textarea>
        <div class="cue-warn">${escapeHtml(t('Cues.EndAfterStart'))}</div>
      `;
      if (cue.end <= cue.start) row.classList.add('warn');
      cueList.appendChild(row);
      autoGrow(row.querySelector('.t-text'));
    });
    if (state.query && shown === 0) {
      const empty = document.createElement('div');
      empty.className = 'panel-empty';
      empty.textContent = t('Cues.NoMatch');
      cueList.appendChild(empty);
    }
    cueCount.textContent = state.query ? (shown + '/' + state.cues.length) : String(state.cues.length);
    cueList.scrollTop = scrollTop;
    updateSaveEnabled();
  }

  /* ===== 渲染：时间轴 ===== */
  function positionBlock(cue, el) {
    el.style.left = xPercent(cue.start) + '%';
    el.style.width = Math.max(0.35, (cue.end - cue.start) / view.span * 100) + '%';
  }
  function renderBlocks() {
    blocks.innerHTML = '';
    for (const cue of state.cues) {
      const el = document.createElement('div');
      el.className = 'block' + (cue.id === state.selectedId ? ' active' : '');
      el.dataset.id = cue.id;
      el.innerHTML = `
        <span class="handle left" data-side="left" data-tooltip="${escapeHtml(t('Timeline.StartHandleTip'))}" aria-label="${escapeHtml(t('Timeline.StartHandleTip'))}"></span>
        <span class="blabel">${escapeHtml(cue.text || '—')}</span>
        <span class="handle right" data-side="right" data-tooltip="${escapeHtml(t('Timeline.EndHandleTip'))}" aria-label="${escapeHtml(t('Timeline.EndHandleTip'))}"></span>
      `;
      positionBlock(cue, el);
      blocks.appendChild(el);
    }
  }
  function tickLabel(t, step) {
    if (t < 0) t = 0;
    if (step < 1) {
      const m = Math.floor(t / 60);
      const s = t - m * 60;
      const dec = step < 0.1 ? 2 : 1;
      return `${m}:${s.toFixed(dec).padStart(dec + 2, '0')}`;
    }
    return shortTime(t);
  }
  function renderRuler() {
    ruler.innerHTML = '';
    const steps = [0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
    const step = steps.find(s => s >= view.span / 9) || 7200;
    const end = view.start + view.span;
    const firstIdx = Math.ceil(view.start / step - 1e-9);
    for (let i = firstIdx; ; i++) {
      const t = i * step;
      if (t > end + 1e-9) break;
      const el = document.createElement('div');
      el.className = 'tick';
      el.style.left = xPercent(t) + '%';
      el.textContent = tickLabel(t, step);
      ruler.appendChild(el);
    }
  }
  function renderScrollbar() {
    const d = state.duration || 1;
    hthumb.style.width = Math.max(2.5, view.span / d * 100) + '%';
    hthumb.style.left = (view.start / d * 100) + '%';
    hscroll.style.opacity = view.span >= d - 1e-6 ? 0.35 : 1;
  }
  function renderTimeline() {
    clampView();
    renderRuler();
    renderBlocks();
    renderScrollbar();
    updateZoomUI();
    updatePlayhead();
  }

  function updateDuration() {
    const mediaDuration = state.hasMedia && isFinite(video.duration) && video.duration > 0
      ? video.duration : 0;
    const last = state.cues.reduce((m, c) => Math.max(m, c.end), 0);
    const d = Math.max(mediaDuration, last);
    if (Math.abs(d - state.duration) > 0.001) {
      const wasFull = state.duration <= 0 || view.span >= state.duration - 1e-6;
      state.duration = d;
      if (wasFull) { view.span = d || 1; view.start = 0; }
      clampView();
      renderTimeline();
      updateTimeLabel();
    }
  }

  function updatePlayhead() {
    const p = xPercent(state.currentTime);
    playhead.style.left = p + '%';
    playhead.style.opacity = (p < -0.3 || p > 100.3) ? 0 : 1;
    seekBar.value = state.duration > 0 ? (state.currentTime / state.duration) * 1000 : 0;
  }
  function updateTimeLabel() {
    timeLabel.textContent = `${formatTime(state.currentTime)} / ${formatTime(state.duration)}`;
  }
  function currentTextAt(t) {
    return state.cues
      .filter(c => t >= c.start && t < c.end)
      .map(c => c.text)
      .filter(Boolean)
      .join('\n');
  }
  function updateOverlay() {
    overlayText.textContent = currentTextAt(state.currentTime);
  }

  function setPlaying(on) {
    state.playing = on;
    const use = playBtn.querySelector('use');
    if (use) use.setAttribute('href', on ? '#i-pause' : '#i-play');
  }
  let rafId = 0, lastTs = 0;
  function startLoop() {
    cancelAnimationFrame(rafId);
    lastTs = 0;
    const step = ts => {
      if (lastTs) {
        const dt = (ts - lastTs) / 1000;
        if (state.playing) {
          if (state.hasMedia) {
            state.currentTime = video.currentTime;
          } else {
            state.currentTime += dt * state.speed;
            if (state.currentTime >= state.duration) {
              state.currentTime = state.duration;
              setPlaying(false);
            }
          }
        }
      }
      lastTs = ts;
      tickUI();
      if (state.playing) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }
  function stopLoop() { cancelAnimationFrame(rafId); }
  function tickUI() {
    if (state.playing && !drag && !scrollDrag && !scrubbing) autoFollow(state.currentTime);
    if (state.playing) followPlayhead();
    updatePlayhead();
    updateTimeLabel();
    updateOverlay();
  }
  function seekTo(t) {
    t = Math.max(0, Math.min(t, state.duration));
    state.currentTime = t;
    if (state.hasMedia) { try { video.currentTime = t; } catch (e) {} }
    ensureVisible(t);
    updatePlayhead();
    updateTimeLabel();
    updateOverlay();
    followPlayhead();
  }

  /* ===== 选择 / 增删 ===== */
  function selectCue(id, opts = {}) {
    const reveal = opts.reveal !== false;
    state.selectedId = id;
    const row = cueList.querySelector(`.cue[data-id="${id}"]`);
    [...cueList.children].forEach(r => r.classList.toggle('active', r.dataset.id === id));
    [...blocks.children].forEach(b => b.classList.toggle('active', b.dataset.id === id));
    if (row) row.scrollIntoView({ block: 'nearest' });
    if (reveal) {
      const cue = getCue(id);
      if (cue) ensureVisible(cue.start);
    }
  }

  function followPlayhead() {
    if (!state.cues.length) return;
    const t = state.currentTime;
    let target = state.cues.find(c => t >= c.start && t < c.end);
    if (!target) target = sortedCues().find(c => c.start > t);
    if (!target || target.id === state.selectedId) return;
    if (state.query && !cueMatches(target)) return;
    selectCue(target.id, { reveal: false });
  }
  function addCue(startTime) {
    const start = Math.max(0, startTime != null ? startTime : state.currentTime);
    pushUndo();
    const cue = { id: newId(), start, end: Math.min(start + 2, Math.max(start + 0.2, state.duration)), text: '' };
    let index = 0;
    while (index < state.cues.length && state.cues[index].start <= cue.start) index++;
    state.cues.splice(index, 0, cue);
    state.selectedId = cue.id;
    ensureVisible(start);
    renderList();
    renderBlocks();
    updateDuration();
    updateOverlay();
    updateEmptyState();
    markDirty();
    const ta = cueList.querySelector(`.cue[data-id="${cue.id}"] .t-text`);
    if (ta) { ta.focus(); ta.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function removeCue(id) {
    const idx = state.cues.findIndex(c => c.id === id);
    if (idx < 0) return;
    pushUndo();
    state.cues.splice(idx, 1);
    if (state.selectedId === id) {
      state.selectedId = state.cues.length ? state.cues[Math.min(idx, state.cues.length - 1)].id : null;
    }
    renderList();
    renderBlocks();
    updateDuration();
    updateOverlay();
    updateEmptyState();
    markDirty();
  }

  /* ===== 编辑历史 ===== */
  const undoStack = [];
  const redoStack = [];
  const MAX_UNDO = 60;
  function snapshot() {
    return {
      cues: state.cues.map(c => ({ id: c.id, start: c.start, end: c.end, text: c.text })),
      selectedId: state.selectedId,
    };
  }
  function applySnapshot(snap) {
    const ids = new Set(snap.cues.map(c => c.id));
    for (let i = state.cues.length - 1; i >= 0; i--) {
      if (!ids.has(state.cues[i].id)) state.cues.splice(i, 1);
    }
    snap.cues.forEach((want, i) => {
      let item = state.cues.find(c => c.id === want.id);
      if (!item) {
        item = { id: want.id, start: want.start, end: want.end, text: want.text };
        state.cues.splice(Math.min(i, state.cues.length), 0, item);
        const num = parseInt(want.id.slice(1), 10);
        if (isFinite(num) && num >= state.seq) state.seq = num + 1;
      } else {
        const cur = state.cues.indexOf(item);
        if (cur !== i) { state.cues.splice(cur, 1); state.cues.splice(i, 0, item); }
        item.start = want.start;
        item.end = want.end;
        item.text = want.text;
      }
    });
    state.selectedId = snap.selectedId && state.cues.some(c => c.id === snap.selectedId)
      ? snap.selectedId
      : (state.cues[0] ? state.cues[0].id : null);
    renderList();
    renderBlocks();
    updateDuration();
    updateOverlay();
    updateEmptyState();
    textEditCue = null;
    textEditAt = 0;
    updateHistoryButtons();
  }
  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    applySnapshot(undoStack.pop());
    markDirty();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    applySnapshot(redoStack.pop());
    markDirty();
  }
  function updateHistoryButtons() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
  }

  /* ===== 列表交互 ===== */
  let textEditCue = null;
  let textEditAt = 0;
  cueList.addEventListener('input', e => {
    const ta = e.target.closest('.t-text');
    if (!ta) return;
    const row = ta.closest('.cue');
    const cue = getCue(row.dataset.id);
    if (!cue) return;
    if (textEditCue !== cue.id || Date.now() - textEditAt > 800) pushUndo();
    textEditCue = cue.id;
    textEditAt = Date.now();
    cue.text = ta.value;
    autoGrow(ta);
    const b = blocks.querySelector(`.block[data-id="${cue.id}"] .blabel`);
    if (b) b.textContent = cue.text || '—';
    updateOverlay();
    markDirty();
  });
  cueList.addEventListener('change', e => {
    const input = e.target.closest('.t-time');
    if (!input) return;
    const row = input.closest('.cue');
    const cue = getCue(row.dataset.id);
    if (!cue) return;
    const isStart = input.classList.contains('t-start');
    const val = parseTime(input.value);
    if (val == null) { input.value = formatTime(isStart ? cue.start : cue.end); return; }
    if (isStart) cue.start = Math.max(0, Math.min(val, cue.end - 0.05));
    else cue.end = Math.max(val, cue.start + 0.05);
    input.value = formatTime(isStart ? cue.start : cue.end);
    row.classList.toggle('warn', cue.end <= cue.start);
    const el = blocks.querySelector(`.block[data-id="${cue.id}"]`);
    if (el) positionBlock(cue, el);
    updateDuration();
    updateOverlay();
    markDirty();
  });
  cueList.addEventListener('click', e => {
    const row = e.target.closest('.cue');
    if (!row) return;
    const cue = getCue(row.dataset.id);
    if (!cue) return;
    const actEl = e.target.closest('[data-act]');
    const act = actEl ? actEl.dataset.act : null;
    if (act === 'del') { removeCue(cue.id); return; }
    if (act === 'seek') {
      selectCue(cue.id, { reveal: false });
      seekTo(cue.start);
      if (!state.playing) togglePlay();
      return;
    }
    selectCue(cue.id, { reveal: false });
    seekTo(cue.start);
  });
  cueList.addEventListener('focusin', e => {
    const row = e.target.closest('.cue');
    if (row) selectCue(row.dataset.id, { reveal: false });
  });
  cueList.addEventListener('focusout', e => {
    if (e.target.closest('.t-text')) { textEditCue = null; textEditAt = 0; }
  });
  cueList.addEventListener('keydown', e => {
    const ta = e.target.closest('.t-text');
    if (!ta) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const cue = getCue(ta.closest('.cue').dataset.id);
      addCue(cue ? cue.end : state.currentTime);
    }
  });

  /* ===== 时间轴拖拽 ===== */
  let drag = null;
  let scrubbing = false;
  let scrollDrag = null;
  let dragPushed = false;

  blocks.addEventListener('pointerdown', e => {
    const el = e.target.closest('.block');
    if (!el) return;
    const cue = getCue(el.dataset.id);
    if (!cue) return;
    e.preventDefault();
    e.stopPropagation();
    selectCue(cue.id, { reveal: false });
    const rect = el.getBoundingClientRect();
    const handle = e.target.closest('.handle');
    let mode = 'move';
    if (handle) mode = handle.dataset.side === 'left' ? 'start' : 'end';
    else {
      const offX = e.clientX - rect.left;
      const edge = Math.min(9, rect.width / 3);
      if (offX < edge) mode = 'start';
      else if (offX > rect.width - edge) mode = 'end';
    }
    drag = { cue, el, mode, startX: e.clientX, oStart: cue.start, oEnd: cue.end };
    dragPushed = true;
    pushUndo();
    el.classList.add('dragging');
  });

  track.addEventListener('pointerdown', e => {
    if (e.target.closest('.block')) return;
    scrubbing = true;
    seekFromEvent(e);
  });
  ruler.addEventListener('pointerdown', e => {
    scrubbing = true;
    seekFromEvent(e);
  });
  playheadGrip.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    scrubbing = true;
    seekFromEvent(e);
  });
  function seekFromEvent(e) {
    const r = track.getBoundingClientRect();
    if (!r.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    seekTo(view.start + ratio * view.span);
  }

  function snapTimes(cue, mode, start, end) {
    const width = track.getBoundingClientRect().width;
    if (!width) return [start, end];
    const tolerance = SNAP_PIXELS / width * Math.max(0.001, view.span);
    const targets = [state.currentTime];
    for (const other of state.cues) {
      if (other.id === cue.id) continue;
      targets.push(other.start, other.end);
    }
    const snapWithShift = t => {
      let best = t, bestDist = tolerance;
      for (const target of targets) {
        const d = Math.abs(target - t);
        if (d < bestDist) { bestDist = d; best = target; }
      }
      return { value: best, shift: best - t };
    };
    if (mode === 'start') {
      start = snapWithShift(start).value;
    } else if (mode === 'end') {
      end = snapWithShift(end).value;
    } else {
      const s = snapWithShift(start), e2 = snapWithShift(end);
      const as = Math.abs(s.shift), ae = Math.abs(e2.shift);
      if (as > 0 && (ae <= 0 || as <= ae)) { end = s.value + (end - start); start = s.value; }
      else if (ae > 0) { start = e2.value - (end - start); end = e2.value; }
    }
    if (start < 0) { end -= start; start = 0; }
    return [start, Math.max(start + 0.1, end)];
  }

  window.addEventListener('pointermove', e => {
    if (scrollDrag) {
      const d = state.duration || 1;
      const dt = (e.clientX - scrollDrag.x) / (scrollDrag.w || 1) * d;
      view.start = scrollDrag.start + dt;
      renderTimeline();
      return;
    }
    if (scrubbing) { seekFromEvent(e); return; }
    if (!drag) return;
    const w = track.getBoundingClientRect().width || 1;
    const dt = (e.clientX - drag.startX) / w * view.span;
    const { cue, mode, oStart, oEnd } = drag;
    const len = oEnd - oStart;
    const snap = v => Math.round(v * 100) / 100;
    let start = oStart, end = oEnd;
    if (mode === 'move') {
      start = snap(oStart + dt);
      start = Math.max(0, Math.min(start, state.duration - len));
      end = start + len;
    } else if (mode === 'start') {
      start = Math.max(0, Math.min(snap(oStart + dt), cue.end - 0.1));
      end = cue.end;
    } else {
      start = cue.start;
      end = Math.max(cue.start + 0.1, snap(oEnd + dt));
    }
    if (state.snap) [start, end] = snapTimes(cue, mode, start, end);
    cue.start = start;
    cue.end = Math.max(start + 0.1, end);
    positionBlock(cue, drag.el);
    const row = cueList.querySelector(`.cue[data-id="${cue.id}"]`);
    if (row) {
      row.querySelector('.t-start').value = formatTime(cue.start);
      row.querySelector('.t-end').value = formatTime(cue.end);
    }
    updateOverlay();
  });

  window.addEventListener('pointerup', () => {
    scrubbing = false;
    scrollDrag = null;
    if (!drag) return;
    drag.el.classList.remove('dragging');
    drag = null;
    dragPushed = false;
    updateDuration();
    markDirty();
  });

  /* ===== 滚动条拖动 ===== */
  hscroll.addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = hscroll.getBoundingClientRect();
    const d = state.duration || 1;
    if (e.target !== hthumb) {
      const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      view.start = ratio * d - view.span / 2;
      clampView();
      renderTimeline();
    }
    scrollDrag = { x: e.clientX, start: view.start, w: r.width };
  });

  /* ===== 滚轮缩放 / 平移 ===== */
  timelineEl.addEventListener('wheel', e => {
    if (e.target.closest('input')) return;
    if (e.target.closest('.hscroll')) return;
    e.preventDefault();
    if (e.shiftKey) {
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      view.start += delta / 400 * view.span;
      clampView();
    } else {
      const anchor = timeAtClientX(e.clientX);
      const factor = Math.exp(e.deltaY * 0.0012);
      setZoom(view.span * factor, anchor);
    }
    renderTimeline();
  }, { passive: false });

  /* ===== 缩放控件 ===== */
  zoomSlider.addEventListener('input', () => {
    const z = Math.pow(MAX_ZOOM, Number(zoomSlider.value) / 1000);
    setZoom((state.duration || 1) / z, view.start + view.span / 2);
    renderTimeline();
  });
  const zoomIn = () => { setZoom(view.span / 1.6); renderTimeline(); };
  const zoomOut = () => { setZoom(view.span * 1.6); renderTimeline(); };
  const fitAll = () => { view.span = state.duration || 1; view.start = 0; clampView(); renderTimeline(); };
  $('#zoomIn').addEventListener('click', zoomIn);
  $('#zoomOut').addEventListener('click', zoomOut);
  $('#fitBtn').addEventListener('click', fitAll);
  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);
  snapBtn.addEventListener('click', () => {
    state.snap = !state.snap;
    snapBtn.classList.toggle('active', state.snap);
    try { localStorage.setItem('subeditor-snap', state.snap ? '1' : '0'); } catch (e) {}
  });

  /* ===== 播放器 ===== */
  function togglePlay() {
    if (state.hasMedia) {
      if (video.paused) {
        if (state.currentTime >= state.duration - 0.01) seekTo(0);
        video.play().catch(() => {});
      } else {
        video.pause();
      }
      return;
    }
    if (state.playing) {
      setPlaying(false);
      stopLoop();
      tickUI();
    } else {
      if (state.currentTime >= state.duration - 0.01) seekTo(0);
      setPlaying(true);
      startLoop();
    }
  }
  playBtn.addEventListener('click', togglePlay);
  videoWrap.addEventListener('click', () => {
    if (!state.hasMedia) return;
    togglePlay();
  });
  video.addEventListener('play', () => { setPlaying(true); startLoop(); });
  video.addEventListener('pause', () => { setPlaying(false); stopLoop(); tickUI(); });
  video.addEventListener('ended', () => { setPlaying(false); stopLoop(); tickUI(); });
  video.addEventListener('timeupdate', () => { if (!state.playing) tickUI(); });
  video.addEventListener('seeked', tickUI);
  video.addEventListener('loadedmetadata', () => {
    state.audioOnly = video.videoWidth === 0;
    audioHint.style.display = state.audioOnly ? 'flex' : 'none';
    video.style.display = state.audioOnly ? 'none' : 'block';
    updateDuration();
    seekTo(0);
    updateEmptyState();
    applySubtitlePreview();
  });
  video.addEventListener('error', () => {
    showError(t('Error.MediaLoad'));
    state.hasMedia = false;
    state.audioOnly = false;
    videoWrap.classList.remove('has-media');
    updateEmptyState();
    updateSaveEnabled();
    updateDuration();
    applySubtitlePreview();
  });
  seekBar.addEventListener('input', () => {
    seekTo(Number(seekBar.value) / 1000 * state.duration);
  });
  $('#speed').addEventListener('change', e => {
    state.speed = Number(e.target.value);
    if (state.hasMedia) { try { video.playbackRate = state.speed; } catch (err) {} }
  });

  function updateEmptyState() {
    const show = !state.hasMedia && state.cues.length === 0;
    emptyHint.style.display = show ? 'flex' : 'none';
  }

  function loadMedia(file) {
    if (!file) return;
    if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(file);
    video.style.display = 'block';
    state.hasMedia = true;
    videoWrap.classList.add('has-media');
    state.mediaName = file.name;
    audioName.textContent = file.name;
    audioHint.style.display = 'none';
    video.playbackRate = state.speed;
    showError(null);
    updateEmptyState();
    updateSaveEnabled();
    updateDuration();
    video.load();
  }
  $('#videoInput').addEventListener('change', e => { loadMedia(e.target.files[0]); e.target.value = ''; });

  /* ===== 解析字幕 ===== */
  const TIME_RE = '((?:\\d{1,3}:)?\\d{1,2}:\\d{2}[.,]\\d{1,3})';
  const CUE_TIME_RE = new RegExp(TIME_RE + '\\s*-->\\s*' + TIME_RE);

  function parseSrtVtt(raw) {
    const text = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    const out = [];
    for (const chunk of text.split(/\n{2,}/)) {
      const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
      if (!lines.length) continue;
      if (/^WEBVTT/i.test(lines[0])) continue;
      if (/^(NOTE|STYLE|REGION)\b/i.test(lines[0])) continue;
      let i = 0;
      if (/^\d+$/.test(lines[0])) i = 1;
      const m = (lines[i] || '').match(CUE_TIME_RE);
      if (!m) continue;
      const start = parseTime(m[1]);
      const end = parseTime(m[2]);
      if (start == null || end == null) continue;
      const sep = settings.preserveLineBreaks ? '\n' : ' ';
      const body = lines.slice(i + 1).join(sep).replace(/<[^>]+>/g, '').trim();
      if (!body) continue;
      out.push({ start, end: Math.max(end, start + 0.1), text: body });
    }
    return out;
  }
  function parseAssTime(s) {
    const parts = String(s).trim().split(':');
    if (parts.length < 3) return null;
    const h = Number(parts[parts.length - 3]);
    const m = Number(parts[parts.length - 2]);
    const sec = Number(parts[parts.length - 1]);
    if (![h, m, sec].every(isFinite)) return null;
    return h * 3600 + m * 60 + sec;
  }
  function parseAss(raw) {
    const text = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    const lines = text.split('\n');
    const out = [];
    let inEvents = false, format = null;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('[')) { inEvents = /^\[events\]/i.test(line); continue; }
      if (!inEvents) continue;
      if (/^format:/i.test(line)) { format = line.slice(7).split(',').map(s => s.trim()); continue; }
      if (!/^dialogue:/i.test(line)) continue;
      const payload = line.slice(9).trim();
      const parts = payload.split(',');
      let fields;
      if (parts.length > 10) { fields = parts.slice(0, 9); fields.push(parts.slice(9).join(',')); }
      else fields = parts;
      const idx = (name, fb) => {
        if (!format) return fb;
        const i = format.findIndex(f => f.toLowerCase() === name);
        return i < 0 ? fb : i;
      };
      const si = idx('start', 1), ei = idx('end', 2), ti = idx('text', 9);
      if (fields.length <= Math.max(si, ei, ti)) continue;
      const st = parseAssTime(fields[si]);
      const en = parseAssTime(fields[ei]);
      if (st == null || en == null) continue;
      const sep = settings.preserveLineBreaks ? '\n' : ' ';
      const body = fields[ti].replace(/\{[^}]*\}/g, '')
        .replace(/\\N/gi, sep).replace(/\\h/gi, ' ').trim();
      if (!body) continue;
      out.push({ start: st, end: Math.max(en, st + 0.1), text: body });
    }
    return out;
  }

  function importFile(file) {
    if (!file) return;
    const isAss = /\.(ass|ssa)$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      let cues = isAss ? parseAss(raw) : parseSrtVtt(raw);
      if (!cues.length) { showError(t('Error.ParseFailed')); return; }
      showError(null);
      state.cues = cues.map(c => ({ id: newId(), ...c }));
      state.selectedId = state.cues.length ? state.cues[0].id : null;
      state.fileName = file.name;
      undoStack.length = 0;
      redoStack.length = 0;
      updateHistoryButtons();
      renderList();
      renderBlocks();
      updateDuration();
      view.span = state.duration || 1; view.start = 0;
      renderTimeline();
      updateOverlay();
      updateFileChip();
      markClean();
      updateEmptyState();
    };
    reader.readAsText(file, 'utf-8');
  }
  $('#subInput').addEventListener('change', e => { importFile(e.target.files[0]); e.target.value = ''; });


  /* ===== 导出 ===== */
  function toSRT() {
    return sortedCues().map((c, i) =>
      `${i + 1}\n${formatTime(c.start)} --> ${formatTime(c.end)}\n${c.text || ''}\n`
    ).join('\n');
  }
  function toVTT() {
    const body = sortedCues().map(c =>
      `${formatTimeDot(c.start)} --> ${formatTimeDot(c.end)}\n${c.text || ''}\n`
    ).join('\n');
    return `WEBVTT\n\n${body}`;
  }
  function assColor(hex, alpha) {
    const text = String(hex || '#FFFFFF').replace('#', '').toUpperCase();
    const bgr = text.slice(4, 6) + text.slice(2, 4) + text.slice(0, 2);
    const a = alpha == null
      ? '00'
      : Math.max(0, Math.min(255, Math.round(alpha))).toString(16).toUpperCase().padStart(2, '0');
    return ('&H' + a + bgr).toUpperCase();
  }
  function escapeAssText(text) {
    return String(text)
      .replace(/\{/g, '\\{').replace(/\}/g, '\\}')
      .replace(/\r\n/g, '\\N').replace(/\n/g, '\\N');
  }
  function toASS() {
    const title = (baseName() || 'SubCraft').replace(/[\n\r]/g, ' ');
    const a = settings.ass;
    const scheme = getScheme(a.scheme);
    const alignment = a.align === 'Top' ? 8 : a.align === 'Middle' ? 5 : 2;
    const font = (a.font || '').trim() || defaultFontName();
    const styleLine = 'Style: Default,' + font + ',' + a.size + ',' +
      assColor(scheme.primary) + ',&H000000FF,' + assColor(scheme.outline) + ',' +
      assColor(scheme.back, scheme.alpha) + ',' + (a.bold ? -1 : 0) + ',0,0,0,100,100,0,0,1,' +
      fmtNum(a.outline) + ',' + fmtNum(a.shadow) + ',' + alignment + ',60,60,' + a.margin + ',1';
    let s = '[Script Info]\n';
    s += '; Generated by SubCraft\n';
    s += 'Title: ' + title + '\n';
    s += 'ScriptType: v4.00+\n';
    s += 'WrapStyle: 0\n';
    s += 'PlayResX: 1920\n';
    s += 'PlayResY: 1080\n';
    s += 'ScaledBorderAndShadow: yes\n\n';
    s += '[V4+ Styles]\n';
    s += 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n';
    s += styleLine + '\n\n';
    s += '[Events]\n';
    s += 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
    for (const c of sortedCues()) {
      s += 'Dialogue: 0,' + formatAssTime(c.start) + ',' + formatAssTime(c.end) + ',Default,,0,0,0,,' + escapeAssText(c.text || '') + '\n';
    }
    return s;
  }
  function exportAs(fmt) {
    if (!state.cues.length) { showError(t('Error.NothingToExport')); return; }
    const name = (baseName() || 'subtitle');
    if (fmt === 'ass') download(name + '.ass', toASS());
    else if (fmt === 'vtt') download(name + '.vtt', toVTT());
    else download(name + '.srt', toSRT());
    if (fmt === 'srt' && !state.fileName) { state.fileName = 'subtitle.srt'; }
    updateFileChip();
    markClean();
  }
  saveBtn.addEventListener('click', () => {
    const ext = (state.fileName.split('.').pop() || 'srt').toLowerCase();
    const fmt = (ext === 'vtt') ? 'vtt' : (ext === 'ass' || ext === 'ssa') ? 'ass' : 'srt';
    exportAs(fmt);
  });
  saveAsBtn.addEventListener('click', e => {
    e.stopPropagation();
    setClearConfirmOpen(false);
    saveAsMenu.classList.toggle('open');
  });
  saveAsMenu.addEventListener('click', e => {
    const btn = e.target.closest('button[data-fmt]');
    if (!btn) return;
    saveAsMenu.classList.remove('open');
    exportAs(btn.dataset.fmt);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.btn-group')) saveAsMenu.classList.remove('open');
    if (!e.target.closest('#clearWrap')) setClearConfirmOpen(false);
  });

  $('#addBtn').addEventListener('click', () => {
    setClearConfirmOpen(false);
    addCue(state.currentTime);
  });

  function resetWorkspace() {
    // 媒体：停止播放并释放 blob URL，回到未载入状态
    try { video.pause(); } catch (e) {}
    if ((video.src || '').startsWith('blob:')) URL.revokeObjectURL(video.src);
    video.removeAttribute('src');
    try { video.load(); } catch (e) {}
    video.style.display = '';
    videoWrap.classList.remove('has-media');
    audioHint.style.display = 'none';
    audioName.textContent = '';
    setPlaying(false);
    stopLoop();

    // 工作区：字幕、文件名、时间轴视图、搜索与历史全部复位
    undoStack.length = 0;
    redoStack.length = 0;
    state.cues.length = 0;
    state.currentTime = 0;
    state.selectedId = null;
    state.seq = 1;
    state.hasMedia = false;
    state.audioOnly = false;
    state.mediaName = '';
    state.fileName = '';
    state.playing = false;
    state.speed = 1;
    state.query = '';
    state.duration = 0;
    state.view.start = 0;
    state.view.span = 1;
    setClearConfirmOpen(false);
    showError(null);

    searchInput.value = '';
    searchClear.hidden = true;
    searchPanel.classList.remove('open');
    searchToggle.classList.remove('active');
    $('#speed').value = '1';

    renderList();
    renderBlocks();
    renderTimeline();
    updateDuration();
    updatePlayhead();
    updateTimeLabel();
    updateOverlay();
    updateEmptyState();
    updateFileChip();
    markClean();
    updateHistoryButtons();
    applySubtitlePreview();
  }
  function setClearConfirmOpen(open) {
    clearConfirm.hidden = !open;
    clearBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      saveAsMenu.classList.remove('open');
      setSettingsOpen(false);
    }
  }
  clearBtn.addEventListener('click', e => {
    e.stopPropagation();
    setClearConfirmOpen(clearConfirm.hidden);
  });
  clearConfirm.addEventListener('click', e => e.stopPropagation());
  clearCancelBtn.addEventListener('click', () => setClearConfirmOpen(false));
  clearConfirmBtn.addEventListener('click', resetWorkspace);

  const searchInput = $('#searchInput');
  const searchClear = $('#searchClear');
  function applySearch() {
    state.query = searchInput.value.trim().toLowerCase();
    searchClear.hidden = !state.query;
    renderList();
    if (state.query) cueList.scrollTop = 0;
  }
  searchInput.addEventListener('input', applySearch);
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      searchInput.value = '';
      applySearch();
      searchInput.blur();
    } else if (e.key === 'Enter') {
      const first = state.cues.find(c => cueMatches(c));
      if (first) { selectCue(first.id, { reveal: false }); seekTo(first.start); }
    }
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    applySearch();
    searchInput.focus();
  });

  const searchPanel = $('#searchPanel');
  const searchToggle = $('#searchToggle');
  function setSearchVisible(show) {
    searchPanel.classList.toggle('open', show);
    searchToggle.classList.toggle('active', show);
    if (show) {
      searchInput.focus();
      searchInput.select();
    } else if (state.query) {
      searchInput.value = '';
      applySearch();
    }
  }
  searchToggle.addEventListener('click', () => setSearchVisible(!searchPanel.classList.contains('open')));

  /* ===== 分栏 / 时间轴拖拽 ===== */
  function loadUiPrefs() {
    let w = 460, h = 172, snap = true;
    try {
      const sw = localStorage.getItem('subeditor-panel-w');
      if (sw) w = Math.min(MAX_PANEL, Math.max(MIN_PANEL, Number(sw)));
      const sh = localStorage.getItem('subeditor-tl-h');
      if (sh) h = Math.min(MAX_TL, Math.max(MIN_TL, Number(sh)));
      const ss = localStorage.getItem('subeditor-snap');
      if (ss != null) snap = ss === '1';
    } catch (e) {}
    document.documentElement.style.setProperty('--panelW', w + 'px');
    document.documentElement.style.setProperty('--tlH', h + 'px');
    state.snap = snap;
    snapBtn.classList.toggle('active', snap);
  }
  function bindSplitter(el, axis, getSize, setSize) {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      const startPos = axis === 'y' ? e.clientY : e.clientX;
      const startSize = getSize();
      const move = ev => {
        const delta = (axis === 'y' ? ev.clientY : ev.clientX) - startPos;
        setSize(startSize - delta);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }
  const panelSplitter = $('#panelSplitter');
  const timelineSplitter = $('#timelineSplitter');
  const panelW = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panelW')) || 460;
  const tlH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tlH')) || 172;
  bindSplitter(panelSplitter, 'x', panelW, w => {
    w = Math.min(MAX_PANEL, Math.max(MIN_PANEL, w));
    document.documentElement.style.setProperty('--panelW', w + 'px');
    try { localStorage.setItem('subeditor-panel-w', String(Math.round(w))); } catch (e) {}
    applySubtitlePreview();
  });
  bindSplitter(timelineSplitter, 'y', tlH, h => {
    h = Math.min(MAX_TL, Math.max(MIN_TL, h));
    document.documentElement.style.setProperty('--tlH', h + 'px');
    try { localStorage.setItem('subeditor-tl-h', String(Math.round(h))); } catch (e) {}
    applySubtitlePreview();
  });

  function toggleTimeline() {
    const collapsed = timelineEl.classList.toggle('collapsed');
    timelineSplitter.classList.toggle('collapsed', collapsed);
    const use = tlToggleBtn.querySelector('use');
    if (use) use.setAttribute('href', collapsed ? '#i-arrow-upload' : '#i-arrow-download');
    if (!collapsed) renderTimeline();
    applySubtitlePreview();
  }
  tlToggleBtn.addEventListener('click', toggleTimeline);

  /* ===== 快捷键 ===== */
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const editing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    const ctrl = e.ctrlKey || e.metaKey;

    // 下拉面板内：只处理自己的按键，避免触发编辑器快捷键（如 Space 播放）
    if (e.target.closest && e.target.closest('.sel-pop')) {
      if (e.key === 'Escape') { e.preventDefault(); hidePop(true); }
      return;
    }
    if (popAnchor && e.key === 'Escape') { e.preventDefault(); hidePop(true); return; }

    if (e.key === 'Escape' && !clearConfirm.hidden) { setClearConfirmOpen(false); return; }
    if (e.key === 'Escape' && settingsPanel.classList.contains('open')) { setSettingsOpen(false); return; }

    if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); if (!saveBtn.disabled) saveBtn.click(); return; }
    if (ctrl && e.key.toLowerCase() === 'o') { e.preventDefault(); $('#subInput').click(); return; }
    if (ctrl && e.key.toLowerCase() === 'm') { e.preventDefault(); $('#videoInput').click(); return; }

    if (ctrl && e.key === 'Enter') { e.preventDefault(); addCue(state.currentTime); return; }
    if (ctrl && e.key.toLowerCase() === 'p') { e.preventDefault(); togglePlay(); return; }
    if (ctrl && !e.alt && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (ctrl && !e.alt && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (ctrl && !e.alt && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomIn(); return; }
    if (ctrl && !e.alt && e.key === '-') { e.preventDefault(); zoomOut(); return; }
    if (ctrl && e.key === '0') { e.preventDefault(); fitAll(); return; }
    if (e.altKey && !ctrl && e.key.toLowerCase() === 't') { e.preventDefault(); toggleTimeline(); return; }
    if (ctrl && e.key.toLowerCase() === 'f') { e.preventDefault(); setSearchVisible(true); return; }

    if (editing) return;

    if (e.code === 'Space') {
      if (e.target.closest && e.target.closest('button,label,a,[role="button"]')) return;
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === 'Delete' && state.selectedId) { e.preventDefault(); removeCue(state.selectedId); return; }

    const isLeft = e.key === 'ArrowLeft', isRight = e.key === 'ArrowRight';
    if ((isLeft || isRight) && state.selectedId) {
      if (e.ctrlKey || e.altKey || e.shiftKey) {
        e.preventDefault();
        const dir = isRight ? 1 : -1;
        const sign = { 0: 'move', 1: 'start', 2: 'end' };
        let mode = 0;
        if (e.altKey) mode = e.ctrlKey ? 2 : 1;
        else if (e.ctrlKey) mode = 0;
        else if (e.shiftKey) mode = 0;
        const mult = (e.shiftKey && !e.ctrlKey && !e.altKey) ? 10 : 1;
        nudgeCue(state.selectedId, mode, dir * FRAME * mult);
        return;
      }
      e.preventDefault();
      seekTo(state.currentTime + (isRight ? 1 : -1));
      return;
    }
  });

  function nudgeCue(id, mode, delta) {
    const cue = getCue(id);
    if (!cue || Math.abs(delta) < 1e-9) return;
    pushUndo();
    const length = Math.max(0.1, cue.end - cue.start);
    if (mode === 1) {
      cue.start = Math.max(0, Math.min(cue.start + delta, cue.end - 0.1));
    } else if (mode === 2) {
      cue.end = Math.max(cue.start + 0.1, cue.end + delta);
    } else {
      cue.start = Math.max(0, cue.start + delta);
      cue.end = cue.start + length;
    }
    selectCue(id);
    ensureVisible(cue.start);
    renderList();
    renderBlocks();
    updateDuration();
    updateOverlay();
    markDirty();
  }

  /* ===== 拖放文件 ===== */
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    if (f.type.startsWith('video') || f.type.startsWith('audio')) loadMedia(f);
    else if (/\.(srt|vtt|ass|ssa|txt)$/i.test(f.name)) importFile(f);
  });

  /* ===== 初始化 ===== */
  initSettings();
  loadUiPrefs();
  updateFileChip();
  updateHistoryButtons();
  updateSaveEnabled();
  updateEmptyState();
  renderTimeline();
  updateTimeLabel();
  updateOverlay();
  applySubtitlePreview();
  if (!state.snap) snapBtn.classList.remove('active');
})();
