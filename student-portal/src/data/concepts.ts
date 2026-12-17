import type { Concept, PracticeDrill, QuizQuestion, SymbolMeaning } from '@/lib/types';

export const CONCEPTS: Concept[] = [
  {
    id: 'matrices',
    sem: 1,
    col: 0,
    course: 'MATH-1',
    domain: 'Linear Algebra',
    category: 'Core Math',
    title: 'Matrices & Matrix Multiplication',
    summary:
      'Linear transformations that map input vectors into new spaces and batch thousands of neural network weighted sums simultaneously.',
    prereqs: [],
    vizType: 'pca',
    coreConcepts: [
      {
        title: 'Rows as Neurons',
        desc: "Each row of a weight matrix computes one neuron's weighted sum over the input features.",
      },
      {
        title: 'Shape Alignment',
        desc: 'For (m × n) @ (n × p), inner dimensions must match to yield an (m × p) output.',
      },
      {
        title: 'Batched Forward Passes',
        desc: 'GPUs execute matrix-matrix products in parallel, turning loops over samples into one op.',
      },
    ],
    mathFormula: 'y = Wx + b,   (AB)_ij = Σ_k A_ik B_kj',
    mathLatex: String.raw`y = Wx + b, \quad (AB)_{ij} = \sum_{k} A_{ik} B_{kj}`,
    mlFormula: 'Z^[l] = W^[l] A^[l-1] + b^[l]',
    mlLatex: String.raw`Z^{[l]} = W^{[l]} A^{[l-1]} + b^{[l]}`,
    explanations: {
      intuition:
        'Think of a matrix as a machine that rotates, stretches, or squashes a grid of vectors. In deep learning, each row of the weight matrix acts as a single neuron checking for a specific pattern in your input data.',
      balanced:
        "A dense neural network layer is literally an affine transformation Z = XW + b. Matrix multiplication packs every neuron's dot product across an entire mini-batch of samples into a single GPU-accelerated operation.",
      exam:
        'For W ∈ ℝ^(m×n) and x ∈ ℝ^n, the linear map T(x) = Wx transforms basis vectors e_j to columns of W. Associativity (AB)C = A(BC) lets frameworks reorder multiplications to minimize FLOPs and memory bandwidth.',
    },
    code: `import numpy as np

X = np.random.randn(32, 128)   # Batch of 32 samples, 128 features
W = np.random.randn(128, 64)   # Layer mapping 128 → 64 neurons
b = np.zeros((1, 64))          # Bias broadcast across batch

Z = X @ W + b                  # Output shape: (32, 64)`,
    codeNotes:
      'X @ W computes 32 × 64 = 2,048 dot products simultaneously without any Python for-loop.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 2.2 — Matrices & Matrix Multiplication',
        focus: 'Focus on row/column interpretations and invertibility.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Book',
        source: 'Introduction to Linear Algebra (Gilbert Strang)',
        ref: 'Ch. 2.4 — Rules for Matrix Operations',
        focus: 'Review the four ways to multiply two matrices.',
        url: 'https://math.mit.edu/~gs/linearalgebra/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Essence of Linear Algebra',
        ref: 'Ep. 4: Matrix Multiplication as Composition',
        focus: '0:00–6:30 visual intuition of applying one transform after another.',
        url: 'https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab',
      },
    ],
  },
  {
    id: 'chain-rule',
    sem: 1,
    col: 0,
    course: 'MATH-1',
    domain: 'Multivariable Calculus',
    category: 'Core Math',
    title: 'Chain Rule & Total Derivatives',
    summary:
      'If A changes B and B changes C, multiply the local rates of change along every path to measure how A affects C.',
    prereqs: [],
    vizType: 'activation',
    coreConcepts: [
      {
        title: 'Composite Functions',
        desc: 'Neural nets are deeply nested compositions f_L(...f_2(f_1(x))).',
      },
      {
        title: 'Product Along Paths',
        desc: 'Local derivatives multiply together as you walk backward from loss to weights.',
      },
      {
        title: 'Sum Over Branches',
        desc: 'If a variable feeds into two nodes, add the gradient arriving from each branch.',
      },
    ],
    mathFormula: 'dy/dx = (dy/du) · (du/dx)',
    mathLatex: String.raw`\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}`,
    mlFormula: '∂L/∂W^[1] = (∂L/∂a^[L]) · (∂a^[L]/∂z^[L]) · ... · (∂z^[1]/∂W^[1])',
    mlLatex: String.raw`\frac{\partial L}{\partial W^{[1]}} = \frac{\partial L}{\partial a^{[L]}} \cdot \frac{\partial a^{[L]}}{\partial z^{[L]}} \cdots \frac{\partial z^{[1]}}{\partial W^{[1]}}`,
    explanations: {
      intuition:
        'Picture interlocking gears. If gear A turns gear B twice as fast, and gear B turns gear C three times as fast, turning A causes C to spin 2 × 3 = 6 times as fast. Backpropagation is just this gear ratio rule in reverse.',
      balanced:
        'Deep networks compose linear layers and nonlinear activations. The chain rule lets us compute the exact sensitivity of the final loss L with respect to any early weight by multiplying local derivatives backward.',
      exam:
        'For z = f(u(t), v(t)), the total derivative is dz/dt = (∂z/∂u)(du/dt) + (∂z/∂v)(dv/dt). In computational DAGs, reverse-mode differentiation sums products over all directed paths from node i to the scalar loss.',
    },
    code: `# Simple 1-neuron computational graph: y_hat = w * x, L = (y_hat - y)^2
x, y, w = 2.0, 5.0, 1.5

y_hat = w * x              # Forward step 1
err = y_hat - y            # Forward step 2
loss = err ** 2            # Forward step 3

dL_derr = 2.0 * err        # Local derivative 1
derr_dw = x                # Local derivative 2
dL_dw = dL_derr * derr_dw  # Chain rule product`,
    codeNotes:
      'Notice we store err and x from the forward pass because local derivatives depend on them.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 5.2.2 — Chain Rule',
        focus: 'Pay attention to how multivariable paths add together.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Essence of Calculus',
        ref: 'Ep. 4: Visualizing the Chain Rule',
        focus: 'Watch the three-number-line analogy for multiplying slopes.',
        url: 'https://www.youtube.com/playlist?list=PLZHQObOWTQDMsr9K-rj53DwVRMYO3t5Yr',
      },
    ],
    quiz: [
      {
        q: 'If y = f(g(x)), what is the derivative dy/dx according to the chain rule?',
        opts: ["f'(x) + g'(x)", "f'(g(x)) · g'(x)", "f'(x) / g'(x)", "f(g'(x))"],
        ans: 1,
        rootId: 'chain-rule',
        explain:
          'Local rates multiply together through composite functions: outer derivative evaluated at inner function, times inner derivative.',
      },
      {
        q: 'When a variable x splits into two branches u and v that both affect loss L, how is ∂L/∂x computed?',
        opts: [
          'Take the maximum of both branches',
          'Multiply both branches together',
          'Add the gradient from both paths',
          'Ignore the smaller branch',
        ],
        ans: 2,
        rootId: 'chain-rule',
        explain:
          'The multivariable total derivative sums contributions across every outgoing path from x to L.',
      },
      {
        q: 'If you multiply twenty consecutive activation slopes each equal to 0.2, what happens to the gradient?',
        opts: [
          'It stays close to 0.2',
          'It shrinks exponentially to ~10⁻¹⁴ (vanishing)',
          'It explodes to infinity',
          'It turns negative',
        ],
        ans: 1,
        rootId: 'chain-rule',
        explain:
          '0.2^20 ≈ 1.05 × 10⁻¹⁴, which is why deep sigmoid networks suffer from vanishing gradients.',
      },
    ],
  },
  {
    id: 'jacobians',
    sem: 1,
    col: 0,
    course: 'MATH-1',
    domain: 'Multivariable Calculus',
    category: 'Core Math',
    title: 'Jacobians',
    summary:
      'A structured table of every partial derivative of every output with respect to every input for vector-to-vector mappings.',
    prereqs: ['matrices', 'chain-rule'],
    vizType: 'activation',
    coreConcepts: [
      {
        title: 'Vector-to-Vector Slope',
        desc: 'Generalizes the scalar derivative to functions mapping ℝ^n → ℝ^m.',
      },
      {
        title: 'Local Linearization',
        desc: 'Zooming in on any smooth vector function makes it look like multiplication by J.',
      },
      {
        title: 'Vector-Jacobian Products',
        desc: 'Autograd avoids building huge full Jacobians by directly computing v^T J.',
      },
    ],
    mathFormula: 'J_ij = ∂f_i / ∂x_j,   J ∈ ℝ^(m×n)',
    mathLatex: String.raw`J_{ij} = \frac{\partial f_i}{\partial x_j}, \quad J \in \mathbb{R}^{m \times n}`,
    mlFormula: '∂L/∂x = (J_f(x))^T · (∂L/∂y)',
    mlLatex: String.raw`\frac{\partial L}{\partial x} = \left(J_f(x)\right)^T \cdot \frac{\partial L}{\partial y}`,
    explanations: {
      intuition:
        'If a single layer takes 4 numbers and outputs 4 numbers, the Jacobian is the 4×4 sensitivity chart telling you how much each output wiggles when you nudge each input.',
      balanced:
        'In modern frameworks like PyTorch, backward() never allocates the full Jacobian matrix explicitly. Instead, it multiplies the upstream gradient vector by the Jacobian transpose (a Vector-Jacobian Product).',
      exam:
        'For f: ℝ^n → ℝ^m, the multivariable chain rule states J_(g∘f)(x) = J_g(f(x)) · J_f(x). Notice the matrix order matches reverse-mode accumulation when transposed.',
    },
    code: `import numpy as np

# Jacobian of Softmax: J = diag(s) - outer(s, s)
s = np.array([0.7, 0.2, 0.1])
J_softmax = np.diag(s) - np.outer(s, s)
print(J_softmax.round(3))`,
    codeNotes:
      'Off-diagonal entries are negative because boosting one probability pushes the others down.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 5.3 — Gradients of Vector-Valued Functions',
        focus: 'Verify numerator vs. denominator layout conventions.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'Khan Academy — Multivariable Calculus',
        ref: 'The Jacobian Matrix',
        focus: 'Covers intuition of local area/volume scaling.',
        url: 'https://www.khanacademy.org/math/multivariable-calculus',
      },
    ],
  },
  {
    id: 'eigenvalues',
    sem: 1,
    col: 0,
    course: 'MATH-1',
    domain: 'Linear Algebra',
    category: 'Core Math',
    title: 'Eigenvalues & Eigenvectors',
    summary:
      'Special directions that a matrix stretches or shrinks without rotating — the mathematical backbone of PCA and stability analysis.',
    prereqs: ['matrices'],
    vizType: 'pca',
    coreConcepts: [
      {
        title: 'Invariant Directions',
        desc: 'Eigenvectors stay on their original span line after transformation.',
      },
      {
        title: 'Stretch Factor (λ)',
        desc: 'The eigenvalue tells you whether the direction is stretched, flipped, or collapsed.',
      },
      {
        title: 'Spectral Theorem',
        desc: 'Symmetric covariance matrices always have real eigenvalues and orthogonal eigenvectors.',
      },
    ],
    mathFormula: 'A v = λ v,   det(A - λI) = 0',
    mathLatex: String.raw`A v = \lambda v, \quad \det(A - \lambda I) = 0`,
    mlFormula: 'Σ v_i = λ_i v_i   (PCA Maximum Variance Axes)',
    mlLatex: String.raw`\Sigma v_i = \lambda_i v_i \quad \text{(PCA Maximum Variance Axes)}`,
    explanations: {
      intuition:
        'When a matrix transforms space, most vectors get knocked off their line. Eigenvectors are the stubborn arrows that stay pointing along their exact line — they only scale longer or shorter by λ.',
      balanced:
        "In ML, the eigenvectors of a dataset's covariance matrix point along the directions of maximum spread (principal components), and their eigenvalues tell you exactly how much variance each axis captures.",
      exam:
        'Solve the characteristic polynomial det(A − λI) = 0 for eigenvalues λ, then solve (A − λI)v = 0 for eigenvectors. For real symmetric Σ = Σ^T, Σ = QΛQ^T with orthogonal Q.',
    },
    code: `import numpy as np

A = np.array([[3.0, 1.0],
              [1.0, 2.0]])
eigvals, eigvecs = np.linalg.eigh(A)  # Optimized for symmetric matrices
print("Eigenvalues:", eigvals)`,
    codeNotes:
      'Use np.linalg.eigh() for symmetric covariance matrices to guarantee real outputs.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 4.2 — Eigenvalues and Eigenvectors',
        focus: 'Review diagonalization and symmetric matrices.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Essence of Linear Algebra',
        ref: 'Ep. 14: Eigenvectors and Eigenvalues',
        focus: 'Best geometric intuition for 2D/3D invariant axes.',
        url: 'https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab',
      },
    ],
    quiz: [
      {
        q: 'What defines an eigenvector v of a square matrix A?',
        opts: [
          'Av = 0 always',
          'Av is a scalar multiple λv (no rotation)',
          'v has length 0',
          'A + v = λv',
        ],
        ans: 1,
        rootId: 'eigenvalues',
        explain:
          'Multiplying an eigenvector by A only scales it by the eigenvalue λ without knocking it off its line.',
      },
      {
        q: 'Why do covariance matrices in PCA always yield perpendicular eigenvectors?',
        opts: [
          'They are diagonal',
          'They are real and symmetric',
          'They contain only 0s and 1s',
          'They have determinant 1',
        ],
        ans: 1,
        rootId: 'eigenvalues',
        explain: 'By the Spectral Theorem, any real symmetric matrix admits an orthonormal eigenbasis.',
      },
      {
        q: 'If a matrix has an eigenvalue λ = 0, what does that imply?',
        opts: [
          'The matrix is the identity',
          'Space is collapsed along that eigenvector (non-invertible)',
          'All vectors double in length',
          'It is orthogonal',
        ],
        ans: 1,
        rootId: 'eigenvalues',
        explain: 'λ = 0 means det(A) = 0, so the matrix squashes at least one dimension to zero.',
      },
    ],
  },
  {
    id: 'gradient',
    sem: 2,
    col: 1,
    course: 'MATH-2',
    domain: 'Multivariable Calculus',
    category: 'Core Math',
    title: 'Gradient & Directional Derivative',
    summary:
      'A vector of partial derivatives pointing in the direction of steepest uphill climb on a multivariable surface.',
    prereqs: ['chain-rule'],
    vizType: 'gd',
    coreConcepts: [
      {
        title: 'Steepest Ascent',
        desc: '∇f points directly uphill; walking opposite (-∇f) descends fastest.',
      },
      {
        title: 'Perpendicular to Contours',
        desc: 'The gradient vector is always orthogonal to level-set contour lines.',
      },
      {
        title: 'Directional Projection',
        desc: 'Rate of climb along any unit vector u equals the dot product ∇f · u.',
      },
    ],
    mathFormula: '∇f(x) = [∂f/∂x_1, ∂f/∂x_2, ..., ∂f/∂x_n]^T',
    mathLatex: String.raw`\nabla f(x) = \left[\frac{\partial f}{\partial x_1}, \frac{\partial f}{\partial x_2}, \dots, \frac{\partial f}{\partial x_n}\right]^T`,
    mlFormula: 'θ_{t+1} = θ_t − η ∇_θ L(θ_t)',
    mlLatex: String.raw`\theta_{t+1} = \theta_t - \eta \nabla_\theta L(\theta_t)`,
    explanations: {
      intuition:
        'Imagine standing blindfolded on a foggy mountain. The gradient is your compass pointing straight uphill. To reach the bottom valley (minimum error), you always take a step in the exact opposite direction.',
      balanced:
        'The directional derivative D_u f = ∇f · u measures slope along any unit direction u. By Cauchy-Schwarz, slope is most negative when u points along −∇f.',
      exam:
        'D_u f(x) = lim_{h→0} (f(x+hu)−f(x))/h = ∇f(x)^T u = ||∇f(x)|| cos(θ). Minimized at θ = π (u = −∇f / ||∇f||).',
    },
    code: `import numpy as np

def loss(w):      return w[0]**2 + 3 * w[1]**2
def grad_loss(w): return np.array([2*w[0], 6*w[1]])

w = np.array([3.0, -2.0])
w_next = w - 0.1 * grad_loss(w)  # Step opposite the gradient`,
    codeNotes:
      'Notice the y-axis slope is 3× steeper, so the gradient pushes harder on w[1].',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 5.2 — Partial Derivatives & Gradients',
        focus: 'Connect row-vector gradients with directional slopes.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'Khan Academy — Multivariable Calculus',
        ref: 'Gradient & Directional Derivatives',
        focus: 'Clear contour map visualizations.',
        url: 'https://www.khanacademy.org/math/multivariable-calculus',
      },
    ],
  },
  {
    id: 'lagrange',
    sem: 2,
    col: 1,
    course: 'MATH-2',
    domain: 'Optimization',
    category: 'Core Math',
    title: 'Lagrange Multipliers',
    summary:
      'Optimizing an objective function while strictly respecting equality or inequality constraints — essential for SVMs and PCA.',
    prereqs: ['gradient'],
    vizType: 'gd',
    coreConcepts: [
      {
        title: 'Parallel Gradients',
        desc: 'At a constrained optimum, objective and constraint gradients point along the same line.',
      },
      {
        title: 'Dual Formulation',
        desc: 'Turns hard constrained primal problems into clean unconstrained saddle-point searches.',
      },
      {
        title: 'KKT Extension',
        desc: 'Handles inequality constraints (≤) in Support Vector Machines.',
      },
    ],
    mathFormula: 'ℒ(x, λ) = f(x) − λ g(x),   ∇f = λ ∇g',
    mathLatex: String.raw`\mathcal{L}(x, \lambda) = f(x) - \lambda g(x), \quad \nabla f = \lambda \nabla g`,
    mlFormula: 'ℒ(w, α) = ½||w||² − Σ α_i [y_i(w·x_i + b) − 1]',
    mlLatex: String.raw`\mathcal{L}(w, \alpha) = \frac{1}{2}\|w\|^2 - \sum_i \alpha_i \left[y_i(w \cdot x_i + b) - 1\right]`,
    explanations: {
      intuition:
        "If you are hiking along a fenced trail and reach the highest point on the path, the hill's contour line must just kiss the fence — so the uphill direction is perpendicular to the trail.",
      balanced:
        'Both PCA (maximize variance subject to ||v||=1) and SVMs (minimize ||w||² subject to margin ≥ 1) are solved directly using Lagrange multipliers.',
      exam:
        'Stationarity: ∇_x ℒ = 0 and ∇_λ ℒ = 0. For inequality constraints g_i(x) ≤ 0, KKT adds dual feasibility α_i ≥ 0 and complementary slackness α_i g_i(x) = 0.',
    },
    code: `# PCA constrained objective: max v^T Σ v  subject to ||v|| = 1
# ℒ(v, λ) = v^T Σ v - λ(v^T v - 1)  ⇒  ∇_v ℒ = 0  ⇒  Σv = λv
import numpy as np
Sigma = np.array([[2.0, 0.8], [0.8, 1.0]])
eigvals, eigvecs = np.linalg.eigh(Sigma)  # Optimal v is top eigenvector`,
    codeNotes:
      'Lagrange multipliers are the exact bridge that turns PCA into an eigenvalue problem.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 7.2 — Constrained Optimization & Lagrange Multipliers',
        focus: 'Pay attention to primal vs. dual SVM derivations.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'Khan Academy — Multivariable Calculus',
        ref: 'Lagrange Multipliers Visually',
        focus: 'Contour kissing intuition in 5 minutes.',
        url: 'https://www.khanacademy.org/math/multivariable-calculus',
      },
    ],
  },
  {
    id: 'dot-product',
    sem: 3,
    col: 2,
    course: 'MA231TE',
    domain: 'Linear Algebra',
    category: 'Core Math',
    title: 'Dot Product, Norms & Angles',
    summary:
      'Measures geometric alignment and projection between vectors — the fundamental similarity operation behind Transformers and SVMs.',
    prereqs: ['matrices'],
    vizType: 'dot',
    coreConcepts: [
      {
        title: 'Alignment Score',
        desc: 'Positive when vectors point together, zero at 90° (orthogonal), negative when opposite.',
      },
      {
        title: 'Vector Norms',
        desc: 'L2 norm ||x|| measures Euclidean length and powers weight decay regularization.',
      },
      {
        title: 'Cosine Similarity',
        desc: 'Normalizing by lengths compares pure direction independent of magnitude.',
      },
    ],
    mathFormula: 'a · b = Σ a_i b_i = ||a|| ||b|| cos(θ)',
    mathLatex: String.raw`a \cdot b = \sum_i a_i b_i = \|a\|\,\|b\|\cos(\theta)`,
    mlFormula: 'Attention(Q, K, V) = softmax(Q K^T / √d_k) V',
    mlLatex: String.raw`\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V`,
    explanations: {
      intuition:
        'The dot product asks: "How much do these two vectors point in the same direction?" In semantic search and Transformers, word embeddings with aligned meanings produce large dot products.',
      balanced:
        'Dividing a·b by ||a||·||b|| isolates cos(θ) ∈ [-1, 1]. Inside Attention layers, QK^T computes all pairwise token similarities at once.',
      exam:
        'An inner product satisfies symmetry, linearity, and positive-definiteness. Induced norm ||x|| = √⟨x,x⟩ obeys Cauchy-Schwarz: |⟨a,b⟩| ≤ ||a|| ||b||.',
    },
    code: `import numpy as np

a = np.array([1.0, 2.0, 0.5])
b = np.array([0.8, 1.5, 0.6])

dot = a @ b
cos_sim = dot / (np.linalg.norm(a) * np.linalg.norm(b))
print(f"dot={dot:.3f}, cosine_sim={cos_sim:.3f}")`,
    codeNotes:
      'Cosine similarity removes vector length bias when comparing document or token embeddings.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 3.1–3.4 — Norms, Inner Products & Angles',
        focus: 'Focus on orthogonal projections and Cauchy-Schwarz.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Essence of Linear Algebra',
        ref: 'Ep. 9: Dot Products and Duality',
        focus: 'Visualizes dot product as shadow projection onto a unit line.',
        url: 'https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab',
      },
    ],
    quiz: [
      {
        q: 'If two non-zero vectors have a dot product equal to 0, what is the angle between them?',
        opts: ['0° (parallel)', '45°', '90° (orthogonal)', '180° (opposite)'],
        ans: 2,
        rootId: 'dot-product',
        explain: 'Since a·b = ||a||||b||cos(θ), a dot product of 0 means cos(θ) = 0, so θ = 90°.',
      },
      {
        q: 'What is the L2 (Euclidean) norm of the vector v = [3, 4]?',
        opts: ['7', '5', '12', '25'],
        ans: 1,
        rootId: 'dot-product',
        explain: '||v||_2 = √(3² + 4²) = √25 = 5.',
      },
      {
        q: 'How does Transformer self-attention use dot products?',
        opts: [
          'To sort tokens alphabetically',
          'To measure similarity between Query and Key vectors',
          'To invert the embedding matrix',
          'To remove positional encodings',
        ],
        ans: 1,
        rootId: 'dot-product',
        explain:
          'QK^T computes pairwise dot products indicating how strongly each token should attend to every other token.',
      },
    ],
  },
  {
    id: 'bayes',
    sem: 3,
    col: 2,
    course: 'MA231TE',
    domain: 'Probability & Info Theory',
    category: 'Core Math',
    title: "Bayes' Theorem",
    summary:
      'A principled rule for updating prior beliefs after observing new data — underlying Naive Bayes, MAP regularization, and VAEs.',
    prereqs: [],
    vizType: 'softmax',
    coreConcepts: [
      {
        title: 'Prior × Likelihood',
        desc: 'Balances what you believed before seeing data with how well the data fits.',
      },
      {
        title: 'Evidence Normalizer',
        desc: 'P(D) ensures updated posterior probabilities sum cleanly to 1.',
      },
      {
        title: 'MAP = Regularization',
        desc: 'Adding a Gaussian prior on weights produces L2 weight decay.',
      },
    ],
    mathFormula: 'P(H|D) = [ P(D|H) · P(H) ] / P(D)',
    mathLatex: String.raw`P(H \mid D) = \frac{P(D \mid H) \cdot P(H)}{P(D)}`,
    mlFormula: 'θ_MAP = argmax_θ [ log P(D|θ) + log P(θ) ]',
    mlLatex: String.raw`\theta_{\text{MAP}} = \arg\max_\theta \left[\log P(D \mid \theta) + \log P(\theta)\right]`,
    explanations: {
      intuition:
        "If a rare disease test is 99% accurate, a positive result still might be a false alarm when the disease is very rare. Bayes' Theorem prevents you from ignoring the base rate (prior).",
      balanced:
        'In machine learning, Maximum Likelihood (MLE) maximizes P(D|θ), whereas MAP adds the prior P(θ). In log-space, a Gaussian prior literally turns into the λ||θ||² penalty term.',
      exam:
        'P(θ|D) ∝ P(D|θ)P(θ). Taking logarithms preserves the argmax and converts products of i.i.d. sample likelihoods into numerically stable sums.',
    },
    code: `# Medical test Bayes update
prior = 0.01          # 1% base rate
sensitivity = 0.99    # P(+ | disease)
false_pos = 0.05      # P(+ | healthy)

evidence = (sensitivity * prior) + (false_pos * (1 - prior))
posterior = (sensitivity * prior) / evidence
print(f"P(disease | +) = {posterior:.1%}")`,
    codeNotes: 'Even with a 99% sensitive test, low prior makes the posterior only ~16.7%.',
    resources: [
      {
        type: 'Book',
        source: 'A First Course in Probability (Sheldon Ross)',
        ref: "Ch. 3.3 — Bayes' Formula",
        focus: 'Work through base-rate fallacy examples.',
        url: 'https://www.pearson.com/',
        needsReview: true,
      },
      {
        type: 'Video',
        source: '3Blue1Brown',
        ref: 'Bayes Theorem: The Geometry of Changing Beliefs',
        focus: 'Area-splitting square visualization makes priors intuitive.',
        url: 'https://www.youtube.com/watch?v=HZGCoVF3YvM',
      },
    ],
    quiz: [
      {
        q: "In Bayes' Theorem P(H|D) = P(D|H)P(H) / P(D), what is P(H) called?",
        opts: ['Posterior', 'Prior probability', 'Likelihood', 'Loss'],
        ans: 1,
        rootId: 'bayes',
        explain: 'P(H) represents your initial belief in hypothesis H before observing evidence D.',
      },
      {
        q: 'Adding a Gaussian prior P(w) ~ N(0, σ²) in MAP estimation is equivalent to what ML technique?',
        opts: [
          'Dropout',
          'L2 regularization (Weight Decay)',
          'Batch Normalization',
          'ReLU clipping',
        ],
        ans: 1,
        rootId: 'bayes',
        explain: '-log(exp(-||w||² / 2σ²)) adds a quadratic penalty proportional to ||w||².',
      },
      {
        q: 'Why do ML engineers maximize log P(D|θ) instead of raw P(D|θ)?',
        opts: [
          'Logs turn tiny probability products into stable sums',
          'Logs make probabilities negative',
          'Logs eliminate the prior',
          'Logs remove variance',
        ],
        ans: 0,
        rootId: 'bayes',
        explain:
          'Multiplying thousands of probabilities underflows to 0.0 in floating point; summing logs stays numerically safe.',
      },
    ],
  },
  {
    id: 'random-vars',
    sem: 3,
    col: 2,
    course: 'MA231TE',
    domain: 'Probability & Info Theory',
    category: 'Core Math',
    title: 'Random Variables & Distributions',
    summary:
      'Mean, variance, and probability distributions (Gaussian, Bernoulli, Categorical) that describe data uncertainty and model outputs.',
    prereqs: ['bayes'],
    vizType: 'pca',
    coreConcepts: [
      {
        title: 'Expectation & Variance',
        desc: 'E[X] finds the center of mass; Var(X) measures typical squared spread.',
      },
      {
        title: 'Gaussian Standardization',
        desc: 'Zero-mean, unit-variance features stabilize gradient descent and BatchNorm.',
      },
      {
        title: 'Entropy & KL Divergence',
        desc: "Measures how far a model's predicted distribution q drifts from true data p.",
      },
    ],
    mathFormula: 'E[X] = Σ x P(x),   Var(X) = E[(X − μ)²]',
    mathLatex: String.raw`\mathbb{E}[X] = \sum x P(x), \quad \text{Var}(X) = \mathbb{E}[(X - \mu)^2]`,
    mlFormula: 'H(p, q) = −E_{x~p}[ log q(x) ]',
    mlLatex: String.raw`H(p, q) = -\mathbb{E}_{x \sim p}\left[\log q(x)\right]`,
    explanations: {
      intuition:
        'Variance tells you how wildly a dataset bounces around its average. Techniques like Xavier initialization and BatchNorm exist purely to keep layer outputs at mean 0 and variance 1 so learning stays calm.',
      balanced:
        'Neural network outputs parameterize distributions: Linear predicts Gaussian mean, Sigmoid predicts Bernoulli probability, and Softmax predicts Categorical probabilities.',
      exam:
        "Linearity: E[aX + bY] = aE[X] + bE[Y]. For independent X, Y: Var(aX + bY) = a²Var(X) + b²Var(Y). D_KL(p||q) ≥ 0 by Gibbs' inequality.",
    },
    code: `import numpy as np

x = np.random.normal(loc=5.0, scale=3.0, size=1000)
x_std = (x - x.mean()) / np.sqrt(x.var() + 1e-6)  # BatchNorm-style scaling
print(f"mean={x_std.mean():.3f}, var={x_std.var():.3f}")`,
    codeNotes: 'Adding epsilon (1e-6) prevents division by zero if a batch has zero variance.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 6.4–6.5 — Summary Statistics & Gaussian Distribution',
        focus: 'Focus on multivariate Gaussian covariance shapes.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'StatQuest with Josh Starmer',
        ref: 'Expected Value, Variance & Covariance',
        focus: 'Fast, visual breakdowns of statistical intuition.',
        url: 'https://www.youtube.com/@statquest',
      },
    ],
  },
  {
    id: 'grad-descent',
    sem: 4,
    col: 3,
    course: 'AI244AI',
    domain: 'Optimization',
    category: 'AI & ML',
    title: 'Gradient Descent',
    summary:
      'Training a model means walking downhill on the error surface, one small learning-rate step at a time, opposite the gradient.',
    prereqs: ['gradient', 'lagrange'],
    vizType: 'gd',
    coreConcepts: [
      {
        title: 'Learning Rate (η)',
        desc: 'Too small crawls slowly; too large overshoots the valley and diverges.',
      },
      {
        title: 'Mini-Batch SGD',
        desc: 'Estimates gradients on small batches for speed and helpful regularization noise.',
      },
      {
        title: 'Momentum & Adam',
        desc: 'Smooths noisy oscillations across steep narrow valleys using moving averages.',
      },
    ],
    mathFormula: 'w_{t+1} = w_t − η ∇L(w_t)',
    mathLatex: String.raw`w_{t+1} = w_t - \eta \nabla L(w_t)`,
    mlFormula: 'm_t = β_1 m_{t-1} + (1−β_1)g_t   (Adam)',
    mlLatex: String.raw`m_t = \beta_1 m_{t-1} + (1 - \beta_1)g_t \quad \text{(Adam)}`,
    explanations: {
      intuition:
        'Imagine rolling a ball down a bumpy bowl. The learning rate controls how big a stride you take each step. If your stride is too huge, you bounce higher up the opposite wall and never settle at the bottom.',
      balanced:
        'For convex functions with L-Lipschitz gradients, gradient descent converges to the global minimum if η < 2/L. Deep networks use SGD with momentum or Adam to navigate ravines and saddle points.',
      exam:
        'Taylor expansion: L(w − η∇L) ≈ L(w) − η||∇L||² + (η²/2)∇L^T H ∇L. Choosing η sufficiently small guarantees monotonic loss reduction.',
    },
    code: `w = 4.0       # Initial weight
lr = 0.2      # Learning rate η
for step in range(15):
    grad = 2 * w              # Derivative of L(w) = w^2
    w = w - lr * grad         # Downhill update
print(f"Converged weight: {w:.5f}")`,
    codeNotes: 'Try setting lr = 1.05 on paper: w flips sign and grows larger every single step!',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow, Bengio & Courville)',
        ref: 'Ch. 4.3 — Gradient-Based Optimization',
        focus: 'Understand conditioning and saddle points.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Neural Networks',
        ref: 'Ep. 2: Gradient Descent, How Neural Networks Learn',
        focus: 'Iconic visualization of weights rolling down a cost valley.',
        url: 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
      },
    ],
    quiz: [
      {
        q: 'What happens if the learning rate η is set too high on a quadratic loss surface?',
        opts: [
          'It converges instantaneously',
          'It overshoots the valley and oscillates or diverges',
          'The gradient turns to zero',
          'The loss becomes convex',
        ],
        ans: 1,
        rootId: 'gradient',
        explain: 'Excessive step sizes jump past the minimum to higher walls on the opposite side.',
      },
      {
        q: 'Why do we subtract η∇L(w) instead of adding it?',
        opts: [
          'Because ∇L points uphill toward maximum loss',
          'Because weights must be negative',
          'Because η is negative',
          'To make the matrix diagonal',
        ],
        ans: 0,
        rootId: 'gradient',
        explain:
          'The gradient points in the direction of steepest ascent, so minimizing loss requires moving in the opposite direction.',
      },
      {
        q: 'Why does mini-batch SGD often work better than full-batch gradient descent in deep learning?',
        opts: [
          'It eliminates the need for a learning rate',
          'It updates faster per epoch and adds noise that escapes shallow local minima',
          'It never needs derivatives',
          'It computes exact Hessians',
        ],
        ans: 1,
        rootId: 'random-vars',
        explain: 'Mini-batches fit GPU memory and introduce beneficial stochastic variance.',
      },
    ],
  },
  {
    id: 'perceptron',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Perceptron & the LMS Rule',
    summary:
      'A single artificial neuron: computes a dot product with weights, adds a bias, and nudges weights after each prediction mistake.',
    prereqs: ['dot-product', 'grad-descent'],
    vizType: 'dot',
    coreConcepts: [
      {
        title: 'Linear Decision Boundary',
        desc: 'Splits feature space with a straight hyperplane w·x + b = 0.',
      },
      {
        title: 'Error-Driven Updates',
        desc: 'Adjusts weights proportional to (target − prediction) × input.',
      },
      {
        title: 'The XOR Limitation',
        desc: 'Cannot separate non-linear patterns like XOR — motivating hidden layers.',
      },
    ],
    mathFormula: 'y = sign(w^T x + b),   Δw = η(t − y)x',
    mathLatex: String.raw`y = \text{sign}(w^T x + b), \quad \Delta w = \eta(t - y)x`,
    mlFormula: 'w_{t+1} = w_t + η(y_true − ŷ)x',
    mlLatex: String.raw`w_{t+1} = w_t + \eta(y_{\text{true}} - \hat{y})x`,
    explanations: {
      intuition:
        'A single neuron acts like a simple judge assigning positive or negative scores to clues. Whenever it gets a verdict wrong, it tilts its dividing line slightly toward the misclassified example.',
      balanced:
        'The Least Mean Squares (LMS / Widrow-Hoff) rule minimizes mean squared error using stochastic gradient descent on a linear neuron before applying a hard threshold.',
      exam:
        'Objective E(w) = ½(d − w^T x)². Taking −η∇_w E gives w ← w + η(d − w^T x)x. Perceptron Convergence Theorem guarantees termination on linearly separable data.',
    },
    code: `import numpy as np
w = np.array([0.2, -0.1])
b, lr = 0.0, 0.1
x, y_true = np.array([1.0, 2.0]), 1.0

y_pred = w @ x + b
error = y_true - y_pred
w += lr * error * x     # LMS weight nudge
b += lr * error`,
    codeNotes: 'When error is zero, no weight update occurs.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 6.1 — Example: Learning XOR',
        focus: 'See why a single linear unit fails on XOR and how 1 hidden layer fixes it.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Neural Networks',
        ref: 'Ep. 1: But What is a Neural Network?',
        focus: 'Clear introduction to weighted sums and biases.',
        url: 'https://www.youtube.com/watch?v=aircAruvnKk',
      },
    ],
    quiz: [
      {
        q: 'Why can a single-layer Perceptron NOT solve the XOR problem?',
        opts: [
          'It has too many weights',
          'XOR is not linearly separable by a single hyperplane',
          'It requires negative learning rates',
          'Dot products fail on binary inputs',
        ],
        ans: 1,
        rootId: 'dot-product',
        explain: 'No single straight line can separate (0,0),(1,1) from (0,1),(1,0).',
      },
      {
        q: 'In the LMS update w ← w + η(t − y)x, when do the weights stop changing?',
        opts: [
          'When η = 1',
          'When prediction error (t − y) equals 0',
          'When x is positive',
          'After exactly 10 steps',
        ],
        ans: 1,
        rootId: 'grad-descent',
        explain: 'Zero error produces a zero gradient update.',
      },
      {
        q: 'Geometrically, what is the role of the bias term b in w·x + b = 0?',
        opts: [
          'It rotates the line',
          'It shifts the decision boundary away from the origin',
          'It scales the learning rate',
          'It normalizes outputs to 1',
        ],
        ans: 1,
        rootId: 'dot-product',
        explain: 'Without b, the hyperplane is forced to pass through (0, 0).',
      },
    ],
  },
  {
    id: 'backprop',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Backpropagation',
    summary:
      "Sending the error backwards through the network with the chain rule to find every weight's exact share of the blame.",
    prereqs: ['chain-rule', 'jacobians', 'matrices', 'grad-descent'],
    vizType: 'backprop',
    coreConcepts: [
      {
        title: '1. Forward Pass Caches Nodes',
        desc: "Backprop saves every layer's intermediate activations (z, a) during the forward run.",
      },
      {
        title: '2. Backward Rule: Upstream × Local',
        desc: 'Each node receives error signal δ from above and multiplies it by its local slope.',
      },
      {
        title: '3. Repeated Slopes < 1 Shrink',
        desc: 'Multiplying sigmoid slopes ≤ 0.25 across depth shrinks gradients exponentially.',
      },
    ],
    mathFormula: "δ^[l] = ((W^[l+1])^T δ^[l+1]) ⊙ f'(z^[l])",
    mathLatex: String.raw`\delta^{[l]} = \left((W^{[l+1]})^T \delta^{[l+1]}\right) \odot f'(z^{[l]})`,
    mlFormula: '∂L/∂W^[l] = δ^[l] (a^[l-1])^T',
    mlLatex: String.raw`\frac{\partial L}{\partial W^{[l]}} = \delta^{[l]} \left(a^{[l-1]}\right)^T`,
    explanations: {
      intuition:
        'Think of a corporate team where a product fails. Backpropagation starts at the final mistake and asks each layer: "How much did you contribute to this error?" Every weight receives an exact blame score and nudges itself accordingly.',
      balanced:
        'Backpropagation is reverse-mode automatic differentiation. The forward pass caches intermediate z and a values so the backward pass can compute all layer gradients in a single sweep from output back to input.',
      exam:
        "Output error: δ^L = ∇_a L ⊙ σ'(z^L). Hidden recursion: δ^l = ((W^{l+1})^T δ^{l+1}) ⊙ σ'(z^l). Parameter grads: ∂L/∂W^l = δ^l (a^{l-1})^T and ∂L/∂b^l = δ^l.",
    },
    code: `import numpy as np

# One backward step through a dense layer + ReLU
relu_grad = (z > 0).astype(float)          # Cached forward z
delta = dL_da * relu_grad                  # Upstream × local slope

dW = (delta @ a_prev.T) / batch_size       # Weight gradient
db = delta.mean(axis=1, keepdims=True)     # Bias gradient
dL_da_prev = W.T @ delta                   # Pass error to previous layer`,
    codeNotes:
      'Notice W.T (transpose of weights) routes error signals backward to the previous layer.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 6.5 — Back-Propagation and Other Differentiation Algorithms',
        focus: 'Study the computational graph reverse-mode recursion.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: 'Andrej Karpathy — Neural Networks: Zero to Hero',
        ref: 'The Spelled-Out Intro to Neural Networks & Backprop (micrograd)',
        focus: 'Builds a complete autograd engine from scratch in Python.',
        url: 'https://www.youtube.com/watch?v=VMj-3S1tku0',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Neural Networks',
        ref: 'Ep. 3 & 4: What is Backpropagation Really Doing?',
        focus: 'Intuitive visualization of nudging activations and weights.',
        url: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
      },
    ],
    quiz: [
      {
        q: 'Why does backpropagation store intermediate layer values during the forward pass?',
        opts: [
          'To draw prettier charts',
          "Because local derivatives like σ'(z) and x depend on forward values",
          'To sort the weights',
          'Only for CNNs',
        ],
        ans: 1,
        rootId: 'chain-rule',
        explain:
          'You cannot evaluate the derivative of an activation or weight gradient without knowing the cached inputs z and a.',
      },
      {
        q: "In δ^[l] = ((W^[l+1])^T δ^[l+1]) ⊙ f'(z^[l]), what does the symbol ⊙ mean?",
        opts: [
          'Matrix multiplication',
          'Element-wise (Hadamard) multiplication',
          'Division',
          'Dot product into one number',
        ],
        ans: 1,
        rootId: 'matrices',
        explain:
          "Each neuron's upstream error is multiplied element-wise by its own activation derivative.",
      },
      {
        q: "What happens if every activation slope f'(z) along a 20-layer chain is around 0.2?",
        opts: [
          'Gradients explode to infinity',
          'Gradients shrink exponentially toward zero (vanishing gradient)',
          'Training runs 20× faster',
          'Weights become orthogonal',
        ],
        ans: 1,
        rootId: 'chain-rule',
        explain: '0.2^20 ≈ 10⁻¹⁴, meaning the earliest layers essentially stop learning.',
      },
    ],
  },
  {
    id: 'activations',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Activation Functions & Vanishing Gradients',
    summary:
      'The non-linear bends (ReLU, sigmoid, tanh) that let networks learn curves — and why the wrong slope kills learning in deep nets.',
    prereqs: ['backprop', 'chain-rule'],
    vizType: 'activation',
    coreConcepts: [
      {
        title: 'Why Non-Linearity?',
        desc: 'Without activations, stacking 100 linear layers collapses into 1 single matrix.',
      },
      {
        title: 'Sigmoid Saturation',
        desc: "Max slope σ'(0) = 0.25 shrinks backpropagated error across many layers.",
      },
      {
        title: 'ReLU Rescue',
        desc: 'Constant derivative 1 for positive inputs lets gradients flow deeply without decay.',
      },
    ],
    mathFormula: "σ'(z) = σ(z)(1 − σ(z)) ≤ 0.25,   ReLU'(z) = 1 (z > 0)",
    mathLatex: String.raw`\sigma'(z) = \sigma(z)(1 - \sigma(z)) \le 0.25, \quad \text{ReLU}'(z) = 1 \text{ for } z > 0`,
    mlFormula: "∂L/∂W^[1] ∝ ∏ f'(z^[l]) W^[l]",
    mlLatex: String.raw`\frac{\partial L}{\partial W^{[1]}} \propto \prod_l f'(z^{[l]}) W^{[l]}`,
    explanations: {
      intuition:
        'If every layer only multiplied by matrices, the entire network could only draw straight lines. Activations bend the space like folded paper. ReLU is preferred because its slope stays 1 instead of flattening out like sigmoid.',
      balanced:
        'Sigmoid maps inputs to (0,1), useful for binary probability outputs, but its derivative peaks at 0.25. In deep hidden layers, ReLU(z) = max(0,z) prevents exponential vanishing gradients.',
      exam:
        "Prove σ'(z) = σ(z)(1−σ(z)). Set second derivative to zero to show maximum occurs at z=0 where σ(0)=0.5 ⇒ σ'(0)=0.25.",
    },
    code: `import numpy as np

z = np.array([-2.0, -0.5, 0.0, 1.5, 3.0])
sigmoid = 1 / (1 + np.exp(-z))
sig_grad = sigmoid * (1 - sigmoid)
relu_grad = (z > 0).astype(float)
print("Sigmoid grad:", sig_grad.round(3))
print("ReLU grad:   ", relu_grad)`,
    codeNotes: 'Notice how ReLU maintains a healthy 1.0 gradient even when z is very large.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 6.3 — Hidden Units',
        focus: 'Compare ReLU, Leaky ReLU, sigmoid, and tanh.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: 'Andrej Karpathy',
        ref: 'Building makemore Part 3: Activations & Gradients',
        focus: 'Shows live histograms of saturating tanh neurons.',
        url: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
      },
    ],
  },
  {
    id: 'softmax',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Softmax & Cross-Entropy Loss',
    summary:
      'Turn raw logit scores into probabilities that sum to 1, then punish the model by how surprised it was by the true answer.',
    prereqs: ['random-vars', 'jacobians', 'backprop'],
    vizType: 'softmax',
    coreConcepts: [
      {
        title: 'Exponentiate & Normalize',
        desc: 'Softmax turns arbitrary real numbers into valid positive probabilities summing to 1.',
      },
      {
        title: 'Max-Shift Stability',
        desc: 'Subtracting max(z) prevents exp(z) from overflowing to NaN without changing output.',
      },
      {
        title: 'Clean Combined Gradient',
        desc: 'Softmax + Cross-Entropy Jacobian collapses cleanly into p − y.',
      },
    ],
    mathFormula: 'p_i = e^{z_i} / Σ_j e^{z_j},   L = −Σ y_i log(p_i)',
    mathLatex: String.raw`p_i = \frac{e^{z_i}}{\sum_j e^{z_j}}, \quad L = -\sum_i y_i \log(p_i)`,
    mlFormula: '∂L / ∂z_i = p_i − y_i',
    mlLatex: String.raw`\frac{\partial L}{\partial z_i} = p_i - y_i`,
    explanations: {
      intuition:
        'Softmax acts like a spotlight turning raw class scores into percentages. Cross-Entropy acts like a strict teacher that hands out huge penalties if the model assigns low probability to the true class.',
      balanced:
        'Pairing Softmax with Cross-Entropy cancels out messy exponential terms during backprop, yielding the remarkably simple gradient (predicted probability − true one-hot label).',
      exam:
        'Differentiating L = −log(e^{z_c} / Σ e^{z_j}) = −z_c + log(Σ e^{z_j}) yields ∂L/∂z_c = p_c − 1 and ∂L/∂z_i = p_i for i ≠ c.',
    },
    code: `import numpy as np

def softmax(logits, T=1.0):
    shifted = (logits - np.max(logits)) / T  # Numerical stability
    exps = np.exp(shifted)
    return exps / np.sum(exps)

logits = np.array([2.5, 1.0, 0.2])
probs = softmax(logits)
print("Probs:", probs.round(3), "Sum:", probs.sum())`,
    codeNotes:
      'Adjusting temperature T sharpens (T < 1) or flattens (T > 1) the probability distribution.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 6.2.2.3 — Softmax Units for Multinoulli Outputs',
        focus: 'Understand why log-likelihood prevents flat gradients.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: 'StatQuest with Josh Starmer',
        ref: 'Softmax & Cross Entropy Clearly Explained',
        focus: 'Step-by-step numerical example of ∂L/∂z = p − y.',
        url: 'https://www.youtube.com/@statquest',
      },
    ],
    quiz: [
      {
        q: 'What is the simplified gradient ∂L/∂z when Softmax is paired with Cross-Entropy loss?',
        opts: ['p * y', 'p − y (predicted minus true)', 'log(p) / y', 'p² + y²'],
        ans: 1,
        rootId: 'jacobians',
        explain: 'The exponential terms cancel nicely, leaving prediction error p − y.',
      },
      {
        q: 'Why do we subtract max(z) from logits before computing exp(z)?',
        opts: [
          'To change the predicted class',
          'To prevent floating-point overflow (NaN) while keeping probabilities identical',
          'To make all classes equal',
          'To speed up matrix transpose',
        ],
        ans: 1,
        rootId: 'random-vars',
        explain: 'exp(z - c) cancels exp(-c) in numerator and denominator identically.',
      },
      {
        q: 'As Softmax temperature T approaches 0, the output distribution becomes:',
        opts: [
          'Completely uniform',
          'Sharply peaked (almost one-hot argmax)',
          'Negative',
          'All zeros',
        ],
        ans: 1,
        rootId: 'random-vars',
        explain: 'Dividing logits by a tiny T exaggerates the largest logit relative to all others.',
      },
    ],
  },
  {
    id: 'cnn',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Convolutional Neural Networks',
    summary:
      'Stacks of learned sliding filters that share weights across space to detect edges, textures, shapes, and complex objects.',
    prereqs: ['matrices', 'backprop', 'activations'],
    vizType: 'activation',
    coreConcepts: [
      {
        title: 'Weight Sharing',
        desc: 'One tiny 3×3 filter slides over the entire image instead of learning unique weights per pixel.',
      },
      {
        title: 'Translation Equivariance',
        desc: 'Shifting an object in the image simply shifts its activation peak in the feature map.',
      },
      {
        title: 'Hierarchical Features',
        desc: 'Early layers spot edges; deep layers combine them into eyes, wheels, and full objects.',
      },
    ],
    mathFormula: '(I * K)(i, j) = Σ_m Σ_n I(i+m, j+n) K(m, n)',
    mathLatex: String.raw`(I * K)(i, j) = \sum_m \sum_n I(i+m, j+n)\,K(m, n)`,
    mlFormula: 'O = ⌊(W − K + 2P) / S⌋ + 1',
    mlLatex: String.raw`O = \left\lfloor \frac{W - K + 2P}{S} \right\rfloor + 1`,
    explanations: {
      intuition:
        'Instead of memorizing every pixel position like a giant dense layer, a CNN slides a magnifying glass (filter) looking for a specific pattern like a vertical edge anywhere in the picture.',
      balanced:
        'A 2D convolution is mathematically a sparse Toeplitz matrix multiplication with tied weights. Pooling layers downsample spatial dimensions to widen the receptive field.',
      exam:
        'Output spatial size formula: O = ⌊(W − K + 2P)/S⌋ + 1, where W=input, K=kernel, P=padding, S=stride.',
    },
    code: `import numpy as np

def conv2d_valid(img, kernel):
    H, W = img.shape
    kH, kW = kernel.shape
    out = np.zeros((H - kH + 1, W - kW + 1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]):
            out[i, j] = np.sum(img[i:i+kH, j:j+kW] * kernel)
    return out`,
    codeNotes:
      'Every output pixel is simply a small dot product between a local patch and the learned kernel.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 9 — Convolutional Networks',
        focus: 'Focus on sparse interactions and parameter sharing.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: '3Blue1Brown',
        ref: 'Convolutions & Image Filters',
        focus: 'Visualizes kernels sliding over pixel grids.',
        url: 'https://www.youtube.com/results?search_query=3blue1brown+convolutions',
        needsReview: true,
      },
    ],
  },
  {
    id: 'rnn',
    sem: 5,
    col: 4,
    course: 'AI253IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'RNNs, BPTT & LSTMs',
    summary:
      'Networks with memory unrolled across time. Repeated matrix multiplication causes vanishing gradients — which LSTM gates solve.',
    prereqs: ['matrices', 'backprop', 'activations'],
    vizType: 'backprop',
    coreConcepts: [
      {
        title: 'Hidden State Memory',
        desc: 'Carries a rolling summary vector h_t forward from previous tokens.',
      },
      {
        title: 'BPTT Instability',
        desc: 'Backprop Through Time multiplies W_hh^T repeatedly across T steps.',
      },
      {
        title: 'LSTM Cell Highway',
        desc: 'Additive cell-state update c_t lets long-term gradients travel unimpeded.',
      },
    ],
    mathFormula: 'h_t = tanh(W_hh h_{t-1} + W_xh x_t + b)',
    mathLatex: String.raw`h_t = \tanh(W_{hh} h_{t-1} + W_{xh} x_t + b)`,
    mlFormula: 'c_t = f_t ⊙ c_{t-1} + i_t ⊙ c̃_t   (LSTM)',
    mlLatex: String.raw`c_t = f_t \odot c_{t-1} + i_t \odot \tilde{c}_t \quad \text{(LSTM)}`,
    explanations: {
      intuition:
        'An RNN reads a sentence word by word keeping a sticky-note summary in its head. Because it rewrites the note every step, early words fade away. An LSTM adds a protected highlighter lane (cell state) to carry key facts far ahead.',
      balanced:
        'In Backpropagation Through Time (BPTT), ∂h_T/∂h_k involves raising W_hh to the power (T−k). Eigenvalues < 1 vanish; eigenvalues > 1 explode. LSTMs replace multiplication with gated addition.',
      exam:
        'Gradient clipping caps ||g|| when exploding. LSTM forget gate f_t = σ(W_f[h_{t-1}, x_t] + b_f) learns when to keep ∂c_t/∂c_{t-1} ≈ 1.',
    },
    code: `import numpy as np

def rnn_step(x_t, h_prev, W_xh, W_hh, b):
    return np.tanh(W_xh @ x_t + W_hh @ h_prev + b)

# Notice the exact same W_hh is reused at every time step t`,
    codeNotes: 'Weight sharing over time allows RNNs to process variable-length sequences.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 10.7 — The Challenge of Long-Term Dependencies',
        focus: 'Links eigenvalues of W_hh directly to vanishing/exploding gradients.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Video',
        source: 'StatQuest with Josh Starmer',
        ref: 'LSTM Clearly Explained',
        focus: 'Walks through forget, input, and output gates visually.',
        url: 'https://www.youtube.com/@statquest',
      },
    ],
  },
  {
    id: 'pca',
    sem: 5,
    col: 4,
    course: 'AI255TBC',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Principal Component Analysis (PCA)',
    summary:
      'Projecting high-dimensional data onto the orthogonal axes of maximum variance to compress features with minimal information loss.',
    prereqs: ['eigenvalues', 'random-vars', 'dot-product', 'lagrange'],
    vizType: 'pca',
    coreConcepts: [
      {
        title: 'Mean Centering',
        desc: 'Always subtract each feature mean first so variance is measured around the origin.',
      },
      {
        title: 'Covariance Eigenvectors',
        desc: 'The top eigenvector of Σ = (1/n)X_c^T X_c maximizes projected spread.',
      },
      {
        title: 'Explained Variance Ratio',
        desc: 'λ_k / Σ λ_i tells you exactly what percentage of information each component keeps.',
      },
    ],
    mathFormula: 'Σ = (1/n) X_c^T X_c,   Σ v_k = λ_k v_k',
    mathLatex: String.raw`\Sigma = \frac{1}{n} X_c^T X_c, \quad \Sigma v_k = \lambda_k v_k`,
    mlFormula: 'Z = X_c V_k   (Reduced k-dim projection)',
    mlLatex: String.raw`Z = X_c V_k \quad \text{(Reduced } k\text{-dim projection)}`,
    explanations: {
      intuition:
        'Imagine shining a flashlight on a 3D cloud of points to cast the most informative 2D shadow on a wall. PCA finds the exact wall angle where the shadow spreads out the widest and overlaps the least.',
      balanced:
        'PCA centers your data matrix X, computes the covariance matrix Σ, extracts its top-k eigenvectors via eigendecomposition or SVD, and projects X onto that lower-dimensional subspace.',
      exam:
        'Maximize v^T Σ v subject to v^T v = 1. Form ℒ(v, λ) = v^T Σ v − λ(v^T v − 1). Setting ∇_v ℒ = 0 yields Σv = λv with optimal variance equal to the largest eigenvalue λ_1.',
    },
    code: `import numpy as np

X_c = X - X.mean(axis=0)                  # Step 1: Center the data
Sigma = (X_c.T @ X_c) / len(X_c)          # Step 2: Covariance matrix
eigvals, eigvecs = np.linalg.eigh(Sigma)  # Step 3: Eigendecomposition
V_k = eigvecs[:, ::-1][:, :2]             # Top-2 eigenvectors
Z = X_c @ V_k                             # Step 4: Project to 2D`,
    codeNotes: 'eigh returns eigenvalues in ascending order, so [:, ::-1] flips to largest-first.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 10 — Dimensionality Reduction with PCA',
        focus: 'Compares maximum-variance and minimum-reconstruction views.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'StatQuest with Josh Starmer',
        ref: 'Principal Component Analysis (PCA), Step-by-Step',
        focus: 'Famous visual walkthrough of PC1, PC2, and scree plots.',
        url: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
      },
    ],
    quiz: [
      {
        q: 'What must you do to dataset X before computing the covariance matrix for PCA?',
        opts: [
          'Square every entry',
          'Center each feature by subtracting its mean',
          'Apply Softmax',
          'Sort rows alphabetically',
        ],
        ans: 1,
        rootId: 'random-vars',
        explain:
          'Mean centering ensures covariance Σ = (1/n)X_c^T X_c measures true spread around the center.',
      },
      {
        q: 'In PCA, what does the largest eigenvalue λ_1 tell you?',
        opts: [
          'The number of samples',
          'The variance captured along the first principal component',
          'The optimal learning rate',
          'The dataset mean',
        ],
        ans: 1,
        rootId: 'eigenvalues',
        explain: 'λ_k equals the projected variance v_k^T Σ v_k along axis k.',
      },
      {
        q: 'Why are the resulting principal component axes guaranteed to be perpendicular?',
        opts: [
          'The covariance matrix is symmetric',
          'ReLU forces orthogonality',
          'Bayes Theorem requires it',
          'They are computed in 2D only',
        ],
        ans: 0,
        rootId: 'eigenvalues',
        explain: 'Real symmetric matrices always have orthogonal eigenvectors.',
      },
    ],
  },
  {
    id: 'svm',
    sem: 5,
    col: 4,
    course: 'AI255TBC',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Support Vector Machines',
    summary:
      'Finding the widest possible separating street (maximum margin hyperplane) between classes using Lagrange duality and kernels.',
    prereqs: ['dot-product', 'lagrange'],
    vizType: 'dot',
    coreConcepts: [
      {
        title: 'Maximum Margin = 2/||w||',
        desc: 'Widening the street between classes improves generalization on unseen data.',
      },
      {
        title: 'Support Vectors',
        desc: 'Only the closest boundary points have α_i > 0 and define the final line.',
      },
      {
        title: 'The Kernel Trick',
        desc: 'Replaces x_i · x_j with K(x_i, x_j) to separate curved data in high dimensions.',
      },
    ],
    mathFormula: 'min ½||w||²   s.t. y_i(w^T x_i + b) ≥ 1',
    mathLatex: String.raw`\min \frac{1}{2}\|w\|^2 \quad \text{s.t. } y_i(w^T x_i + b) \ge 1`,
    mlFormula: 'f(x) = sign( Σ α_i y_i K(x_i, x) + b )',
    mlLatex: String.raw`f(x) = \text{sign}\!\left(\sum_i \alpha_i y_i K(x_i, x) + b\right)`,
    explanations: {
      intuition:
        'Many lines can separate red dots from blue dots. SVM picks the safest, widest road down the middle so neither class comes close to the dividing curb. Only the dots touching the curb edges (support vectors) matter.',
      balanced:
        'Maximizing the margin 2/||w|| is equivalent to minimizing ½||w||² under linear inequality constraints. Lagrange duality expresses the classifier solely in terms of dot products, unlocking the kernel trick.',
      exam:
        'Dual: max Σ α_i − ½ ΣΣ α_i α_j y_i y_j (x_i^T x_j) s.t. α_i ≥ 0, Σ α_i y_i = 0. By KKT complementary slackness, α_i = 0 for all interior points.',
    },
    code: `import numpy as np

def rbf_kernel(x1, x2, gamma=0.5):
    return np.exp(-gamma * np.linalg.norm(x1 - x2) ** 2)

# Decision score depends only on similarity to support vectors
score = rbf_kernel(np.array([1.0, 2.0]), np.array([1.2, 1.8]))`,
    codeNotes:
      'RBF kernel implicitly computes a dot product in an infinite-dimensional feature space.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 12 — Classification with Support Vector Machines',
        focus: 'Follows the full primal-to-dual Lagrange derivation.',
        url: 'https://mml-book.github.io/',
      },
      {
        type: 'Video',
        source: 'StatQuest with Josh Starmer',
        ref: 'Support Vector Machines Clearly Explained',
        focus: 'Explains soft margins, support vectors, and RBF kernels.',
        url: 'https://www.youtube.com/@statquest',
      },
    ],
    quiz: [
      {
        q: 'Which points in a training dataset determine the final position of an SVM hyperplane?',
        opts: [
          'Every single sample equally',
          'Only the support vectors touching or violating the margin',
          'The farthest outliers only',
          'The centroid of each class',
        ],
        ans: 1,
        rootId: 'lagrange',
        explain:
          'By KKT complementary slackness, all non-support vectors have dual multiplier α_i = 0.',
      },
      {
        q: 'To maximize the geometric margin width 2/||w||, what objective does SVM minimize?',
        opts: ['½||w||²', 'sum(w)', 'det(w)', '||w||_∞'],
        ans: 0,
        rootId: 'dot-product',
        explain:
          'Minimizing ½||w||² is a strictly convex quadratic program equivalent to maximizing 2/||w||.',
      },
      {
        q: 'Why does the SVM dual formulation make the Kernel Trick possible?',
        opts: [
          'It removes all labels y_i',
          'Inputs appear only inside pairwise dot products x_i · x_j',
          'It eliminates the bias b',
          'It converts SVM into PCA',
        ],
        ans: 1,
        rootId: 'dot-product',
        explain: 'Any valid kernel K(x_i, x_j) can directly replace the dot product.',
      },
    ],
  },
  {
    id: 'self-attention',
    sem: 6,
    col: 5,
    course: 'AI363IA',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Self-Attention & Transformers',
    summary:
      'Tokens dynamically look at every other token in parallel using scaled Query-Key dot products weighted by Softmax.',
    prereqs: ['dot-product', 'softmax', 'matrices', 'backprop'],
    vizType: 'attention',
    coreConcepts: [
      {
        title: 'Query, Key, Value',
        desc: 'Q asks what to look for, K advertises what a token holds, V passes the content.',
      },
      {
        title: 'Scale by √d_k',
        desc: 'Prevents large dot products from pushing Softmax into flat zero-gradient regions.',
      },
      {
        title: 'Parallel Sequence Context',
        desc: 'Links distant words in O(1) hops unlike sequential RNN unrolling.',
      },
    ],
    mathFormula: 'Scores = (Q K^T) / √d_k',
    mathLatex: String.raw`\text{Scores} = \frac{QK^T}{\sqrt{d_k}}`,
    mlFormula: 'Attention(Q, K, V) = softmax(Q K^T / √d_k) V',
    mlLatex: String.raw`\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V`,
    explanations: {
      intuition:
        'In "The animal didn\'t cross the street because it was too tired", the word "it" sends out a Query asking who was tired. Every word compares its Key to that Query via dot product. "animal" scores highest and shares its Value.',
      balanced:
        'Scaled dot-product attention computes all pairwise similarities QK^T in one matrix multiply, scales by 1/√d_k to stabilize variance, normalizes rows with Softmax, and computes a weighted average of V.',
      exam:
        'If entries of q, k ~ N(0,1), then Var(q·k) = d_k. Dividing by √d_k restores unit variance so Softmax retains healthy gradient flow.',
    },
    code: `import numpy as np

def attention(Q, K, V):
    d_k = Q.shape[-1]
    scores = (Q @ K.T) / np.sqrt(d_k)          # Pairwise dot-product scores
    shifted = scores - scores.max(axis=-1, keepdims=True)
    weights = np.exp(shifted) / np.exp(shifted).sum(axis=-1, keepdims=True)
    return weights @ V, weights`,
    codeNotes: 'Rows of the weights matrix are probability distributions summing to 1.',
    resources: [
      {
        type: 'Book',
        source: 'Vaswani et al. (2017) — Attention Is All You Need',
        ref: 'Sec. 3.2.1 — Scaled Dot-Product Attention',
        focus: 'Pay attention to footnote 4 explaining the √d_k factor.',
        url: 'https://arxiv.org/abs/1706.03762',
      },
      {
        type: 'Video',
        source: '3Blue1Brown — Deep Learning',
        ref: 'Ep. 6: Attention in Transformers, Visually Explained',
        focus: 'Best geometric intuition of Q, K, V subspaces.',
        url: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
      },
    ],
    quiz: [
      {
        q: 'Which mathematical operation computes raw compatibility between Query and Key vectors?',
        opts: ['Vector cross product', 'Dot product (Q K^T)', 'Matrix inverse', 'Determinant'],
        ans: 1,
        rootId: 'dot-product',
        explain: 'Aligned Query and Key vectors yield high dot-product similarity scores.',
      },
      {
        q: 'Which function turns raw attention scores into weights that sum to 1?',
        opts: ['ReLU', 'Softmax', 'PCA', 'Sigmoid'],
        ans: 1,
        rootId: 'softmax',
        explain: 'Softmax normalizes every row into a valid probability distribution over Values.',
      },
      {
        q: 'If key dimension d_k = 64, what factor divides QK^T before Softmax?',
        opts: ['64', '8 (√64)', '32', '4096'],
        ans: 1,
        rootId: 'random-vars',
        explain: 'Scaling by √d_k = √64 = 8 keeps dot-product variance near 1.',
      },
    ],
  },
  {
    id: 'vae-diffusion',
    sem: 6,
    col: 5,
    course: 'AI365TDD',
    domain: 'ML & Deep Learning',
    category: 'AI & ML',
    title: 'Variational Autoencoders & Diffusion Models',
    summary:
      'Generative AI models that sculpt realistic images from smooth Gaussian latent clouds and iterative denoising steps.',
    prereqs: ['bayes', 'random-vars', 'backprop', 'self-attention'],
    vizType: 'gd',
    coreConcepts: [
      {
        title: 'Reparameterization Trick',
        desc: 'Writes z = μ + σ ⊙ ε so backprop flows cleanly through μ and σ.',
      },
      {
        title: 'ELBO & KL Penalty',
        desc: 'Balances reconstruction quality against keeping latent space smoothly Gaussian.',
      },
      {
        title: 'Noise Prediction Loss',
        desc: 'Diffusion trains a neural net to predict and subtract added Gaussian noise ε.',
      },
    ],
    mathFormula: 'z = μ + σ ⊙ ε,   x_t = √(ᾱ_t) x_0 + √(1 − ᾱ_t) ε',
    mathLatex: String.raw`z = \mu + \sigma \odot \varepsilon, \quad x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1 - \bar{\alpha}_t}\,\varepsilon`,
    mlFormula: 'L_DDPM = E[ || ε − ε_θ(x_t, t) ||_2^2 ]',
    mlLatex: String.raw`L_{\text{DDPM}} = \mathbb{E}\!\left[\|\varepsilon - \varepsilon_\theta(x_t, t)\|_2^2\right]`,
    explanations: {
      intuition:
        'VAEs compress images into fuzzy Gaussian clouds so every point between two clouds decodes smoothly. Diffusion models gradually turn an image into pure TV static, then learn how to step backward to erase that noise.',
      balanced:
        "Both models optimize variational lower bounds derived from Bayes' Theorem. Diffusion's closed-form forward noising lets training sample any timestep t directly with simple MSE loss on the added noise ε.",
      exam:
        'VAE maximizes ELBO = E_q[log p(x|z)] − D_KL(q(z|x) || p(z)). For diagonal Gaussian q and N(0,I) prior, D_KL = −½ Σ(1 + log σ² − μ² − σ²).',
    },
    code: `import numpy as np

# 1) VAE Reparameterization Trick
mu, log_var = np.zeros(4), np.zeros(4)
z = mu + np.exp(0.5 * log_var) * np.random.randn(4)

# 2) Diffusion Forward Noising Step
x0 = np.array([1.0, -0.5, 0.8])
alpha_bar_t = 0.65
eps = np.random.randn(*x0.shape)
x_t = np.sqrt(alpha_bar_t) * x0 + np.sqrt(1 - alpha_bar_t) * eps`,
    codeNotes: 'Randomness lives exclusively in ε, keeping μ, σ, and x0 fully differentiable.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 20.10.3 — Variational Autoencoders',
        focus: 'Covers ELBO and reparameterization.',
        url: 'https://www.deeplearningbook.org/',
      },
      {
        type: 'Book',
        source: 'Ho et al. (2020) — DDPM Paper',
        ref: 'Sec. 2 & 3 — Forward Process & Simplified Objective',
        focus: 'Read Eq. (4) for the closed-form noising step.',
        url: 'https://arxiv.org/abs/2006.11239',
      },
      {
        type: 'Video',
        source: 'Welch Labs',
        ref: 'How Diffusion Models Work Mathematically',
        focus: 'Intuitive connection between score matching and denoising.',
        url: 'https://www.youtube.com/results?search_query=diffusion+models+math+explained',
        needsReview: true,
      },
    ],
    quiz: [
      {
        q: 'Why do VAEs use the reparameterization trick z = μ + σ ⊙ ε?',
        opts: [
          'To remove the decoder',
          'To let backpropagation gradients flow through μ and σ',
          'To make images grayscale',
          'To replace Bayes Theorem',
        ],
        ans: 1,
        rootId: 'backprop',
        explain:
          'You cannot backprop through a raw random sampling node; isolating randomness in ε solves it.',
      },
      {
        q: 'What is the role of the KL Divergence term in a VAE loss?',
        opts: [
          'To sharpen edges',
          'To keep encoded latent distributions close to a standard Gaussian N(0,I)',
          'To increase batch size',
          'To invert the covariance matrix',
        ],
        ans: 1,
        rootId: 'random-vars',
        explain: 'Without KL regularization, the encoder collapses to disconnected sharp spikes.',
      },
      {
        q: 'In a DDPM Diffusion model, what is the neural network directly trained to predict?',
        opts: [
          'The pixel RGB histogram',
          'The Gaussian noise ε added at step t',
          'The learning rate η',
          'The eigenvalues of the image',
        ],
        ans: 1,
        rootId: 'bayes',
        explain: 'Predicting added noise minimizes simple MSE and matches the score ∇log p(x_t).',
      },
    ],
  },
  {
    id: 'matrix-calc',
    sem: 2,
    col: 1,
    course: 'CALC-TENSOR',
    domain: 'Multivariable Calculus',
    category: 'Core Math',
    title: 'Matrix Calculus & Tensor Broadcasting',
    summary:
      'Bridges scalar derivatives to multi-dimensional PyTorch/NumPy tensor shapes, transposes, and broadcasted bias gradients.',
    prereqs: ['matrices', 'chain-rule', 'jacobians'],
    vizType: 'backprop',
    coreConcepts: [
      {
        title: 'Shape-Matching Rule',
        desc: 'The gradient ∂L/∂W always has the exact same shape as the parameter matrix W.',
      },
      {
        title: 'Transpose Routing',
        desc: 'For Z = XW, ∂L/∂W = X^T (∂L/∂Z) and ∂L/∂X = (∂L/∂Z) W^T.',
      },
      {
        title: 'Broadcasted Bias Sum',
        desc: 'When b is broadcast across a batch, its gradient sums across the batch axis.',
      },
    ],
    mathFormula: 'Z = XW + b  ⇒  ∇_W L = X^T ∇_Z L,  ∇_b L = Σ_batch ∇_Z L',
    mathLatex: String.raw`Z = XW + b \implies \nabla_W L = X^T \nabla_Z L, \quad \nabla_b L = \sum_{\text{batch}} \nabla_Z L`,
    mlFormula: 'dW = X.T @ dZ,   db = dZ.sum(axis=0, keepdims=True)',
    mlLatex: String.raw`dW = X^T \, dZ, \quad db = \sum_{i=1}^B dZ_{i,:}`,
    explanations: {
      intuition:
        'Whenever you differentiate with respect to a matrix W, the answer must fit into the exact same grid shape as W. That single shape-matching rule tells you where every transpose (.T) goes.',
      balanced:
        'In batched linear layers Z = XW + b, forward broadcasting copies b across B rows; reverse-mode differentiation sums those B gradient contributions back into b.',
      exam:
        'Using Frobenius inner product dL = ⟨∇_Z L, dZ⟩ = ⟨∇_Z L, X dW⟩ = ⟨X^T ∇_Z L, dW⟩, we read off ∇_W L = X^T ∇_Z L directly.',
    },
    code: `import numpy as np

X = np.random.randn(32, 128)
dZ = np.random.randn(32, 64)
dW = X.T @ dZ                      # Shape (128, 64) matches W
db = dZ.sum(axis=0, keepdims=True) # Shape (1, 64) matches b`,
    codeNotes: 'Always verify dW.shape == W.shape before applying optimizer updates.',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 5.5 — Gradients of Matrices',
        focus: 'Follow how shape conventions keep matrix derivatives consistent.',
        url: 'https://mml-book.github.io/',
      },
    ],
  },
  {
    id: 'svd',
    sem: 3,
    col: 2,
    course: 'LINALG-ADV',
    domain: 'Linear Algebra',
    category: 'Core Math',
    title: 'Singular Value Decomposition (SVD)',
    summary:
      'Factors any rectangular matrix into rotation, scaling, and rotation — powering LoRA fine-tuning, pseudoinverses, and stable PCA.',
    prereqs: ['matrices', 'eigenvalues'],
    vizType: 'pca',
    coreConcepts: [
      {
        title: 'Works on Any Shape',
        desc: 'Unlike eigendecomposition, SVD A = U Σ V^T works for non-square m×n matrices.',
      },
      {
        title: 'Low-Rank Approximation',
        desc: 'Keeping only top-r singular values compresses giant weight matrices with minimal error.',
      },
      {
        title: 'LoRA Foundation',
        desc: 'Low-Rank Adaptation updates W + ΔW where ΔW = B A mimics a rank-r SVD factor.',
      },
    ],
    mathFormula: 'A = U Σ V^T,   A_r = Σ_{i=1}^r σ_i u_i v_i^T',
    mathLatex: String.raw`A = U \Sigma V^T, \quad A_r = \sum_{i=1}^r \sigma_i u_i v_i^T`,
    mlFormula: 'W_adapted = W_0 + B A   (LoRA rank r ≪ d)',
    mlLatex: String.raw`W_{\text{adapted}} = W_0 + BA \quad (\text{rank } r \ll d)`,
    explanations: {
      intuition:
        'SVD breaks any linear transformation into three simple steps: rotate into clean axes (V^T), stretch along each axis (Σ), and rotate to output space (U). Dropping tiny stretches compresses huge matrices.',
      balanced:
        'By the Eckart-Young-Mirsky theorem, truncating SVD to the top-r singular values gives the optimal rank-r approximation in Frobenius norm — the mathematical idea behind LoRA and latent semantic analysis.',
      exam:
        'For A ∈ ℝ^(m×n), U ∈ ℝ^(m×m) and V ∈ ℝ^(n×n) are orthogonal; Σ holds non-negative singular values σ_1 ≥ σ_2 ≥ ... ≥ 0 equal to √λ_i(A^T A).',
    },
    code: `import numpy as np

A = np.random.randn(64, 32)
U, S, Vt = np.linalg.svd(A, full_matrices=False)
r = 4
A_approx = (U[:, :r] * S[:r]) @ Vt[:r, :]  # Rank-4 compression`,
    codeNotes: 'Truncating to rank r reduces storage from m×n to r(m + n + 1).',
    resources: [
      {
        type: 'Book',
        source: 'Mathematics for Machine Learning (Deisenroth et al.)',
        ref: 'Ch. 4.5 — Singular Value Decomposition',
        focus: 'Connect SVD directly to PCA and matrix approximation.',
        url: 'https://mml-book.github.io/',
      },
    ],
  },
  {
    id: 'hessians',
    sem: 3,
    col: 2,
    course: 'OPT-2ND',
    domain: 'Optimization',
    category: 'Core Math',
    title: 'Hessians & Convexity',
    summary:
      'Second-order curvature matrix revealing whether a flat point is a global minimum, maximum, or high-dimensional saddle point.',
    prereqs: ['gradient', 'eigenvalues'],
    vizType: 'gd',
    coreConcepts: [
      {
        title: 'Curvature Matrix',
        desc: 'H_ij = ∂²L / (∂w_i ∂w_j) measures how fast the gradient itself is changing.',
      },
      {
        title: 'Convexity Test',
        desc: 'If all eigenvalues of H are ≥ 0 everywhere, every local minimum is global.',
      },
      {
        title: 'Saddle Points in DL',
        desc: 'Mixed positive/negative eigenvalues create saddles that stall naive SGD.',
      },
    ],
    mathFormula: 'H_ij = ∂²f / (∂x_i ∂x_j),   Δx_Newton = −H^{-1} ∇f',
    mathLatex: String.raw`H_{ij} = \frac{\partial^2 f}{\partial x_i \partial x_j}, \quad \Delta x_{\text{Newton}} = -H^{-1}\nabla f`,
    mlFormula: 'κ = λ_max(H) / λ_min(H)   (Condition Number)',
    mlLatex: String.raw`\kappa = \frac{\lambda_{\max}(H)}{\lambda_{\min}(H)} \quad \text{(Condition Number)}`,
    explanations: {
      intuition:
        'The gradient tells you which way is downhill; the Hessian tells you how sharply the bowl curves. Steep narrow ravines have high condition numbers, which is why plain SGD zig-zags and Adam rescales per coordinate.',
      balanced:
        'Newton’s method preconditions the gradient by H^{-1}, jumping straight to quadratic minima. Because computing H^{-1} is O(n³), deep learning approximates curvature diagonally using Adam or AdaGrad.',
      exam:
        'Second-order Taylor expansion: f(x+Δx) ≈ f(x) + ∇f^T Δx + ½ Δx^T H Δx. Positive-definite H (λ_i > 0) guarantees strict local convexity.',
    },
    code: `import numpy as np

# Ill-conditioned bowl: L(w) = 0.5*w0^2 + 10*w1^2
H = np.diag([1.0, 20.0])
grad = np.array([2.0, 40.0])
newton_step = -np.linalg.solve(H, grad)  # Scales each axis by curvature`,
    codeNotes: 'Dividing by curvature equalizes step progress across steep and flat directions.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 4.3.1 — Beyond the Gradient: Jacobian and Hessian Matrices',
        focus: 'Understand ill-conditioning and saddle points.',
        url: 'https://www.deeplearningbook.org/',
      },
    ],
  },
  {
    id: 'info-theory',
    sem: 3,
    col: 2,
    course: 'INFO-TH',
    domain: 'Probability & Info Theory',
    category: 'Core Math',
    title: 'Information Theory & KL Divergence',
    summary:
      'Quantifies surprise, entropy, and distribution mismatch — driving Cross-Entropy loss, VAEs, and RLHF/DPO alignment in LLMs.',
    prereqs: ['bayes', 'random-vars'],
    vizType: 'softmax',
    coreConcepts: [
      {
        title: 'Shannon Entropy H(p)',
        desc: 'Measures average surprise (bits/nats) inherent in a probability distribution.',
      },
      {
        title: 'Cross-Entropy H(p, q)',
        desc: 'Average bits needed when encoding true distribution p using model q.',
      },
      {
        title: 'KL Divergence D_KL(p||q)',
        desc: 'Extra surprise H(p, q) − H(p) ≥ 0 penalizing model drift from a reference.',
      },
    ],
    mathFormula: 'D_KL(p || q) = Σ p(x) log(p(x) / q(x)) = H(p, q) − H(p)',
    mathLatex: String.raw`D_{\text{KL}}(p \| q) = \sum_x p(x)\log\frac{p(x)}{q(x)} = H(p, q) - H(p)`,
    mlFormula: 'L_RLHF = E[r(x,y)] − β D_KL(π_θ || π_ref)',
    mlLatex: String.raw`L_{\text{RLHF}} = \mathbb{E}[r(x, y)] - \beta\, D_{\text{KL}}(\pi_\theta \| \pi_{\text{ref}})`,
    explanations: {
      intuition:
        'KL Divergence measures how much extra surprise you experience if you believe distribution q when reality follows distribution p. It equals zero only when q matches p identically.',
      balanced:
        'Minimizing Cross-Entropy H(p, q) during classification is mathematically identical to minimizing KL divergence D_KL(p || q), because data entropy H(p) is constant.',
      exam:
        'By Jensen’s inequality on strictly concave log(·), D_KL(p || q) ≥ 0 with equality iff p = q almost everywhere. Notice D_KL is asymmetric: D_KL(p||q) ≠ D_KL(q||p).',
    },
    code: `import numpy as np

p = np.array([0.7, 0.2, 0.1])
q = np.array([0.5, 0.3, 0.2])
kl = np.sum(p * np.log(p / q))
print(f"KL(p || q) = {kl:.4f} nats")`,
    codeNotes: 'KL penalties keep fine-tuned LLMs from drifting too far from the base model.',
    resources: [
      {
        type: 'Book',
        source: 'Deep Learning (Goodfellow et al.)',
        ref: 'Ch. 3.13 — Information Theory',
        focus: 'Review self-information, entropy, and KL divergence.',
        url: 'https://www.deeplearningbook.org/',
      },
    ],
  },
];

