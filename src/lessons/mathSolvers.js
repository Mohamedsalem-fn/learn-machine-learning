/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function sigmoid(z) {
  const c = Math.max(-20, Math.min(20, z));
  return 1 / (1 + Math.exp(-c));
}

export function lossLandscapeValue(x, z, kind = 'bowl') {
  const nx = x / 18;
  const nz = z / 18;
  if (kind === 'saddle') {
    return 10 + 4.2 * (nx * nx - nz * nz * 0.75) + 0.6 * nx * nx * nx * nx;
  }
  if (kind === 'ripples') {
    return 8 + 3.2 * (nx * nx + nz * nz) + 2.6 * Math.sin(nx * 3.1) * Math.cos(nz * 3.1);
  }
  return 2.5 + 4.5 * (nx * nx + 0.7 * nz * nz);
}

export function lossLandscapeGradient(x, z, kind = 'bowl') {
  const eps = 0.25;
  const gx = (lossLandscapeValue(x + eps, z, kind) - lossLandscapeValue(x - eps, z, kind)) / (2 * eps);
  const gz = (lossLandscapeValue(x, z + eps, kind) - lossLandscapeValue(x, z - eps, kind)) / (2 * eps);
  return { gx, gz };
}

export function generateLinearDataset(noise = 3.5) {
  const rand = seededRandom(42);
  const pts = [];
  for (let i = 0; i < 18; i++) {
    const x1 = -24 + (i / 17) * 48;
    const x2 = (rand() - 0.5) * 34;
    const n = (rand() - 0.5) * noise * 2.2;
    const y = 12 + 0.32 * x1 - 0.18 * x2 + n;
    pts.push({ x1, x2, y });
  }
  return pts;
}

export function computeMseLoss(pts, w1, w2, b) {
  let sum = 0;
  for (const p of pts) {
    const pred = w1 * p.x1 + w2 * p.x2 + b;
    sum += (pred - p.y) ** 2;
  }
  return sum / pts.length;
}

export function linearRegressionStep(pts, state, lr = 0.0012) {
  let dw1 = 0;
  let dw2 = 0;
  let db = 0;
  const n = pts.length;
  for (const p of pts) {
    const err = state.w1 * p.x1 + state.w2 * p.x2 + state.b - p.y;
    dw1 += (2 / n) * err * p.x1;
    dw2 += (2 / n) * err * p.x2;
    db += (2 / n) * err;
  }
  state.w1 -= lr * dw1;
  state.w2 -= lr * dw2;
  state.b -= lr * 80 * db;
  return computeMseLoss(pts, state.w1, state.w2, state.b);
}

export function generateBinaryDataset(separation = 1.2) {
  const rand = seededRandom(101);
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const cls = i < 12 ? 0 : 1;
    const sign = cls === 0 ? -1 : 1;
    const x1 = sign * (7 * separation + rand() * 11) + (rand() - 0.5) * 6;
    const x2 = (rand() - 0.5) * 34;
    pts.push({ x1, x2, y: cls });
  }
  return pts;
}

export function knnClassify(pts, qx, qz, k = 3, metric = 'euclidean') {
  const dists = pts.map((p, idx) => {
    const dx = Math.abs(p.x1 - qx);
    const dz = Math.abs(p.x2 - qz);
    const d = metric === 'manhattan' ? dx + dz : Math.hypot(dx, dz);
    return { idx, p, d };
  });
  dists.sort((a, b) => a.d - b.d);
  const neighbors = dists.slice(0, k);
  let votes1 = 0;
  for (const nb of neighbors) votes1 += nb.p.y;
  const pred = votes1 > k / 2 ? 1 : 0;
  return { pred, votes1, votes0: k - votes1, neighbors };
}

export function generateConcentricRings() {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const inner = i < 12;
    const angle = ((i % 12) / 12) * Math.PI * 2;
    const r = inner ? 9 + (i % 3) * 1.4 : 23 + (i % 3) * 1.6;
    pts.push({
      x: Math.cos(angle) * r,
      z: Math.sin(angle) * r,
      y: inner ? 1 : 0,
      r
    });
  }
  return pts;
}

export function rbfLift(x, z, gamma = 0.004) {
  const r2 = x * x + z * z;
  return 18 * Math.exp(-gamma * r2);
}

export function generateKMeansPoints(spread = 7) {
  const rand = seededRandom(77);
  const centers = [
    [-16, -14],
    [16, -12],
    [0, 18]
  ];
  const pts = [];
  for (let c = 0; c < centers.length; c++) {
    for (let i = 0; i < 8; i++) {
      pts.push({
        x: centers[c][0] + (rand() - 0.5) * spread * 2.4,
        z: centers[c][1] + (rand() - 0.5) * spread * 2.4,
        cluster: 0
      });
    }
  }
  return pts;
}

export function initCentroids(k = 3, seed = 1) {
  const rand = seededRandom(seed * 31 + 7);
  const centroids = [];
  for (let i = 0; i < k; i++) {
    centroids.push({
      x: (rand() - 0.5) * 34,
      z: (rand() - 0.5) * 34
    });
  }
  return centroids;
}

