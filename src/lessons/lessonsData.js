/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

const range = (key, part, label, min, max, step, value, unit = '') => ({
  key,
  part,
  label,
  type: 'range',
  min,
  max,
  step,
  value,
  unit
});

const toggle = (key, part, label, value) => ({
  key,
  part,
  label,
  type: 'toggle',
  value
});

const choice = (key, part, label, value, options) => ({
  key,
  part,
  label,
  type: 'choice',
  value,
  options
});

const callout = (anchor, icon, title, body, x, y, side = 'bottom', color = '#f86b1d') => ({
  anchor,
  icon,
  title,
  body,
  x,
  y,
  w: 224,
  side,
  color
});

export const LESSONS = [
  {
    id: 'tensors',
    num: 1,
    track: 'Foundations',
    title: '1. Tensors & Weights',
    heading: 'Data, Features & Weights',
    lede: 'Every machine learning model turns input features X into predictions by scaling each axis with learned weights w and shifting by a bias b.',
    archLabel: 'y = w·x + b',
    archBlocks: ['Features X', 'Weights W', 'Bias +b', 'Output ŷ'],
    features: [
      ['tensor', 'Feature vectors map real measurements into 3D coordinates'],
      ['weights', 'Weights w₁ and w₂ tilt sensitivity along each axis'],
      ['neuron', 'Bias b sets the baseline output even when X is zero']
    ],
    tensors: [
      ['X', 'Input Feature Vector', 'Shape (N, 2): [x₁, x₂] coordinates', '#3d6fc4'],
      ['w', 'Learnable Weights', 'Shape (2,): [w₁, w₂] slope multipliers', '#f86b1d'],
      ['b', 'Scalar Bias', 'Shape (): vertical offset intercept', '#8a63c9'],
      ['ŷ', 'Prediction Output', 'Dot product w₁x₁ + w₂x₂ + b', '#27a689']
    ],
    steps: [
      'Inspect the 3D coordinate axes: blue represents feature x₁ and purple represents x₂.',
      'Adjust <code>w1</code> or <code>w2</code> directly in the Python lab or inspector to tilt the response plane.',
      'Shift <code>bias</code> to raise or lower the baseline prediction floor across the entire grid.',
      'Press <b>Run</b> to evaluate every sample pillar through <code>np.dot(X, w) + b</code>.'
    ],
    specs: [
      ['Operation', 'Affine Linear Map'],
      ['Complexity', 'O(d) per sample'],
      ['Parameters', 'd weights + 1 bias'],
      ['Core Building Block', 'Every Neural Layer & Linear Model']
    ],
    params: [
      range('w1', 'linear-unit', 'Weight w₁', -2, 2, 0.1, 0.8),
      range('w2', 'linear-unit', 'Weight w₂', -2, 2, 0.1, -0.4),
      range('bias', 'linear-unit', 'Bias b', -5, 5, 0.5, 1.5)
    ],
    callouts: [
      callout('part:feature-pillars', 'tensor', 'Feature Pillars', 'Each column encodes sample inputs (x₁, x₂).', -440, -240, 'right', '#3d6fc4'),
      callout('part:linear-unit', 'weights', 'Linear Unit', 'Computes ŷ = w₁x₁ + w₂x₂ + b.', 160, -230, 'left', '#f86b1d'),
      callout('part:output-panel', 'neuron', 'Output Tensor', 'Live scalar dot-product readout.', 170, 80, 'top', '#27a689')
    ],
    code: `import numpy as np

X = np.array([[2.0, 1.0], [-1.0, 2.5], [1.5, -1.5]])
w = np.array([{{w1}}, {{w2}}])
b = {{bias}}

# Forward affine transformation
y_hat = X @ w + b
print("Predictions:", np.round(y_hat, 3))`
  },
  {
    id: 'linear-regression',
    num: 2,
    track: 'Foundations',
    title: '2. Linear Regression',
    heading: 'Linear Regression & MSE',
    lede: 'Fit a 3D regression plane through noisy observations by minimizing Mean Squared Error — visualized directly as glowing vertical residual rods.',
    archLabel: 'OLS / MSE',
    archBlocks: ['Scatter X', 'Plane ŷ', 'Residual r', 'MSE Loss'],
    features: [
      ['plane', 'Best-fit plane tilts smoothly as weights update'],
      ['loss', 'Red vertical rods show squared error (y − ŷ)² per point'],
      ['weights', 'Gradient descent shrinks total MSE step by step']
    ],
    tensors: [
      ['X, y', 'Training Observations', '18 noisy 3D samples (x₁, x₂, y)', '#3d6fc4'],
      ['ŷ', 'Plane Prediction', 'Predicted height on the tilted plane', '#27a689'],
      ['r = y - ŷ', 'Residual Rods', 'Vertical error bars squared in MSE', '#d64a3a'],
      ['L(w)', 'Mean Squared Error', '(1/N) Σ (yᵢ − ŷᵢ)²', '#f86b1d']
    ],
    steps: [
      'Before training, the plane starts flat and the red residual bars stretch far from the points.',
      'Tune <code>learning_rate</code> or dataset <code>noise</code> in the inspector.',
      'Press <b>Run</b> to watch Gradient Descent tilt and lift the plane onto the cloud.',
      'Notice how MSE drops rapidly until the plane settles at the global minimum.'
    ],
    specs: [
      ['Objective', 'Minimize MSE = (1/N)||y - Xw||²'],
      ['Convexity', 'Strictly Convex (Single Global Min)'],
      ['Closed Form', 'w = (XᵀX)⁻¹Xᵀy'],
      ['Use Case', 'Price Forecasting & Trend Estimation']
    ],
    params: [
      range('learning_rate', 'reg-plane', 'Learning Rate', 0.0004, 0.003, 0.0002, 0.0014),
      range('noise', 'data-cloud', 'Sample Noise', 0.5, 8, 0.5, 2.5),
      toggle('show_residuals', 'reg-plane', 'Show Residual Rods', true)
    ],
    callouts: [
      callout('part:data-cloud', 'tensor', 'Noisy Samples', '18 observations scattered in 3D.', -440, -240, 'right', '#3d6fc4'),
      callout('part:reg-plane', 'plane', 'Regression Plane', 'Tilts during Gradient Descent to fit data.', 150, -230, 'left', '#27a689'),
      callout('part:loss-panel', 'loss', 'MSE Readout', 'Tracks average squared residual error.', 170, 90, 'top', '#d64a3a')
    ],
    code: `import numpy as np

lr = {{learning_rate}}
noise = {{noise}}
show_err = {{show_residuals}}

w = np.zeros(2)
b = 0.0
for epoch in range(28):
    err = (X @ w + b) - y
    w -= lr * (2 / len(X)) * (X.T @ err)
    b -= lr * 80 * (2 / len(X)) * np.sum(err)
    mse = np.mean(err ** 2)`
  },
  {
    id: 'gradient-descent',
    num: 3,
    track: 'Foundations',
    title: '3. Gradient Descent',
    heading: 'Loss Landscapes & Gradient Descent',
    lede: 'Optimization navigates a curved 3D loss surface by stepping opposite to the analytical gradient. Compare gentle convergence, momentum, and high-LR overshoot.',
    archLabel: 'θ ← θ - η∇L',
    archBlocks: ['State θ', 'Grad ∇L', 'Momentum v', 'New θ'],
    features: [
      ['loss', 'Explore convex bowls, saddle points, and rippled non-convex valleys'],
      ['vector', 'Orange arrow shows negative gradient −∇L(θ) direction'],
      ['weights', 'High learning rates visibly overshoot across valley walls']
    ],
    tensors: [
      ['θ = [w₁, w₂]', 'Parameter Position', 'Glowing sphere rolling on 3D surface', '#f86b1d'],
      ['∇L(θ)', 'Gradient Vector', '[∂L/∂w₁, ∂L/∂w₂] steepest ascent', '#d64a3a'],
      ['η', 'Learning Rate', 'Step size multiplier along −∇L', '#3d6fc4'],
      ['β', 'Momentum', 'Exponentially decayed velocity memory', '#27a689']
    ],
    steps: [
      'Choose a surface shape: <code>bowl</code>, <code>saddle</code>, or <code>ripples</code>.',
      'Press <b>Run</b> with moderate <code>learning_rate</code> (0.45) to glide smoothly to the valley.',
      'Raise <code>learning_rate</code> above 1.2 and re-run to witness classic zig-zag oscillation.',
      'Add <code>momentum</code> to help the sphere escape shallow ripples and saddles.'
    ],
    specs: [
      ['Update Rule', 'v = βv + η∇L; θ ← θ - v'],
      ['Time / Step', 'O(P) parameters'],
      ['Risk if η High', 'Divergence / Oscillation'],
      ['Industry Standard', 'SGD + Momentum / AdamW']
    ],
    params: [
      range('learning_rate', 'gd-ball', 'Learning Rate η', 0.1, 1.6, 0.05, 0.45),
      range('momentum', 'gd-ball', 'Momentum β', 0, 0.9, 0.05, 0.4),
      choice('landscape', 'loss-surface', 'Surface Shape', 'bowl', [
        { value: 'bowl', label: 'Convex Bowl', code: '"bowl"' },
        { value: 'saddle', label: 'Saddle Point', code: '"saddle"' },
        { value: 'ripples', label: 'Non-Convex', code: '"ripples"' }
      ])
    ],
    callouts: [
      callout('part:loss-surface', 'loss', 'Loss Surface L(θ)', 'Height & color encode loss magnitude.', -440, -230, 'right', '#27a689'),
      callout('part:gd-ball', 'vector', 'Parameter Walker', 'Steps downhill along −∇L with momentum.', 160, -220, 'left', '#f86b1d')
    ],
    code: `lr = {{learning_rate}}
momentum = {{momentum}}
surface = {{landscape}}

theta = np.array([-26.0, 22.0])
vel = np.zeros(2)
for step in range(28):
    grad = compute_grad(theta, surface)
    vel = momentum * vel + lr * grad
    theta -= vel
    print(f"step={step} loss={loss_fn(theta):.3f}")`
  },
  {
    id: 'logistic-regression',
    num: 4,
    track: 'Supervised',
    title: '4. Logistic & Sigmoid',
    heading: 'Logistic Regression & Sigmoid',
    lede: 'Squash linear scores into calibrated probabilities p ∈ (0, 1) with the smooth S-shaped Sigmoid surface and separate two classes at a decision threshold.',
    archLabel: 'σ(w·x + b)',
    archBlocks: ['Logit z', 'Sigmoid σ', 'Thresh τ', 'Class 0/1'],
    features: [
      ['plane', '3D Sigmoid wave smoothly transitions from 0.0 to 1.0'],
      ['tensor', 'Binary Cross-Entropy penalizes confident wrong predictions'],
      ['weights', 'Threshold τ shifts the glowing green decision boundary']
    ],
    tensors: [
      ['z = w·x + b', 'Logit Score', 'Unbounded real number (-∞, +∞)', '#3d6fc4'],
      ['σ(z)', 'Sigmoid Output', '1 / (1 + e⁻ᶻ) probability surface', '#8a63c9'],
      ['τ', 'Decision Threshold', 'Cutoff probability for Class 1', '#27a689'],
      ['BCE', 'Binary Cross-Entropy', '-[y log(p) + (1-y) log(1-p)]', '#d64a3a']
    ],
    steps: [
      'Blue spheres belong to Class 0 while orange spheres belong to Class 1.',
      'Observe the S-shaped Sigmoid probability sheet rising from 0 to 1 across the stage.',
      'Press <b>Run</b> to steepen the logistic slope and minimize Binary Cross-Entropy.',
      'Sweep <code>threshold</code> to watch the green cutoff boundary slide without retraining.'
    ],
    specs: [
      ['Activation', 'σ(z) = 1 / (1 + exp(-z))'],
      ['Loss Function', 'Binary Cross-Entropy (Log Loss)'],
      ['Output', 'Calibrated Probability [0, 1]'],
      ['Use Case', 'Spam Filtering, Credit Risk, CTR']
    ],
    params: [
      range('learning_rate', 'sigmoid-wave', 'Learning Rate', 0.05, 0.8, 0.05, 0.25),
      range('threshold', 'sigmoid-wave', 'Threshold τ', 0.2, 0.8, 0.05, 0.5),
      range('separation', 'class-points', 'Class Separation', 0.6, 1.8, 0.1, 1.2)
    ],
    callouts: [
      callout('part:class-points', 'tensor', 'Binary Classes', 'Blue = Class 0 · Orange = Class 1.', -440, -230, 'right', '#3d6fc4'),
      callout('part:sigmoid-wave', 'plane', 'Sigmoid Surface σ(z)', 'Maps linear scores into [0, 1] probabilities.', 155, -220, 'left', '#8a63c9')
    ],
    code: `from sklearn.linear_model import LogisticRegression

lr = {{learning_rate}}
threshold = {{threshold}}
sep = {{separation}}

p = 1.0 / (1.0 + np.exp(-(X @ w + b)))
bce = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
preds = (p >= threshold).astype(int)`
  },
  {
    id: 'knn',
    num: 5,
    track: 'Supervised',
    title: '5. K-Nearest Neighbors',
    heading: 'K-Nearest Neighbors (KNN)',
    lede: 'A lazy, non-parametric classifier: place a query crystal anywhere in feature space, measure distances to its K closest neighbors, and vote by majority.',
    archLabel: 'Vote(Top-K)',
    archBlocks: ['Query q', 'Dist d(q,X)', 'Top-K', 'Majority'],
    features: [
      ['vector', 'Glowing beams connect the query crystal to exact K nearest neighbors'],
      ['weights', 'Switch between Euclidean (L2) and Manhattan (L1) distance metrics'],
      ['neuron', 'Small K tracks local pockets; larger K smooths boundaries']
    ],
    tensors: [
      ['q', 'Query Sample', 'Movable green/amber diamond in feature space', '#27a689'],
      ['d(q, xᵢ)', 'Distance Metric', 'Euclidean √ΣΔ² or Manhattan Σ|Δ|', '#f86b1d'],
      ['K', 'Neighborhood Size', 'Number of closest points allowed to vote', '#3d6fc4'],
      ['ŷ', 'Majority Vote', 'Argmax class frequency among K neighbors', '#8a63c9']
    ],
    steps: [
      'Slide <code>query_x</code> to move the test crystal across the 3D point field.',
      'Increase <code>k</code> from 1 to 7 and observe how distant neighbors join the vote.',
      'Toggle <code>metric</code> between <code>euclidean</code> and <code>manhattan</code>.',
      'Press <b>Run</b> to sweep the query crystal across space and log live class flips.'
    ],
    specs: [
      ['Training Cost', 'O(1) (Stores dataset)'],
      ['Query Cost', 'O(N·d) or O(log N) KD-Tree'],
      ['Sensitivity', 'Requires Feature Scaling'],
      ['Use Case', 'Recommender Retrieval & Anomaly Checks']
    ],
    params: [
      range('k', 'query-crystal', 'Neighbors K', 1, 9, 2, 3),
      range('query_x', 'query-crystal', 'Query X Position', -22, 22, 1, 0),
      choice('metric', 'neighbor-beams', 'Distance Metric', 'euclidean', [
        { value: 'euclidean', label: 'Euclidean L2', code: '"euclidean"' },
        { value: 'manhattan', label: 'Manhattan L1', code: '"manhattan"' }
      ])
    ],
    callouts: [
      callout('part:query-crystal', 'neuron', 'Query Crystal', 'Color flips live to match majority vote.', -440, -230, 'right', '#27a689'),
      callout('part:neighbor-beams', 'vector', 'K-Nearest Beams', 'Connects directly to the K closest points.', 160, -220, 'left', '#f86b1d')
    ],
    code: `from sklearn.neighbors import KNeighborsClassifier

k = {{k}}
metric = {{metric}}
query = np.array([[{{query_x}}, 2.0]])

knn = KNeighborsClassifier(n_neighbors=k, metric=metric)
knn.fit(X_train, y_train)
pred = knn.predict(query)`
  },
  {
    id: 'decision-tree',
    num: 6,
    track: 'Supervised',
    title: '6. Decision Trees',
    heading: 'Decision Trees & Gini Splits',
    lede: 'Decision trees slice feature space with axis-aligned rules, creating a hierarchy of 3D decision nodes above a color-partitioned floor.',
    archLabel: 'CART Gini',
    archBlocks: ['Root Split', 'Left/Right', 'Impurity', 'Leaf Class'],
    features: [
      ['tensor', '3D binary tree floats directly above its partitioned floor regions'],
      ['plane', 'Increasing max_depth carves finer rectangular decision regions'],
      ['loss', 'Gini impurity and Entropy measure node purity at each split']
    ],
    tensors: [
      ['Gini(S)', 'Gini Impurity', '1 - Σ pₖ² (0 means pure leaf)', '#27a689'],
      ['Depth', 'Tree Max Depth', 'Controls hierarchical split count (1–4)', '#f86b1d'],
      ['Threshold', 'Axis Split Rule', 'x₁ ≤ t or x₂ ≤ t orthogonal slice', '#3d6fc4'],
      ['Leaf', 'Region Prediction', 'Dominant class inside partitioned cell', '#8a63c9']
    ],
    steps: [
      'Look at the floor tiles beneath the tree: each box matches a leaf node prediction.',
      'Increase <code>max_depth</code> from 1 to 4 to watch new branches and finer splits appear.',
      'Switch <code>criterion</code> between <code>gini</code> and <code>entropy</code>.',
      'Press <b>Run</b> to trace an incoming sample down from the root node to a leaf.'
    ],
    specs: [
      ['Algorithm', 'CART Recursive Partitioning'],
      ['Split Complexity', 'O(d · N log N)'],
      ['Interpretability', 'White-box If/Else Rules'],
      ['Use Case', 'Tabular Risk & Rule Extraction']
    ],
    params: [
      range('max_depth', 'tree-hierarchy', 'Max Depth', 1, 4, 1, 2),
      choice('criterion', 'tree-hierarchy', 'Split Criterion', 'gini', [
        { value: 'gini', label: 'Gini', code: '"gini"' },
        { value: 'entropy', label: 'Entropy', code: '"entropy"' }
      ]),
      range('min_samples', 'split-floor', 'Min Samples Split', 2, 10, 1, 3)
    ],
    callouts: [
      callout('part:tree-hierarchy', 'neuron', 'Tree Hierarchy', 'Internal nodes split on one feature at a time.', -440, -240, 'right', '#f86b1d'),
      callout('part:split-floor', 'plane', 'Partitioned Floor', 'Axis-aligned cells colored by leaf vote.', 160, -220, 'left', '#3d6fc4')
    ],
    code: `from sklearn.tree import DecisionTreeClassifier

tree = DecisionTreeClassifier(
    max_depth={{max_depth}},
    criterion={{criterion}},
    min_samples_split={{min_samples}}
)
tree.fit(X_train, y_train)
print("Gini leaves:", tree.get_n_leaves())`
  },
  {
    id: 'random-forest',
    num: 7,
    track: 'Supervised',
    title: '7. Random Forests',
    heading: 'Random Forests & Bagging',
    lede: 'Combine an ensemble of diverse trees trained on bootstrapped data and feature subsets — averaging noisy individual errors into a rock-solid consensus.',
    archLabel: 'Bagging Ensemble',
    archBlocks: ['Bootstrap', 'N Trees', 'Vote Sum', 'Consensus'],
    features: [
      ['neuron', 'Arc of independent decision trees voting simultaneously'],
      ['vector', 'Vote beams pulse toward the central ensemble aggregator crystal'],
      ['weights', 'Variance drops smoothly as n_estimators grows']
    ],
    tensors: [
      ['T₁…Tₙ', 'Tree Estimators', 'Ensemble of 3, 5, or 7 bootstrapped trees', '#27a689'],
      ['Bagging', 'Bootstrap Sample', 'Sampling N rows with replacement', '#3d6fc4'],
      ['m_try', 'Feature Subsample', 'Random features evaluated per split', '#f0a53a'],
      ['ŷ_ens', 'Ensemble Vote', 'Majority vote / averaged probability', '#f86b1d']
    ],
    steps: [
      'Adjust <code>n_estimators</code> to spawn 3, 5, or 7 distinct trees around the ring.',
      'Each tree inspects slightly different bootstrapped data and random feature subsets.',
      'Press <b>Run</b> to fire vote pulses from every tree into the central aggregator.',
      'Watch ensemble accuracy surpass any single shallow tree.'
    ],
    specs: [
      ['Variance Reduction', 'Var(avg) ≈ ρσ² + (1-ρ)σ²/B'],
      ['Parallelism', 'Trees Train Independently'],
      ['Overfit Resistance', 'High via Bootstrap + Subspace'],
      ['Use Case', 'Tabular Kaggle Baselines & Fraud']
    ],
    params: [
      range('n_estimators', 'forest-trees', 'Trees (n_estimators)', 3, 7, 2, 5),
      range('max_depth', 'forest-trees', 'Tree Depth', 2, 6, 1, 3),
      range('subsample', 'ensemble-crystal', 'Feature Subsample', 0.4, 1.0, 0.2, 0.6)
    ],
    callouts: [
      callout('part:forest-trees', 'neuron', 'Bootstrapped Trees', 'Each tree trains on a random subset.', -440, -230, 'right', '#27a689'),
      callout('part:ensemble-crystal', 'weights', 'Majority Aggregator', 'Collects tree votes into stable output.', 160, -220, 'left', '#f86b1d')
    ],
    code: `from sklearn.ensemble import RandomForestClassifier

rf = RandomForestClassifier(
    n_estimators={{n_estimators}},
    max_depth={{max_depth}},
    max_features={{subsample}},
    random_state=42
)
rf.fit(X_train, y_train)
print("OOB Accuracy:", rf.score(X_val, y_val))`
  },
  {
    id: 'svm',
    num: 8,
    track: 'Supervised',
    title: '8. SVM & Kernel Trick',
    heading: 'Support Vector Machines & Kernel Trick',
    lede: 'Concentric circles cannot be separated by any flat line in 2D. Apply the RBF kernel to lift the inner ring along Y so a flat hyperplane slices right between them.',
    archLabel: 'K(x,z) = e^(-γ||Δ||²)',
    archBlocks: ['2D Rings', 'RBF φ(x)', 'Margin', 'Hyperplane'],
    features: [
      ['plane', 'Toggle between flat Linear mode and lifted 3D RBF Kernel mode'],
      ['vector', 'Glowing rings highlight the critical Support Vectors on the margin'],
      ['weights', 'Gamma γ controls how steeply the inner ring rises']
    ],
    tensors: [
      ['φ(x)', 'RBF Feature Lift', 'exp(-γ ||x||²) vertical elevation', '#8a63c9'],
      ['w·φ(x)+b', 'Separating Plane', 'Maximum-margin hyperplane between classes', '#27a689'],
      ['SV', 'Support Vectors', 'Closest boundary points defining margin', '#f86b1d'],
      ['C', 'Margin Penalty', 'Tradeoff between wide margin & slack', '#3d6fc4']
    ],
    steps: [
      'Start with <code>kernel = linear</code>: notice how no flat plane can separate inner vs outer rings.',
      'Switch <code>kernel</code> to <code>rbf</code> and watch the inner class lift gracefully in 3D!',
      'Adjust <code>gamma</code> to sharpen or broaden the radial basis bell.',
      'Press <b>Run</b> to optimize the maximum-margin separator and measure 100% separation.'
    ],
    specs: [
      ['Objective', 'min ½||w||² + C Σ ξᵢ'],
      ['Kernel Trick', 'Dot product in ∞-D without explicit coords'],
      ['Sparsity', 'Depends only on Support Vectors'],
      ['Use Case', 'High-D Text & Bio Classification']
    ],
    params: [
      choice('kernel', 'svm-plane', 'Kernel Function', 'rbf', [
        { value: 'rbf', label: 'RBF Kernel', code: '"rbf"' },
        { value: 'linear', label: 'Linear', code: '"linear"' }
      ]),
      range('gamma', 'ring-points', 'RBF Gamma γ', 0.001, 0.008, 0.001, 0.004),
      range('C', 'svm-plane', 'Regularization C', 0.5, 5.0, 0.5, 1.5)
    ],
    callouts: [
      callout('part:ring-points', 'tensor', 'Concentric Rings', 'Non-linear in 2D; lifted in 3D via RBF.', -440, -230, 'right', '#8a63c9'),
      callout('part:svm-plane', 'plane', 'Margin Hyperplane', 'Maximizes distance to support vectors.', 160, -220, 'left', '#27a689')
    ],
    code: `from sklearn.svm import SVC

clf = SVC(
    kernel={{kernel}},
    gamma={{gamma}},
    C={{C}}
)
clf.fit(X_rings, y_rings)
print("Support Vectors:", len(clf.support_))`
  },
  {
    id: 'kmeans',
    num: 9,
    track: 'Unsupervised',
    title: '9. K-Means Clustering',
    heading: 'K-Means Clustering (Lloyd)',
    lede: 'Discover natural structure without labels: K glowing centroids iteratively claim their nearest points and jump to each cluster mean until convergence.',
    archLabel: 'Assign ↔ Update',
    archBlocks: ['Unlabeled X', 'Assign cᵢ', 'Mean μₖ', 'Inertia'],
    features: [
      ['neuron', 'Glowing octahedron centroids glide to cluster centers on each step'],
      ['tensor', 'Data spheres dynamically recolor to match their assigned cluster'],
      ['loss', 'Inertia Σ||x − μ||² strictly decreases on every iteration']
    ],
    tensors: [
      ['μ₁…μₖ', 'Cluster Centroids', 'Movable octahedron cluster means', '#f86b1d'],
      ['cᵢ', 'Cluster Assignment', 'argminₖ ||xᵢ - μₖ||²', '#3d6fc4'],
      ['K', 'Cluster Count', 'Number of centroids (2 to 5)', '#27a689'],
      ['J', 'Inertia / WCSS', 'Within-cluster sum of squared distances', '#8a63c9']
    ],
    steps: [
      'Initially all points are neutral gray and centroids sit at random coordinates.',
      'Press <b>Run</b> to alternate between Assignment (recolor) and Update (move centroids).',
      'Try setting <code>k = 3</code> (natural clusters) vs <code>k = 5</code> (over-segmentation).',
      'Watch inertia flatten to zero change once centroids lock in.'
    ],
    specs: [
      ['Algorithm', "Lloyd's Expectation-Maximization"],
      ['Complexity', 'O(I · K · N · d)'],
      ['Init Strategy', 'k-means++ prevents poor starts'],
      ['Use Case', 'Customer Segmentation & Vector Quantization']
    ],
    params: [
      range('k', 'centroids', 'Clusters K', 2, 5, 1, 3),
      range('spread', 'cluster-points', 'Cluster Spread', 3, 11, 1, 6),
      range('seed', 'centroids', 'Init Seed', 1, 5, 1, 1)
    ],
    callouts: [
      callout('part:centroids', 'weights', 'Centroid Octahedrons', 'Jump to mean of assigned points each step.', -440, -230, 'right', '#f86b1d'),
      callout('part:cluster-points', 'tensor', 'Unlabeled Data', 'Points adopt the color of nearest centroid.', 160, -220, 'left', '#3d6fc4')
    ],
    code: `from sklearn.cluster import KMeans

km = KMeans(
    n_clusters={{k}},
    random_state={{seed}},
    n_init=1
)
labels = km.fit_predict(X_unlabeled)
print("Inertia:", round(km.inertia_, 2))`
  },
  {
    id: 'pca',
    num: 10,
    track: 'Unsupervised',
    title: '10. PCA Projection',
    heading: 'Principal Component Analysis',
    lede: 'Compress 3D correlated data onto orthogonal Principal Components that preserve maximum variance — collapsing 3D points flat onto the dominant subspace.',
    archLabel: 'Cov(X) = VΛVᵀ',
    archBlocks: ['Center X', 'Cov Matrix', 'Eigen PCs', 'Project Z'],
    features: [
      ['vector', 'Orthogonal 3D arrows align with maximum variance axes PC1 & PC2'],
      ['plane', 'Press Run to orthogonally flatten 3D points onto the subspace'],
      ['loss', 'Live explained variance ratio shows information retained']
    ],
    tensors: [
      ['PC₁', '1st Principal Axis', 'Direction of maximum dataset variance', '#f86b1d'],
      ['PC₂', '2nd Principal Axis', 'Orthogonal axis of next highest variance', '#27a689'],
      ['Z = XV', 'Projected Coords', 'Reduced-dimension representation', '#3d6fc4'],
      ['EVR', 'Explained Variance', 'λ₁ / Σλᵢ fraction retained', '#8a63c9']
    ],
    steps: [
      'Rotate the ellipsoid cloud to see how tilted data stretches along one main axis.',
      'Adjust <code>tilt</code> and <code>spread</code> to watch PC1 and PC2 re-orient immediately.',
      'Press <b>Run</b> to project every 3D sphere smoothly onto the 2D (or 1D) eigen-subspace.',
      'Inspect how little variance is lost when discarding the thinnest noise axis.'
    ],
    specs: [
      ['Decomposition', 'SVD / Eigendecomposition of XᵀX'],
      ['Orthogonality', 'PCᵢ · PCⱼ = 0 for i ≠ j'],
      ['Constraint', 'Linear Unsupervised Projection'],
      ['Use Case', 'Compression, Denoising & Visualization']
    ],
    params: [
      choice('n_components', 'pca-axes', 'Keep Components', 2, [
        { value: 2, label: '2D Plane', code: '2' },
        { value: 1, label: '1D Line', code: '1' }
      ]),
      range('tilt', 'pca-cloud', 'Cloud Tilt', -45, 45, 5, 30, '°'),
      range('spread', 'pca-cloud', 'Orthogonal Spread', 2, 10, 1, 5)
    ],
    callouts: [
      callout('part:pca-axes', 'vector', 'Eigenvectors PC1/PC2', 'Point along directions of highest variance.', -440, -230, 'right', '#f86b1d'),
      callout('part:pca-cloud', 'tensor', '3D Data Ellipsoid', 'Collapses onto principal subspace on Run.', 160, -220, 'left', '#3d6fc4')
    ],
    code: `from sklearn.decomposition import PCA

pca = PCA(n_components={{n_components}})
Z = pca.fit_transform(X_3d)
print("Explained Variance:", pca.explained_variance_ratio_)`
  },
  {
    id: 'regularization',
    num: 11,
    track: 'Evaluation',
    title: '11. Bias-Variance & Ridge',
    heading: 'Overfitting & Ridge Regularization',
    lede: 'High-degree polynomials memorize noise (high variance), driving Validation Loss sky-high. Add L2 Ridge penalty α to tame wild oscillations and restore generalization.',
    archLabel: 'MSE + α||w||²',
    archBlocks: ['Poly Φ(x)', 'Fit w', 'Penalty α', 'Train/Val'],
    features: [
      ['loss', '3D Train vs Validation error towers reveal overfitting instantly'],
      ['plane', 'Watch degree-8 curves wiggle wildly at α = 0, then smooth as α rises'],
      ['weights', 'Balances underfitting (high bias) vs overfitting (high variance)']
    ],
    tensors: [
      ['d', 'Polynomial Degree', 'Model capacity from line (1) to curve (9)', '#3d6fc4'],
      ['α', 'Ridge L2 Penalty', 'Shrinks large weights: α Σ wⱼ²', '#f86b1d'],
      ['L_train', 'Training MSE', 'Drops monotonically as degree rises', '#27a689'],
      ['L_val', 'Validation MSE', 'U-shaped curve spiking on overfit', '#d64a3a']
    ],
    steps: [
      'Set <code>degree = 8</code> and <code>alpha = 0</code>: notice the curve whips through every noisy point.',
      'Look at the red Validation tower towering far above the green Training tower.',
      'Raise <code>alpha</code> to <code>0.8</code> and watch the curve calm down and Val MSE plummet!',
      'Press <b>Run</b> to sweep α automatically and locate the Bias-Variance sweet spot.'
    ],
    specs: [
      ['Objective', 'min ||y - Φw||² + α||w||²'],
      ['Closed Form', 'w = (ΦᵀΦ + αI)⁻¹Φᵀy'],
      ['L2 Effect', 'Shrinks all weights toward zero'],
      ['Use Case', 'Preventing Overfitting in Small/Noisy Data']
    ],
    params: [
      range('degree', 'poly-curve', 'Polynomial Degree', 1, 9, 1, 7),
      range('alpha', 'loss-towers', 'Ridge Penalty α', 0, 2.0, 0.1, 0.0),
      range('noise', 'poly-curve', 'Data Noise', 0.5, 5.0, 0.5, 2.5)
    ],
    callouts: [
      callout('part:poly-curve', 'plane', 'Fitted Polynomial', 'Oscillates at high degree unless regularized.', -440, -230, 'right', '#3d6fc4'),
      callout('part:loss-towers', 'loss', 'Train vs Val Loss', 'Large gap signals overfitting!', 160, -220, 'left', '#d64a3a')
    ],
    code: `from sklearn.linear_model import Ridge
from sklearn.preprocessing import PolynomialFeatures

poly = PolynomialFeatures(degree={{degree}})
model = Ridge(alpha={{alpha}})
model.fit(poly.fit_transform(X_train), y_train)
print("Val MSE:", mse(y_val, model.predict(poly.transform(X_val))))`
  },
  {
    id: 'evaluation',
    num: 12,
    track: 'Evaluation',
    title: '12. Confusion Matrix',
    heading: 'Confusion Matrix & ROC Threshold',
    lede: 'Accuracy misleads on imbalanced datasets. Sweep the classification threshold τ and watch 3D TP, FP, FN, and TN blocks rise and fall alongside Precision, Recall, and F1.',
    archLabel: 'F1 = 2PR/(P+R)',
    archBlocks: ['Scores p', 'Cutoff τ', '2x2 Grid', 'P / R / F1'],
    features: [
      ['tensor', '2×2 3D Confusion Matrix blocks scale smoothly with threshold τ'],
      ['loss', 'Highlights Precision vs Recall tradeoff in real time'],
      ['weights', 'Test class imbalance to see why raw accuracy deceives']
    ],
    tensors: [
      ['TP / TN', 'Correct Hits', 'Green blocks along main diagonal', '#27a689'],
      ['FP / FN', 'Type I & II Errors', 'Red/Amber off-diagonal error blocks', '#d64a3a'],
      ['Precision', 'TP / (TP + FP)', 'Purity of positive predictions', '#3d6fc4'],
      ['Recall', 'TP / (TP + FN)', 'Coverage of actual positives', '#f86b1d']
    ],
    steps: [
      'Lower <code>threshold</code> to <code>0.2</code>: Recall shoots up, but False Positives (FP) surge.',
      'Raise <code>threshold</code> to <code>0.8</code>: Precision rises, but False Negatives (FN) rise.',
      'Adjust <code>imbalance</code> to simulate rare event detection (like fraud at 20%).',
      'Press <b>Run</b> to sweep τ from 0.1 to 0.9 and find the peak F1 score.'
    ],
    specs: [
      ['F1 Score', 'Harmonic Mean 2·P·R / (P + R)'],
      ['ROC-AUC', 'Threshold-Invariant Ranking Metric'],
      ['Imbalance Trap', 'Use PR-AUC & F1 over Accuracy'],
      ['Use Case', 'Medical Screening & Fraud Alerts']
    ],
    params: [
      range('threshold', 'cm-blocks', 'Decision Threshold τ', 0.1, 0.9, 0.05, 0.5),
      range('imbalance', 'cm-blocks', 'Positive Ratio', 0.2, 0.8, 0.1, 0.5),
      range('overlap', 'cm-blocks', 'Score Overlap', 0.1, 0.8, 0.1, 0.3)
    ],
    callouts: [
      callout('part:cm-blocks', 'tensor', '3D 2×2 Matrix', 'Height shows TP, FP, FN, TN counts.', -440, -230, 'right', '#27a689'),
      callout('part:metrics-panel', 'loss', 'Precision · Recall · F1', 'Live balance across threshold sweeps.', 160, -220, 'left', '#f86b1d')
    ],
    code: `from sklearn.metrics import confusion_matrix, f1_score

tau = {{threshold}}
y_pred = (probs >= tau).astype(int)
tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
print(f"TP={tp} FP={fp} FN={fn} F1={f1_score(y_true, y_pred):.3f}")`
  },
  {
    id: 'neural-network',
    num: 13,
    track: 'Deep Learning',
    title: '13. Neural Nets & Backprop',
    heading: 'Multi-Layer Perceptron & Backprop',
    lede: 'A single line cannot solve XOR. Stack a hidden layer of non-linear neurons, send forward activations, and propagate error gradients backward to bend the 3D decision floor!',
    archLabel: '2 → H → 1 MLP',
    archBlocks: ['Input [2]', 'Hidden H', 'Act σ/ReLU', 'XOR Map'],
    features: [
      ['neuron', '3D neural architecture with live forward & backward signal pulses'],
      ['plane', 'Watch the 3D XOR floor warp from flat noise into a crisp saddle!'],
      ['weights', 'Experiment with ReLU vs Tanh vs Sigmoid hidden units']
    ],
    tensors: [
      ['h = φ(W₁x+b₁)', 'Hidden Layer', 'Non-linear feature warpers (2 to 8 units)', '#8a63c9'],
      ['∂L/∂W', 'Backprop Gradients', 'Chain-rule error signals flowing backward', '#f86b1d'],
      ['XOR(x₁,x₂)', 'Decision Floor', 'Non-linearly separable 4-quadrant task', '#27a689'],
      ['η', 'Learning Rate', 'Step size for weight updates', '#3d6fc4']
    ],
    steps: [
      'Notice the 4 XOR corner pillars: diagonal pairs share the same color and cannot be split linearly.',
      'Choose <code>hidden_units</code> (4 or 6) and activation (<code>tanh</code> or <code>relu</code>).',
      'Press <b>Run</b> to trigger live Backpropagation epochs over the 3D network.',
      'Watch forward cyan pulses and backward orange error pulses bend the floor to 100% accuracy!'
    ],
    specs: [
      ['Architecture', '2 → H → 1 Feedforward MLP'],
      ['Universal Approx', 'Non-linear φ unlocks curved boundaries'],
      ['Gradient Rule', 'Chain Rule Backpropagation'],
      ['Use Case', 'Tabular Deep Learning & Policy Nets']
    ],
    params: [
      range('hidden_units', 'mlp-network', 'Hidden Neurons', 2, 8, 2, 4),
      choice('activation', 'mlp-network', 'Activation', 'tanh', [
        { value: 'tanh', label: 'Tanh', code: '"tanh"' },
        { value: 'relu', label: 'ReLU', code: '"relu"' },
        { value: 'sigmoid', label: 'Sigmoid', code: '"sigmoid"' }
      ]),
      range('learning_rate', 'xor-floor', 'Learning Rate', 0.1, 0.8, 0.05, 0.35)
    ],
    callouts: [
      callout('part:mlp-network', 'neuron', '3-Layer MLP', 'Pulses forward (cyan) and backprop (orange).', -440, -240, 'right', '#8a63c9'),
      callout('part:xor-floor', 'plane', 'XOR Decision Surface', 'Bends non-linearly during training.', 160, -220, 'left', '#27a689')
    ],
    code: `import torch.nn as nn

net = nn.Sequential(
    nn.Linear(2, {{hidden_units}}),
    nn.{{activation}}(),
    nn.Linear({{hidden_units}}, 1),
    nn.Sigmoid()
)
opt = torch.optim.SGD(net.parameters(), lr={{learning_rate}})`
  },
  {
    id: 'cnn',
    num: 14,
    track: 'Deep Learning',
    title: '14. Convolutions (CNN)',
    heading: 'Convolutional Neural Networks',
    lede: 'Slide a 3×3 filter kernel over a 3D input image grid, multiplying local patches element-wise to light up edges, sharpened strokes, or embossed contours in a Feature Map.',
    archLabel: 'I ∗ K → ReLU',
    archBlocks: ['6×6 Input', '3×3 Kernel', 'ReLU(x)', 'Feature Map'],
    features: [
      ['tensor', '3D voxel input grid scanned step-by-step by a glowing 3×3 kernel'],
      ['weights', 'Switch filters: Edge Detector, Sharpen, or Emboss'],
      ['plane', 'Output Feature Map pillars rise dynamically at activated edges']
    ],
    tensors: [
      ['I ∈ ℝ⁶ˣ⁶', 'Input Pixel Grid', '6×6 intensity voxels on the left slab', '#3d6fc4'],
      ['K ∈ ℝ³ˣ³', 'Convolution Kernel', 'Sliding 3×3 weight window', '#f86b1d'],
      ['s', 'Stride', 'Step size (1 or 2) across pixels', '#8a63c9'],
      ['F = ReLU(I∗K)', 'Feature Map', 'Activated spatial response on right slab', '#27a689']
    ],
    steps: [
      'Inspect the 6×6 input ring shape on the left and the output feature map slab on the right.',
      'Select a <code>filter</code> (<code>edge</code> highlights borders; <code>sharpen</code> boosts the ring).',
      'Toggle <code>relu_clip</code> to see negative filter responses clamped to zero.',
      'Press <b>Run</b> to slide the 3×3 kernel across every patch and build the feature map live!'
    ],
    specs: [
      ['Output Size', '⌊(W - K)/S⌋ + 1'],
      ['Weight Sharing', 'Same 9 weights scan entire image'],
      ['Inductive Bias', 'Translation Equivariance'],
      ['Use Case', 'Vision, Medical Imaging & Spatial Grids']
    ],
    params: [
      choice('filter', 'conv-kernel', '3×3 Filter Kernel', 'edge', [
        { value: 'edge', label: 'Edge Detect', code: '"edge"' },
        { value: 'sharpen', label: 'Sharpen', code: '"sharpen"' },
        { value: 'emboss', label: 'Emboss', code: '"emboss"' }
      ]),
      choice('stride', 'conv-kernel', 'Stride', 1, [
        { value: 1, label: 'Stride 1', code: '1' },
        { value: 2, label: 'Stride 2', code: '2' }
      ]),
      toggle('relu_clip', 'feature-map', 'Apply ReLU (max(0, x))', true)
    ],
    callouts: [
      callout('part:conv-kernel', 'tensor', '3×3 Sliding Kernel', 'Scans local receptive fields step by step.', -440, -230, 'right', '#f86b1d'),
      callout('part:feature-map', 'weights', 'Activated Feature Map', 'Pillars rise where filter matches input.', 160, -220, 'left', '#27a689')
    ],
    code: `import torch.nn as nn

conv = nn.Conv2d(
    in_channels=1, out_channels=1,
    kernel_size=3, stride={{stride}}
)
# Kernel preset: {{filter}}, ReLU={{relu_clip}}
feat = conv(image_tensor)`
  },
  {
    id: 'embeddings',
    num: 15,
    track: 'Modern AI',
    title: '15. Embeddings & Vectors',
    heading: 'Embeddings & Vector Arithmetic',
    lede: 'Meaning becomes geometry: words and concepts map to dense vectors where semantic relationships form parallel arrows in 3D space (King − Man + Woman ≈ Queen).',
    archLabel: 'cos(u, v)',
    archBlocks: ['Token ID', 'Embed E[id]', 'Vector Op', 'Nearest'],
    features: [
      ['vector', 'Parallelogram vector arrows show semantic offset arithmetic in 3D'],
      ['tensor', 'Related concepts cluster naturally into semantic neighborhoods'],
      ['neuron', 'Cosine similarity measures angular closeness independent of length']
    ],
    tensors: [
      ['e(w) ∈ ℝᵈ', 'Embedding Vector', 'Dense coordinate representation of token', '#3d6fc4'],
      ['Δ = v_b - v_a', 'Relation Vector', 'Semantic direction (e.g. Gender / Capital)', '#f86b1d'],
      ['cos(u, v)', 'Cosine Similarity', '(u · v) / (||u|| ||v||)', '#27a689'],
      ['Top-K', 'Nearest Neighbors', 'Closest vectors to the target query', '#8a63c9']
    ],
    steps: [
      'Explore the 3D concept stars: Royalty, Countries/Capitals, and ML Code.',
      'Switch <code>analogy</code> between <code>royalty</code>, <code>geography</code>, and <code>code</code>.',
      'Press <b>Run</b> to animate vector addition and lock onto the closest semantic target.',
      'Toggle <code>normalize</code> to compare raw magnitudes vs unit-sphere cosine directions.'
    ],
    specs: [
      ['Similarity', 'cos(θ) = (u · v) / (||u|| ||v||)'],
      ['Dimension d', '384 – 3072 in Modern LLMs'],
      ['Property', 'Compositional Semantic Geometry'],
      ['Use Case', 'RAG Search, LLMs & Multimodal Retrieval']
    ],
    params: [
      choice('analogy', 'analogy-arrows', 'Vector Analogy', 'royalty', [
        { value: 'royalty', label: 'King - Man + Woman', code: '"royalty"' },
        { value: 'geography', label: 'Paris - France + Japan', code: '"geography"' },
        { value: 'code', label: 'Tensor - Array + Graph', code: '"code"' }
      ]),
      range('top_k', 'embed-stars', 'Highlight Top-K', 1, 3, 1, 2),
      toggle('normalize', 'embed-stars', 'L2 Normalize (Unit)', true)
    ],
    callouts: [
      callout('part:embed-stars', 'tensor', 'Semantic Stars', 'Tokens grouped by learned meaning.', -440, -230, 'right', '#3d6fc4'),
      callout('part:analogy-arrows', 'vector', 'Vector Arithmetic', 'Parallel offset translates meaning across space.', 160, -220, 'left', '#f86b1d')
    ],
    code: `analogy = {{analogy}}
normalize = {{normalize}}

query = vec["King"] - vec["Man"] + vec["Woman"]
sims = cosine_similarity(query, all_embeddings)
top_matches = np.argsort(-sims)[:{{top_k}}]`
  },
  {
    id: 'attention',
    num: 16,
    track: 'Modern AI',
    title: '16. Self-Attention',
    heading: 'Self-Attention & Transformers',
    lede: 'Transformers connect every token to every other token dynamically. Query (Q) meets Key (K), scaled by √d_k and softmaxed to route Value (V) context along 3D attention bridges.',
    archLabel: 'softmax(QKᵀ/√d)V',
    archBlocks: ['Tokens', 'Q, K, V', 'Softmax', 'Context Z'],
    features: [
      ['vector', 'Arched 3D bridges thicken & glow proportionally to attention weights'],
      ['tensor', 'Switch the active focus token to inspect its context routing'],
      ['weights', 'Temperature T sharpens focus onto one token or spreads it broadly']
    ],
    tensors: [
      ['Q, K, V', 'Query / Key / Value', 'Three learned projections per token', '#3d6fc4'],
      ['QKᵀ / √d_k', 'Scaled Dot Logits', 'Pairwise relevance before softmax', '#8a63c9'],
      ['α = softmax', 'Attention Bridges', 'Probability distribution summing to 1.0', '#f86b1d'],
      ['Z = αV', 'Contextualized Token', 'Weighted sum of attended values', '#27a689']
    ],
    steps: [
      'Each monolith represents a token in the sequence <code>["The", "model", "learns", "deep", "patterns", "well"]</code>.',
      'Change <code>focus_token</code> to inspect which words a token attends to most.',
      'Lower <code>temperature</code> to 0.3 to concentrate attention sharply, or raise to 2.0 to smooth it.',
      'Press <b>Run</b> to cycle attention queries across the entire sentence and stream softmax weights.'
    ],
    specs: [
      ['Core Formula', 'Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V'],
      ['Sequence Cost', 'O(N² · d) Pairwise Interactions'],
      ['Parallelism', 'All tokens processed simultaneously'],
      ['Use Case', 'LLMs, Vision Transformers & Multimodal AI']
    ],
    params: [
      range('focus_token', 'token-row', 'Focus Token Index', 0, 5, 1, 2),
      range('temperature', 'attention-arcs', 'Softmax Temp T', 0.2, 2.4, 0.2, 0.8),
      choice('heads', 'attention-arcs', 'Attention Heads', 2, [
        { value: 1, label: '1 Head', code: '1' },
        { value: 2, label: '2 Heads', code: '2' },
        { value: 4, label: '4 Heads', code: '4' }
      ])
    ],
    callouts: [
      callout('part:token-row', 'tensor', 'Token Monoliths (Q·K·V)', '6 sequence tokens carrying Q, K, V cubes.', -440, -230, 'right', '#3d6fc4'),
      callout('part:attention-arcs', 'vector', 'Attention Bridges αᵢⱼ', 'Thickness equals exact softmax weight.', 160, -220, 'left', '#f86b1d')
    ],
    code: `import torch.nn.functional as F

q_idx = {{focus_token}}
temp = {{temperature}}
heads = {{heads}}

scores = (Q[q_idx] @ K.T) / (np.sqrt(d_k) * temp)
weights = F.softmax(scores, dim=-1)
context = weights @ V`
  }
];