export const CONCEPT_MAP: Record<string, Concept> = Object.fromEntries(
  CONCEPTS.map((c) => [c.id, c])
);

export const POWERS_MAP: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  for (const c of CONCEPTS) map[c.id] = [];
  for (const c of CONCEPTS) {
    for (const pid of c.prereqs) {
      if (map[pid]) map[pid].push(c.id);
    }
  }
  return map;
})();

export const TOTAL_EDGES: number = CONCEPTS.reduce((acc, c) => acc + c.prereqs.length, 0);

export const COL_META = [
  { label: 'Sem 1', sub: 'Core Math' },
  { label: 'Sem 2', sub: 'Calc & Opt' },
  { label: 'Sem 3', sub: 'Prob / LinAlg' },
  { label: 'Sem 4', sub: 'ML Foundations' },
  { label: 'Sem 5', sub: 'DL & Math Algos' },
  { label: 'Sem 6–7', sub: 'Gen AI & NLP' },
] as const;

export const DOMAIN_OPTIONS = [
  'ALL',
  'Linear Algebra',
  'Multivariable Calculus',
  'Probability & Info Theory',
  'Optimization',
  'ML & Deep Learning',
] as const;

export const COURSE_OPTIONS = [
  { code: 'ALL', label: 'All Curriculum Courses' },
  { code: 'MATH-1', label: 'MATH-1 (Sem 1 Core Math)' },
  { code: 'MATH-2', label: 'MATH-2 (Sem 2 Calculus & Opt)' },
  { code: 'MA231TE', label: 'MA231TE (Sem 3 Prob & LinAlg)' },
  { code: 'AI244AI', label: 'AI244AI (Sem 4 ML Foundations)' },
  { code: 'AI253IA', label: 'AI253IA (Sem 5 Neural Networks & DL)' },
  { code: 'AI255TBC', label: 'AI255TBC (Sem 5 Math Algos for AI)' },
  { code: 'AI363IA', label: 'AI363IA (Sem 6 Transformers & NLP)' },
  { code: 'AI365TDD', label: 'AI365TDD (Sem 6 Generative AI)' },
] as const;

