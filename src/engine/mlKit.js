/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import * as THREE from 'three';

export const ML_COLORS = {
  ink: '#141a2c',
  slate: '#2f3547',
  ivory: '#fffbf6',
  cream: '#f4ebe0',
  board: '#202b3c',
  accent: '#f86b1d',
  green: '#27a689',
  blue: '#3d6fc4',
  purple: '#8a63c9',
  red: '#d64a3a',
  yellow: '#f0a53a',
  teal: '#1aa3a1'
};

export function addInkOutline(mesh, thresholdAngle = 22, opacity = 0.88) {
  if (!mesh?.geometry) return null;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color: ML_COLORS.ink,
      transparent: opacity < 1,
      opacity
    })
  );
  line.raycast = () => {};
  mesh.add(line);
  return line;
}

export function makeMaterial(color, { roughness = 0.45, metalness = 0.08, emissive = null, emissiveIntensity = 0, transparent = false, opacity = 1, side = THREE.FrontSide } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive || '#000000',
    emissiveIntensity,
    transparent,
    opacity,
    side
  });
}

export function createPartGroup(id, name, desc, lift = true) {
  const group = new THREE.Group();
  group.userData.part = { id, name, desc, lift };
  const anchor = new THREE.Object3D();
  anchor.position.set(0, 6, 0);
  group.add(anchor);
  group.userData.anchor = anchor;
  return group;
}

export function createBox(parent, w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMaterial(color, opts));
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  if (opts.outline !== false) addInkOutline(mesh, opts.thresholdAngle ?? 24);
  parent.add(mesh);
  return mesh;
}

export function createCylinder(parent, rt, rb, h, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, opts.segments || 20),
    makeMaterial(color, opts)
  );
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  if (opts.outline !== false) addInkOutline(mesh, 30, 0.72);
  parent.add(mesh);
  return mesh;
}

export function createSphere(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r, opts.segments || 18, opts.segments || 14),
    makeMaterial(color, opts)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  parent.add(mesh);
  return mesh;
}

export function createOctahedron(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(r, 0),
    makeMaterial(color, opts)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  addInkOutline(mesh, 15, 0.9);
  parent.add(mesh);
  return mesh;
}

export function createWorkbenchBase(width = 112, depth = 86, label = 'ML LAB') {
  const root = new THREE.Group();
  const base = createBox(root, width, 4, depth, '#e8dcc9', 0, -4, 0, {
    roughness: 0.7,
    metalness: 0.05
  });
  base.receiveShadow = true;

  // Inner matte surface slab
  createBox(root, width - 6, 0.8, depth - 6, '#f6efe3', 0, 0, 0, {
    roughness: 0.85,
    outline: false,
    castShadow: false
  });

  // Coordinate axis ticks on X and Z edges
  for (let i = -2; i <= 2; i++) {
    createBox(root, 0.7, 0.4, 2.6, ML_COLORS.blue, i * 18, 0.8, depth / 2 - 4, {
      outline: false,
      castShadow: false
    });
    createBox(root, 2.6, 0.4, 0.7, ML_COLORS.purple, -width / 2 + 4, 0.8, i * 14, {
      outline: false,
      castShadow: false
    });
  }

  // Status LED strip on front-right corner
  const led = createSphere(root, 1.5, ML_COLORS.green, width / 2 - 7, 1.6, depth / 2 - 6, {
    emissive: ML_COLORS.green,
    emissiveIntensity: 0.8
  });

  const plate = createDisplayPanel(26, 8, [label], '#1b2c44', '#fffbf6');
  plate.position.set(-width / 2 + 18, 1.1, depth / 2 - 7);
  root.add(plate);

  return { root, led };
}

export function createDisplayPanel(width = 34, depth = 22, initialLines = ['READY'], bg = '#132238', fg = '#b9e8f3') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  const housing = createBox(group, width + 2.4, 2.2, depth + 2.4, '#1b2c44', 0, 0, 0, {
    roughness: 0.4
  });
  housing.position.y = 1.1;

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 2.3;
  group.add(screen);

  let lastKey = '';
  const update = (lines) => {
    const key = lines.join('|');
    if (key === lastKey || !ctx) return;
    lastKey = key;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#3d6fc4';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 304);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    const count = Math.min(lines.length, 4);
    const startY = count === 1 ? 174 : count === 2 ? 128 : 84;
    const stepY = count === 2 ? 78 : 66;
    lines.slice(0, 4).forEach((line, idx) => {
      ctx.font = idx === 0 ? '700 40px "JetBrains Mono", monospace' : '600 32px "JetBrains Mono", monospace';
      ctx.fillStyle = idx === 0 ? '#ffffff' : fg;
      ctx.fillText(line, 256, startY + idx * stepY, 470);
    });
    texture.needsUpdate = true;
  };
  update(initialLines);
  group.userData.updateDisplay = update;
  return group;
}

export function createHeightfieldSurface(sizeX = 64, sizeZ = 64, segs = 32) {
  const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.06,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Wireframe overlay for clean mathematical contour lines
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color: ML_COLORS.ink, transparent: true, opacity: 0.16 })
  );
  wire.raycast = () => {};
  mesh.add(wire);

  const cLow = new THREE.Color('#27a689');
  const cMid = new THREE.Color('#f0a53a');
  const cHigh = new THREE.Color('#d64a3a');
  const tmp = new THREE.Color();

  const updateSurface = (heightFn, { minH = 0, maxH = 22, colorMode = 'loss' } = {}) => {
    const pos = geo.attributes.position;
    const col = geo.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = heightFn(x, z);
      pos.setY(i, y);
      const t = Math.max(0, Math.min(1, (y - minH) / Math.max(0.001, maxH - minH)));
      if (colorMode === 'prob') {
        tmp.lerpColors(new THREE.Color('#3d6fc4'), new THREE.Color('#f86b1d'), t);
      } else {
        if (t < 0.5) tmp.lerpColors(cLow, cMid, t * 2);
        else tmp.lerpColors(cMid, cHigh, (t - 0.5) * 2);
      }
      col.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();
    wire.geometry.dispose();
    wire.geometry = new THREE.WireframeGeometry(geo);
  };

  return { mesh, updateSurface };
}

export function createArrow3D(from, to, color = ML_COLORS.accent, radius = 0.65) {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.1, dir.length());
  const headLen = Math.min(4.2, len * 0.28);
  const shaftLen = Math.max(0.1, len - headLen);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, shaftLen, 12),
    makeMaterial(color, { roughness: 0.35 })
  );
  shaft.position.y = shaftLen / 2;
  addInkOutline(shaft, 35, 0.7);
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.3, headLen, 14),
    makeMaterial(color, { roughness: 0.35 })
  );
  head.position.y = shaftLen + headLen / 2;
  addInkOutline(head, 28, 0.8);
  group.add(head);

  group.position.copy(from);
  const up = new THREE.Vector3(0, 1, 0);
  const norm = dir.clone().normalize();
  if (norm.lengthSq() > 0.0001) {
    group.quaternion.setFromUnitVectors(up, norm);
  }
  return group;
}

export function createBridgeArc(from, to, height = 10, color = ML_COLORS.accent, radius = 0.35) {
  const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  mid.y += height;
  const curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());
  const geo = new THREE.TubeGeometry(curve, 22, radius, 8, false);
  const mesh = new THREE.Mesh(geo, makeMaterial(color, { roughness: 0.35, transparent: true, opacity: 0.88 }));
  mesh.castShadow = true;
  return { mesh, curve };
}
