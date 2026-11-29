/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/compact.css';

import { LESSONS } from './lessons/lessonsData.js';
import { SCENE_BUILDERS } from './lessons/sceneBuilders.js';
import { UI_TRANSLATIONS, LESSON_AR } from './i18n/translations.js';
import { MLStage, renderLessonThumbnails } from './engine/stage.js';
import { OverlayManager, PartInspector } from './engine/overlays.js';
import { DiagramCard } from './engine/diagramCard.js';
import { CodeRunner } from './engine/codeRunner.js';
import { setSoundMuted, playTone, playConvergedChord } from './engine/audio.js';
import { animateBootEntrance, animateTabReveal, animateFlyoutOpen, celebrateLessonDone } from './engine/animations.js';

const STORAGE_DONE = 'learn-ml:done';
const STORAGE_THEME = 'learn-ml:theme';
const STORAGE_LANG = 'learn-ml:lang';
const STORAGE_SETTINGS = 'learn-ml:settings';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_LANG);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {}
  return document.documentElement.lang === 'ar' ? 'ar' : 'en';
}

const state = {
  lesson: LESSONS[0],
  tab: 'overview',
  lang: getInitialLang(),
  theme: getInitialTheme(),
  done: new Set(loadJson(STORAGE_DONE, [])),
  settings: {
    grid: true,
    labels: true,
    sound: true,
    autoRotate: false,
    reducedMotion: false,
    ...loadJson(STORAGE_SETTINGS, {})
  },
  valuesByLesson: Object.fromEntries(
    LESSONS.map((l) => [l.id, Object.fromEntries((l.params || []).map((p) => [p.key, p.value]))])
  )
};

function t(key) {
  return UI_TRANSLATIONS[state.lang]?.[key] ?? UI_TRANSLATIONS.en[key] ?? key;
}

function localizedLesson(lesson) {
  if (state.lang === 'ar' && LESSON_AR[lesson.id]) {
    return { ...lesson, ...LESSON_AR[lesson.id] };
  }
  return lesson;
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_THEME, theme);
  } catch {}
  stage?.setTheme(theme);
}

function applyLanguage(lang) {
  state.lang = lang;
  const isRtl = lang === 'ar';
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('is-rtl', isRtl);
  try {
    localStorage.setItem(STORAGE_LANG, lang);
  } catch {}

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (k && t(k)) el.textContent = t(k);
  });

  const quickLangBtn = document.getElementById('quick-lang-btn');
  if (quickLangBtn) quickLangBtn.querySelector('span').textContent = t('langBadge');

  renderLessonCards();
  updateProgressUI();
  renderInfoTab();
  overlays?.setLesson(state.lesson, state.lesson.callouts, stage.parts);
  if (activeFlyoutKind) openFlyout(activeFlyoutKind, true);
}

function updateProgressUI() {
  const count = state.done.size;
  const total = LESSONS.length;
  const fill = document.getElementById('progress-fill');
  const countEl = document.getElementById('progress-count');
  const trackEl = document.getElementById('track-label');
  const bar = document.querySelector('.progress-track');
  if (fill) fill.style.width = `${Math.round((count / total) * 100)}%`;
  if (countEl) countEl.textContent = `${count}/${total}`;
  if (bar) bar.setAttribute('aria-valuenow', String(count));
  if (trackEl) {
    const trackName = UI_TRANSLATIONS[state.lang]?.tracks?.[state.lesson.track] ?? state.lesson.track;
    trackEl.textContent = trackName;
  }
}

function renderFeatureIcon(iconName) {
  const icons = {
    tensor: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    weights: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="17" r="2"/>',
    neuron: '<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2.6"/><circle cx="19" cy="12" r="2"/><path d="M7 8l3 2.5M7 16l3-2.5M14.6 12H17"/>',
    plane: '<path d="M3 15l9-6 9 6-9 6z"/><path d="M7 9l5-4 5 4"/>',
    loss: '<path d="M4 18c3-9 6-11 8-3s5 5 8-8"/>',
    vector: '<path d="M5 19L19 5"/><path d="M13 5h6v6"/>'
  };
  return `<span class="feature-icon"><svg viewBox="0 0 24 24">${icons[iconName] || icons.tensor}</svg></span>`;
}