export const YEAR_OPTIONS = [
  { year: 1 as const, label: '1st Year', sems: 'Sem 1–2', defaultSem: 1, focus: 'Core Math & Calculus' },
  { year: 2 as const, label: '2nd Year', sems: 'Sem 3–4', defaultSem: 3, focus: 'Prob, LinAlg & ML' },
  { year: 3 as const, label: '3rd Year', sems: 'Sem 5–6', defaultSem: 5, focus: 'Deep Learning & GenAI' },
  { year: 4 as const, label: '4th Year', sems: 'Sem 7–8', defaultSem: 7, focus: 'Transformers & Capstone' },
] as const;

export const SEM_HIGHLIGHTS = [
  { s: 1, tag: 'Math-I' },
  { s: 2, tag: 'Calc & Opt' },
  { s: 3, tag: 'Prob & Stats' },
  { s: 4, tag: 'AI244AI ML' },
  { s: 5, tag: 'AI253IA DL' },
  { s: 6, tag: 'AI255TBC' },
  { s: 7, tag: 'Transformers' },
  { s: 8, tag: 'Capstone' },
] as const;

export const PREVIEW_NODES = [
  {
    id: 'chain',
    sem: 'Sem 1',
    label: 'Chain Rule',
    badge: 'Sem 1 · Math Root',
    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    eq: 'dy/dx = (dy/du) · (du/dx)',
    code: 'dL_dw = dL_derr * derr_dw  # Chain rule',
    cap: 'Multiply local derivatives along every path from loss back to weights.',
  },
  {
    id: 'jac',
    sem: 'Sem 2',
    label: 'Jacobians',
    badge: 'Sem 2 · Multivariable',
    badgeCls: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    eq: 'J_ij = ∂f_i / ∂x_j',
    code: 'J = np.diag(s) - np.outer(s, s)',
    cap: 'Captures how every output vector element shifts per input nudge.',
  },
  {
    id: 'gd',
    sem: 'Sem 4',
    label: 'Grad Descent',
    badge: 'Sem 4 · Optimization',
    badgeCls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    eq: 'θ ← θ − η ∇L(θ)',
    code: 'w = w - lr * grad_loss(w)',
    cap: 'Steps downhill opposite the steepest uphill slope on the loss bowl.',
  },
  {
    id: 'bp',
    sem: 'Sem 5',
    label: 'Backprop',
    badge: 'Sem 5 · AI253IA DL',
    badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    eq: 'δ^[l] = ((W^[l+1])ᵀ δ^[l+1]) ⊙ f′(z^[l])',
    code: 'dW = (delta @ a_prev.T) / batch_size',
    cap: 'Sends error backward in one cached sweep to update every weight.',
  },
] as const;

