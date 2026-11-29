/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

const PY_KEYWORDS = new Set([
  'import',
  'from',
  'as',
  'def',
  'return',
  'for',
  'in',
  'if',
  'else',
  'elif',
  'while',
  'True',
  'False',
  'None',
  'range',
  'print',
  'class',
  'with',
  'lambda'
]);

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightPythonSegment(text) {
  let out = '';
  const tokenRe = /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;
  let last = 0;
  for (const m of text.matchAll(tokenRe)) {
    out += escapeHtml(text.slice(last, m.index));
    const [full, comment, str, num, ident] = m;
    if (comment) out += `<span class="cm">${escapeHtml(comment)}</span>`;
    else if (str) out += `<span class="str">${escapeHtml(str)}</span>`;
    else if (num) out += `<span class="num">${escapeHtml(num)}</span>`;
    else if (ident) {
      if (PY_KEYWORDS.has(ident)) out += `<span class="kw">${escapeHtml(ident)}</span>`;
      else out += escapeHtml(ident);
    }
    last = m.index + full.length;
  }
  out += escapeHtml(text.slice(last));
  return out;
}

function formatParamValue(param, value) {
  if (!param) return String(value);
  if (param.type === 'toggle') return value ? 'True' : 'False';
  if (param.type === 'choice') {
    const opt = param.options?.find((o) => o.value === value);
    return opt?.code ?? `"${value}"`;
  }
  return String(value);
}

export class CodeRunner {
  constructor({ cardEl, codeBodyEl, consoleEl, consoleLinesEl, consoleStatusEl, onParamClick, onStart, onStop }) {
    this.card = cardEl;
    this.codeBody = codeBodyEl;
    this.consoleEl = consoleEl;
    this.consoleLines = consoleLinesEl;
    this.consoleStatus = consoleStatusEl;
    this.onParamClick = onParamClick;
    this.onStart = onStart;
    this.onStop = onStop;

    this.state = 'idle';
    this.timer = null;
    this.currentLesson = null;
    this.paramsByKey = new Map();

    this.setupConsoleResize();
  }

  setupConsoleResize() {
    const grip = this.consoleEl.querySelector('.console-grip');
    if (!grip) return;
    let resizing = false;
    let startY = 0;
    let startH = 96;

    grip.addEventListener('pointerdown', (e) => {
      resizing = true;
      startY = e.clientY;
      startH = this.consoleEl.offsetHeight || 96;
      grip.setPointerCapture?.(e.pointerId);
    });

    grip.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      const newH = Math.max(64, Math.min(260, startH - (e.clientY - startY)));
      this.card.style.setProperty('--console-h', `${Math.round(newH)}px`);
    });

    const end = () => {
      resizing = false;
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }

  renderCode(lesson, values) {
    this.currentLesson = lesson;
    this.paramsByKey = new Map((lesson.params || []).map((p) => [p.key, p]));

    const lines = lesson.code.split('\n');
    const html = lines
      .map((lineText, idx) => {
        let rendered = '';
        let last = 0;
        const paramRe = /\{\{([a-zA-Z0-9_]+)\}\}/g;
        for (const m of lineText.matchAll(paramRe)) {
          rendered += highlightPythonSegment(lineText.slice(last, m.index));
          const key = m[1];
          const p = this.paramsByKey.get(key);
          const display = formatParamValue(p, values[key]);
          rendered += `<button type="button" class="param" data-key="${key}" title="Edit ${key}">${escapeHtml(display)}</button>`;
          last = m.index + m[0].length;
        }
        rendered += highlightPythonSegment(lineText.slice(last));
        return `<span class="line" data-line="${idx + 1}"><span class="ln">${idx + 1}</span>${rendered || ' '}</span>`;
      })
      .join('');

    this.codeBody.innerHTML = html;
    this.codeBody.querySelectorAll('.param').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onParamClick?.(btn.dataset.key);
      });
    });
  }

  updateParamChip(key, value) {
    const p = this.paramsByKey.get(key);
    const display = formatParamValue(p, value);
    this.codeBody.querySelectorAll(`.param[data-key="${key}"]`).forEach((btn) => {
      btn.textContent = display;
      btn.classList.remove('is-flash');
      void btn.offsetWidth;
      btn.classList.add('is-flash');
    });
  }

  getPlainCode(lesson, values) {
    return lesson.code.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      const p = (lesson.params || []).find((x) => x.key === key);
      return formatParamValue(p, values[key]);
    });
  }

  highlightLine(lineNum) {
    this.codeBody.querySelectorAll('.line.is-running').forEach((el) => el.classList.remove('is-running'));
    if (lineNum) {
      const target = this.codeBody.querySelector(`.line[data-line="${lineNum}"]`);
      target?.classList.add('is-running');
    }
  }

  log(text) {
    const div = document.createElement('div');
    div.textContent = text;
    this.consoleLines.appendChild(div);
    while (this.consoleLines.children.length > 60) {
      this.consoleLines.removeChild(this.consoleLines.firstChild);
    }
    this.consoleLines.scrollTop = this.consoleLines.scrollHeight;
  }

  clearLog() {
    this.consoleLines.innerHTML = '';
  }

  start({ totalSteps = 28, intervalMs = 150, onStep, onComplete }) {
    this.stop(false);
    this.state = 'running';
    this.card.dataset.state = 'running';
    this.consoleEl.classList.add('is-open');
    this.consoleStatus.textContent = 'Running';
    this.clearLog();
    this.onStart?.();

    let step = 0;
    this.log(`> python ${this.currentLesson?.id || 'train'}.py`);

    const tick = () => {
      if (this.state !== 'running') return;
      step += 1;
      const res = onStep?.(step, totalSteps);
      if (res?.line) this.highlightLine(res.line);
      if (res?.log) this.log(res.log);

      if (step >= totalSteps || res?.done) {
        clearInterval(this.timer);
        this.timer = null;
        this.consoleStatus.textContent = 'Converged';
        this.highlightLine(null);
        onComplete?.(res);
      }
    };

    tick();
    this.timer = setInterval(tick, intervalMs);
  }

  stop(notify = true) {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.state = 'idle';
    this.card.dataset.state = 'idle';
    this.consoleEl.classList.remove('is-open');
    this.consoleStatus.textContent = 'Stopped';
    this.highlightLine(null);
    if (notify) this.onStop?.();
  }
}
