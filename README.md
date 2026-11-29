# Learn Machine Learning — Interactive 3D & Mathematical ML Lab

An interactive, single-page 3D educational workbench for **Machine Learning**, built from first principles using **Three.js (WebGL2)**, **Anime.js v4**, **real-time numerical solvers**, an interactive **Python Parameter Lab**, a live draggable **Loss & Architecture Monitor SVG**, and full **English + Arabic RTL** localization with **Editorial Light** & **Flat Dark Studio** themes.

> This project was engineered following a deep teardown and architectural benchmark of seven modern interactive technical learning platforms (`protocol-explorer-alpha`, `backcountry-101`, `electronics-101`, `how-its-wired`, `learn-esp32`, `byte-sized-algorithms`, and `designed-to-scale`) plus the open-source `NuthanReddy/learn-esp32` reference implementation. Full Arabic research & architectural documentation is available under [`docs/`](docs/).

---

## System Architecture

```mermaid
flowchart TB
    User["Learner Interaction (Drag / Scroll / Click / Python Chips / Hotkeys)"] --> Main["App Orchestrator (src/main.js)"]
    Main --> Stage["MLStage 3D Engine (Three.js Orthographic + VSM Shadows + Raycaster)"]
    Main --> Solvers["Real Math Solvers (src/lessons/mathSolvers.js)"]
    Main --> CodeLab["Interactive Python Lab & Live Console (src/engine/codeRunner.js)"]
    Main --> Diagram["Draggable SVG Diagram & Epoch Plotter (src/engine/diagramCard.js)"]
    Main --> Overlays["3D->2D Projected Callouts & Inspector (src/engine/overlays.js)"]
    Main --> Anim["Motion Choreography (Anime.js v4 — src/engine/animations.js)"]
    Main --> Audio["Procedural WebAudio Feedback (src/engine/audio.js)"]
    Main --> I18N["Bilingual EN / AR RTL Dictionary (src/i18n/translations.js)"]
    Solvers --> Stage
    Solvers --> Diagram
    Stage --> Builders["16 Interactive 3D Scene Builders (src/lessons/sceneBuilders.js)"]
```

---

## Engineering Highlights & Reference Benchmark

Detailed teardowns and comparative design studies live in [`docs/`](docs/):

1. **[docs/01-تحليل-شامل-للمواقع-السبعة.md](docs/01-تحليل-شامل-للمواقع-السبعة.md)** — Complete breakdown of all 7 reference applications (`learn-esp32`, `electronics-101`, `how-its-wired`, `backcountry-101`, `protocol-explorer-alpha`, `byte-sized-algorithms`, `designed-to-scale`).
2. **[docs/02-التشريح-الهندسي-وطريقة-العمل.md](docs/02-التشريح-الهندسي-وطريقة-العمل.md)** — Engineering anatomy: fixed-artboard proportional scaling (`--art-scale`), responsive `html.compact` mobile grid switching, 3D-to-2D overlay projections, offscreen lesson thumbnail synthesis, and code-token parameter editing.
3. **[docs/03-نظام-التصميم-وتجربة-المستخدم.md](docs/03-نظام-التصميم-وتجربة-المستخدم.md)** — Typography, spacing, Editorial Warm Paper (`#FAF7F1`) + Ink Navy (`#1C2541`) + Flat Dark Studio (`#181818` / `#1F1F1F`), motion curves, and touch ergonomics.
4. **[docs/04-هندسة-منصة-تعلم-الآلة-المتفوقة.md](docs/04-هندسة-منصة-تعلم-الآلة-المتفوقة.md)** — Architectural blueprint explaining how **Learn Machine Learning** goes beyond static animation with real numerical solvers, bidirectional Python hyperparameter editing, and bilingual Arabic RTL telemetry.
5. **[docs/05-سجل-التنفيذ-والدليل-العملي.md](docs/05-سجل-التنفيذ-والدليل-العملي.md)** — Step-by-step build log, Playwright WebGL verification methodology, and extension guide.

---

## 16-Lesson Machine Learning Curriculum