export const WORKFLOW_HIGHLIGHTS = [
  {
    tag: 'TRACE LINEAGE',
    title: 'Bidirectional Prerequisite Graph',
    detail:
      'Click any AI/ML algorithm to highlight its upstream Sem 1–4 math roots in amber, or click a math foundation to see every downstream ML topic in emerald.',
  },
  {
    tag: 'DIAGNOSE GAPS',
    title: '3-Question Pre-Class Gap Check',
    detail:
      'Each workspace starts with a 3-question diagnostic mapped to specific math roots. Missed questions automatically populate your Weak Prerequisite Queue.',
  },
  {
    tag: 'BRIDGE EQUATIONS',
    title: 'Math ↔ NumPy + Live Canvas Visualizers',
    detail:
      'Switch between Plain Intuition, Balanced Math + Code, and Exam Derivations while interacting with DPI-scaled HTML5 canvas simulations.',
  },
] as const;

export function getRecursiveRoots(id: string, set = new Set<string>()): Set<string> {
  for (const p of CONCEPT_MAP[id]?.prereqs ?? []) {
    if (!set.has(p)) {
      set.add(p);
      getRecursiveRoots(p, set);
    }
  }
  return set;
}

export function getRecursivePowers(id: string, set = new Set<string>()): Set<string> {
  for (const child of POWERS_MAP[id] ?? []) {
    if (!set.has(child)) {
      set.add(child);
      getRecursivePowers(child, set);
    }
  }
  return set;
}

