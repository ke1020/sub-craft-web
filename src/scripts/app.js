/* SubCraft Web · 应用脚本（与 index.html 分离，构建时由 Vite 打包） */
import { APP_CONFIG } from '../config.js';
import { $, escapeHtml, autoGrow, download } from './util/dom.js';
import { formatTime, shortTime, parseTime, fmtNum } from './util/format.js';
import { translate, applyI18n as applyI18nRoot } from './i18n.js';
import {
  STORE, DEFAULT_PANEL_W, DEFAULT_TL_H, ASS_SCHEMES, FONT_CHOICES, getScheme,
  defaultFontName, defaultAss, defaultLang, sanitizeAss, loadSettings, writeStore, removeStore
} from './settings.js';
import { parseSrtVtt, parseAss } from './subtitle/parse.js';
import { toSRT, toVTT, toASS } from './subtitle/serialize.js';

(() => {
  'use strict';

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

  /* ===== 本地化 ===== */
  let lang = 'zh-CN';
  const t = key => translate(lang, key);
  const applyI18n = root => applyI18nRoot(root, t);

  /* ===== 设置项 ===== */
  const settings = loadSettings();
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
      // 关闭时把焦点还给入口按钮，键盘用户不会掉到 body 上
      if (settingsPanel.contains(document.activeElement)) settingsBtn.focus();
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
    renderBlocks(true);   // 块内的手柄提示文案随语言重建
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

  /* 全局配置（src/config.js，构建时打入产物）：
   * 官网与离线版下载按站点版本区分——hostname 为 xkapp.dev 或其子域时用国际版，其余用国内版；
   * github / gitee 等代码仓库链接两版共用。 */
  (() => {
    const config = APP_CONFIG || {};
    const variants = config.variants || {};
    const isInternational = /(^|\.)xkapp\.dev$/i.test(window.location.hostname);
    const variant = (isInternational ? variants.international : variants.domestic) || {};
    const about = {
      website: variant.website,
      offline: variant.offline,
      github: config.github,
      gitee: config.gitee
    };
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

  /* cue 用 Map 建索引，避免高频查找退化成线性扫描 */
  const cueIndex = new Map();
  let cueVersion = 0;             // 条目增删/整表替换时自增，供渲染层判断结构是否变化
  const getCue = id => cueIndex.get(id);
  const newId = () => 'c' + (state.seq++);
  const baseName = () => (state.fileName || '').replace(/\.[^.]+$/, '');

  /* 按开始时间排序的只读缓存：播放跟随、叠加预览与导出共用。
     任何会改动 start / 增删条目的地方都要调 invalidateSort()。 */
  let sortedCache = null;
  let maxCueLen = 0;
  function invalidateSort() { sortedCache = null; }
  function sortedCues() {
    if (!sortedCache) {
      sortedCache = [...state.cues].sort((a, b) => a.start - b.start);
      maxCueLen = 0;
      for (const c of sortedCache) maxCueLen = Math.max(maxCueLen, c.end - c.start);
    }
    return sortedCache;
  }
  /** 拖拽 / 微调改动 start 之后，把列表本体也按开始时间排好，序号才能与时间轴一致。
      返回是否真的重排过；重排时同步让时间轴块重建，保持 DOM 顺序一致。 */
  function sortCuesByStart() {
    invalidateSort();
    let ordered = true;
    for (let i = 1; i < state.cues.length; i++) {
      if (state.cues[i - 1].start > state.cues[i].start) { ordered = false; break; }
    }
    if (ordered) return false;
    state.cues.sort((a, b) => a.start - b.start);
    cueVersion++;
    return true;
  }
  /** 用新数组整体替换 cue 列表，同步维护索引 */
  function setCues(list) {
    state.cues = list;
    cueIndex.clear();
    for (const c of list) cueIndex.set(c.id, c);
    cueVersion++;
    invalidateSort();
  }
  /** 二分：返回最后一个 start <= t 的下标，没有则 -1 */
  function lastStartAtOrBefore(t) {
    const list = sortedCues();
    let lo = 0, hi = list.length - 1, idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].start <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return idx;
  }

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
  const blockEls = new Map();
  let blockVersion = -1;

  const blockAria = cue =>
    `${formatTime(cue.start)} → ${formatTime(cue.end)} ${cue.text || ''}`.trim();

  function createBlockEl() {
    const el = document.createElement('div');
    el.className = 'block';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.innerHTML = `
      <span class="handle left" data-side="left" data-tooltip="${escapeHtml(t('Timeline.StartHandleTip'))}" aria-label="${escapeHtml(t('Timeline.StartHandleTip'))}"></span>
      <span class="blabel"></span>
      <span class="handle right" data-side="right" data-tooltip="${escapeHtml(t('Timeline.EndHandleTip'))}" aria-label="${escapeHtml(t('Timeline.EndHandleTip'))}"></span>
    `;
    el._label = el.querySelector('.blabel');
    el._text = null;
    el._start = NaN;
    el._end = NaN;
    return el;
  }

  /** 增量同步时间轴块：只有结构变化才重建节点，平移/缩放只改几何样式 */
  function renderBlocks(rebuild) {
    const list = sortedCues();
    if (rebuild || blockVersion !== cueVersion) {
      blocks.innerHTML = '';
      blockEls.clear();
      for (const cue of list) {
        const el = createBlockEl();
        el.dataset.id = cue.id;
        blockEls.set(cue.id, el);
        blocks.appendChild(el);
      }
      blockVersion = cueVersion;
    }
    for (const cue of list) {
      const el = blockEls.get(cue.id);
      if (!el) continue;
      if (el._text !== cue.text) {
        el._label.textContent = cue.text || '—';
        el._text = cue.text;
      }
      if (el._start !== cue.start || el._end !== cue.end) {
        el.setAttribute('aria-label', blockAria(cue));
        el._start = cue.start;
        el._end = cue.end;
      }
      el.classList.toggle('active', cue.id === state.selectedId);
      positionBlock(cue, el);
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
  /* 刻度节点复用：拖动 / 缩放时只改位置与文案，不反复建删 DOM */
  const tickPool = [];
  function renderRuler() {
    const steps = [0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
    const step = steps.find(s => s >= view.span / 9) || 7200;
    const end = view.start + view.span;
    const firstIdx = Math.ceil(view.start / step - 1e-9);
    let count = 0;
    for (let i = firstIdx; ; i++) {
      const t = i * step;
      if (t > end + 1e-9) break;
      let el = tickPool[count];
      if (!el) {
        el = document.createElement('div');
        el.className = 'tick';
        tickPool.push(el);
        ruler.appendChild(el);
      }
      el.style.left = xPercent(t) + '%';
      const label = tickLabel(t, step);
      if (el.textContent !== label) el.textContent = label;
      if (el.hidden) el.hidden = false;
      count++;
    }
    for (let i = count; i < tickPool.length; i++) tickPool[i].hidden = true;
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
    const list = sortedCues();
    const start = lastStartAtOrBefore(t);
    if (start < 0) return '';
    const parts = [];
    // 最多回退「最长字幕」的时长，覆盖重叠字幕且不会无限回溯
    const minStart = t - maxCueLen;
    for (let i = start; i >= 0; i--) {
      const c = list[i];
      if (c.start < minStart) break;
      if (t < c.end && c.text) parts.push(c.text);
    }
    return parts.reverse().join('\n');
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
  function seekTo(t, reveal = true) {
    t = Math.max(0, Math.min(t, state.duration));
    state.currentTime = t;
    if (state.hasMedia) { try { video.currentTime = t; } catch (e) {} }
    if (reveal) ensureVisible(t);
    updatePlayhead();
    updateTimeLabel();
    updateOverlay();
    followPlayhead();
  }

  /* ===== 选择 / 增删 ===== */
  function selectCue(id, opts = {}) {
    const reveal = opts.reveal !== false;
    const prev = state.selectedId;
    state.selectedId = id;
    if (prev && prev !== id) {
      const prevRow = cueList.querySelector(`.cue[data-id="${prev}"]`);
      if (prevRow) prevRow.classList.remove('active');
      const prevBlock = blockEls.get(prev);
      if (prevBlock) prevBlock.classList.remove('active');
    }
    const row = cueList.querySelector(`.cue[data-id="${id}"]`);
    if (row) {
      row.classList.add('active');
      row.scrollIntoView({ block: 'nearest' });
    }
    const el = blockEls.get(id);
    if (el) el.classList.add('active');
    if (reveal) {
      const cue = getCue(id);
      if (cue) ensureVisible(cue.start);
    }
  }

  function followPlayhead() {
    if (!state.cues.length) return;
    const t = state.currentTime;
    const list = sortedCues();
    const start = lastStartAtOrBefore(t);
    let target = null;
    const minStart = t - maxCueLen;
    for (let i = start; i >= 0; i--) {
      const c = list[i];
      if (c.start < minStart) break;
      if (t < c.end) { target = c; break; }
    }
    if (!target && start + 1 < list.length) target = list[start + 1];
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
    cueIndex.set(cue.id, cue);
    cueVersion++;
    invalidateSort();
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
    cueIndex.delete(id);
    cueVersion++;
    invalidateSort();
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
    // 快照本身就是完整列表，整体重建比逐条 find/splice 的 O(n²) 快得多
    const list = snap.cues.map(w => ({ id: w.id, start: w.start, end: w.end, text: w.text }));
    for (const c of list) {
      const num = parseInt(c.id.slice(1), 10);
      if (isFinite(num) && num >= state.seq) state.seq = num + 1;
    }
    setCues(list);
    state.selectedId = snap.selectedId && cueIndex.has(snap.selectedId)
      ? snap.selectedId
      : (list[0] ? list[0].id : null);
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
    const el = blockEls.get(cue.id);
    if (el && el._label) {
      el._label.textContent = cue.text || '—';
      el._text = cue.text;
    }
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
    invalidateSort();
    input.value = formatTime(isStart ? cue.start : cue.end);
    row.classList.toggle('warn', cue.end <= cue.start);
    const el = blockEls.get(cue.id);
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
  /* 拖到时间轴左右边缘时自动平移：播放头擦洗与字幕块拖动共用一套定时器 */
  const EDGE_SCROLL_PX = 48;
  let drag = null;
  let scrubbing = false;
  let scrollDrag = null;
  let dragPushed = false;
  let scrubEdgeAllowed = false;
  let edgeMode = null;        // 'scrub' | 'drag'
  let edgeDir = 0;
  let edgeClientX = 0;
  let edgeRaf = 0;
  let edgeLastTs = 0;

  function stopEdgeScroll() {
    edgeMode = null;
    edgeDir = 0;
    if (edgeRaf) cancelAnimationFrame(edgeRaf);
    edgeRaf = 0;
    edgeLastTs = 0;
  }
  function edgeMetrics() {
    const r = track.getBoundingClientRect();
    return { r, edge: Math.min(EDGE_SCROLL_PX, r.width * 0.16) };
  }
  function updateEdgeScroll(clientX, mode) {
    edgeClientX = clientX;
    const { r, edge } = edgeMetrics();
    if (!mode || !r.width) return stopEdgeScroll();
    edgeMode = mode;
    edgeDir = clientX < r.left + edge ? -1 : clientX > r.right - edge ? 1 : 0;
    if (!edgeDir) return stopEdgeScroll();
    if (edgeRaf) return;
    edgeLastTs = 0;
    edgeRaf = requestAnimationFrame(stepEdgeScroll);
  }
  function stepEdgeScroll(ts) {
    if (!edgeMode || !edgeDir) { edgeRaf = 0; edgeLastTs = 0; return; }
    const dt = edgeLastTs ? Math.min(48, ts - edgeLastTs) : 16;
    edgeLastTs = ts;
    const { r, edge } = edgeMetrics();
    if (!r.width) { edgeRaf = 0; return; }
    const overshoot = edgeDir > 0
      ? edgeClientX - (r.right - edge)
      : (r.left + edge) - edgeClientX;
    const strength = Math.max(0.25, Math.min(1, overshoot / Math.max(1, edge)));
    const before = view.start;
    view.start += edgeDir * view.span * 0.55 * strength * (dt / 1000);
    clampView();
    if (view.start !== before) {
      renderTimeline();
      if (edgeMode === 'drag') applyDragAt(edgeClientX);
      else seekFromClientX(edgeClientX);
    }
    edgeRaf = requestAnimationFrame(stepEdgeScroll);
  }

  blocks.addEventListener('focusin', e => {
    const el = e.target.closest('.block');
    if (el) selectCue(el.dataset.id, { reveal: false });
  });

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
    // 以「按下点的时间」为锚，视图平移时块仍跟着指针走
    const grabOffset = timeAtClientX(e.clientX) - (mode === 'end' ? cue.end : cue.start);
    drag = { cue, el, mode, len: cue.end - cue.start, grabOffset };
    dragPushed = true;
    pushUndo();
    el.classList.add('dragging');
  });

  track.addEventListener('pointerdown', e => {
    if (e.target.closest('.block')) return;
    scrubEdgeAllowed = false;
    stopEdgeScroll();
    scrubbing = true;
    seekFromClientX(e.clientX);
  });
  ruler.addEventListener('pointerdown', e => {
    scrubEdgeAllowed = false;
    stopEdgeScroll();
    scrubbing = true;
    seekFromClientX(e.clientX);
  });
  playheadGrip.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    scrubEdgeAllowed = true;
    scrubbing = true;
    seekFromClientX(e.clientX);
    updateEdgeScroll(e.clientX, 'scrub');
  });
  function seekFromClientX(clientX) {
    const r = track.getBoundingClientRect();
    if (!r.width) return;
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    seekTo(view.start + ratio * view.span, false);
  }

  function snapTimes(cue, mode, start, end) {
    const width = track.getBoundingClientRect().width;
    if (!width) return [start, end];
    const tolerance = SNAP_PIXELS / width * Math.max(0.001, view.span);
    // 直接遍历，避免每次 pointermove 都拼一个 2n 的临时数组
    const snapWithShift = t => {
      let best = t, bestDist = tolerance;
      const d0 = Math.abs(state.currentTime - t);
      if (d0 < bestDist) { bestDist = d0; best = state.currentTime; }
      for (const other of state.cues) {
        if (other.id === cue.id) continue;
        let d = Math.abs(other.start - t);
        if (d < bestDist) { bestDist = d; best = other.start; }
        d = Math.abs(other.end - t);
        if (d < bestDist) { bestDist = d; best = other.end; }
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

  /** 把拖动中的块按指针位置重新摆放；视图平移后也靠它重算，块才能跟着走 */
  function applyDragAt(clientX) {
    if (!drag) return;
    const { cue, mode, len, grabOffset } = drag;
    const anchor = timeAtClientX(clientX) - grabOffset;
    const snap = v => Math.round(v * 100) / 100;
    let start = cue.start, end = cue.end;
    if (mode === 'move') {
      start = snap(anchor);
      start = Math.max(0, Math.min(start, state.duration - len));
      end = start + len;
    } else if (mode === 'start') {
      start = Math.max(0, Math.min(snap(anchor), cue.end - 0.1));
      end = cue.end;
    } else {
      start = cue.start;
      end = Math.max(cue.start + 0.1, snap(anchor));
    }
    if (state.snap) [start, end] = snapTimes(cue, mode, start, end);
    cue.start = start;
    cue.end = Math.max(start + 0.1, end);
    invalidateSort();
    positionBlock(cue, drag.el);
    const row = cueList.querySelector(`.cue[data-id="${cue.id}"]`);
    if (row) {
      row.querySelector('.t-start').value = formatTime(cue.start);
      row.querySelector('.t-end').value = formatTime(cue.end);
    }
    updateOverlay();
  }

  window.addEventListener('pointermove', e => {
    if (scrollDrag) {
      const d = state.duration || 1;
      const dt = (e.clientX - scrollDrag.x) / (scrollDrag.w || 1) * d;
      view.start = scrollDrag.start + dt;
      renderTimeline();
      return;
    }
    if (scrubbing) {
      if (scrubEdgeAllowed) updateEdgeScroll(e.clientX, 'scrub');
      seekFromClientX(e.clientX);
      return;
    }
    if (!drag) return;
    updateEdgeScroll(e.clientX, 'drag');
    applyDragAt(e.clientX);
  });

  window.addEventListener('pointerup', () => {
    scrubbing = false;
    scrubEdgeAllowed = false;
    stopEdgeScroll();
    scrollDrag = null;
    if (!drag) return;
    drag.el.classList.remove('dragging');
    drag = null;
    dragPushed = false;
    sortCuesByStart();
    renderList();
    renderBlocks();
    updateDuration();
    markDirty();
  });
  window.addEventListener('pointercancel', () => {
    scrubbing = false;
    scrubEdgeAllowed = false;
    stopEdgeScroll();
    scrollDrag = null;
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
  const parseOpts = () => ({ preserveLineBreaks: settings.preserveLineBreaks });

  function importFile(file) {
    if (!file) return;
    const isAss = /\.(ass|ssa)$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      let cues = isAss ? parseAss(raw, parseOpts()) : parseSrtVtt(raw, parseOpts());
      if (!cues.length) { showError(t('Error.ParseFailed')); return; }
      showError(null);
      setCues(cues.map(c => ({ id: newId(), ...c })));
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
  function exportAs(fmt) {
    if (!state.cues.length) { showError(t('Error.NothingToExport')); return; }
    const name = (baseName() || 'subtitle');
    const cues = sortedCues();
    if (fmt === 'ass') download(name + '.ass', toASS(cues, settings.ass, (baseName() || 'SubCraft').replace(/[\n\r]/g, ' ')));
    else if (fmt === 'vtt') download(name + '.vtt', toVTT(cues));
    else download(name + '.srt', toSRT(cues));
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
    setCues([]);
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
    const wasOpen = !clearConfirm.hidden;
    clearConfirm.hidden = !open;
    clearBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      saveAsMenu.classList.remove('open');
      setSettingsOpen(false);
      clearCancelBtn.focus();
    } else if (wasOpen && clearConfirm.contains(document.activeElement)) {
      clearBtn.focus();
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
    if (e.key === 'Escape' && saveAsMenu.classList.contains('open')) { saveAsMenu.classList.remove('open'); saveAsBtn.focus(); return; }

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

    // 时间轴块可用 Tab 聚焦：Enter 跳到该条字幕，其余按键沿用下方全局逻辑
    const blockEl = e.target.closest ? e.target.closest('.block') : null;
    if (blockEl && e.key === 'Enter') {
      const cue = getCue(blockEl.dataset.id);
      if (cue) {
        e.preventDefault();
        selectCue(cue.id, { reveal: false });
        seekTo(cue.start);
      }
      return;
    }

    if (e.code === 'Space') {
      if (e.target.closest && e.target.closest('button,label,a,[role="button"]') && !blockEl) return;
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
    sortCuesByStart();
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
  $('#appVersion').textContent = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '';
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
