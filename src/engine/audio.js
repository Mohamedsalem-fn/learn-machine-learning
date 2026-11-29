/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

let ctx = null;
let masterGain = null;
let muted = false;

function ensureAudio() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.25;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!muted) ctx.resume().catch(() => {});
  });
}

export function setSoundMuted(isMuted) {
  muted = !!isMuted;
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.25, ctx.currentTime, 0.02);
  }
}

export function playTone(freq = 520, durationMs = 65, type = 'sine', volume = 0.14) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio || !masterGain) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playConvergedChord() {
  if (muted) return;
  playTone(523.25, 130, 'triangle', 0.12);
  setTimeout(() => playTone(659.25, 130, 'triangle', 0.12), 70);
  setTimeout(() => playTone(783.99, 180, 'triangle', 0.14), 140);
}