function renderInfoTab() {
  const contentEl = document.getElementById('info-content');
  const loc = localizedLesson(state.lesson);

  if (state.tab === 'overview') {
    contentEl.innerHTML = `
      <h2>${loc.heading}</h2>
      <p class="lede">${loc.lede}</p>
      <ul class="features">
        ${state.lesson.features.map(([ic, txt]) => `<li>${renderFeatureIcon(ic)}<span>${txt}</span></li>`).join('')}
      </ul>
    `;
  } else if (state.tab === 'tensors') {
    contentEl.innerHTML = `
      <h2>${loc.heading}</h2>
      <table class="pin-table">
        <thead>
          <tr><th>${t('thSymbol')}</th><th>${t('thRole')}</th><th>${t('thShape')}</th></tr>
        </thead>
        <tbody>
          ${state.lesson.tensors
            .map(
              ([sym, role, desc, col]) =>
                `<tr><td><span class="wire-dot" style="--c:${col}"></span>${sym}</td><td>${role}</td><td>${desc}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  } else if (state.tab === 'steps') {
    contentEl.innerHTML = `
      <h2>${loc.heading}</h2>
      <ol class="steps">
        ${state.lesson.steps.map((s) => `<li>${s}</li>`).join('')}
      </ol>
    `;
  } else if (state.tab === 'specs') {
    contentEl.innerHTML = `
      <h2>${loc.heading}</h2>
      <dl class="spec-grid">
        ${state.lesson.specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
      </dl>
    `;
  }

  animateTabReveal('#info-content');
}

function renderLessonCards() {
  const listEl = document.getElementById('lesson-list');
  const existingSrcs = new Map();
  listEl.querySelectorAll('.lesson').forEach((btn) => {
    const img = btn.querySelector('img');
    if (img?.src) existingSrcs.set(btn.dataset.id, img.src);
  });

  listEl.innerHTML = LESSONS.map((lesson) => {
    const loc = localizedLesson(lesson);
    const active = lesson.id === state.lesson.id ? 'is-active' : '';
    const done = state.done.has(lesson.id) ? 'is-done' : '';
    const trackName = UI_TRANSLATIONS[state.lang]?.tracks?.[lesson.track] ?? lesson.track;
    return `
      <button type="button" class="lesson ${active} ${done}" data-id="${lesson.id}">
        <img class="lesson-thumb ${existingSrcs.has(lesson.id) ? 'is-ready' : ''}" alt="${loc.title}" ${existingSrcs.has(lesson.id) ? `src="${existingSrcs.get(lesson.id)}"` : ''} />
        <div class="lesson-meta">
          <span class="lesson-track-tag">${trackName}</span>
          <span class="lesson-title">${loc.title}</span>
        </div>
        <span class="lesson-done" aria-hidden="true">
          <svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>
        </span>
      </button>
    `;
  }).join('');

  listEl.querySelectorAll('.lesson').forEach((btn) => {
    btn.addEventListener('click', () => selectLesson(btn.dataset.id));
  });
  updateCarouselScrollState();
}

function updateCarouselScrollState() {
  const section = document.querySelector('.lessons');
  const list = document.getElementById('lesson-list');
  const prevBtn = document.getElementById('lesson-prev');
  const nextBtn = document.getElementById('lesson-next');
  if (!section || !list) return;
  const canScroll = list.scrollWidth > list.clientWidth + 4;
  section.classList.toggle('can-scroll', canScroll);
  if (prevBtn) prevBtn.disabled = list.scrollLeft <= 2;
  if (nextBtn) nextBtn.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
}

let stage;
let overlays;
let inspector;
let diagramCard;
let codeRunner;
let activeFlyoutKind = null;

function setTelemetry(valText, running = false) {
  const box = document.getElementById('telemetry-box');
  const valEl = document.getElementById('telemetry-val');
  if (valEl) valEl.textContent = valText;
  if (box) box.classList.toggle('is-running', running);
}

function selectLesson(lessonId, { instant = false } = {}) {
  const found = LESSONS.find((l) => l.id === lessonId);
  if (!found) return;

  codeRunner?.stop(false);
  state.lesson = found;
  const vals = state.valuesByLesson[found.id];

  document.querySelectorAll('#lesson-list .lesson').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.id === found.id);
  });

  const activeCard = document.querySelector(`#lesson-list .lesson[data-id="${found.id}"]`);
  activeCard?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' });

  stage.loadLesson(found, SCENE_BUILDERS[found.id], vals, instant);
  overlays.setLesson(found, found.callouts, stage.parts);
  inspector.close();
  codeRunner.renderCode(found, vals);
  diagramCard.renderArchitecture(found, vals);
  updateProgressUI();
  renderInfoTab();
  setTelemetry('READY', false);
  playTone(460, 45);
}

