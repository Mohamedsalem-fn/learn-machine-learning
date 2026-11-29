/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class DiagramCard {
  constructor(cardEl, stageEl, toggleBtn) {
    this.card = cardEl;
    this.stage = stageEl;
    this.toggleBtn = toggleBtn;
    this.viewEl = cardEl.querySelector('#diagram-view');
    this.metricEl = cardEl.querySelector('#diagram-metric');
    this.gripEl = cardEl.querySelector('.sch-grip');
    this.closeEl = cardEl.querySelector('.sch-close');

    this.visible = true;
    this.inline = false;
    this.history = [];
    this.currentLesson = null;

    this.closeEl?.addEventListener('click', () => this.setVisible(false));
    this.toggleBtn?.addEventListener('click', () => this.setVisible(!this.visible));
    this.setupDragAndResize();
  }

  setVisible(vis) {
    this.visible = !!vis;
    this.card.hidden = !this.visible;
    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-pressed', String(this.visible));
    }
  }

  setInline(isInline) {
    this.inline = !!isInline;
    this.card.classList.toggle('is-inline', this.inline);
    const appEl = document.getElementById('app');
    if (this.inline && appEl && this.card.parentElement !== appEl) {
      appEl.appendChild(this.card);
    } else if (!this.inline && this.stage && this.card.parentElement !== this.stage) {
      this.stage.appendChild(this.card);
    }
    if (this.inline) {
      this.card.style.left = '';
      this.card.style.top = '';
      this.card.style.right = '';
      this.card.style.bottom = '';
      this.card.style.width = '';
      this.card.style.height = '';
    }
  }

  setupDragAndResize() {
    let mode = null;
    let startX = 0;
    let startY = 0;
    let startRect = null;

    this.card.addEventListener('pointerdown', (e) => {
      if (this.inline) return;
      if (e.target.closest('.sch-close')) return;
      startX = e.clientX;
      startY = e.clientY;
      startRect = this.card.getBoundingClientRect();
      if (e.target.closest('.sch-grip')) {
        mode = 'resize';
        this.card.classList.add('is-resizing');
      } else {
        mode = 'move';
        this.card.classList.add('is-moving');
      }
      this.card.setPointerCapture?.(e.pointerId);
    });

    this.card.addEventListener('pointermove', (e) => {
      if (!mode || !startRect) return;
      const stageRect = this.stage.getBoundingClientRect();
      const scale = stageRect.width / Math.max(1, this.stage.clientWidth) || 1;
      const dx = (e.clientX - startX) / scale;
      const dy = (e.clientY - startY) / scale;

      if (mode === 'move') {
        const left = clamp((startRect.left - stageRect.left) / scale + dx, 8, this.stage.clientWidth - startRect.width / scale - 8);
        const top = clamp((startRect.top - stageRect.top) / scale + dy, 8, this.stage.clientHeight - startRect.height / scale - 8);
        this.card.style.left = `${Math.round(left)}px`;
        this.card.style.top = `${Math.round(top)}px`;
        this.card.style.right = 'auto';
        this.card.style.bottom = 'auto';
      } else if (mode === 'resize') {
        const newW = clamp(startRect.width / scale - dx, 180, 400);
        const newH = clamp(startRect.height / scale - dy, 126, 280);
        this.card.style.width = `${Math.round(newW)}px`;
        this.card.style.height = `${Math.round(newH)}px`;
      }
    });

    const stop = () => {
      mode = null;
      this.card.classList.remove('is-moving', 'is-resizing');
    };
    this.card.addEventListener('pointerup', stop);
    this.card.addEventListener('pointercancel', stop);
  }

  renderArchitecture(lesson, values) {
    this.currentLesson = lesson;
    this.history = [];
    this.metricEl.textContent = lesson.archLabel || 'Graph';
    const blocks = lesson.archBlocks || ['Input X', 'Model f(X)', 'Output ŷ'];

    const W = 320;
    const H = 112;
    const count = blocks.length;
    const gap = 12;
    const boxW = Math.min(72, Math.floor((W - 20 - (count - 1) * gap) / count));
    const totalW = count * boxW + (count - 1) * gap;
    const startX = Math.round((W - totalW) / 2);

    const nodesSvg = blocks
      .map((label, idx) => {
        const x = startX + idx * (boxW + gap);
        const fill = idx === 0 ? 'var(--blue)' : idx === count - 1 ? 'var(--green)' : 'var(--accent)';
        const arrow =
          idx < count - 1
            ? `<line x1="${x + boxW}" y1="54" x2="${x + boxW + gap}" y2="54" stroke="var(--navy)" stroke-width="1.8" stroke-dasharray="3 2"/>`
            : '';
        return `
          ${arrow}
          <rect x="${x}" y="32" width="${boxW}" height="44" rx="8" fill="var(--bg)" stroke="${fill}" stroke-width="2"/>
          <text x="${x + boxW / 2}" y="58" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--navy)">${label}</text>
        `;
      })
      .join('');

    const paramBadge = Object.entries(values || {})
      .slice(0, 2)
      .map(([k, v]) => `${k}=${v}`)
      .join(' · ');

    this.viewEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="var(--code-bg)" stroke="var(--line-soft)" />
        ${nodesSvg}
        <text x="${W / 2}" y="96" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="var(--muted)">${paramBadge}</text>
      </svg>
    `;
  }

  pushMetric(metricValue, labelText = '') {
    if (!Number.isFinite(metricValue)) return;
    this.history.push(metricValue);
    if (this.history.length > 48) this.history.shift();
    if (labelText) this.metricEl.textContent = labelText;

    const W = 260;
    const H = 110;
    const padL = 26;
    const padR = 12;
    const padT = 14;
    const padB = 20;

    const minV = Math.min(...this.history);
    const maxV = Math.max(...this.history);
    const span = Math.max(0.0001, maxV - minV);

    const pts = this.history.map((val, i) => {
      const x = padL + (i / Math.max(1, this.history.length - 1)) * (W - padL - padR);
      const y = padT + (1 - (val - minV) / span) * (H - padT - padB);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const lastPt = pts[pts.length - 1]?.split(',') || [padL, H / 2];

    this.viewEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="var(--code-bg)" stroke="var(--line-soft)" />
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--line-strong)" stroke-width="1.2"/>
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--line-strong)" stroke-width="1.2"/>
        <polyline fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
        <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="3.6" fill="var(--green)" stroke="var(--card)" stroke-width="1.5" />
        <text x="${padL - 3}" y="${padT + 5}" text-anchor="end" font-size="8.5" font-family="var(--mono)" fill="var(--muted)">${maxV.toFixed(2)}</text>
        <text x="${padL - 3}" y="${H - padB}" text-anchor="end" font-size="8.5" font-family="var(--mono)" fill="var(--muted)">${minV.toFixed(2)}</text>
        <text x="${W / 2}" y="${H - 5}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">Step ${this.history.length}</text>
      </svg>
    `;
  }
}