Every lesson dynamically builds an interactive 3D diorama on the workbench, pairs it with editable Python code chips, real mathematical computations (`mathSolvers.js`), and a 4-tab technical panel (`Overview`, `Math & Tensors`, `How It Works`, `Hyperparams`):

| # | Track | Lesson ID | Interactive 3D Simulation & Mathematical Engine |
|:-:|:--|:--|:--|
| 1 | Foundations | `tensors` | 3D feature pillars, tilted affine weight plane $\hat{y} = Xw + b$, live readout |
| 2 | Foundations | `linear-regression` | Live Ordinary Least Squares / Gradient step minimizing residual sticks |
| 3 | Foundations | `gradient-descent` | 3D loss heightfield (Bowl / Saddle / Ripple) with momentum walker ball & trail |
| 4 | Supervised | `logistic-regression` | Sigmoid S-surface in 3D transitioning probabilities from $0 \to 1$ |
| 5 | Supervised | `knn` | 3D multi-class neighborhood pillars & dynamic $k$-radius sphere classification |
| 6 | Supervised | `decision-tree` | Recursive orthogonal region splits over 2D feature space extruded in 3D |
| 7 | Supervised | `random-forest` | Parallel ensemble tree voting towers & variance-averaging aggregation bar |
| 8 | Supervised | `svm` | Non-linear concentric rings lifted into 3D via RBF Kernel $\exp(-\gamma \|x-c\|^2)$ & margin hyperplane |
| 9 | Unsupervised | `kmeans` | Live Voronoi territory updates & centroid convergence trails |
| 10 | Unsupervised | `pca` | Rotatable eigenvector covariance cloud projecting 3D variance onto principal subspace |
| 11 | Evaluation | `regularization` | L2 Ridge polynomial solver (Gaussian elimination) comparing underfit vs overfit |
| 12 | Evaluation | `evaluation` | True/False Positive & Negative 3D confusion blocks + live Precision / Recall / F1 |
| 13 | Deep Learning | `neural-network` | 3-layer XOR MLP pulsing forward cyan & backprop orange with live bent decision surface |
| 14 | Deep Learning | `cnn` | Sliding $3\times 3$ convolution kernel highlighting active receptive field & output feature map |
| 15 | Modern AI | `embeddings` | Semantic vector tokens clustered in 3D space with cosine similarity arcs |
| 16 | Modern AI | `attention` | Token monoliths ($Q, K, V$) casting scaled softmax bridges $A_{ij} = \text{softmax}(QK^T/\sqrt{d_k})$ |

---

## Key Capabilities & Controls

- **True Isometric-Style 3D Stage (`src/engine/stage.js`)**: Orthographic Three.js camera, soft `VSMShadowMap`, custom `fwidth()` GLSL radial fading coordinate grid, smooth spring resets, and hover/click `Raycaster` selection.
- **Interactive Python Parameter Lab (`src/engine/codeRunner.js`)**: Syntax-highlighted Python snippets with inline clickable hyperparameter pills (`{{lr}}`, `{{k}}`, `{{kernel}}`, `{{temp}}`, etc.) opening a connected SVG-leader **Part Inspector** to tune values live while observing 3D scene and training-curve responses.
- **Draggable & Inline Architecture / Loss Monitor (`src/engine/diagramCard.js`)**: Automatically renders node-flow computational graphs at rest and live streaming step metrics/polylines while running; reparents cleanly below the Code Lab in compact mobile viewports so the 3D scene remains unobstructed.
- **Bilingual EN / AR RTL & Dark Studio Mode**: Instant toggle between English (`LTR`) and Arabic (`RTL` using `IBM Plex Sans Arabic`) and between Editorial Light and Flat Dark Studio (`#181818`), persisted in `localStorage`.

### Keyboard Shortcuts

| Key | Action | Key | Action |
|:--|:--|:--|:--|
| `Space` | Run / Stop live Python training loop | `W A S D` | Pan 3D workbench camera |
| `Q` / `E` | Rotate camera azimuth $\pm 15^\circ$ | `R` / `Esc` | Reset view / Close inspector |
| `[` / `]` | Previous / Next ML lesson | `L` / `M` | Toggle callouts / Toggle Loss Monitor |