export function kmeansStep(pts, centroids) {
  let inertia = 0;
  for (const p of pts) {
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      const d = (p.x - centroids[c].x) ** 2 + (p.z - centroids[c].z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    p.cluster = best;
    inertia += bestD;
  }

  for (let c = 0; c < centroids.length; c++) {
    let sx = 0;
    let sz = 0;
    let count = 0;
    for (const p of pts) {
      if (p.cluster === c) {
        sx += p.x;
        sz += p.z;
        count++;
      }
    }
    if (count > 0) {
      centroids[c].x = sx / count;
      centroids[c].z = sz / count;
    }
  }
  return inertia / pts.length;
}

export function computePcaBasis(tiltDeg = 32, spread = 6) {
  const rand = seededRandom(2026);
  const rad = (tiltDeg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const u = (rand() - 0.5) * 44;
    const v = (rand() - 0.5) * spread * 2.2;
    const w = (rand() - 0.5) * spread * 1.4;
    const x = u * Math.cos(rad) - v * Math.sin(rad);
    const y = 10 + u * Math.sin(rad) * 0.65 + w * 0.6;
    const z = u * Math.sin(rad) + v * Math.cos(rad);
    pts.push({ x, y, z });
  }
  const pc1 = [Math.cos(rad), Math.sin(rad) * 0.45, Math.sin(rad)];
  const len1 = Math.hypot(...pc1);
  pc1[0] /= len1;
  pc1[1] /= len1;
  pc1[2] /= len1;

  const pc2 = [-Math.sin(rad), 0.2, Math.cos(rad)];
  const len2 = Math.hypot(...pc2);
  pc2[0] /= len2;
  pc2[1] /= len2;
  pc2[2] /= len2;

  const varianceRatio1 = Math.min(0.96, 0.64 + (10 - spread) * 0.032);
  return { pts, pc1, pc2, varianceRatio1 };
}

function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[maxRow][i])) maxRow = r;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    const pivot = Math.abs(M[i][i]) < 1e-8 ? 1e-8 : M[i][i];
    for (let j = i; j <= n; j++) M[i][j] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = M[r][i];
      for (let j = i; j <= n; j++) M[r][j] -= factor * M[i][j];
    }
  }
  return M.map((row) => row[n]);
}

export function fitRidgePolynomial(degree = 5, alpha = 0.1, noise = 2.5) {
  const rand = seededRandom(55);
  const train = [];
  const val = [];
  for (let i = 0; i < 12; i++) {
    const x = -1 + (i / 11) * 2;
    const trueY = Math.sin(x * Math.PI * 0.9) * 0.7;
    train.push({ x, y: trueY + (rand() - 0.5) * noise * 0.24 });
  }
  for (let i = 0; i < 10; i++) {
    const x = -0.92 + (i / 9) * 1.84;
    const trueY = Math.sin(x * Math.PI * 0.9) * 0.7;
    val.push({ x, y: trueY + (rand() - 0.5) * noise * 0.24 });
  }

  const d = degree + 1;
  const phi = (x) => Array.from({ length: d }, (_, p) => Math.pow(x, p));
  const XtX = Array.from({ length: d }, () => Array(d).fill(0));
  const Xty = Array(d).fill(0);

  for (const pt of train) {
    const v = phi(pt.x);
    for (let i = 0; i < d; i++) {
      Xty[i] += v[i] * pt.y;
      for (let j = 0; j < d; j++) {
        XtX[i][j] += v[i] * v[j];
      }
    }
  }
  for (let i = 1; i < d; i++) XtX[i][i] += alpha * 0.5 + 1e-4;
  XtX[0][0] += 1e-4;

  const weights = solveLinearSystem(XtX, Xty);
  const predict = (x) => {
    const v = phi(x);
    let s = 0;
    for (let i = 0; i < d; i++) s += weights[i] * v[i];
    return Math.max(-2.2, Math.min(2.2, s));
  };

  const trainMse = train.reduce((s, p) => s + (predict(p.x) - p.y) ** 2, 0) / train.length;
  const valMse = val.reduce((s, p) => s + (predict(p.x) - p.y) ** 2, 0) / val.length;
  return { train, val, predict, trainMse, valMse };
}

export function computeConfusionMetrics(threshold = 0.5, imbalance = 0.5, overlap = 0.35) {
  const rand = seededRandom(909);
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  const total = 100;
  for (let i = 0; i < total; i++) {
    const isPos = rand() < imbalance;
    const score = isPos
      ? Math.max(0.02, Math.min(0.99, 0.72 - overlap * 0.35 + (rand() - 0.5) * (0.35 + overlap * 0.45)))
      : Math.max(0.01, Math.min(0.98, 0.28 + overlap * 0.35 + (rand() - 0.5) * (0.35 + overlap * 0.45)));
    const pred = score >= threshold;
    if (isPos && pred) tp++;
    else if (!isPos && pred) fp++;
    else if (isPos && !pred) fn++;
    else tn++;
  }
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { tp, fp, fn, tn, precision, recall, f1 };
}

