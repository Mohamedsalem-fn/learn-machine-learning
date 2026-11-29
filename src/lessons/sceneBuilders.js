/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import * as THREE from 'three';
import {
  ML_COLORS,
  createPartGroup,
  createBox,
  createCylinder,
  createSphere,
  createOctahedron,
  createDisplayPanel,
  createHeightfieldSurface,
  createArrow3D,
  createBridgeArc,
  addInkOutline,
  makeMaterial
} from '../engine/mlKit.js';
import {
  sigmoid,
  lossLandscapeValue,
  lossLandscapeGradient,
  generateLinearDataset,
  computeMseLoss,
  linearRegressionStep,
  generateBinaryDataset,
  knnClassify,
  generateConcentricRings,
  rbfLift,
  generateKMeansPoints,
  initCentroids,
  kmeansStep,
  computePcaBasis,
  fitRidgePolynomial,
  computeConfusionMetrics,
  createXorMlp,
  CONV_KERNELS,
  SAMPLE_IMAGE_6X6,
  computeConv2D,
  computeAttentionWeights
} from './mathSolvers.js';

function regPart(parts, root, id, name, desc, x = 0, y = 0, z = 0) {
  const g = createPartGroup(id, name, desc);
  g.position.set(x, y, z);
  root.add(g);
  parts.set(id, g);
  return g;
}

