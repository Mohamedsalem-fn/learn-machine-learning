/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import { animate, stagger, createTimeline } from 'animejs';

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return (
    document.documentElement.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function animateBootEntrance() {
  if (prefersReducedMotion()) return;
  try {
    const tl = createTimeline({
      defaults: { duration: 540, ease: 'outExpo' }
    });
    tl.add('.brand', { opacity: [0, 1], translateY: [-14, 0] })
      .add('.side-nav li', { opacity: [0, 1], translateX: [-12, 0], delay: stagger(45) }, '-=420')
      .add('.status, .info-card, .code-card', { opacity: [0, 1], translateY: [16, 0], delay: stagger(70) }, '-=380')
      .add('.lessons .lesson', { opacity: [0, 1], translateY: [14, 0], delay: stagger(28) }, '-=360');
  } catch {
    // Keep UI cleanly visible if any animation selector is absent in compact mode
  }
}

export function animateTabReveal(targetSelector = '#info-content') {
  if (prefersReducedMotion()) {
    animate(targetSelector, { opacity: [0.4, 1], duration: 120 });
    return;
  }
  animate(targetSelector, {
    opacity: [0, 1],
    translateY: [10, 0],
    duration: 320,
    ease: 'outExpo'
  });
}

export function animateFlyoutOpen(el) {
  if (!el || prefersReducedMotion()) return;
  animate(el, {
    opacity: [0, 1],
    translateX: [-10, 0],
    duration: 280,
    ease: 'outExpo'
  });
}

export function animateInspectorOpen(el) {
  if (!el || prefersReducedMotion()) return;
  animate(el, {
    opacity: [0, 1],
    scale: [0.95, 1],
    duration: 260,
    ease: 'outBack(1.4)'
  });
}

export function celebrateLessonDone(cardEl) {
  if (!cardEl || prefersReducedMotion()) return;
  animate(cardEl, {
    translateY: [0, -5, 0],
    scale: [1, 1.02, 1],
    duration: 520,
    ease: 'outBack(1.6)'
  });
  const badge = cardEl.querySelector('.lesson-done');
  if (badge) {
    animate(badge, {
      scale: [0.5, 1.15, 1],
      duration: 420,
      ease: 'outBack(1.8)'
    });
  }
}