export function getQuizForConcept(concept: Concept): QuizQuestion[] {
  const base = concept.quiz ? [...concept.quiz] : [];
  const r1 = concept.prereqs[0] || concept.id;
  const r2 = concept.prereqs[1] || r1;
  const r1Title = CONCEPT_MAP[r1]?.title || concept.title;
  const cc0 = concept.coreConcepts[0]?.desc || concept.summary;
  const cc1 = concept.coreConcepts[1]?.desc || concept.summary;
  const cc2 = concept.coreConcepts[2]?.desc || concept.summary;

  const extraPool: QuizQuestion[] = [
    {
      q: `Why does ${concept.title} matter inside an ML pipeline rather than staying pure theory?`,
      opts: [
        cc0,
        'It only formats training logs for display',
        'It replaces the need for training data entirely',
        'It is only used to style charts',
      ],
      ans: 0,
      rootId: r1,
      explain: `${concept.title} drives the underlying ML computation: ${cc0}`,
      probableAssumption:
        'You may be treating the concept as an abstract formula disconnected from how models compute outputs.',
    },
    {
      q: `Which critical condition or invariant must hold for ${concept.title} to work reliably?`,
      opts: [
        'All weights must remain zero',
        cc1,
        'The learning rate must always be greater than 10',
        'Inputs must be sorted alphabetically',
      ],
      ans: 1,
      rootId: r2,
      explain: `Breaking this invariant causes instability or wrong shapes: ${cc1}`,
      probableAssumption:
        'You might have memorized the top-level formula without checking its mathematical preconditions.',
    },
    {
      q: `What happens in practice when ${concept.title} is applied across a full model?`,
      opts: [
        'It eliminates all matrix multiplications',
        'It forces every activation to become linear',
        cc2,
        'It guarantees 100% accuracy on any dataset',
      ],
      ans: 2,
      rootId: r1,
      explain: `At scale in ML, this property explains model behavior: ${cc2}`,
      probableAssumption:
        'You may be confusing local single-step behavior with full-model behavior.',
    },
    {
      q: `How does ${r1Title} directly enable ${concept.title}?`,
      opts: [
        `It supplies the core mathematical mechanism behind ${concept.title}`,
        'It only affects dataset file loading',
        'It removes the need for gradients or probabilities',
        'They are unrelated topics',
      ],
      ans: 0,
      rootId: r1,
      explain: `${concept.title} builds directly on ${r1Title}. Strengthening ${r1Title} makes this topic click.`,
      probableAssumption:
        'A missing prerequisite intuition from earlier math made the bridge step feel arbitrary.',
    },
    {
      q: `Which mathematical relation accurately captures ${concept.title}?`,
      opts: [
        'a² + b² = c²',
        concept.mathFormula,
        'PV = nRT',
        'F = G(m1·m2)/r²',
      ],
      ans: 1,
      rootId: r2,
      explain: `This equation connects directly to its ML form: ${concept.mlFormula}.`,
      probableAssumption:
        'The symbols looked unfamiliar, so the core relationship got mixed up.',
    },
  ];

  const combined = [...base];
  for (const q of extraPool) {
    if (combined.length >= 5) break;
    if (!combined.some((existing) => existing.q === q.q)) {
      combined.push(q);
    }
  }
  return combined.slice(0, 5);
}