function setParam(key, value) {
  const vals = state.valuesByLesson[state.lesson.id];
  vals[key] = value;
  codeRunner.updateParamChip(key, value);
  inspector.sync(vals);
  stage.updateParam(key, value, vals);
  if (codeRunner.state === 'idle') {
    diagramCard.renderArchitecture(state.lesson, vals);
  }
  playTone(580, 35, 'sine', 0.08);
}

function markLessonDone(lessonId) {
  if (state.done.has(lessonId)) return;
  state.done.add(lessonId);
  saveJson(STORAGE_DONE, [...state.done]);
  updateProgressUI();
  const card = document.querySelector(`#lesson-list .lesson[data-id="${lessonId}"]`);
  if (card) {
    card.classList.add('is-done');
    celebrateLessonDone(card);
  }
}

function runCurrentLesson() {
  if (codeRunner.state === 'running') {
    codeRunner.stop();
    return;
  }
  const vals = state.valuesByLesson[state.lesson.id];
  setTelemetry('TRAINING...', true);
  codeRunner.start({
    totalSteps: 28,
    intervalMs: 140,
    onStep: (step, total) => {
      const res = stage.lessonController?.step?.({ step, total, values: vals });
      stage.dirty = true;
      if (res?.metric !== undefined) {
        diagramCard.pushMetric(res.metric, res.telemetry);
      }
      if (res?.telemetry) setTelemetry(res.telemetry, true);
      return res;
    },
    onComplete: (res) => {
      markLessonDone(state.lesson.id);
      playConvergedChord();
      if (res?.telemetry) setTelemetry(`${res.telemetry} ✓`, false);
    }
  });
}

