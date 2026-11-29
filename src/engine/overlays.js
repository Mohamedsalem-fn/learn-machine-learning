/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import { animateInspectorOpen } from './animations.js';

const CALLOUT_ICONS = {
  tensor: `<svg class="callout-icon" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>`,
  loss: `<svg class="callout-icon" viewBox="0 0 24 24"><path d="M4 18c3-10 6-12 8-4s5 6 8-8"/><circle cx="12" cy="14" r="2.2"/></svg>`,
  neuron: `<svg class="callout-icon" viewBox="0 0 24 24"><circle cx="5" cy="7" r="2.2"/><circle cx="5" cy="17" r="2.2"/><circle cx="12" cy="12" r="2.8"/><circle cx="19" cy="12" r="2.4"/><path d="M7.2 8l3 2.8M7.2 16l3-2.8M14.8 12h1.8"/></svg>`,
  weights: `<svg class="callout-icon" viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="17" r="2"/></svg>`,
  plane: `<svg class="callout-icon" viewBox="0 0 24 24"><path d="M3 15l9-6 9 6-9 6z"/><path d="M7 9l5-4 5 4"/></svg>`,
  vector: `<svg class="callout-icon" viewBox="0 0 24 24"><path d="M4 19L19 5"/><path d="M13 5h6v6"/></svg>`
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class OverlayManager {
  constructor({ stageEl, leadersEl, rigEl, tagsEl, onCalloutClick }) {
    this.stageEl = stageEl;
    this.leadersEl = leadersEl;
    this.rigEl = rigEl;
    this.tagsEl = tagsEl;
    this.onCalloutClick = onCalloutClick;
    this.items = [];
    this.tagItems = [];
    this.labelsEnabled = true;
    this.freeMode = false;
  }

  setLabelsEnabled(enabled) {
    this.labelsEnabled = !!enabled;
    this.rigEl.classList.toggle('is-off', !this.labelsEnabled);
    this.leadersEl.classList.toggle('is-off', !this.labelsEnabled);
    this.tagsEl.classList.toggle('is-off', !this.labelsEnabled);
  }

  setFreeMode(isFree) {
    if (this.freeMode === isFree) return;
    this.freeMode = isFree;
    this.rigEl.classList.toggle('is-free', isFree);
    this.leadersEl.classList.toggle('is-free', isFree);
    this.tagsEl.classList.toggle('is-free', isFree);
  }

  setLesson(lesson, localizedCallouts, partsMap) {
    this.rigEl.innerHTML = '';
    this.leadersEl.innerHTML = '';
    this.tagsEl.innerHTML = '';
    this.items = [];
    this.tagItems = [];

    const callouts = localizedCallouts || lesson.callouts || [];
    for (const c of callouts) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'callout';
      card.style.setProperty('--x', `${c.x}px`);
      card.style.setProperty('--y', `${c.y}px`);
      card.style.setProperty('--w', `${c.w || 236}px`);
      if (c.color) card.style.setProperty('--c', c.color);
      card.innerHTML = `${CALLOUT_ICONS[c.icon] || CALLOUT_ICONS.tensor}<div><h3>${c.title}</h3><p>${c.body}</p></div>`;
      card.addEventListener('click', () => {
        if (c.anchor?.startsWith('part:')) {
          this.onCalloutClick?.(c.anchor.slice(5));
        }
      });
      this.rigEl.appendChild(card);

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'leader');
      if (c.color) g.style.setProperty('--c', c.color);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      halo.setAttribute('class', 'dot-halo');
      halo.setAttribute('r', '7');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('class', 'dot-anchor');
      dot.setAttribute('r', '4');
      g.append(path, halo, dot);
      this.leadersEl.appendChild(g);

      this.items.push({ cfg: c, card, path, halo, dot, g });
    }

    for (const [id, entry] of partsMap.entries()) {
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = 'tag';
      tag.textContent = entry.info.name;
      tag.addEventListener('click', () => this.onCalloutClick?.(id));
      this.tagsEl.appendChild(tag);
      this.tagItems.push({ id, tag });
    }
  }

  update(stage) {
    if (!stage?.hasWebGL || !this.labelsEnabled) return;
    const sw = stage.size.w;
    const sh = stage.size.h;
    if (sw <= 1 || sh <= 1) return;

    const isCompact = document.documentElement.classList.contains('compact');
    const isFree = !stage.isHome() || !!stage.selection || isCompact;
    this.setFreeMode(isFree);

    for (const item of this.items) {
      const pt = stage.anchorScreen(item.cfg.anchor);
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
        item.g.style.display = 'none';
        continue;
      }
      const [ax, ay] = pt;
      if (ax < -40 || ax > sw + 40 || ay < -40 || ay > sh + 40) {
        item.g.style.display = 'none';
        continue;
      }
      item.g.style.display = '';

      const rect = item.card.getBoundingClientRect();
      const stageRect = this.stageEl.getBoundingClientRect();
      const scale = stageRect.width / Math.max(1, this.stageEl.clientWidth) || 1;
      const rLeft = (rect.left - stageRect.left) / scale;
      const rRight = (rect.right - stageRect.left) / scale;
      const rTop = (rect.top - stageRect.top) / scale;
      const rBottom = (rect.bottom - stageRect.top) / scale;
      const cx = (rLeft + rRight) / 2;
      const cy = (rTop + rBottom) / 2;
      let sx = cx;
      let sy = cy;

      if (item.cfg.side === 'bottom') sy = rBottom;
      else if (item.cfg.side === 'top') sy = rTop;
      else if (item.cfg.side === 'right') sx = rRight;
      else if (item.cfg.side === 'left') sx = rLeft;

      if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;
      const mx = Math.round((sx + ax) / 2);
      item.path.setAttribute('d', `M${Math.round(sx)} ${Math.round(sy)} L${mx} ${Math.round(sy)} L${Math.round(ax)} ${Math.round(ay)}`);
      item.halo.setAttribute('cx', Math.round(ax));
      item.halo.setAttribute('cy', Math.round(ay));
      item.dot.setAttribute('cx', Math.round(ax));
      item.dot.setAttribute('cy', Math.round(ay));
    }

    if (this.freeMode) {
      for (const item of this.tagItems) {
        const pt = stage.anchorScreen(`part:${item.id}`);
        if (!pt || pt[0] < 10 || pt[0] > sw - 10 || pt[1] < 10 || pt[1] > sh - 10) {
          item.tag.classList.add('is-hidden');
          continue;
        }
        item.tag.classList.remove('is-hidden');
        item.tag.style.transform = `translate(${Math.round(pt[0] - 40)}px, ${Math.round(pt[1] - 28)}px)`;
      }
    }
  }
}