const SYMBOL_BANK: Array<{ match: string; symbol: string; name: string; layman: string }> = [
  { match: '∇', symbol: '∇', name: 'Gradient (Nabla)', layman: 'Arrow pointing in the steepest uphill direction of a surface.' },
  { match: 'Σ', symbol: 'Σ', name: 'Summation / Covariance', layman: 'Add everything up (or covariance matrix when bold/capitalized in PCA).' },
  { match: 'λ', symbol: 'λ', name: 'Lambda (Eigenvalue / Multiplier)', layman: 'Stretch factor along an invariant direction, or constraint penalty weight.' },
  { match: 'η', symbol: 'η', name: 'Learning Rate (Eta)', layman: 'Step size — how big a stride you take downhill each update.' },
  { match: '⊙', symbol: '⊙', name: 'Hadamard Product', layman: 'Multiply two arrays element-by-element in the exact same positions.' },
  { match: 'θ', symbol: 'θ', name: 'Theta (Parameters)', layman: 'All tunable weights and biases inside your model.' },
  { match: 'σ', symbol: 'σ', name: 'Sigma (Sigmoid / Std Dev)', layman: 'Squashes numbers into (0,1), or measures spread around the mean.' },
  { match: '∂', symbol: '∂', name: 'Partial Derivative', layman: 'How much the output nudges when you wiggle just one input while freezing others.' },
  { match: '||', symbol: '||x||', name: 'Norm (Length)', layman: 'Straight-line geometric distance or magnitude of a vector.' },
  { match: 'ε', symbol: 'ε', name: 'Epsilon (Noise / Tiny Offset)', layman: 'Random Gaussian noise sample, or tiny 1e-6 guard against divide-by-zero.' },
  { match: 'E[', symbol: 'E[·]', name: 'Expectation', layman: 'Long-run average value weighted by probability.' },
  { match: 'D_KL', symbol: 'D_KL', name: 'KL Divergence', layman: 'Extra surprise when your model distribution q differs from reality p.' },
];