function openFlyout(kind, refreshOnly = false) {
  const flyout = document.getElementById('flyout');
  if (!refreshOnly && activeFlyoutKind === kind) {
    closeFlyout();
    return;
  }

  activeFlyoutKind = kind;
  document.querySelectorAll('.side-nav li').forEach((li) => {
    const a = li.querySelector('a');
    li.classList.toggle('is-on', a?.dataset.nav === kind);
  });

  if (kind === 'home') {
    closeFlyout();
    stage.resetView();
    return;
  }

  if (kind === 'lessons') {
    flyout.innerHTML = `
      <header><h2>${t('allLessons')}</h2><span>${state.done.size}/${LESSONS.length}</span></header>
      <div class="fly-list">
        ${LESSONS.map((l) => {
          const loc = localizedLesson(l);
          const isCur = l.id === state.lesson.id ? 'is-current' : '';
          const mark = state.done.has(l.id) ? '✓' : l.num;
          return `
            <button type="button" class="${isCur}" data-pick="${l.id}">
              <span class="fly-num">${mark}</span>
              <span class="fly-text"><b>${loc.title}</b><small>${UI_TRANSLATIONS[state.lang]?.tracks?.[l.track] ?? l.track}</small></span>
            </button>
          `;
        }).join('')}
      </div>
    `;
    flyout.querySelectorAll('[data-pick]').forEach((b) =>
      b.addEventListener('click', () => {
        selectLesson(b.dataset.pick);
        closeFlyout();
      })
    );
  } else if (kind === 'concepts') {
    const entries = [...stage.parts.entries()];
    flyout.innerHTML = `
      <header><h2>${t('conceptsTitle')}</h2><span>${entries.length}</span></header>
      <div class="fly-list">
        ${entries
          .map(
            ([id, entry], i) => `
          <button type="button" data-part="${id}">
            <span class="fly-num">${i + 1}</span>
            <span class="fly-text"><b>${entry.info.name}</b><small>${entry.info.desc}</small></span>
          </button>`
          )
          .join('')}
      </div>
    `;
    flyout.querySelectorAll('[data-part]').forEach((b) =>
      b.addEventListener('click', () => {
        stage.select(b.dataset.part);
        closeFlyout();
      })
    );
  } else if (kind === 'reference') {
    const shortcuts = [
      ['Run / Stop Training', 'Space'],
      ['Rotate 3D Scene', 'Q / E'],
      ['Pan 3D Stage', 'W A S D'],
      ['Zoom In / Out', '+ / -'],
      ['Reset Camera', 'R'],
      ['Next / Prev Lesson', '] / ['],
      ['Toggle Labels', 'L'],
      ['Toggle Live Monitor', 'M']
    ];
    flyout.innerHTML = `
      <header><h2>${t('referenceTitle')}</h2></header>
      <ul class="ref-list">
        ${shortcuts.map(([desc, k]) => `<li><span>${desc}</span><kbd>${k}</kbd></li>`).join('')}
      </ul>
    `;
  } else if (kind === 'settings') {
    const toggleRow = (key, label, checked) => `
      <label class="switch">
        <span>${label}</span>
        <input type="checkbox" data-setting="${key}" ${checked ? 'checked' : ''} />
        <span class="switch-track"><span></span></span>
      </label>
    `;
    flyout.innerHTML = `
      <header><h2>${t('settingsTitle')}</h2></header>
      <div class="fly-list">
        ${toggleRow('dark', t('themeLabel'), state.theme === 'dark')}
        ${toggleRow('grid', t('gridLabel'), state.settings.grid)}
        ${toggleRow('labels', t('labelsLabel'), state.settings.labels)}
        ${toggleRow('sound', t('soundLabel'), state.settings.sound)}
        ${toggleRow('autoRotate', t('rotateLabel'), state.settings.autoRotate)}
        ${toggleRow('reducedMotion', t('motionLabel'), state.settings.reducedMotion)}
      </div>
      <button type="button" class="fly-reset" id="btn-reset-progress">${t('resetProgress')}</button>
    `;
    flyout.querySelectorAll('[data-setting]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.dataset.setting;
        if (k === 'dark') {
          applyTheme(inp.checked ? 'dark' : 'light');
          return;
        }
        state.settings[k] = inp.checked;
        saveJson(STORAGE_SETTINGS, state.settings);
        if (k === 'grid') stage.setGrid(inp.checked);
        if (k === 'labels') overlays.setLabelsEnabled(inp.checked);
        if (k === 'sound') setSoundMuted(!inp.checked);
        if (k === 'autoRotate') stage.autoRotate = inp.checked;
        if (k === 'reducedMotion') {
          document.documentElement.classList.toggle('reduce-motion', inp.checked);
          stage.setReducedMotion(inp.checked);
        }
      });
    });
    flyout.querySelector('#btn-reset-progress')?.addEventListener('click', () => {
      if (!window.confirm(t('confirmReset'))) return;
      state.done.clear();
      saveJson(STORAGE_DONE, []);
      updateProgressUI();
      renderLessonCards();
      closeFlyout();
    });
  } else if (kind === 'language') {
    flyout.innerHTML = `
      <header><h2>${t('languageTitle')}</h2></header>
      <div class="fly-list">
        <button type="button" class="${state.lang === 'en' ? 'is-current' : ''}" data-lang="en">
          <span class="fly-num">EN</span>
          <span class="fly-text"><b>English</b><small>Left-to-Right Editorial</small></span>
        </button>
        <button type="button" class="${state.lang === 'ar' ? 'is-current' : ''}" data-lang="ar">
          <span class="fly-num">AR</span>
          <span class="fly-text"><b>العربية (Arabic)</b><small>من اليمين إلى اليسار RTL</small></span>
        </button>
      </div>
    `;
    flyout.querySelectorAll('[data-lang]').forEach((b) =>
      b.addEventListener('click', () => {
        applyLanguage(b.dataset.lang);
        closeFlyout();
      })
    );
  }

  flyout.classList.add('is-open');
  if (!refreshOnly) animateFlyoutOpen(flyout);
}

function closeFlyout() {
  activeFlyoutKind = null;
  document.getElementById('flyout')?.classList.remove('is-open');
  document.querySelectorAll('.side-nav li').forEach((li) => li.classList.remove('is-on'));
}

function syncStageResize() {
  const stageEl = document.getElementById('stage');
  if (!stageEl || !stage) return;
  const w = stageEl.clientWidth;
  const h = stageEl.clientHeight;
  if (!w || !h) return;
  stage.resize(w, h);
  const isCompact = document.documentElement.classList.contains('compact');
  diagramCard.setInline(isCompact);
  inspector.dock = isCompact ? 'bottom' : 'corner';
}

