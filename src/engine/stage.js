/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import * as THREE from 'three';
import { createWorkbenchBase, ML_COLORS } from './mlKit.js';

const DEG = Math.PI / 180;
const GROUND_LAYER = 1;
const DEFAULT_VIEW = { azimuth: 36 * DEG, elevation: 38 * DEG, zoom: 7.4, target: [0, 8, 0] };

function createRadialGridMaterial(colorHex = '#d9cab4', opacity = 0.85) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uCell: { value: 10.0 },
      uInner: { value: 44.0 },
      uOuter: { value: 96.0 },
      uStrength: { value: opacity }
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPos = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uCell;
      uniform float uInner;
      uniform float uOuter;
      uniform float uStrength;
      varying vec2 vPos;
      void main() {
        vec2 coord = vPos / uCell;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        vec2 q = vPos / vec2(1.25, 1.0);
        float fade = 1.0 - smoothstep(uInner, uOuter, length(q));
        float alpha = line * fade * uStrength;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

export class MLStage {
  constructor(canvas, container, hooks = {}) {
    this.canvas = canvas;
    this.el = container;
    this.hooks = hooks;
    this.hasWebGL = true;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      this.hasWebGL = false;
      this.el.classList.add('no-webgl');
      return;
    }

    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.VSMShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new THREE.Scene(), 0.04).texture;
      this.scene.environmentIntensity = 0.35;
      pmrem.dispose();
    } catch {
      // Safe fallback in minimal WebGL contexts
    }

    this.setupLights();
    this.setupGround();

    const { root: baseRoot, led } = createWorkbenchBase(112, 86, 'ML WORKBENCH');
    this.base = baseRoot;
    this.baseLed = led;
    this.scene.add(this.base);

    this.lessonRoot = new THREE.Group();
    this.scene.add(this.lessonRoot);

    this.parts = new Map();
    this.size = { w: 1, h: 1, dpr: 1 };
    this.view = {
      azimuth: DEFAULT_VIEW.azimuth,
      elevation: DEFAULT_VIEW.elevation,
      zoom: DEFAULT_VIEW.zoom,
      target: new THREE.Vector3(...DEFAULT_VIEW.target)
    };
    this.targetView = {
      azimuth: DEFAULT_VIEW.azimuth,
      elevation: DEFAULT_VIEW.elevation,
      zoom: DEFAULT_VIEW.zoom,
      target: new THREE.Vector3(...DEFAULT_VIEW.target)
    };

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(0);
    this.ndc = new THREE.Vector2();
    this.selection = null;
    this.hovered = null;
    this.autoRotate = false;
    this.reducedMotion = false;
    this.showGrid = true;
    this.activeSim = null;
    this.dirty = true;
    this.shadowDirty = true;

    this.setupSelectionRing();
    this.setupInteraction();
    this.updateCamera();

    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#fffaf3', '#c2ae90', 0.65);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight('#fff8ee', 1.15);
    this.keyLight.position.set(-55, 110, 65);
    this.scene.add(this.keyLight);

    const shadowLight = new THREE.DirectionalLight('#ffffff', 0.15);
    shadowLight.position.set(60, 140, -40);
    shadowLight.castShadow = true;
    shadowLight.shadow.mapSize.set(1024, 1024);
    shadowLight.shadow.radius = 6;
    shadowLight.shadow.camera.left = -95;
    shadowLight.shadow.camera.right = 95;
    shadowLight.shadow.camera.top = 95;
    shadowLight.shadow.camera.bottom = -95;
    shadowLight.shadow.camera.near = 20;
    shadowLight.shadow.camera.far = 360;
    this.scene.add(shadowLight);
    this.shadowLight = shadowLight;
  }

  setupGround() {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 700),
      new THREE.ShadowMaterial({ color: '#4f3a20', opacity: 0.2 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -4.02;
    shadowPlane.receiveShadow = true;
    shadowPlane.layers.set(GROUND_LAYER);
    this.scene.add(shadowPlane);

    this.gridMat = createRadialGridMaterial('#d8c8b1', 0.85);
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), this.gridMat);
    this.grid.rotation.x = -Math.PI / 2;
    this.grid.position.y = -4.04;
    this.grid.layers.set(GROUND_LAYER);
    this.scene.add(this.grid);
  }

  setupSelectionRing() {
    const geo = new THREE.RingGeometry(4.6, 5.8, 32);
    geo.rotateX(-Math.PI / 2);
    this.selRing = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: ML_COLORS.accent, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.selRing.visible = false;
    this.selRing.layers.set(GROUND_LAYER);
    this.scene.add(this.selRing);
  }

  setTheme(theme) {
    if (!this.hasWebGL) return;
    if (theme === 'dark') {
      this.gridMat.uniforms.uColor.value.set('#383838');
      this.gridMat.uniforms.uStrength.value = 0.7;
      this.hemi.intensity = 0.55;
    } else {
      this.gridMat.uniforms.uColor.value.set('#d8c8b1');
      this.gridMat.uniforms.uStrength.value = 0.85;
      this.hemi.intensity = 0.65;
    }
    this.dirty = true;
  }

  setGrid(visible) {
    this.showGrid = visible;
    if (this.grid) this.grid.visible = visible;
    this.dirty = true;
  }

  setReducedMotion(val) {
    this.reducedMotion = !!val;
  }

  resize(width, height, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    if (!this.hasWebGL || !width || !height) return;
    this.size = { w: width, h: height, dpr };
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.updateCamera();
    this.dirty = true;
  }

  updateCamera() {
    if (!this.hasWebGL) return;
    const { w, h } = this.size;
    const aspect = w / Math.max(1, h);
    const frustum = 940 / Math.max(2.5, this.view.zoom);
    this.camera.left = (-frustum * aspect) / 2;
    this.camera.right = (frustum * aspect) / 2;
    this.camera.top = frustum / 2;
    this.camera.bottom = -frustum / 2;
    this.camera.updateProjectionMatrix();

    const dist = 240;
    const cosEl = Math.cos(this.view.elevation);
    this.camera.position.set(
      this.view.target.x + Math.sin(this.view.azimuth) * cosEl * dist,
      this.view.target.y + Math.sin(this.view.elevation) * dist,
      this.view.target.z + Math.cos(this.view.azimuth) * cosEl * dist
    );
    this.camera.lookAt(this.view.target);
    this.camera.updateMatrixWorld();
  }

  setupInteraction() {
    let dragMode = null;
    let startX = 0;
    let startY = 0;
    let moved = false;

    this.el.addEventListener('pointerdown', (e) => {
      if (e.target !== this.canvas) return;
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
      dragMode = e.shiftKey || e.button === 2 ? 'pan' : 'rotate';
      this.el.dataset.drag = dragMode;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.el.addEventListener('pointermove', (e) => {
      if (!dragMode) {
        const hit = this.pick(e.clientX, e.clientY);
        if (hit?.id !== this.hovered?.id) {
          this.hovered = hit;
          this.el.classList.toggle('is-pointing', !!hit);
          this.hooks.onHover?.(hit, e.clientX, e.clientY);
        } else if (hit) {
          this.hooks.onHover?.(hit, e.clientX, e.clientY);
        }
        return;
      }

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      startX = e.clientX;
      startY = e.clientY;

      if (dragMode === 'rotate') {
        this.targetView.azimuth -= dx * 0.008;
        this.targetView.elevation = Math.max(14 * DEG, Math.min(72 * DEG, this.targetView.elevation + dy * 0.006));
      } else if (dragMode === 'pan') {
        const scale = 120 / (this.size.h * Math.max(2.5, this.view.zoom));
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
        this.targetView.target.addScaledVector(right, -dx * scale * 6);
        this.targetView.target.addScaledVector(forward, dy * scale * 6);
        this.targetView.target.x = Math.max(-70, Math.min(70, this.targetView.target.x));
        this.targetView.target.z = Math.max(-60, Math.min(60, this.targetView.target.z));
      }
      this.dirty = true;
    });

    const endDrag = (e) => {
      if (!dragMode) return;
      const wasMoved = moved;
      dragMode = null;
      delete this.el.dataset.drag;
      if (!wasMoved && e.target === this.canvas) {
        const hit = this.pick(e.clientX, e.clientY);
        this.select(hit ? hit.id : null);
      }
    };

    this.el.addEventListener('pointerup', endDrag);
    this.el.addEventListener('pointercancel', () => {
      dragMode = null;
      delete this.el.dataset.drag;
    });

    this.el.addEventListener('contextmenu', (e) => {
      if (e.target === this.canvas) e.preventDefault();
    });

    this.el.addEventListener(
      'wheel',
      (e) => {
        if (e.target !== this.canvas) return;
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.92 : 1.09;
        this.zoomBy(factor);
      },
      { passive: false }
    );
  }

  zoomBy(factor) {
    this.targetView.zoom = Math.max(4.0, Math.min(18.0, this.targetView.zoom * factor));
    this.dirty = true;
  }

  rotateBy(deltaDeg) {
    this.targetView.azimuth += deltaDeg * DEG;
    this.dirty = true;
  }

  panBy(dx, dz) {
    this.targetView.target.x = Math.max(-70, Math.min(70, this.targetView.target.x + dx));
    this.targetView.target.z = Math.max(-60, Math.min(60, this.targetView.target.z + dz));
    this.dirty = true;
  }

  resetView(instant = false) {
    const home = this.lessonView ?? DEFAULT_VIEW;
    this.targetView.azimuth = home.azimuth;
    this.targetView.elevation = home.elevation;
    this.targetView.zoom = home.zoom;
    this.targetView.target.set(...home.target);
    if (instant || this.reducedMotion) {
      this.view.azimuth = home.azimuth;
      this.view.elevation = home.elevation;
      this.view.zoom = home.zoom;
      this.view.target.copy(this.targetView.target);
      this.updateCamera();
    }
    this.dirty = true;
  }

  isHome() {
    const home = this.lessonView ?? DEFAULT_VIEW;
    return (
      Math.abs(this.view.azimuth - home.azimuth) < 0.06 &&
      Math.abs(this.view.elevation - home.elevation) < 0.06 &&
      Math.abs(this.view.zoom - home.zoom) < 0.35 &&
      this.view.target.distanceTo(new THREE.Vector3(...home.target)) < 3
    );
  }

  pick(clientX, clientY) {
    if (!this.hasWebGL) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.lessonRoot.children, true);
    for (const h of hits) {
      let cur = h.object;
      while (cur && cur !== this.lessonRoot) {
        if (cur.userData?.part) return cur.userData.part;
        cur = cur.parent;
      }
    }
    return null;
  }

  select(partId) {
    this.selection = partId;
    if (!this.hasWebGL) {
      this.hooks.onSelect?.(partId);
      return;
    }
    const entry = partId ? this.parts.get(partId) : null;
    if (entry && this.selRing) {
      const pos = new THREE.Vector3();
      entry.group.getWorldPosition(pos);
      this.selRing.position.set(pos.x, -3.9, pos.z);
      this.selRing.visible = true;
    } else if (this.selRing) {
      this.selRing.visible = false;
    }
    this.dirty = true;
    this.hooks.onSelect?.(partId);
  }

  projectWorld(vec3) {
    if (!this.hasWebGL) return null;
    const p = vec3.clone().project(this.camera);
    const x = (p.x * 0.5 + 0.5) * this.size.w;
    const y = (-p.y * 0.5 + 0.5) * this.size.h;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return [x, y];
  }

  anchorScreen(anchorKey) {
    if (!this.hasWebGL) return null;
    const tmp = new THREE.Vector3();
    if (anchorKey?.startsWith('part:')) {
      const id = anchorKey.slice(5);
      const entry = this.parts.get(id);
      if (!entry) return null;
      const target = entry.group.userData.anchor || entry.group;
      target.getWorldPosition(tmp);
      return this.projectWorld(tmp);
    }
    return this.projectWorld(new THREE.Vector3(0, 6, 0));
  }

  selectionScreen() {
    if (!this.selection) return null;
    return this.anchorScreen(`part:${this.selection}`);
  }

  disposeGroup(group) {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
  }

  loadLesson(lesson, builder, values, instant = false) {
    this.lessonId = lesson.id;
    this.lessonView = lesson.view || DEFAULT_VIEW;
    this.activeSim = null;
    this.select(null);

    if (!this.hasWebGL) return;

    while (this.lessonRoot.children.length > 0) {
      const child = this.lessonRoot.children[0];
      this.lessonRoot.remove(child);
      this.disposeGroup(child);
    }
    this.parts.clear();

    const built = builder(values, lesson);
    this.lessonController = built;
    this.lessonRoot.add(built.root);
    for (const [id, group] of built.parts.entries()) {
      this.parts.set(id, { group, info: group.userData.part });
    }

    this.resetView(instant);
    this.shadowDirty = true;
    this.dirty = true;
  }

  updateParam(key, value, allValues) {
    if (this.lessonController?.onParam) {
      this.lessonController.onParam(key, value, allValues);
      this.shadowDirty = true;
      this.dirty = true;
    }
  }

  stepSimulation(stepState) {
    if (this.lessonController?.step) {
      this.lessonController.step(stepState);
      this.shadowDirty = true;
      this.dirty = true;
    }
  }

  resetSimulation(allValues) {
    if (this.lessonController?.reset) {
      this.lessonController.reset(allValues);
      this.shadowDirty = true;
      this.dirty = true;
    }
  }

  loop(now) {
    requestAnimationFrame(this.loop);
    if (!this.hasWebGL) return;

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.autoRotate && !this.el.dataset.drag && !this.selection) {
      this.targetView.azimuth += dt * 0.16;
      this.dirty = true;
    }

    const lerpRate = this.reducedMotion ? 1 : Math.min(1, dt * 11);
    const da = this.targetView.azimuth - this.view.azimuth;
    const de = this.targetView.elevation - this.view.elevation;
    const dz = this.targetView.zoom - this.view.zoom;
    const dtPos = this.view.target.distanceTo(this.targetView.target);

    if (Math.abs(da) > 0.0005 || Math.abs(de) > 0.0005 || Math.abs(dz) > 0.001 || dtPos > 0.01) {
      this.view.azimuth += da * lerpRate;
      this.view.elevation += de * lerpRate;
      this.view.zoom += dz * lerpRate;
      this.view.target.lerp(this.targetView.target, lerpRate);
      this.updateCamera();
      this.dirty = true;
    }

    if (this.lessonController?.tick) {
      const changed = this.lessonController.tick(now / 1000, dt);
      if (changed) this.dirty = true;
    }

    if (this.dirty) {
      if (this.shadowDirty) {
        this.renderer.shadowMap.needsUpdate = true;
        this.shadowDirty = false;
      }
      this.camera.layers.enable(GROUND_LAYER);
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
    }

    this.hooks.onFrame?.(this);
  }
}

export function renderLessonThumbnails(lessons, builders, valuesMap, imgNodes) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 136;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } catch {
    return;
  }

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fffaf3', '#c2ae90', 0.85));
  const dir = new THREE.DirectionalLight('#fff8ee', 1.1);
  dir.position.set(-40, 90, 50);
  scene.add(dir);

  const cam = new THREE.OrthographicCamera(-54, 54, 46, -46, 1, 500);
  cam.position.set(110, 105, 130);
  cam.lookAt(0, 8, 0);

  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i];
    const img = imgNodes[i];
    if (!img || !builders[lesson.id]) continue;
    const built = builders[lesson.id](valuesMap[lesson.id], lesson);
    scene.add(built.root);
    renderer.render(scene, cam);
    img.src = canvas.toDataURL('image/png');
    img.classList.add('is-ready');
    scene.remove(built.root);
    built.root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }
  renderer.dispose();
}