export class PartInspector {
  constructor({ rootEl, linesEl, onClose, onParam }) {
    this.root = rootEl;
    this.linesEl = linesEl;
    this.onClose = onClose;
    this.onParam = onParam;
    this.isOpen = false;
    this.controls = new Map();
    this.dock = 'corner';
    this.customPos = null;

    this.leader = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    this.leader.setAttribute('class', 'insp-leader');
    this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    this.dot.setAttribute('class', 'dot-end');
    this.dot.setAttribute('r', '4.5');
    this.leader.append(this.path, this.dot);
    this.linesEl.appendChild(this.leader);

    this.setupDrag();
  }

  setupDrag() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;

    this.root.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.insp-head')) return;
      if (e.target.closest('.insp-close') || this.dock === 'bottom') return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseX = this.at?.x ?? 20;
      baseY = this.at?.y ?? 90;
      this.root.setPointerCapture?.(e.pointerId);
    });

    this.root.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const stageEl = this.root.parentElement;
      const scale = stageEl ? (stageEl.getBoundingClientRect().width / Math.max(1, stageEl.clientWidth)) || 1 : 1;
      this.customPos = {
        x: baseX + (e.clientX - startX) / scale,
        y: baseY + (e.clientY - startY) / scale
      };
    });

    this.root.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  open(partInfo, params, values) {
    this.isOpen = true;
    this.controls.clear();
    this.customPos = null;

    const matchingParams = params.filter((p) => !p.part || p.part === partInfo.id);
    const listToShow = matchingParams.length > 0 ? matchingParams : params;

    this.root.innerHTML = `
      <div class="insp-head">
        <h3>${partInfo.name}</h3>
        <button type="button" class="insp-close" aria-label="Close inspector">
          <svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>
        </button>
      </div>
      <p class="insp-desc">${partInfo.desc}</p>
      <div class="insp-rows"></div>
    `;

    this.root.querySelector('.insp-close').addEventListener('click', () => this.onClose?.());
    const rowsEl = this.root.querySelector('.insp-rows');

    for (const p of listToShow) {
      const row = document.createElement('div');
      row.className = 'insp-row';
      row.dataset.key = p.key;

      if (p.type === 'range') {
        const val = values[p.key] ?? p.value;
        row.innerHTML = `
          <div class="insp-label"><span>${p.label}</span><output>${val}${p.unit ? ' ' + p.unit : ''}</output></div>
          <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}" />
        `;
        const input = row.querySelector('input');
        const out = row.querySelector('output');
        const sync = (v) => {
          const pct = ((v - p.min) / Math.max(0.0001, p.max - p.min)) * 100;
          input.value = v;
          input.style.setProperty('--fill', `${pct}%`);
          out.textContent = `${v}${p.unit ? ' ' + p.unit : ''}`;
        };
        sync(val);
        input.addEventListener('input', () => {
          const num = Number(input.value);
          sync(num);
          this.onParam?.(p.key, num);
        });
        this.controls.set(p.key, sync);
      } else if (p.type === 'toggle') {
        const val = !!(values[p.key] ?? p.value);
        row.innerHTML = `
          <label class="insp-switch">
            <input type="checkbox" ${val ? 'checked' : ''} />
            <span class="track"><span class="knob"></span></span>
            <span>${p.label}</span>
          </label>
        `;
        const input = row.querySelector('input');
        input.addEventListener('change', () => this.onParam?.(p.key, input.checked));
        this.controls.set(p.key, (v) => {
          input.checked = !!v;
        });
      } else if (p.type === 'choice') {
        const val = values[p.key] ?? p.value;
        row.innerHTML = `
          <div class="insp-label"><span>${p.label}</span></div>
          <div class="seg" role="radiogroup" aria-label="${p.label}"></div>
        `;
        const seg = row.querySelector('.seg');
        const btns = p.options.map((opt) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = opt.label;
          b.addEventListener('click', () => this.onParam?.(p.key, opt.value));
          seg.appendChild(b);
          return { btn: b, val: opt.value };
        });
        const sync = (v) => {
          btns.forEach(({ btn, val: ov }) => {
            btn.classList.toggle('is-on', ov === v);
          });
        };
        sync(val);
        this.controls.set(p.key, sync);
      }

      rowsEl.appendChild(row);
    }

    this.root.classList.add('is-on');
    this.leader.classList.add('is-on');
    animateInspectorOpen(this.root);
  }

  close() {
    this.isOpen = false;
    this.root.classList.remove('is-on');
    this.leader.classList.remove('is-on');
    this.path.setAttribute('d', '');
  }

  sync(values) {
    if (!this.isOpen) return;
    for (const [k, fn] of this.controls.entries()) {
      if (k in values) fn(values[k]);
    }
  }

  pulse(key) {
    const row = this.root.querySelector(`.insp-row[data-key="${key}"]`);
    if (!row) return;
    row.classList.remove('is-pulse');
    void row.offsetWidth;
    row.classList.add('is-pulse');
  }

  place(anchorPt, stageW, stageH) {
    if (!this.isOpen || !anchorPt || !Number.isFinite(anchorPt[0]) || !Number.isFinite(anchorPt[1])) {
      this.leader.classList.add('is-away');
      return;
    }

    const w = this.root.offsetWidth || 292;
    const h = this.root.offsetHeight || 180;
    let x;
    let y;

    if (this.dock === 'bottom') {
      x = Math.round((stageW - w) / 2);
      y = Math.round(stageH - h - 12);
    } else if (this.customPos) {
      x = clamp(Math.round(this.customPos.x), 8, Math.max(8, stageW - w - 8));
      y = clamp(Math.round(this.customPos.y), 80, Math.max(80, stageH - h - 12));
    } else {
      x = anchorPt[0] < stageW * 0.5 ? Math.max(12, stageW - w - 20) : 18;
      y = 92;
    }

    this.at = { x, y };
    this.root.style.transform = `translate(${x}px, ${y}px)`;

    const ax = Math.round(anchorPt[0]);
    const ay = Math.round(anchorPt[1]);
    const sx = ax < x ? x : ax > x + w ? x + w : clamp(ax, x + 24, x + w - 24);
    const sy = ay < y ? y : ay > y + h ? y + h : clamp(ay, y + 20, y + h - 20);
    const mx = Math.round((sx + ax) / 2);

    this.path.setAttribute('d', `M${sx} ${sy} L${mx} ${sy} L${ax} ${ay}`);
    this.dot.setAttribute('cx', String(ax));
    this.dot.setAttribute('cy', String(ay));
    this.leader.classList.toggle('is-away', ax < -30 || ay < -30 || ax > stageW + 30 || ay > stageH + 30);
  }
}