---

## Prerequisites & Setup

- **Node.js** `>= 18.0` and **npm** `>= 9.0`
- Modern WebGL-capable browser (Chromium, Firefox, Safari)
- *(Optional for automated browser verification)* Playwright Chromium binary

### Installation & Running

```bash
# 1. Clone the repository
git clone https://github.com/Mohamedsalem-fn/learn-machine-learning.git
cd learn-machine-learning

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Build production bundle into dist/
npm run build

# 5. Preview production build locally
npm run preview
```

### Automated Verification

The repository includes an end-to-end Playwright WebGL verification harness (`scripts/verify-app.mjs`) that launches headless Chromium across **Desktop (`1440×900`)**, **Mobile (`390×844`)**, **Small Mobile (`320×740`)**, and **Landscape Mobile (`844×390`)**, checking:
- Zero console errors, uncaught page exceptions, and HTTP errors
- Zero horizontal overflow (`scrollWidth <= innerWidth`) across every viewport and Arabic RTL mode
- All 16 lesson cards rendered with offscreen 3D WebGL thumbnails (`naturalWidth > 20`)
- Live training execution, Python parameter inspector linkage, SVG diagram integrity, and theme/language switches

```bash
npm run build && npm run verify
```

---

## Project Structure

```text
learning/
├── index.html                  # Semantic workbench layout, pre-paint scaler & JSON-LD schema
├── vite.config.js              # Vite configuration (base: './', dist output)
├── package.json                # Project manifest & scripts
├── src/
│   ├── main.js                 # Application controller, sidebar flyouts, persistence & boot loop
│   ├── styles/
│   │   ├── tokens.css          # Editorial Light & Flat Dark Studio CSS custom properties
│   │   ├── layout.css          # 1672×941 desktop artboard, header, status, info & code panels
│   │   ├── components.css      # 3D callouts, SVG leaders, inspector, viewbar, carousel & monitor
│   │   └── compact.css         # Responsive mobile grid (< 1024px) + Arabic RTL bidi rules
│   ├── engine/
│   │   ├── mlKit.js            # Reusable Three.js ML geometry builders with ink outlines
│   │   ├── stage.js            # MLStage camera, lighting, radial shader grid & 3D thumbnails
│   │   ├── overlays.js         # 3D->2D callout projection & SVG leader Part Inspector
│   │   ├── diagramCard.js      # Draggable / inline computational graph & live epoch polyline
│   │   ├── codeRunner.js       # Safe Python tokenizer, clickable parameter chips & loop runner
│   │   ├── animations.js       # Anime.js v4 motion timelines (with reduced-motion guards)
│   │   └── audio.js            # Procedural WebAudio feedback synthesis
│   ├── lessons/
│   │   ├── mathSolvers.js      # Genuine numerical ML algorithms (GD, RBF, PCA, Ridge, XOR MLP, Attention)
│   │   ├── lessonsData.js      # Complete 16-lesson definitions, Python templates & 4-tab content
│   │   └── sceneBuilders.js    # Interactive 3D scene builders per lesson
│   └── i18n/
│       └── translations.js     # Full English & Arabic translations
├── docs/                       # Exhaustive Arabic architectural research & engineering docs (01..05)
└── scripts/
    ├── download-references.mjs # Study snapshot downloader for the 7 reference sites
    ├── analyze-references.mjs  # Headless DOM/CSS/WebGL telemetry extractor
    └── verify-app.mjs          # End-to-end Playwright multi-viewport verification suite
```

---

## Author & Credits

- **Author:** **Mohamed Salem**
- **Role:** Expert AI Engineer & Automation Architect
- **Experience:** 2+ Years Software Development · 1 Year Specialized AI Engineering
- **Core Focus:** AI Engineering · Automation · LLMs · Agentic Systems · MLOps
- **Copyright:** Copyright (c) 2026 Mohamed Salem. All Rights Reserved.