export function createXorMlp(hiddenUnits = 4, activation = 'tanh') {
  const rand = seededRandom(1234 + hiddenUnits);
  const w1 = Array.from({ length: hiddenUnits }, () => [(rand() - 0.5) * 3.2, (rand() - 0.5) * 3.2]);
  const b1 = Array.from({ length: hiddenUnits }, () => (rand() - 0.5) * 1.2);
  const w2 = Array.from({ length: hiddenUnits }, () => (rand() - 0.5) * 2.8);
  let b2 = 0;

  const act = (z) => {
    if (activation === 'relu') return Math.max(0, z);
    if (activation === 'sigmoid') return sigmoid(z);
    return Math.tanh(z);
  };
  const dAct = (z, a) => {
    if (activation === 'relu') return z > 0 ? 1 : 0.05;
    if (activation === 'sigmoid') return a * (1 - a);
    return 1 - a * a;
  };

  const samples = [
    [-1, -1, 0],
    [-1, 1, 1],
    [1, -1, 1],
    [1, 1, 0]
  ];

  const predict = (x1, x2) => {
    let outZ = b2;
    for (let h = 0; h < hiddenUnits; h++) {
      const hz = w1[h][0] * x1 + w1[h][1] * x2 + b1[h];
      outZ += w2[h] * act(hz);
    }
    return sigmoid(outZ);
  };

  const trainStep = (lr = 0.25) => {
    let loss = 0;
    for (const [x1, x2, target] of samples) {
      const hz = [];
      const ha = [];
      let outZ = b2;
      for (let h = 0; h < hiddenUnits; h++) {
        const z = w1[h][0] * x1 + w1[h][1] * x2 + b1[h];
        const a = act(z);
        hz.push(z);
        ha.push(a);
        outZ += w2[h] * a;
      }
      const p = sigmoid(outZ);
      loss += -(target * Math.log(p + 1e-6) + (1 - target) * Math.log(1 - p + 1e-6));
      const dOut = p - target;
      for (let h = 0; h < hiddenUnits; h++) {
        const dH = dOut * w2[h] * dAct(hz[h], ha[h]);
        w2[h] -= lr * dOut * ha[h];
        w1[h][0] -= lr * dH * x1;
        w1[h][1] -= lr * dH * x2;
        b1[h] -= lr * dH;
      }
      b2 -= lr * dOut;
    }
    return loss / samples.length;
  };

  return { predict, trainStep, w1, w2 };
}

export const CONV_KERNELS = {
  edge: [
    [-1, -1, -1],
    [-1, 8, -1],
    [-1, -1, -1]
  ],
  sharpen: [
    [0, -1, 0],
    [-1, 5, -1],
    [0, -1, 0]
  ],
  emboss: [
    [-2, -1, 0],
    [-1, 1, 1],
    [0, 1, 2]
  ]
};

export const SAMPLE_IMAGE_6X6 = [
  [0.1, 0.1, 0.9, 0.9, 0.1, 0.1],
  [0.1, 0.9, 0.9, 0.9, 0.9, 0.1],
  [0.1, 0.9, 0.2, 0.2, 0.9, 0.1],
  [0.1, 0.9, 0.2, 0.2, 0.9, 0.1],
  [0.1, 0.9, 0.9, 0.9, 0.9, 0.1],
  [0.1, 0.1, 0.9, 0.9, 0.1, 0.1]
];

export function computeConv2D(img, kernel, stride = 1, reluClip = true) {
  const out = [];
  for (let r = 0; r <= img.length - 3; r += stride) {
    const row = [];
    for (let c = 0; c <= img[0].length - 3; c += stride) {
      let sum = 0;
      for (let kr = 0; kr < 3; kr++) {
        for (let kc = 0; kc < 3; kc++) {
          sum += img[r + kr][c + kc] * kernel[kr][kc];
        }
      }
      row.push(reluClip ? Math.max(0, sum) : sum);
    }
    out.push(row);
  }
  return out;
}

export function computeAttentionWeights(focusIdx = 2, temperature = 1.0, heads = 2) {
  const tokens = ['The', 'model', 'learns', 'deep', 'patterns', 'well'];
  const embeddings = [
    [0.9, 0.1, 0.2, 0.1],
    [0.2, 0.9, 0.4, 0.8],
    [0.3, 0.7, 0.9, 0.4],
    [0.1, 0.4, 0.8, 0.9],
    [0.2, 0.8, 0.7, 0.9],
    [0.6, 0.2, 0.8, 0.3]
  ];
  const q = embeddings[focusIdx] || embeddings[0];
  const scale = Math.sqrt(4) * Math.max(0.15, temperature);
  const logits = embeddings.map((k, idx) => {
    let dot = 0;
    for (let d = 0; d < 4; d++) dot += q[d] * k[d];
    if (heads > 1 && idx === 1) dot += 0.35;
    if (heads >= 4 && idx === 4) dot += 0.45;
    return dot / scale;
  });
  const maxLogit = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const sumExp = exps.reduce((a, b) => a + b, 0);
  const weights = exps.map((e) => e / sumExp);
  return { tokens, weights };
}