export function getSymbolsForConcept(concept: Concept): SymbolMeaning[] {
  if (concept.symbols?.length) return concept.symbols;
  const hay = `${concept.mathFormula} ${concept.mlFormula}`;
  const found: SymbolMeaning[] = [];
  for (const item of SYMBOL_BANK) {
    if (hay.includes(item.match)) {
      found.push({ symbol: item.symbol, name: item.name, layman: item.layman });
    }
  }
  if (found.length === 0) {
    found.push(
      { symbol: 'W, X', name: 'Matrices', layman: 'Grids of numbers storing weights (W) and batched inputs (X).' },
      { symbol: '^T', name: 'Transpose', layman: 'Flips rows and columns so shapes align for multiplication.' }
    );
  }
  return found.slice(0, 5);
}

export function getPracticeForConcept(concept: Concept): PracticeDrill {
  if (concept.practice) return concept.practice;
  return {
    prompt: `Using ${concept.mathFormula}, explain what happens in ${concept.mlFormula} if you double the key parameter or misalign the input shape.`,
    hints: [
      `Hint 1 (Nudge): Look at ${concept.coreConcepts[0]?.title ?? 'the first building block'} — ${concept.coreConcepts[0]?.desc ?? concept.summary}`,
      `Hint 2 (Setup): Trace how ${concept.mathFormula} feeds into ${concept.mlFormula}. Check what scales linearly vs. exponentially.`,
      `Hint 3 (Walkthrough): ${concept.codeNotes} ${concept.explanations.balanced}`,
    ],
    answer: concept.explanations.balanced,
  };
}

export function supports3DVisualizer(concept: Concept): boolean {
  if (concept.supports3D !== undefined) return concept.supports3D;
  return concept.vizType === 'gd' || concept.vizType === 'pca' || concept.vizType === 'dot';
}

export function requiresNumPyXRay(concept: Concept): boolean {
  if (concept.requiresNumPyXRay !== undefined) return concept.requiresNumPyXRay;
  return [
    'matrices',
    'matrix-calc',
    'svd',
    'grad-descent',
    'backprop',
    'softmax',
    'cnn',
    'rnn',
    'pca',
    'self-attention',
  ].includes(concept.id);
}

export function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