function boot() {
  const loaderEl = document.getElementById('loader');
  const loaderFill = loaderEl.querySelector('.loader-fill');
  const loaderStep = loaderEl.querySelector('.loader-step');
  const stageEl = document.getElementById('stage');
  const canvasEl = document.getElementById('ml-canvas');

  setSoundMuted(!state.settings.sound);
  document.documentElement.classList.toggle('reduce-motion', !!state.settings.reducedMotion);

  stage = new MLStage(canvasEl, stageEl, {
    onHover: (part, x, y) => {
      const tip = document.getElementById('tip');
      if (!part) {
        tip.classList.remove('is-on');
        return;
      }
      tip.querySelector('b').textContent = part.name;
      tip.querySelector('span').textContent = part.desc;
      const rect = stageEl.getBoundingClientRect();
      const scale = rect.width / Math.max(1, stageEl.clientWidth) || 1;
      tip.style.transform = `translate(${Math.round((x - rect.left) / scale + 14)}px, ${Math.round((y - rect.top) / scale + 14)}px)`;
      tip.classList.add('is-on');
    },
    onSelect: (partId) => {
      if (!partId) {
        inspector.close();
        return;
      }
      const entry = stage.parts.get(partId);
      if (!entry) return;
      inspector.open(entry.info, state.lesson.params || [], state.valuesByLesson[state.lesson.id]);
    },
    onFrame: (st) => {
      overlays.update(st);
      if (inspector.isOpen) {
        inspector.place(st.selectionScreen(), st.size.w, st.size.h);
      }
    }
  });

  overlays = new OverlayManager({
    stageEl,
    leadersEl: document.getElementById('leaders'),
    rigEl: document.getElementById('rig'),
    tagsEl: document.getElementById('tags'),
    onCalloutClick: (partId) => stage.select(partId)
  });
  overlays.setLabelsEnabled(state.settings.labels);

  inspector = new PartInspector({
    rootEl: document.getElementById('inspector'),
    linesEl: document.getElementById('insp-lines'),
    onClose: () => stage.select(null),
    onParam: (k, val) => setParam(k, val)
  });

  diagramCard = new DiagramCard(
    document.getElementById('diagram-card'),
    stageEl,
    document.querySelector('[data-view="diagram"]')
  );

  codeRunner = new CodeRunner({
    cardEl: document.querySelector('.code-card'),
    codeBodyEl: document.getElementById('code-body'),
    consoleEl: document.getElementById('console'),
    consoleLinesEl: document.getElementById('console-lines'),
    consoleStatusEl: document.getElementById('console-status'),
    onParamClick: (key) => {
      const p = (state.lesson.params || []).find((x) => x.key === key);
      if (p?.part) {
        stage.select(p.part);
        inspector.pulse(key);
      }
    },
    onStop: () => {
      stage.resetSimulation(state.valuesByLesson[state.lesson.id]);
      diagramCard.renderArchitecture(state.lesson, state.valuesByLesson[state.lesson.id]);
      setTelemetry('READY', false);
    }
  });

  // Wire UI Events
  document.querySelectorAll('.tabs [role="tab"]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      state.tab = tabBtn.dataset.tab;
      document.querySelectorAll('.tabs [role="tab"]').forEach((b) => {
        const active = b.dataset.tab === state.tab;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderInfoTab();
    });
  });

  document.getElementById('info-expand')?.addEventListener('click', () => {
    const infoCard = document.querySelector('.info-card');
    const codeCard = document.querySelector('.code-card');
    const next = !infoCard.classList.contains('is-expanded');
    infoCard.classList.toggle('is-expanded', next);
    codeCard.classList.toggle('is-covered', next);
  });

  document.getElementById('code-expand')?.addEventListener('click', () => {
    const infoCard = document.querySelector('.info-card');
    const codeCard = document.querySelector('.code-card');
    const next = !codeCard.classList.contains('is-expanded');
    codeCard.classList.toggle('is-expanded', next);
    infoCard.classList.toggle('is-covered', next);
  });

  document.getElementById('code-copy')?.addEventListener('click', async () => {
    const btn = document.getElementById('code-copy');
    const text = codeRunner.getPlainCode(state.lesson, state.valuesByLesson[state.lesson.id]);
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    btn.classList.add('is-done');
    setTimeout(() => btn.classList.remove('is-done'), 1200);
  });

  document.getElementById('btn-run')?.addEventListener('click', runCurrentLesson);
  document.getElementById('console-close')?.addEventListener('click', () => codeRunner.stop());

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openFlyout(el.dataset.nav);
    });
  });

  document.querySelector('[data-view="left"]')?.addEventListener('click', () => stage.rotateBy(-20));
  document.querySelector('[data-view="right"]')?.addEventListener('click', () => stage.rotateBy(20));
  document.querySelector('[data-view="in"]')?.addEventListener('click', () => stage.zoomBy(1.16));
  document.querySelector('[data-view="out"]')?.addEventListener('click', () => stage.zoomBy(0.86));
  document.querySelector('[data-view="reset"]')?.addEventListener('click', () => stage.resetView());

  document.getElementById('quick-theme-btn')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('quick-lang-btn')?.addEventListener('click', () => {
    applyLanguage(state.lang === 'ar' ? 'en' : 'ar');
  });

  const lessonListEl = document.getElementById('lesson-list');
  lessonListEl?.addEventListener('scroll', updateCarouselScrollState);
  document.getElementById('lesson-prev')?.addEventListener('click', () => {
    lessonListEl.scrollBy({ left: -320, behavior: 'smooth' });
  });
  document.getElementById('lesson-next')?.addEventListener('click', () => {
    lessonListEl.scrollBy({ left: 320, behavior: 'smooth' });
  });

  stageEl.addEventListener(
    'pointerdown',
    () => {
      document.querySelector('.view-hint')?.classList.add('is-gone');
    },
    { once: true }
  );

  window.addEventListener('resize', () => {
    window.__applyArtboardFit?.();
    syncStageResize();
    updateCarouselScrollState();
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key;
    if (k === ' ') {
      e.preventDefault();
      runCurrentLesson();
    } else if (k === 'Escape') {
      if (inspector.isOpen) stage.select(null);
      else if (activeFlyoutKind) closeFlyout();
      else stage.resetView();
    } else if (k === 'r' || k === 'R') {
      stage.resetView();
    } else if (k === 'q' || k === 'Q') {
      stage.rotateBy(-15);
    } else if (k === 'e' || k === 'E') {
      stage.rotateBy(15);
    } else if (k === 'w' || k === 'W') {
      stage.panBy(0, -6);
    } else if (k === 's' || k === 'S') {
      stage.panBy(0, 6);
    } else if (k === 'a' || k === 'A') {
      stage.panBy(-6, 0);
    } else if (k === 'd' || k === 'D') {
      stage.panBy(6, 0);
    } else if (k === '[' || k === ']') {
      const idx = LESSONS.findIndex((l) => l.id === state.lesson.id);
      const next = LESSONS[idx + (k === ']' ? 1 : -1)];
      if (next) selectLesson(next.id);
    } else if (k === 'l' || k === 'L') {
      state.settings.labels = !state.settings.labels;
      overlays.setLabelsEnabled(state.settings.labels);
    } else if (k === 'm' || k === 'M') {
      diagramCard.setVisible(!diagramCard.visible);
    }
  });

  // Expose structured handle for diagnostics & verification
  window.__mlApp = {
    state,
    stage,
    selectLesson,
    setParam,
    run: runCurrentLesson,
    stop: () => codeRunner.stop(),
    applyTheme,
    applyLanguage
  };

  // Boot progression
  applyTheme(state.theme);
  stage.setGrid(state.settings.grid);
  stage.autoRotate = state.settings.autoRotate;
  stage.setReducedMotion(state.settings.reducedMotion);

  renderLessonCards();
  selectLesson(LESSONS[0].id, { instant: true });
  applyLanguage(state.lang);
  syncStageResize();

  loaderFill.style.transform = 'scaleX(0.6)';
  loaderStep.textContent = 'RENDERING 3D THUMBNAILS';

  requestAnimationFrame(() => {
    const imgs = [...document.querySelectorAll('#lesson-list .lesson-thumb')];
    renderLessonThumbnails(LESSONS, SCENE_BUILDERS, state.valuesByLesson, imgs);

    loaderFill.style.transform = 'scaleX(1)';
    document.documentElement.classList.remove('is-loading');
    document.getElementById('app').removeAttribute('inert');
    loaderEl.classList.add('is-done');
    animateBootEntrance();
    setTimeout(() => loaderEl.remove(), 500);
  });
}

boot();