export const SCENE_BUILDERS = {
  // 1. Tensors & Weights
  tensors(values) {
    const root = new THREE.Group();
    const parts = new Map();

    const pillarsG = regPart(parts, root, 'feature-pillars', 'Feature Pillars (X)', 'Input feature vectors (x₁, x₂) arranged on the workbench.');
    const samples = [
      [-22, -14, 2.0, 1.0],
      [-10, 12, -1.0, 2.5],
      [6, -16, 1.5, -1.5],
      [18, 10, 2.2, 1.8]
    ];
    const bars = samples.map(([px, pz, x1, x2]) => {
      createBox(pillarsG, 5, 1.2, 5, '#d9cab4', px, 0, pz);
      const bar = createBox(pillarsG, 3.6, 6, 3.6, ML_COLORS.blue, px, 1.2, pz);
      return { bar, x1, x2 };
    });
    pillarsG.userData.anchor.position.set(-14, 10, -8);

    const unitG = regPart(parts, root, 'linear-unit', 'Linear Unit (w·x + b)', 'Tilting response plane weighted by w₁, w₂ and shifted by b.');
    const surface = createHeightfieldSurface(58, 48, 22);
    unitG.add(surface.mesh);
    unitG.userData.anchor.position.set(0, 10, 0);

    const panelG = regPart(parts, root, 'output-panel', 'Output Tensor ŷ', 'Displays live dot-product predictions.');
    const panel = createDisplayPanel(28, 16, ['y = w·x + b', 'w1=0.8 w2=-0.4'], '#132238', '#9be7ff');
    panel.position.set(34, 0, 22);
    panelG.add(panel);
    panelG.userData.anchor.position.set(34, 6, 22);

    const sync = (v) => {
      const w1 = v.w1 ?? 0.8;
      const w2 = v.w2 ?? -0.4;
      const b = v.bias ?? 1.5;
      surface.updateSurface(
        (x, z) => Math.max(0.5, Math.min(22, 8 + (w1 * (x / 10) + w2 * (z / 10) + b * 0.6) * 2.4)),
        { minH: 1, maxH: 20, colorMode: 'prob' }
      );
      bars.forEach((item) => {
        const yHat = w1 * item.x1 + w2 * item.x2 + b;
        const h = Math.max(1.5, Math.min(18, 6 + yHat * 1.6));
        item.bar.scale.y = h / 6;
        item.bar.position.y = 1.2 + h / 2;
      });
      panel.userData.updateDisplay(['y_hat = X@w + b', `w=[${w1.toFixed(1)}, ${w2.toFixed(1)}]`, `bias = ${b.toFixed(1)}`]);
    };
    sync(values);

    let activeIdx = 0;
    return {
      root,
      parts,
      onParam: (_k, _val, all) => sync(all),
      step: (s) => {
        activeIdx = s.step % bars.length;
        const it = bars[activeIdx];
        const val = (s.values.w1 * it.x1 + s.values.w2 * it.x2 + s.values.bias).toFixed(2);
        bars.forEach((b, i) => b.bar.material.color.set(i === activeIdx ? ML_COLORS.accent : ML_COLORS.blue));
        panel.userData.updateDisplay([`Sample #${activeIdx + 1}`, `x=[${it.x1}, ${it.x2}]`, `y_hat = ${val}`]);
        return {
          metric: Number(val),
          telemetry: `ŷ=${val}`,
          line: 8,
          log: `Sample[${activeIdx}] dot=${val}`
        };
      },
      reset: (all) => {
        bars.forEach((b) => b.bar.material.color.set(ML_COLORS.blue));
        sync(all);
      }
    };
  },

  // 2. Linear Regression & MSE
  'linear-regression'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const cloudG = regPart(parts, root, 'data-cloud', 'Data Cloud (X, y)', 'Noisy 3D observations.');
    const planeG = regPart(parts, root, 'reg-plane', 'Regression Plane', 'Linear model tilting via Gradient Descent.');
    const panelG = regPart(parts, root, 'loss-panel', 'MSE Monitor', 'Live Mean Squared Error.');

    const panel = createDisplayPanel(26, 15, ['MSE = --', 'Run to fit'], '#132238', '#ffd5b3');
    panel.position.set(34, 0, 22);
    panelG.add(panel);
    panelG.userData.anchor.position.set(34, 6, 22);

    const plane = createHeightfieldSurface(58, 44, 16);
    planeG.add(plane.mesh);
    planeG.userData.anchor.position.set(0, 12, 0);
    cloudG.userData.anchor.position.set(-20, 14, -10);

    let dataset = generateLinearDataset(values.noise ?? 2.5);
    let spheres = [];
    let rods = [];
    const state = { w1: -0.1, w2: 0.25, b: 4.0 };

    const rebuildCloud = (noise) => {
      dataset = generateLinearDataset(noise);
      spheres.forEach((s) => cloudG.remove(s));
      rods.forEach((r) => planeG.remove(r));
      spheres = [];
      rods = [];
      for (const p of dataset) {
        const sp = createSphere(cloudG, 1.5, ML_COLORS.blue, p.x1, p.y, p.x2);
        spheres.push(sp);
        const rod = createCylinder(planeG, 0.35, 0.35, 1, ML_COLORS.red, p.x1, 0, p.x2, { outline: false });
        rods.push(rod);
      }
    };

    const paintModel = (showRes) => {
      plane.updateSurface((x, z) => state.w1 * x + state.w2 * z + state.b, { minH: 2, maxH: 22, colorMode: 'prob' });
      dataset.forEach((p, idx) => {
        const yHat = state.w1 * p.x1 + state.w2 * p.x2 + state.b;
        const diff = p.y - yHat;
        const rod = rods[idx];
        rod.visible = !!showRes;
        const h = Math.max(0.2, Math.abs(diff));
        rod.scale.y = h;
        rod.position.y = Math.min(p.y, yHat) + h / 2;
      });
      const mse = computeMseLoss(dataset, state.w1, state.w2, state.b);
      panel.userData.updateDisplay([`MSE: ${mse.toFixed(2)}`, `w1=${state.w1.toFixed(2)}`, `b=${state.b.toFixed(1)}`]);
      return mse;
    };

    rebuildCloud(values.noise ?? 2.5);
    paintModel(values.show_residuals !== false);

    return {
      root,
      parts,
      onParam: (k, val, all) => {
        if (k === 'noise') rebuildCloud(val);
        paintModel(all.show_residuals !== false);
      },
      step: (s) => {
        if (s.step === 1) {
          state.w1 = -0.12;
          state.w2 = 0.25;
          state.b = 4.0;
        }
        const mse = linearRegressionStep(dataset, state, s.values.learning_rate ?? 0.0014);
        paintModel(s.values.show_residuals !== false);
        return {
          metric: mse,
          telemetry: `MSE=${mse.toFixed(2)}`,
          line: 10 + (s.step % 3),
          log: `Epoch ${String(s.step).padStart(2, '0')} | MSE=${mse.toFixed(3)} | w1=${state.w1.toFixed(3)}`
        };
      },
      reset: (all) => {
        state.w1 = -0.1;
        state.w2 = 0.25;
        state.b = 4.0;
        paintModel(all.show_residuals !== false);
      }
    };
  },

  // 3. Gradient Descent
  'gradient-descent'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const surfG = regPart(parts, root, 'loss-surface', 'Loss Surface L(θ)', '3D objective terrain evaluated over weights.');
    const ballG = regPart(parts, root, 'gd-ball', 'Parameter Walker θ', 'Steps downhill along negative gradient −∇L.');

    const surface = createHeightfieldSurface(64, 56, 30);
    surfG.add(surface.mesh);
    surfG.userData.anchor.position.set(-18, 14, -12);

    const ball = createSphere(ballG, 2.2, ML_COLORS.accent, -24, 12, 18, {
      emissive: ML_COLORS.accent,
      emissiveIntensity: 0.35
    });
    const trail = [];
    const arrowHolder = new THREE.Group();
    ballG.add(arrowHolder);
    ballG.userData.anchor.position.set(-24, 15, 18);

    const walker = { x: -24, z: 18, vx: 0, vz: 0 };

    const updateSurface = (kind) => {
      surface.updateSurface((x, z) => lossLandscapeValue(x, z, kind), { minH: 2, maxH: 20, colorMode: 'loss' });
      const y = lossLandscapeValue(walker.x, walker.z, kind) + 2.2;
      ball.position.set(walker.x, y, walker.z);
      ballG.userData.anchor.position.set(walker.x, y + 2, walker.z);
    };

    const drawGradArrow = (kind) => {
      while (arrowHolder.children.length) arrowHolder.remove(arrowHolder.children[0]);
      const { gx, gz } = lossLandscapeGradient(walker.x, walker.z, kind);
      const y = lossLandscapeValue(walker.x, walker.z, kind) + 2.5;
      const len = Math.min(12, Math.max(3, Math.hypot(gx, gz) * 14));
      const norm = Math.hypot(gx, gz) || 1;
      const to = new THREE.Vector3(walker.x - (gx / norm) * len, y, walker.z - (gz / norm) * len);
      arrowHolder.add(createArrow3D(new THREE.Vector3(walker.x, y, walker.z), to, ML_COLORS.red, 0.45));
    };

    updateSurface(values.landscape || 'bowl');
    drawGradArrow(values.landscape || 'bowl');

    return {
      root,
      parts,
      onParam: (_k, _val, all) => {
        updateSurface(all.landscape || 'bowl');
        drawGradArrow(all.landscape || 'bowl');
      },
      step: (s) => {
        const kind = s.values.landscape || 'bowl';
        if (s.step === 1) {
          walker.x = -24;
          walker.z = 18;
          walker.vx = 0;
          walker.vz = 0;
          trail.forEach((m) => ballG.remove(m));
          trail.length = 0;
        }
        const { gx, gz } = lossLandscapeGradient(walker.x, walker.z, kind);
        const lr = (s.values.learning_rate ?? 0.45) * 10;
        const mom = s.values.momentum ?? 0.4;
        walker.vx = mom * walker.vx + lr * gx;
        walker.vz = mom * walker.vz + lr * gz;
        walker.x = Math.max(-28, Math.min(28, walker.x - walker.vx));
        walker.z = Math.max(-24, Math.min(24, walker.z - walker.vz));

        const loss = lossLandscapeValue(walker.x, walker.z, kind);
        ball.position.set(walker.x, loss + 2.2, walker.z);
        ballG.userData.anchor.position.set(walker.x, loss + 4, walker.z);
        const dot = createSphere(ballG, 0.75, ML_COLORS.yellow, walker.x, loss + 0.8, walker.z);
        trail.push(dot);
        drawGradArrow(kind);

        return {
          metric: loss,
          telemetry: `L=${loss.toFixed(2)}`,
          line: 8 + (s.step % 3),
          log: `Step ${String(s.step).padStart(2, '0')} | θ=(${walker.x.toFixed(1)}, ${walker.z.toFixed(1)}) | L=${loss.toFixed(3)}`
        };
      },
      reset: (all) => {
        walker.x = -24;
        walker.z = 18;
        walker.vx = 0;
        walker.vz = 0;
        trail.forEach((m) => ballG.remove(m));
        trail.length = 0;
        updateSurface(all.landscape || 'bowl');
        drawGradArrow(all.landscape || 'bowl');
      }
    };
  },

  // 4. Logistic Regression & Sigmoid
  'logistic-regression'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const ptsG = regPart(parts, root, 'class-points', 'Binary Class Samples', 'Class 0 (Blue) and Class 1 (Orange).');
    const waveG = regPart(parts, root, 'sigmoid-wave', 'Sigmoid Surface σ(z)', 'Probability wave 1 / (1 + e^-z).');

    const wave = createHeightfieldSurface(60, 46, 24);
    waveG.add(wave.mesh);
    waveG.userData.anchor.position.set(8, 12, 0);
    ptsG.userData.anchor.position.set(-18, 6, -8);

    const cutoffBar = createBox(waveG, 2, 1.4, 46, ML_COLORS.green, 0, 8, 0);

    let pts = generateBinaryDataset(values.separation ?? 1.2);
    let spheres = [];
    let slope = 0.14;
    let bias = 0;

    const rebuildPts = (sep) => {
      pts = generateBinaryDataset(sep);
      spheres.forEach((s) => ptsG.remove(s));
      spheres = pts.map((p) => createSphere(ptsG, 1.4, p.y === 1 ? ML_COLORS.accent : ML_COLORS.blue, p.x1, p.y === 1 ? 15 : 2, p.x2));
    };

    const paintWave = (tau) => {
      wave.updateSurface((x) => 1.5 + 14 * sigmoid(slope * x + bias), { minH: 1.5, maxH: 15.5, colorMode: 'prob' });
      const logitCut = Math.log(tau / Math.max(0.01, 1 - tau));
      const cutX = Math.max(-26, Math.min(26, (logitCut - bias) / Math.max(0.04, slope)));
      cutoffBar.position.set(cutX, 1.5 + 14 * tau, 0);
    };

    rebuildPts(values.separation ?? 1.2);
    paintWave(values.threshold ?? 0.5);

    return {
      root,
      parts,
      onParam: (k, val, all) => {
        if (k === 'separation') rebuildPts(val);
        paintWave(all.threshold ?? 0.5);
      },
      step: (s) => {
        if (s.step === 1) slope = 0.08;
        slope = Math.min(0.45, slope + (s.values.learning_rate ?? 0.25) * 0.05);
        paintWave(s.values.threshold ?? 0.5);
        let bce = 0;
        for (const p of pts) {
          const prob = sigmoid(slope * p.x1 + bias);
          bce += -(p.y * Math.log(prob + 1e-6) + (1 - p.y) * Math.log(1 - prob + 1e-6));
        }
        bce /= pts.length;
        return {
          metric: bce,
          telemetry: `BCE=${bce.toFixed(3)}`,
          line: 8,
          log: `Epoch ${String(s.step).padStart(2, '0')} | slope=${slope.toFixed(2)} | BCE=${bce.toFixed(3)}`
        };
      },
      reset: (all) => {
        slope = 0.14;
        paintWave(all.threshold ?? 0.5);
      }
    };
  },

  // 5. K-Nearest Neighbors
  knn(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const queryG = regPart(parts, root, 'query-crystal', 'Query Crystal q', 'Test sample classified by majority vote of K neighbors.');
    const beamsG = regPart(parts, root, 'neighbor-beams', 'K-Nearest Beams', 'Shortest distance vectors connecting q to top-K neighbors.');

    const pts = generateBinaryDataset(1.0);
    pts.forEach((p) => {
      createSphere(beamsG, 1.35, p.y === 1 ? ML_COLORS.accent : ML_COLORS.blue, p.x1, 2.5, p.x2);
    });

    const crystal = createOctahedron(queryG, 2.8, ML_COLORS.green, 0, 5, 2);
    const beamsHolder = new THREE.Group();
    beamsG.add(beamsHolder);
    queryG.userData.anchor.position.set(0, 9, 2);
    beamsG.userData.anchor.position.set(14, 7, -8);

    const evaluate = (qx, k, metric) => {
      const qz = 2;
      crystal.position.set(qx, 5, qz);
      queryG.userData.anchor.position.set(qx, 9, qz);
      const res = knnClassify(pts, qx, qz, k, metric);
      crystal.material.color.set(res.pred === 1 ? ML_COLORS.accent : ML_COLORS.blue);

      while (beamsHolder.children.length) beamsHolder.remove(beamsHolder.children[0]);
      res.neighbors.forEach(({ p }) => {
        const arrow = createArrow3D(new THREE.Vector3(qx, 5, qz), new THREE.Vector3(p.x1, 2.8, p.x2), ML_COLORS.green, 0.25);
        beamsHolder.add(arrow);
      });
      return res;
    };

    evaluate(values.query_x ?? 0, values.k ?? 3, values.metric || 'euclidean');

    return {
      root,
      parts,
      onParam: (_k, _val, all) => evaluate(all.query_x ?? 0, all.k ?? 3, all.metric || 'euclidean'),
      step: (s) => {
        const qx = Math.sin((s.step / 28) * Math.PI * 2) * 20;
        const res = evaluate(qx, s.values.k ?? 3, s.values.metric || 'euclidean');
        const meanD = res.neighbors.reduce((acc, n) => acc + n.d, 0) / res.neighbors.length;
        return {
          metric: meanD,
          telemetry: `Pred=${res.pred} (${res.votes1}/${s.values.k})`,
          line: 8,
          log: `q_x=${qx.toFixed(1)} | votes=[0:${res.votes0}, 1:${res.votes1}] -> Class ${res.pred}`
        };
      },
      reset: (all) => evaluate(all.query_x ?? 0, all.k ?? 3, all.metric || 'euclidean')
    };
  },

  // 6. Decision Trees
  'decision-tree'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const treeG = regPart(parts, root, 'tree-hierarchy', 'Decision Tree Nodes', 'Hierarchical Gini/Entropy split rules.');
    const floorG = regPart(parts, root, 'split-floor', 'Partitioned Floor', 'Axis-aligned leaf decision cells.');

    treeG.userData.anchor.position.set(0, 22, 0);
    floorG.userData.anchor.position.set(18, 3, 14);

    const drawTree = (depth, criterion) => {
      while (treeG.children.length > 1) treeG.remove(treeG.children[1]);
      while (floorG.children.length > 1) floorG.remove(floorG.children[1]);

      const cols = Math.pow(2, Math.min(3, depth));
      const tileW = 54 / cols;
      for (let i = 0; i < cols; i++) {
        const x = -27 + tileW / 2 + i * tileW;
        const clsColor = (i + (criterion === 'entropy' ? 1 : 0)) % 2 === 0 ? ML_COLORS.blue : ML_COLORS.accent;
        createBox(floorG, tileW - 1.2, 1.4, 38, clsColor, x, 0.2, 0, { opacity: 0.85, transparent: true });
      }

      const nodesByLevel = [];
      for (let lvl = 0; lvl <= Math.min(3, depth); lvl++) {
        const n = Math.pow(2, lvl);
        const y = 24 - lvl * 5.5;
        const row = [];
        for (let j = 0; j < n; j++) {
          const x = ((j + 0.5) / n - 0.5) * 48;
          const isLeaf = lvl === Math.min(3, depth);
          const col = isLeaf ? (j % 2 === 0 ? ML_COLORS.blue : ML_COLORS.accent) : ML_COLORS.green;
          const node = createSphere(treeG, isLeaf ? 1.8 : 2.1, col, x, y, 0);
          row.push({ x, y, node });
          if (lvl > 0) {
            const parent = nodesByLevel[lvl - 1][Math.floor(j / 2)];
            treeG.add(createArrow3D(new THREE.Vector3(parent.x, parent.y, 0), new THREE.Vector3(x, y, 0), '#475569', 0.25));
          }
        }
        nodesByLevel.push(row);
      }
      return nodesByLevel;
    };

    let levels = drawTree(values.max_depth ?? 2, values.criterion || 'gini');

    return {
      root,
      parts,
      onParam: (_k, _val, all) => {
        levels = drawTree(all.max_depth ?? 2, all.criterion || 'gini');
      },
      step: (s) => {
        const d = Math.min(3, s.values.max_depth ?? 2);
        const impurity = Math.max(0.04, 0.5 - d * 0.11 - (s.step / 28) * 0.08);
        const lvl = s.step % levels.length;
        const node = levels[lvl][s.step % levels[lvl].length];
        node.node.scale.setScalar(1.35);
        setTimeout(() => node.node.scale.setScalar(1), 130);
        return {
          metric: impurity,
          telemetry: `Gini=${impurity.toFixed(2)}`,
          line: 4 + (s.step % 4),
          log: `Depth=${d} | Criterion=${s.values.criterion} | Node Impurity=${impurity.toFixed(3)}`
        };
      },
      reset: (all) => {
        levels = drawTree(all.max_depth ?? 2, all.criterion || 'gini');
      }
    };
  },

  // 7. Random Forests
  'random-forest'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const treesG = regPart(parts, root, 'forest-trees', 'Bootstrapped Trees', 'Ensemble of trees trained on random subsets.');
    const crystalG = regPart(parts, root, 'ensemble-crystal', 'Consensus Aggregator', 'Combines votes from every tree.');

    const agg = createOctahedron(crystalG, 3.6, ML_COLORS.accent, 0, 9, 10, {
      emissive: ML_COLORS.accent,
      emissiveIntensity: 0.25
    });
    crystalG.userData.anchor.position.set(0, 14, 10);
    treesG.userData.anchor.position.set(-20, 12, -12);

    let pulses = [];
    const buildForest = (nTrees, depth) => {
      while (treesG.children.length > 1) treesG.remove(treesG.children[1]);
      pulses = [];
      const h = 4 + depth * 1.4;
      for (let i = 0; i < nTrees; i++) {
        const ang = ((i / Math.max(1, nTrees - 1)) - 0.5) * Math.PI * 0.85;
        const tx = Math.sin(ang) * 32;
        const tz = -Math.cos(ang) * 20;
        createCylinder(treesG, 0.9, 1.2, 4, '#8c6a43', tx, 0, tz);
        const col = i % 3 === 0 ? ML_COLORS.blue : ML_COLORS.green;
        createCylinder(treesG, 0.4, 4.2, h, col, tx, 4, tz);
        const beam = createBridgeArc(new THREE.Vector3(tx, 6 + h * 0.5, tz), new THREE.Vector3(0, 9, 10), 6, col, 0.28);
        treesG.add(beam.mesh);
        const orb = createSphere(treesG, 1.1, col, tx, 8, tz);
        pulses.push({ orb, curve: beam.curve, phase: i / nTrees });
      }
    };

    buildForest(values.n_estimators ?? 5, values.max_depth ?? 3);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => buildForest(all.n_estimators ?? 5, all.max_depth ?? 3),
      step: (s) => {
        const n = s.values.n_estimators ?? 5;
        const acc = Math.min(0.97, 0.76 + n * 0.024 + (s.step / 28) * 0.05);
        pulses.forEach((p, idx) => {
          const t = ((s.step * 0.14 + p.phase) % 1);
          p.orb.position.copy(p.curve.getPoint(t));
          if (idx === 0) agg.rotation.y += 0.3;
        });
        return {
          metric: acc,
          telemetry: `Acc=${(acc * 100).toFixed(1)}%`,
          line: 6,
          log: `Trees=${n} | Subsample=${s.values.subsample} | OOB Acc=${(acc * 100).toFixed(1)}%`
        };
      },
      reset: (all) => buildForest(all.n_estimators ?? 5, all.max_depth ?? 3)
    };
  },

  // 8. SVM & Kernel Trick
  svm(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const ptsG = regPart(parts, root, 'ring-points', 'Concentric Rings (φ)', 'Inner ring lifts along Y when RBF kernel is active.');
    const planeG = regPart(parts, root, 'svm-plane', 'Margin Hyperplane', 'Maximum-margin separator between lifted classes.');

    const pts = generateConcentricRings();
    const spheres = pts.map((p) =>
      createSphere(ptsG, 1.45, p.y === 1 ? ML_COLORS.purple : ML_COLORS.blue, p.x, 3, p.z)
    );
    const hyperplane = createBox(planeG, 56, 0.8, 56, ML_COLORS.green, 0, 9.5, 0, {
      transparent: true,
      opacity: 0.55
    });

    ptsG.userData.anchor.position.set(-14, 12, -10);
    planeG.userData.anchor.position.set(18, 11, 14);

    const applyKernel = (kernel, gamma) => {
      const isRbf = kernel === 'rbf';
      pts.forEach((p, idx) => {
        const y = isRbf ? 2 + rbfLift(p.x, p.z, gamma) : 2.5;
        spheres[idx].position.y = y;
      });
      hyperplane.position.y = isRbf ? 9.5 : 2.5;
      hyperplane.rotation.z = isRbf ? 0 : 0.18;
    };

    applyKernel(values.kernel || 'rbf', values.gamma ?? 0.004);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => applyKernel(all.kernel || 'rbf', all.gamma ?? 0.004),
      step: (s) => {
        const isRbf = (s.values.kernel || 'rbf') === 'rbf';
        const margin = isRbf ? Math.min(3.8, 1.2 + (s.step / 28) * 2.4) : 0.15;
        hyperplane.position.y = isRbf ? 9.2 + Math.sin(s.step * 0.4) * 0.4 : 2.5;
        return {
          metric: margin,
          telemetry: `Margin=${margin.toFixed(2)}`,
          line: 5,
          log: `Kernel=${s.values.kernel} | Margin=${margin.toFixed(2)} | Acc=${isRbf ? '100%' : '50%'}`
        };
      },
      reset: (all) => applyKernel(all.kernel || 'rbf', all.gamma ?? 0.004)
    };
  },

  // 9. K-Means Clustering
  kmeans(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const centG = regPart(parts, root, 'centroids', 'Cluster Centroids μₖ', 'Jump iteratively to the mean of assigned points.');
    const ptsG = regPart(parts, root, 'cluster-points', 'Unlabeled Samples', 'Recolor dynamically to match nearest centroid.');

    const palette = [ML_COLORS.blue, ML_COLORS.accent, ML_COLORS.green, ML_COLORS.purple, ML_COLORS.yellow];
    let pts = generateKMeansPoints(values.spread ?? 6);
    let centroids = initCentroids(values.k ?? 3, values.seed ?? 1);
    let ptMeshes = [];
    let centMeshes = [];

    centG.userData.anchor.position.set(-14, 10, -10);
    ptsG.userData.anchor.position.set(16, 6, 12);

    const rebuild = (v) => {
      pts = generateKMeansPoints(v.spread ?? 6);
      centroids = initCentroids(v.k ?? 3, v.seed ?? 1);
      ptMeshes.forEach((m) => ptsG.remove(m));
      centMeshes.forEach((m) => centG.remove(m));
      ptMeshes = pts.map((p) => createSphere(ptsG, 1.35, '#8a8d93', p.x, 2, p.z));
      centMeshes = centroids.map((c, idx) =>
        createOctahedron(centG, 2.7, palette[idx % palette.length], c.x, 6.5, c.z)
      );
    };

    rebuild(values);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => rebuild(all),
      step: (s) => {
        if (s.step === 1) rebuild(s.values);
        const inertia = kmeansStep(pts, centroids);
        pts.forEach((p, idx) => ptMeshes[idx].material.color.set(palette[p.cluster % palette.length]));
        centroids.forEach((c, idx) => centMeshes[idx].position.set(c.x, 6.5, c.z));
        return {
          metric: inertia,
          telemetry: `Inertia=${inertia.toFixed(1)}`,
          line: 8,
          log: `Iter ${String(s.step).padStart(2, '0')} | K=${centroids.length} | Inertia=${inertia.toFixed(2)}`
        };
      },
      reset: (all) => rebuild(all)
    };
  },

  // 10. PCA Projection
  pca(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const axesG = regPart(parts, root, 'pca-axes', 'Principal Axes (PC1, PC2)', 'Orthogonal eigenvectors capturing maximum variance.');
    const cloudG = regPart(parts, root, 'pca-cloud', '3D Data Ellipsoid', 'Collapses onto principal subspace during Run.');

    axesG.userData.anchor.position.set(-16, 14, -8);
    cloudG.userData.anchor.position.set(18, 12, 10);

    let basis = computePcaBasis(values.tilt ?? 30, values.spread ?? 5);
    let spheres = [];
    const arrowHolder = new THREE.Group();
    axesG.add(arrowHolder);
    const subPlane = createBox(axesG, 52, 0.5, 36, ML_COLORS.green, 0, 10, 0, { transparent: true, opacity: 0.25 });

    const rebuild = (v) => {
      basis = computePcaBasis(v.tilt ?? 30, v.spread ?? 5);
      spheres.forEach((s) => cloudG.remove(s));
      spheres = basis.pts.map((p) => createSphere(cloudG, 1.35, ML_COLORS.blue, p.x, p.y, p.z));
      while (arrowHolder.children.length) arrowHolder.remove(arrowHolder.children[0]);
      const origin = new THREE.Vector3(0, 10, 0);
      const p1End = origin.clone().addScaledVector(new THREE.Vector3(...basis.pc1), 24);
      const p2End = origin.clone().addScaledVector(new THREE.Vector3(...basis.pc2), 15);
      arrowHolder.add(createArrow3D(origin, p1End, ML_COLORS.accent, 0.55));
      arrowHolder.add(createArrow3D(origin, p2End, ML_COLORS.green, 0.45));
      subPlane.rotation.y = -((v.tilt ?? 30) * Math.PI) / 180;
    };

    rebuild(values);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => rebuild(all),
      step: (s) => {
        const t = Math.min(1, s.step / 18);
        const keep1 = (s.values.n_components ?? 2) === 1;
        const pc1v = new THREE.Vector3(...basis.pc1);
        const pc2v = new THREE.Vector3(...basis.pc2);
        const origin = new THREE.Vector3(0, 10, 0);

        basis.pts.forEach((p, idx) => {
          const orig = new THREE.Vector3(p.x, p.y, p.z);
          const rel = orig.clone().sub(origin);
          const c1 = rel.dot(pc1v);
          const c2 = keep1 ? 0 : rel.dot(pc2v);
          const proj = origin.clone().addScaledVector(pc1v, c1).addScaledVector(pc2v, c2);
          spheres[idx].position.lerpVectors(orig, proj, t);
        });
        const evr = keep1 ? basis.varianceRatio1 : Math.min(0.99, basis.varianceRatio1 + 0.14);
        return {
          metric: evr * 100,
          telemetry: `EVR=${(evr * 100).toFixed(1)}%`,
          line: 4,
          log: `Project t=${t.toFixed(2)} | Components=${s.values.n_components} | Variance Retained=${(evr * 100).toFixed(1)}%`
        };
      },
      reset: (all) => rebuild(all)
    };
  },

  // 11. Overfitting & Ridge Regularization
  regularization(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const curveG = regPart(parts, root, 'poly-curve', 'Polynomial Fit Φ(x)', 'Higher degree overfits noise unless damped by α.');
    const towersG = regPart(parts, root, 'loss-towers', 'Train vs Val Loss', 'Green = Train MSE · Red = Validation MSE.');

    curveG.userData.anchor.position.set(-14, 14, 0);
    towersG.userData.anchor.position.set(28, 12, -16);

    const trainTower = createBox(towersG, 6, 4, 6, ML_COLORS.green, 24, 0, -18);
    const valTower = createBox(towersG, 6, 4, 6, ML_COLORS.red, 33, 0, -18);
    const curveHolder = new THREE.Group();
    curveG.add(curveHolder);

    const paint = (deg, alpha, noise) => {
      while (curveHolder.children.length) curveHolder.remove(curveHolder.children[0]);
      const res = fitRidgePolynomial(deg, alpha, noise);
      res.train.forEach((p) => {
        createSphere(curveHolder, 1.15, ML_COLORS.blue, p.x * 24 - 6, 10 + p.y * 6, -4);
      });
      res.val.forEach((p) => {
        createSphere(curveHolder, 1.1, ML_COLORS.yellow, p.x * 24 - 6, 10 + p.y * 6, 6);
      });

      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const x = -1 + (i / 36) * 2;
        pts.push(new THREE.Vector3(x * 24 - 6, 10 + res.predict(x) * 6, 1));
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.55, 8, false),
        makeMaterial(ML_COLORS.accent, { roughness: 0.35 })
      );
      curveHolder.add(tube);

      const th = Math.max(1.5, Math.min(20, res.trainMse * 36));
      const vh = Math.max(1.5, Math.min(22, res.valMse * 36));
      trainTower.scale.y = th / 4;
      trainTower.position.y = th / 2;
      valTower.scale.y = vh / 4;
      valTower.position.y = vh / 2;
      return res;
    };

    paint(values.degree ?? 7, values.alpha ?? 0, values.noise ?? 2.5);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => paint(all.degree ?? 7, all.alpha ?? 0, all.noise ?? 2.5),
      step: (s) => {
        const alpha = +((s.step / 28) * 1.8).toFixed(2);
        const res = paint(s.values.degree ?? 7, alpha, s.values.noise ?? 2.5);
        return {
          metric: res.valMse,
          telemetry: `Val=${res.valMse.toFixed(3)}`,
          line: 6,
          log: `alpha=${alpha.toFixed(2)} | TrainMSE=${res.trainMse.toFixed(3)} | ValMSE=${res.valMse.toFixed(3)}`
        };
      },
      reset: (all) => paint(all.degree ?? 7, all.alpha ?? 0, all.noise ?? 2.5)
    };
  },

  // 12. Confusion Matrix & ROC
  evaluation(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const cmG = regPart(parts, root, 'cm-blocks', '2×2 Confusion Matrix', 'TP, FP, FN, TN counts across threshold τ.');
    const panelG = regPart(parts, root, 'metrics-panel', 'Precision / Recall / F1', 'Live classification tradeoff monitor.');

    const tpB = createBox(cmG, 14, 4, 14, ML_COLORS.green, -10, 0, -10);
    const fpB = createBox(cmG, 14, 4, 14, ML_COLORS.red, 8, 0, -10);
    const fnB = createBox(cmG, 14, 4, 14, ML_COLORS.yellow, -10, 0, 8);
    const tnB = createBox(cmG, 14, 4, 14, ML_COLORS.blue, 8, 0, 8);

    const panel = createDisplayPanel(28, 16, ['F1: --', 'P: --  R: --'], '#132238', '#b9e8f3');
    panel.position.set(34, 0, 18);
    panelG.add(panel);

    cmG.userData.anchor.position.set(-10, 12, -10);
    panelG.userData.anchor.position.set(34, 6, 18);

    const paint = (tau, imb, ov) => {
      const m = computeConfusionMetrics(tau, imb, ov);
      const setH = (box, count) => {
        const h = Math.max(1.2, (count / 60) * 18);
        box.scale.y = h / 4;
        box.position.y = h / 2;
      };
      setH(tpB, m.tp);
      setH(fpB, m.fp);
      setH(fnB, m.fn);
      setH(tnB, m.tn);
      panel.userData.updateDisplay([
        `F1 = ${m.f1.toFixed(2)}`,
        `P=${m.precision.toFixed(2)}  R=${m.recall.toFixed(2)}`,
        `TP:${m.tp} FP:${m.fp} FN:${m.fn}`
      ]);
      return m;
    };

    paint(values.threshold ?? 0.5, values.imbalance ?? 0.5, values.overlap ?? 0.3);

    return {
      root,
      parts,
      onParam: (_k, _val, all) => paint(all.threshold ?? 0.5, all.imbalance ?? 0.5, all.overlap ?? 0.3),
      step: (s) => {
        const tau = +(0.1 + (s.step / 28) * 0.8).toFixed(2);
        const m = paint(tau, s.values.imbalance ?? 0.5, s.values.overlap ?? 0.3);
        return {
          metric: m.f1,
          telemetry: `F1=${m.f1.toFixed(2)}`,
          line: 5,
          log: `τ=${tau.toFixed(2)} | P=${m.precision.toFixed(2)} | R=${m.recall.toFixed(2)} | F1=${m.f1.toFixed(3)}`
        };
      },
      reset: (all) => paint(all.threshold ?? 0.5, all.imbalance ?? 0.5, all.overlap ?? 0.3)
    };
  },

  // 13. Neural Networks & Backprop
  'neural-network'(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const netG = regPart(parts, root, 'mlp-network', '3-Layer MLP (2 → H → 1)', 'Forward activations & backward gradients.');
    const floorG = regPart(parts, root, 'xor-floor', 'XOR Decision Floor', 'Warps non-linearly as weights learn XOR.');

    const floor = createHeightfieldSurface(56, 44, 22);
    floorG.add(floor.mesh);
    floorG.userData.anchor.position.set(16, 6, 12);
    netG.userData.anchor.position.set(0, 22, 0);

    // 4 XOR corner spheres
    [
      [-18, -14, 0],
      [-18, 14, 1],
      [18, -14, 1],
      [18, 14, 0]
    ].forEach(([x, z, cls]) => {
      createSphere(floorG, 1.8, cls ? ML_COLORS.accent : ML_COLORS.blue, x, cls ? 8 : 2, z);
    });

    let mlp = createXorMlp(values.hidden_units ?? 4, values.activation || 'tanh');
    let pulseOrbs = [];

    const buildNet = (hCount) => {
      while (netG.children.length > 1) netG.remove(netG.children[1]);
      pulseOrbs = [];
      const inNodes = [
        new THREE.Vector3(-22, 18, -8),
        new THREE.Vector3(-22, 18, 8)
      ];
      inNodes.forEach((p) => createSphere(netG, 2.0, ML_COLORS.blue, p.x, p.y, p.z));

      const hidNodes = [];
      for (let i = 0; i < hCount; i++) {
        const z = (i - (hCount - 1) / 2) * 8;
        const p = new THREE.Vector3(0, 20, z);
        hidNodes.push(p);
        createSphere(netG, 2.1, ML_COLORS.purple, p.x, p.y, p.z);
        inNodes.forEach((inp) => {
          const b = createBridgeArc(inp, p, 2.5, '#64748b', 0.18);
          netG.add(b.mesh);
        });
      }

      const outPos = new THREE.Vector3(22, 18, 0);
      createSphere(netG, 2.4, ML_COLORS.green, outPos.x, outPos.y, outPos.z);
      hidNodes.forEach((hp, idx) => {
        const b = createBridgeArc(hp, outPos, 2.5, ML_COLORS.accent, 0.22);
        netG.add(b.mesh);
        const orb = createSphere(netG, 0.9, ML_COLORS.yellow, hp.x, hp.y, hp.z);
        pulseOrbs.push({ orb, curve: b.curve, phase: idx / hCount });
      });
    };

    const paintFloor = () => {
      floor.updateSurface((x, z) => 1 + 9 * mlp.predict(x / 18, z / 14), { minH: 1, maxH: 10, colorMode: 'prob' });
    };

    buildNet(values.hidden_units ?? 4);
    paintFloor();

    return {
      root,
      parts,
      onParam: (k, _val, all) => {
        if (k === 'hidden_units' || k === 'activation') {
          mlp = createXorMlp(all.hidden_units ?? 4, all.activation || 'tanh');
          buildNet(all.hidden_units ?? 4);
        }
        paintFloor();
      },
      step: (s) => {
        if (s.step === 1) {
          mlp = createXorMlp(s.values.hidden_units ?? 4, s.values.activation || 'tanh');
        }
        let loss = 0;
        for (let i = 0; i < 6; i++) {
          loss = mlp.trainStep(s.values.learning_rate ?? 0.35);
        }
        paintFloor();
        const forward = s.step % 2 === 1;
        pulseOrbs.forEach((p) => {
          const t = forward ? 0.85 : 0.15;
          p.orb.position.copy(p.curve.getPoint(t));
          p.orb.material.color.set(forward ? ML_COLORS.green : ML_COLORS.accent);
        });
        return {
          metric: loss,
          telemetry: `Loss=${loss.toFixed(3)}`,
          line: 4 + (s.step % 5),
          log: `Epoch ${String(s.step * 6).padStart(3, '0')} | ${forward ? 'FWD' : 'BWD'} | BCE=${loss.toFixed(3)}`
        };
      },
      reset: (all) => {
        mlp = createXorMlp(all.hidden_units ?? 4, all.activation || 'tanh');
        buildNet(all.hidden_units ?? 4);
        paintFloor();
      }
    };
  },

  // 14. Convolutional Neural Networks
  cnn(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const kernG = regPart(parts, root, 'conv-kernel', '3×3 Sliding Kernel', 'Scans 6×6 input voxels step by step.');
    const featG = regPart(parts, root, 'feature-map', 'Output Feature Map', 'Spatial activations after Conv2D + ReLU.');

    const leftOrigin = { x: -34, z: -15 };
    const rightOrigin = { x: 14, z: -12 };

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const val = SAMPLE_IMAGE_6X6[r][c];
        const col = val > 0.5 ? ML_COLORS.blue : '#cbd5e1';
        createBox(kernG, 4.8, 1.5 + val * 4, 4.8, col, leftOrigin.x + c * 5.6, 0, leftOrigin.z + r * 5.6);
      }
    }

    const kernelFrame = createBox(kernG, 16.8, 7.2, 16.8, ML_COLORS.accent, leftOrigin.x + 5.6, 0.2, leftOrigin.z + 5.6, {
      transparent: true,
      opacity: 0.28
    });
    kernG.userData.anchor.position.set(-20, 11, 0);
    featG.userData.anchor.position.set(24, 11, 0);

    let outPillars = [];
    const buildFeatureGrid = (filterName, stride, reluClip) => {
      while (featG.children.length > 1) featG.remove(featG.children[1]);
      outPillars = [];
      const kernel = CONV_KERNELS[filterName] || CONV_KERNELS.edge;
      const outMap = computeConv2D(SAMPLE_IMAGE_6X6, kernel, Number(stride), reluClip);
      for (let r = 0; r < outMap.length; r++) {
        for (let c = 0; c < outMap[0].length; c++) {
          const val = outMap[r][c];
          const h = Math.max(1, Math.min(14, 1.5 + Math.abs(val) * 1.4));
          const col = val > 1.2 ? ML_COLORS.green : '#94a3b8';
          const box = createBox(featG, 5.2, h, 5.2, col, rightOrigin.x + c * 6.4, 0, rightOrigin.z + r * 6.4);
          outPillars.push({ box, val, r, c });
        }
      }
      return outMap;
    };

    buildFeatureGrid(values.filter || 'edge', values.stride ?? 1, values.relu_clip !== false);

    return {
      root,
      parts,
      onParam: (_k, _val, all) =>
        buildFeatureGrid(all.filter || 'edge', all.stride ?? 1, all.relu_clip !== false),
      step: (s) => {
        const idx = (s.step - 1) % Math.max(1, outPillars.length);
        const item = outPillars[idx];
        const stride = Number(s.values.stride ?? 1);
        kernelFrame.position.set(
          leftOrigin.x + (item.c * stride + 1) * 5.6,
          3.8,
          leftOrigin.z + (item.r * stride + 1) * 5.6
        );
        outPillars.forEach((p, i) => p.box.material.color.set(i === idx ? ML_COLORS.accent : p.val > 1.2 ? ML_COLORS.green : '#94a3b8'));
        return {
          metric: item.val,
          telemetry: `Act=${item.val.toFixed(2)}`,
          line: 6,
          log: `Patch[${item.r},${item.c}] | filter=${s.values.filter} | response=${item.val.toFixed(2)}`
        };
      },
      reset: (all) => buildFeatureGrid(all.filter || 'edge', all.stride ?? 1, all.relu_clip !== false)
    };
  },

  // 15. Embeddings & Vector Arithmetic
  embeddings(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const starsG = regPart(parts, root, 'embed-stars', 'Semantic Concept Stars', 'Related words cluster geometrically.');
    const arrowsG = regPart(parts, root, 'analogy-arrows', 'Vector Arithmetic', 'Parallel offset vectors bridge semantic analogies.');

    const sets = {
      royalty: [
        { label: 'Man', pos: [-18, 5, 10], col: ML_COLORS.blue },
        { label: 'Woman', pos: [12, 5, 10], col: ML_COLORS.purple },
        { label: 'King', pos: [-16, 15, -12], col: ML_COLORS.blue },
        { label: 'Queen', pos: [14, 15, -12], col: ML_COLORS.accent }
      ],
      geography: [
        { label: 'France', pos: [-20, 6, 12], col: ML_COLORS.blue },
        { label: 'Paris', pos: [-18, 16, -12], col: ML_COLORS.green },
        { label: 'Japan', pos: [14, 6, 12], col: ML_COLORS.purple },
        { label: 'Tokyo', pos: [16, 16, -12], col: ML_COLORS.accent }
      ],
      code: [
        { label: 'Array', pos: [-18, 6, 10], col: ML_COLORS.blue },
        { label: 'Tensor', pos: [-14, 16, -10], col: ML_COLORS.green },
        { label: 'Tree', pos: [14, 6, 10], col: ML_COLORS.purple },
        { label: 'Graph', pos: [18, 16, -10], col: ML_COLORS.accent }
      ]
    };

    starsG.userData.anchor.position.set(-18, 12, 0);
    arrowsG.userData.anchor.position.set(14, 16, -10);

    const drawAnalogy = (mode) => {
      while (starsG.children.length > 1) starsG.remove(starsG.children[1]);
      while (arrowsG.children.length > 1) arrowsG.remove(arrowsG.children[1]);

      const pts = sets[mode] || sets.royalty;
      pts.forEach((pt) => {
        createOctahedron(starsG, 2.2, pt.col, pt.pos[0], pt.pos[1], pt.pos[2]);
        const plate = createDisplayPanel(12, 6, [pt.label], '#1b2c44', '#ffffff');
        plate.position.set(pt.pos[0], 0.2, pt.pos[2] + 5);
        starsG.add(plate);
      });

      const v0 = new THREE.Vector3(...pts[0].pos);
      const v1 = new THREE.Vector3(...pts[1].pos);
      const v2 = new THREE.Vector3(...pts[2].pos);
      const v3 = new THREE.Vector3(...pts[3].pos);
      arrowsG.add(createArrow3D(v0, v1, ML_COLORS.green, 0.45));
      arrowsG.add(createArrow3D(v2, v3, ML_COLORS.accent, 0.45));
      arrowsG.add(createArrow3D(v0, v2, ML_COLORS.blue, 0.35));
    };

    drawAnalogy(values.analogy || 'royalty');

    return {
      root,
      parts,
      onParam: (_k, _val, all) => drawAnalogy(all.analogy || 'royalty'),
      step: (s) => {
        const sim = Math.min(0.96, 0.72 + (s.step / 28) * 0.22);
        return {
          metric: sim,
          telemetry: `cos=${sim.toFixed(3)}`,
          line: 5,
          log: `Analogy(${s.values.analogy}) | top-${s.values.top_k} cosine=${sim.toFixed(3)}`
        };
      },
      reset: (all) => drawAnalogy(all.analogy || 'royalty')
    };
  },

  // 16. Self-Attention & Transformers
  attention(values) {
    const root = new THREE.Group();
    const parts = new Map();
    const rowG = regPart(parts, root, 'token-row', 'Token Monoliths (Q, K, V)', 'Sequence tokens carrying Query, Key, and Value projections.');
    const arcsG = regPart(parts, root, 'attention-arcs', 'Attention Bridges αᵢⱼ', 'Thickness & brightness match exact softmax weights.');

    rowG.userData.anchor.position.set(-22, 10, 6);
    arcsG.userData.anchor.position.set(12, 16, 0);

    const tokenCount = 6;
    const positions = Array.from({ length: tokenCount }, (_, i) => new THREE.Vector3(-32 + i * 12.8, 0, 4));
    const labels = ['The', 'model', 'learns', 'deep', 'patterns', 'well'];
    const monoliths = positions.map((pos, i) => {
      const m = createBox(rowG, 6.2, 8, 6.2, ML_COLORS.blue, pos.x, 0, pos.z);
      createBox(rowG, 2.2, 2.2, 2.2, ML_COLORS.accent, pos.x, 8.2, pos.z);
      const plate = createDisplayPanel(10, 5.5, [labels[i]], '#132238', '#fffbf6');
      plate.position.set(pos.x, 0.2, pos.z + 8);
      rowG.add(plate);
      return m;
    });

    const paintAttention = (focusIdx, temp, heads) => {
      while (arcsG.children.length > 1) arcsG.remove(arcsG.children[1]);
      const { weights } = computeAttentionWeights(focusIdx, temp, heads);
      const from = positions[focusIdx].clone().setY(9.5);
      monoliths.forEach((m, i) => {
        m.material.color.set(i === focusIdx ? ML_COLORS.accent : ML_COLORS.blue);
      });
      weights.forEach((w, idx) => {
        const to = positions[idx].clone().setY(9.5);
        const radius = 0.14 + w * 1.1;
        const height = 5 + Math.abs(idx - focusIdx) * 3.2;
        const col = w > 0.2 ? ML_COLORS.accent : ML_COLORS.green;
        const arc = createBridgeArc(from, to, height, col, radius);
        arcsG.add(arc.mesh);
      });
      return weights;
    };

    paintAttention(values.focus_token ?? 2, values.temperature ?? 0.8, values.heads ?? 2);

    return {
      root,
      parts,
      onParam: (_k, _val, all) =>
        paintAttention(all.focus_token ?? 2, all.temperature ?? 0.8, all.heads ?? 2),
      step: (s) => {
        const focusIdx = (s.step - 1) % tokenCount;
        const weights = paintAttention(focusIdx, s.values.temperature ?? 0.8, s.values.heads ?? 2);
        const maxW = Math.max(...weights);
        const bestIdx = weights.indexOf(maxW);
        return {
          metric: maxW,
          telemetry: `${labels[focusIdx]}→${labels[bestIdx]}`,
          line: 8,
          log: `Query "${labels[focusIdx]}" attends strongest to "${labels[bestIdx]}" (${(maxW * 100).toFixed(1)}%)`
        };
      },
      reset: (all) =>
        paintAttention(all.focus_token ?? 2, all.temperature ?? 0.8, all.heads ?? 2)
    };
  }
};
