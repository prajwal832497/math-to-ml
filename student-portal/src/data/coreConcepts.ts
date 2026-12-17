import type { BookRef, Concept, CoreConcept } from '@/lib/types';
import { MML_SECTIONS, resolveMmlSectionsFromRef } from './mmlCatalog';
import { CONCEPTS, CONCEPT_BY_ID } from './syllabus';

const mml = (ref: string): BookRef => ({ book: 'MML', ref });
const dl = (ref: string): BookRef => ({ book: 'DL', ref });
const strang = (ref: string): BookRef => ({ book: 'Strang', ref });

/**
 * Hand-crafted Core Concepts for the 42 highest-impact math and AI/ML concepts
 * across Semesters 1–7, strictly anchored to verified MML sections (§1.1–§12.4)
 * or Goodfellow / Strang / Ross where MML stops.
 */
export const CURATED_CORE_CONCEPTS: Record<string, CoreConcept[]> = {
  'vectors': [
    {
      id: 'vector-as-feature-list',
      title: 'Vector as a Feature List',
      oneLine: 'An ordered tuple of numbers storing measurements or features of one data point.',
      plainEnglish:
        'Before drawing arrows, think of a vector as one row of numbers describing an item — like [height, weight, age] or [price, rooms]. Keeping coordinates in fixed order turns real-world objects into math.',
      keyEquation: String.raw`\mathbf{x} = \begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_d \end{bmatrix} \in \mathbb{R}^d`,
      tinyExample: String.raw`A house with 2 bedrooms and area $80$ sq-m is $\mathbf{x} = [2,\, 80]^T \in \mathbb{R}^2$.`,
      bookRef: mml('§2.4 Vector Spaces'),
    },
    {
      id: 'vector-addition-scaling',
      title: 'Adding & Scaling Vectors',
      oneLine: 'Scaling stretches or flips an arrow; adding places arrows tip-to-tail.',
      plainEnglish:
        'Multiplying a vector by a number scales every entry together. Adding two vectors combines each matching coordinate separately — which is literally how a gradient update shifts model weights.',
      keyEquation: String.raw`c\mathbf{u} + \mathbf{v} = [c u_1 + v_1,\; \dots,\; c u_d + v_d]^T`,
      tinyExample: String.raw`If $\mathbf{w} = (3, -1)$ and step $\Delta = (-0.5, 0.2)$, then $\mathbf{w} + \Delta = (2.5, -0.8)$.`,
      bookRef: mml('§2.4.2 Vector Spaces'),
    },
    {
      id: 'vector-length-direction',
      title: 'Length (Norm) vs Direction',
      oneLine: 'A vector splits cleanly into how long it is (norm) and where it points (unit vector).',
      plainEnglish:
        'Using Pythagoras across all coordinates gives the Euclidean length. Dividing by that length leaves a unit vector of length 1 pointing in the pure direction — used everywhere in embeddings.',
      keyEquation: String.raw`\|\mathbf{x}\|_2 = \sqrt{\sum_{i=1}^d x_i^2}, \qquad \hat{\mathbf{x}} = \frac{\mathbf{x}}{\|\mathbf{x}\|_2}`,
      tinyExample: String.raw`For $\mathbf{x} = (3, 4)$, length is $\sqrt{3^2 + 4^2} = 5$, and direction is $(0.6, 0.8)$.`,
      bookRef: mml('§3.1 Norms'),
    },
  ],

  'matrices-basics': [
    {
      id: 'matrix-as-linear-map',
      title: 'Matrix as a Machine That Transforms Space',
      oneLine: 'An m×n matrix takes an n-dimensional vector in and outputs an m-dimensional vector.',
      plainEnglish:
        'A matrix is not just a spreadsheet grid — it is a linear machine that rotates, stretches, or squashes vectors while keeping straight grid lines parallel and evenly spaced.',
      keyEquation: String.raw`\mathbf{y} = W\mathbf{x}, \qquad W \in \mathbb{R}^{m \times n},\; \mathbf{x} \in \mathbb{R}^n,\; \mathbf{y} \in \mathbb{R}^m`,
      tinyExample: String.raw`A weight matrix $W \in \mathbb{R}^{4 \times 10}$ compresses a $10$-feature input down to $4$ hidden scores.`,
      bookRef: mml('§2.7.1 Matrix Representation of Linear Mappings'),
      prereqConceptId: 'vectors',
    },
    {
      id: 'shape-matching-rule',
      title: 'The Inner-Dimension Shape Rule',
      oneLine: 'You can multiply A(m×n) by B(n×p) only when A’s columns match B’s rows.',
      plainEnglish:
        'Each output entry pairs a horizontal row of A with a vertical column of B. If their lengths differ, the pairs cannot line up — which explains 80% of PyTorch shape errors.',
      keyEquation: String.raw`(m \times \mathbf{n}) \cdot (\mathbf{n} \times p) \longrightarrow (m \times p)`,
      tinyExample: String.raw`A batch $(32 \times 128)$ multiplied by weights $(128 \times 64)$ gives $(32 \times 64)$, not valid the other way around.`,
      bookRef: mml('§2.2.1 Matrix Addition and Multiplication'),
    },
    {
      id: 'transpose-and-inverse',
      title: 'Transpose Flips Shape; Inverse Undoes',
      oneLine: 'Aᵀ swaps rows and columns to make shapes agree; A⁻¹ reverses an invertible map.',
      plainEnglish:
        'Transpose is cheap reshaping to align dimensions for dot products. Inverse is exact undoing — it only exists for square matrices that lose zero information (non-zero determinant).',
      keyEquation: String.raw`(AB)^T = B^T A^T, \qquad A^{-1}A = I`,
      tinyExample: String.raw`Multiplying $X \in \mathbb{R}^{100 \times 5}$ by $X^T \in \mathbb{R}^{5 \times 100}$ gives a square $5 \times 5$ covariance-style table $X^T X$.`,
      bookRef: mml('§2.2.2 Inverse and Transpose'),
    },
  ],

  'rank-echelon': [
    {
      id: 'row-echelon-reduction',
      title: 'Staircase Elimination Without Changing Solutions',
      oneLine: 'Adding scaled rows removes duplicates cleanly without changing what x solves the equations.',
      plainEnglish:
        'Just like subtracting one equation from another leaves the solution untouched, Gaussian row operations turn a messy matrix into a clean staircase (echelon form) revealing what is genuinely new.',
      keyEquation: String.raw`R_i \leftarrow R_i - \lambda R_j`,
      tinyExample: String.raw`Row 2 $[2, 4]$ minus $2 \times$ Row 1 $[1, 2]$ leaves $[0, 0]$ — proving Row 2 carried zero extra info.`,
      bookRef: mml('§2.3.2 Elementary Transformations'),
      prereqConceptId: 'matrices-basics',
    },
    {
      id: 'rank-true-dimension',
      title: 'Rank Counts Truly Independent Directions',
      oneLine: 'Rank equals the number of non-zero pivots and the true dimension the matrix can reach.',
      plainEnglish:
        'Even if a table has 100 columns, if 97 columns can be reconstructed from 3 base columns, its rank is 3. Rank measures information, not array size.',
      keyEquation: String.raw`\text{rank}(A) = \text{dim}(\text{col}(A)) = \text{dim}(\text{row}(A)) \le \min(m, n)`,
      tinyExample: String.raw`If $\text{rank}(A) = 2$ for a $3 \times 3$ matrix, it squashes 3D space flat onto a 2D plane.`,
      bookRef: mml('§2.6.2 Rank'),
    },
    {
      id: 'full-rank-vs-singular',
      title: 'Redundant Features Kill Invertibility',
      oneLine: 'A square matrix is invertible iff it has full rank (zero information lost).',
      plainEnglish:
        'In linear regression, duplicate or perfectly correlated columns drop the rank of XᵀX, making exact inversion crash until regularization (Ridge) restores full rank.',
      keyEquation: String.raw`\text{rank}(A) = n \iff \det(A) \neq 0 \iff A^{-1}\text{ exists}`,
      tinyExample: String.raw`Storing temperature in both Celsius and Fahrenheit makes rank drop by 1, breaking $(X^TX)^{-1}$.`,
      bookRef: mml('§2.6 Basis and Rank'),
    },
  ],

  'linear-systems': [
    {
      id: 'geometric-intersection',
      title: 'Equations as Intersecting Lines & Planes',
      oneLine: 'Solving Ax = b means finding the input x that lands exactly on target b.',
      plainEnglish:
        'Each row of Ax = b is one straight line or flat plane. A solution x is a point sitting on every single constraint at the same time — or none if constraints are parallel and offset.',
      keyEquation: String.raw`A\mathbf{x} = \mathbf{b} \iff x_1\mathbf{a}_1 + x_2\mathbf{a}_2 + \dots = \mathbf{b}`,
      tinyExample: String.raw`$x + y = 3$ and $x - y = 1$ intersect at one unique point $\mathbf{x} = (2, 1)$.`,
      bookRef: mml('§2.1 Systems of Linear Equations'),
      prereqConceptId: 'rank-echelon',
    },
    {
      id: 'particular-plus-null',
      title: 'Particular Hit + Null-Space Drift',
      oneLine: 'Every solution equals one working solution plus any direction A sends to zero.',
      plainEnglish:
        'When there are more weights than data points (overparameterized AI), adding weights that change zero training predictions gives infinitely many models that still fit Ax = b.',
      keyEquation: String.raw`\mathbf{x} = \mathbf{x}_{\text{part}} + \mathbf{x}_{\text{null}}, \qquad A\mathbf{x}_{\text{null}} = \mathbf{0}`,
      tinyExample: String.raw`If $x_1 + x_2 = 5$, one hit is $(5,0)$ and null drift is $t(-1,1)$, giving $(5-t, t)$ for all $t$.`,
      bookRef: mml('§2.3.1 Particular and General Solution'),
    },
    {
      id: 'zero-one-infinite',
      title: 'The Three Outcomes (0, 1, or Infinite)',
      oneLine: 'Compare rank(A) vs rank([A|b]) to know immediately whether solutions exist.',
      plainEnglish:
        'No linear system ever has exactly 2 solutions: either constraints contradict (0 solutions), cross at a point (1 unique solution), or leave free sliding directions (infinite solutions).',
      keyEquation: String.raw`\text{Consistent} \iff \text{rank}(A) = \text{rank}([A \mid \mathbf{b}])`,
      tinyExample: String.raw`Trying to solve $x+y=1$ and $x+y=2$ lifts the augmented rank above $A$’s rank → zero solutions.`,
      bookRef: mml('§2.3 Solving Systems of Linear Equations'),
    },
  ],

  'gauss-seidel': [
    {
      id: 'why-iterate-instead-invert',
      title: 'Why Guess & Refine Beats Matrix Inverse',
      oneLine: 'Large sparse systems are far faster to approach step-by-step than invert cleanly.',
      plainEnglish:
        'Exact Gaussian elimination costs $O(n^3)$ time and fills sparse graphs with dense numbers. Iterative solvers start with any guess and fix one coordinate at a time in $O(n^2)$ or better per pass.',
      keyEquation: String.raw`x_i^{(k+1)} = \frac{1}{a_{ii}}\Big(b_i - \sum_{j < i} a_{ij}x_j^{(k+1)} - \sum_{j > i} a_{ij}x_j^{(k)}\Big)`,
      tinyExample: String.raw`On $4x+y=9,\; x+3y=7$, starting at $(0,0)$ quickly reaches $(2.25, 1.58)$ on sweep 1 toward $(1.82, 1.73)$.`,
      bookRef: mml('§2.3.4 Algorithms for Solving a System of Linear Equations'),
      prereqConceptId: 'linear-systems',
    },
    {
      id: 'diagonal-dominance-convergence',
      title: 'Diagonal Dominance Guarantees Convergence',
      oneLine: 'Iteration shrinks error every round when each equation’s diagonal outweighs its neighbors.',
      plainEnglish:
        'Using each freshly updated coordinate immediately (Gauss–Seidel vs Jacobi) acts like coordinate descent: it converges reliably whenever each variable dominates its own row.',
      keyEquation: String.raw`|a_{ii}| > \sum_{j \neq i} |a_{ij}| \implies x^{(k)} \to x^*`,
      tinyExample: String.raw`In $4x + y = 9$, $|4| > |1|$ holds, so updates shrink error rather than oscillating away.`,
      bookRef: mml('§2.3.4 Algorithms for Solving a System of Linear Equations'),
    },
    {
      id: 'bridge-to-iterative-ml',
      title: 'Precursor to Coordinate & Gradient Descent',
      oneLine: 'Gauss–Seidel updates one axis at a time — the exact spirit behind coordinate optimization.',
      plainEnglish:
        'Modern ML almost never computes $(X^TX)^{-1}$ when millions of parameters exist; iterative refinement (SGD, coordinate descent for Lasso) uses the same start-guess-and-nudge mindset.',
      keyEquation: String.raw`\theta_j^{(t+1)} = \arg\min_{\theta_j} \mathcal{L}(\theta_1^{(t+1)},\dots,\theta_j,\dots,\theta_d^{(t)})`,
      tinyExample: String.raw`Alternating updates in ALS recommenders and Lasso coordinate descent literally cycle variable by variable.`,
      bookRef: mml('§2.3.4 Algorithms for Solving a System of Linear Equations'),
    },
  ],

  'eigenvalues': [
    {
      id: 'invariant-axis-meaning',
      title: 'Directions That Never Rotate Under A',
      oneLine: 'Multiplying an eigenvector v by matrix A only scales v by λ, never turns it.',
      plainEnglish:
        'Most vectors swing to a totally new angle when pushed through matrix A. Eigenvectors are the rare axis arrows that stay cleanly on their own line — only stretched, shrunk, or flipped.',
      keyEquation: String.raw`A\mathbf{v} = \lambda \mathbf{v}`,
      tinyExample: String.raw`If $A = \begin{bmatrix}3 & 0\\ 0 & 1\end{bmatrix}$ and $\mathbf{v} = (1,0)^T$, then $A\mathbf{v} = 3\mathbf{v}$ ($\lambda = 3$).`,
      bookRef: mml('§4.2 Eigenvalues and Eigenvectors'),
      prereqConceptId: 'matrices-basics',
    },
    {
      id: 'characteristic-polynomial',
      title: 'Finding λ via Collapse (det = 0)',
      oneLine: '(A − λI) must squash eigenvector v to zero, forcing det(A − λI) = 0.',
      plainEnglish:
        'Rewriting Av = λv gives (A − λI)v = 0. Since an eigenvector cannot be the zero arrow, the matrix A − λI has to flatten that direction to zero — meaning its determinant is zero.',
      keyEquation: String.raw`\det(A - \lambda I) = 0`,
      tinyExample: String.raw`For diagonal matrix $\text{diag}(4, 2)$, $(4-\lambda)(2-\lambda)=0$ reads eigenvalues $4$ and $2$ straight off the diagonal.`,
      bookRef: mml('§4.1 Determinant and Trace'),
    },
    {
      id: 'trace-det-shortcuts',
      title: 'Trace Sums λ; Determinant Multiplies λ',
      oneLine: 'Every matrix hides its eigenvalue sum on the diagonal and eigenvalue product in det(A).',
      plainEnglish:
        'You can sanity-check your eigenvalues in 3 seconds: adding all λ must match the diagonal trace, and multiplying all λ must match the determinant.',
      keyEquation: String.raw`\sum_i \lambda_i = \text{tr}(A), \qquad \prod_i \lambda_i = \det(A)`,
      tinyExample: String.raw`For $\text{diag}(5, 2)$: $\lambda_1 + \lambda_2 = 7 = \text{tr}(A)$ and $\lambda_1\lambda_2 = 10 = \det(A)$.`,
      bookRef: mml('§4.1 Determinant and Trace'),
      prereqConceptId: 'linear-systems',
    },
  ],

  'power-method': [
    {
      id: 'repeated-multiply-amplifies',
      title: 'Repeated Matrix Multiplies Isolate Top λ₁',
      oneLine: 'Pushing any random vector through Aᵏ makes the largest eigenvalue dominate exponentially.',
      plainEnglish:
        'Write a random starting vector as a mix of eigenvectors. Every multiply scales each piece by λᵢ — after k steps, (λ₁/λ₂)ᵏ grows huge, so the vector aligns with the top eigenvector v₁.',
      keyEquation: String.raw`\mathbf{b}_{k+1} = \frac{A\mathbf{b}_k}{\|A\mathbf{b}_k\|_2} \;\longrightarrow\; \mathbf{v}_1`,
      tinyExample: String.raw`If $\lambda_1 = 4, \lambda_2 = 1$, after $5$ steps the top component beats the second by $4^5 = 1024\times$.`,
      bookRef: mml('§10.4 Eigenvector Computation and Low-Rank Approximations'),
      prereqConceptId: 'eigenvalues',
    },
    {
      id: 'normalize-each-step',
      title: 'Normalize Every Step to Avoid Overflow',
      oneLine: 'Dividing by length keeps the arrow finite while preserving its converging direction.',
      plainEnglish:
        'If λ₁ > 1, multiplying by A over and over blows numbers up to infinity; if λ₁ < 1, they shrink to zero. Rescaling to length 1 after each multiply isolates pure direction cleanly.',
      keyEquation: String.raw`\lambda^{(k)} = \frac{\mathbf{b}_k^T A \mathbf{b}_k}{\mathbf{b}_k^T \mathbf{b}_k} \quad (\text{Rayleigh quotient})`,
      tinyExample: String.raw`Rayleigh quotient turns the current unit iterate $\mathbf{b}_k$ straight into the current eigenvalue estimate $\lambda^{(k)}$.`,
      bookRef: mml('§4.2 Eigenvalues and Eigenvectors'),
    },
    {
      id: 'pagerank-spectral-use',
      title: 'How PageRank & Large PCA Use It',
      oneLine: 'Finding the biggest eigenvector of billion-node graphs only requires matrix-vector products.',
      plainEnglish:
        'You could never run det(A − λI) on a billion web pages. Power iteration only multiplies a sparse link matrix by a vector a few dozen times to rank the entire web.',
      keyEquation: String.raw`\mathbf{r}_{k+1} = P\mathbf{r}_k \quad (\text{stationary eigenvector } \lambda=1)`,
      tinyExample: String.raw`Power iteration is also how massive top-1 SVD / PCA algorithms work without factoring the full covariance matrix.`,
      bookRef: mml('§10.4 Eigenvector Computation and Low-Rank Approximations'),
    },
  ],

  'derivatives': [
    {
      id: 'instant-slope',
      title: 'Slope of a Curve Right Here',
      oneLine: 'The derivative measures how much output f(x) moves per tiny nudge in input x.',
      plainEnglish:
        'Zoom into any smooth curve close enough and it looks like a straight line. The derivative is simply the steepness (rise over run) of that local tangent line.',
      keyEquation: String.raw`f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}`,
      tinyExample: String.raw`If $f(x) = x^2$, at $x=3$ the slope is $f'(3) = 6$: nudging $x$ up by $+0.01$ raises $f$ by $\approx 0.06$.`,
      bookRef: mml('§5.1 Differentiation of Univariate Functions'),
    },
    {
      id: 'sign-tells-direction',
      title: 'Sign Points Uphill; Zero Means Flat',
      oneLine: 'Negative f’(x) means f drops as x increases; f’(x) = 0 marks flat valleys or peaks.',
      plainEnglish:
        'If your goal is minimizing error, the derivative tells you both which way is downhill (opposite sign of slope) and when you have reached a flat bottom (slope = 0).',
      keyEquation: String.raw`x_{\text{next}} = x - \eta f'(x)`,
      tinyExample: String.raw`At $x=-2$ on $x^2$, slope $f'(-2)=-4 < 0$, so subtracting $\eta(-4)$ pushes $x$ right toward $0$.`,
      bookRef: mml('§7.1 Optimization Using Gradient Descent'),
    },
    {
      id: 'second-derivative-curvature',
      title: 'Second Derivative Measures Curvature',
      oneLine: 'f”(x) checks how fast the slope itself changes — wide bowl vs sharp canyon.',
      plainEnglish:
        'First derivative is speed; second derivative is acceleration or bend. Large curvature means a narrow canyon where big learning rates bounce wildly.',
      keyEquation: String.raw`f''(x) > 0 \implies \text{bowl-up (local minimum possible)}`,
      tinyExample: String.raw`$x^2$ has $f''(x)=2$ (gentle bowl), while $50x^2$ has $f''(x)=100$ (steep canyon needing smaller step size).`,
      bookRef: mml('§5.7 Higher-Order Derivatives'),
    },
  ],

  'taylor-series': [
    {
      id: 'local-polynomial-approximation',
      title: 'Replacing Any Smooth Curve With a Local Polynomial',
      oneLine: 'Near a point x₀, match value, slope, and bend to mimic any complex function simply.',
      plainEnglish:
        'Loss functions of neural nets are messy. Taylor’s core trick is pretending the loss looks like a tilted flat plane (1st order) or simple parabola (2nd order) just one tiny step from where you stand.',
      keyEquation: String.raw`f(x_0 + \delta) \approx f(x_0) + f'(x_0)\delta + \frac{1}{2}f''(x_0)\delta^2`,
      tinyExample: String.raw`Near $0$, $e^\delta \approx 1 + \delta + \tfrac{1}{2}\delta^2$: at $\delta=0.1$, true $1.10517$ vs quadratic $1.10500$.`,
      bookRef: mml('§5.1.1 Taylor Series'),
      prereqConceptId: 'derivatives',
    },
    {
      id: 'why-linear-update-works',
      title: 'Why First-Order Approximation Drives Gradient Descent',
      oneLine: 'Ignoring δ² is safe only while your step size η is tiny.',
      plainEnglish:
        'Gradient descent only trusts the flat linear Taylor term f(x₀) + ∇fᵀδ. When steps get too big, the neglected curvature term ½δᵀHδ explodes and overshoots.',
      keyEquation: String.raw`f(\mathbf{x} - \eta \mathbf{g}) \approx f(\mathbf{x}) - \eta \|\mathbf{g}\|^2 \quad (\text{for small } \eta)`,
      tinyExample: String.raw`For $f(x)=x^2$ at $x=1$: tiny $\eta=0.1$ drops $f$ cleanly to $0.64$, while huge $\eta=1.5$ jumps to $4.0$.`,
      bookRef: mml('§5.8 Linearization and Multivariate Taylor Series'),
    },
    {
      id: 'multivariate-hessian-term',
      title: 'Multivariate Taylor Uses Gradient + Hessian',
      oneLine: 'In many variables, slope becomes vector ∇f and curvature becomes symmetric matrix H.',
      plainEnglish:
        'Every rule from 1D calculus lifts cleanly to AI dimensions: f’(x) becomes the gradient vector pointing steepest uphill, and f”(x) becomes the Hessian matrix capturing bowl shape in every direction.',
      keyEquation: String.raw`f(\mathbf{x}+\boldsymbol{\delta}) \approx f(\mathbf{x}) + \nabla f(\mathbf{x})^T\boldsymbol{\delta} + \frac{1}{2}\boldsymbol{\delta}^T H\boldsymbol{\delta}`,
      tinyExample: String.raw`Newton’s optimizer solves $H\boldsymbol{\delta} = -\nabla f$ to jump straight to the quadratic bowl bottom in 1 step.`,
      bookRef: mml('§5.8 Linearization and Multivariate Taylor Series'),
    },
  ],

  'partial-derivatives': [
    {
      id: 'freeze-other-knobs',
      title: 'Freeze Every Other Variable, Nudge Just One',
      oneLine: '∂f/∂xᵢ treats every other input as a frozen constant while differentiating along xᵢ.',
      plainEnglish:
        'Training adjusts millions of weights, so you cannot ask for one single slope. Partial derivatives isolate each weight knob one by one: hold 999,999 knobs still and see how nudging knob i shifts loss.',
      keyEquation: String.raw`\frac{\partial f}{\partial x_i}(\mathbf{x}) = \lim_{h \to 0} \frac{f(\dots, x_i+h, \dots) - f(\dots, x_i, \dots)}{h}`,
      tinyExample: String.raw`For $f(w, b) = 3w^2 + 5wb$: freeze $b$, so $\frac{\partial f}{\partial w} = 6w + 5b$; freeze $w$, so $\frac{\partial f}{\partial b} = 5w$.`,
      bookRef: mml('§5.2 Partial Differentiation and Gradients'),
      prereqConceptId: 'derivatives',
    },
    {
      id: 'pack-into-gradient',
      title: 'Pack All Partials Into One Gradient Vector',
      oneLine: 'Stacking [∂f/∂x₁, ..., ∂f/∂x_d]ᵀ creates the gradient ∇f pointing steepest uphill.',
      plainEnglish:
        'Each partial derivative is a coordinate along one axis. Putting them side by side gives one arrow pointing in the combined direction where f rises fastest.',
      keyEquation: String.raw`\nabla_{\mathbf{x}} f = \begin{bmatrix} \partial f / \partial x_1 \\ \vdots \\ \partial f / \partial x_d \end{bmatrix}`,
      tinyExample: String.raw`At $(w,b)=(1,2)$ above, $\nabla f = [6(1)+5(2),\; 5(1)]^T = [16,\; 5]^T$: weight $w$ hurts loss $3\times$ more than $b$.`,
      bookRef: mml('§5.2.1 Basic Rules of Partial Differentiation'),
    },
    {
      id: 'second-order-symmetry',
      title: 'Cross Partials & Clairaut Symmetry',
      oneLine: 'Differentiating by x then y gives the same answer as y then x for smooth losses.',
      plainEnglish:
        'Because ∂²f/∂x∂y equals ∂²f/∂y∂x on smooth curves, the Hessian curvature matrix is symmetric — which guarantees real eigenvalues and perpendicular principal axes of curvature.',
      keyEquation: String.raw`\frac{\partial^2 f}{\partial x_i \partial x_j} = \frac{\partial^2 f}{\partial x_j \partial x_i}`,
      tinyExample: String.raw`On $f(w,b)=5wb$, $\partial_b(\partial_w f) = 5 = \partial_w(\partial_b f)$.`,
      bookRef: mml('§5.7 Higher-Order Derivatives'),
    },
  ],

  'chain-rule': [
    {
      id: 'rate-multiplication',
      title: 'Nested Pipes Multiply Local Rates',
      oneLine: 'If nudging x shifts u by factor a, and u shifts y by factor b, x shifts y by b·a.',
      plainEnglish:
        'Deep models are chains of simple functions stacked layer on layer. Rather than expanding giant nested algebra, the chain rule multiplies each layer’s small local derivative cleanly.',
      keyEquation: String.raw`y = g(u),\; u = h(x) \implies \frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}`,
      tinyExample: String.raw`If $u = 3x$ (speed $3\times$) and $y = u^2$ at $u=6$ (speed $2u=12\times$), total rate $\frac{dy}{dx} = 12 \cdot 3 = 36$.`,
      bookRef: mml('§5.2.2 Chain Rule'),
      prereqConceptId: 'partial-derivatives',
    },
    {
      id: 'multivariable-path-sum',
      title: 'Sum Over Every Path When Variables Fork',
      oneLine: 'When x feeds multiple intermediate nodes t₁, t₂ into L, add each branch’s chain product.',
      plainEnglish:
        'Think of error signal flowing backward like water: whenever one weight touches two neurons later in the network, both upstream influences add together cleanly.',
      keyEquation: String.raw`\frac{\partial L}{\partial x} = \sum_k \frac{\partial L}{\partial t_k} \frac{\partial t_k}{\partial x}`,
      tinyExample: String.raw`In residual block $y = x + F(x)$, gradient adds both paths: $\frac{\partial y}{\partial x} = 1 + F'(x)$ (stopping gradient death!).`,
      bookRef: mml('§5.2.2 Chain Rule'),
    },
    {
      id: 'foundation-of-backprop',
      title: 'Reverse Reuse Equals Backpropagation',
      oneLine: 'Computing ∂L/∂layer from output back to input avoids recomputing downstream derivatives.',
      plainEnglish:
        'If a network has 100 weights and 1 loss number, walking backward from the loss computes every weight’s sensitivity in ONE reverse sweep instead of 100 forward sweeps.',
      keyEquation: String.raw`\boldsymbol{\delta}^{(l)} = (W^{(l+1)T} \boldsymbol{\delta}^{(l+1)}) \odot \sigma'(z^{(l)})`,
      tinyExample: String.raw`Reusing $\partial L / \partial z^{(2)}$ turns $O(W^2)$ redundant algebra into one clean $O(W)$ backward pass.`,
      bookRef: mml('§5.6 Backpropagation and Automatic Differentiation'),
    },
  ],

  'extrema': [
    {
      id: 'stationary-points-grad-zero',
      title: 'Flat Slope Means Candidate Peak, Valley, or Saddle',
      oneLine: 'A point can only be a smooth peak or valley where every partial derivative is zero.',
      plainEnglish:
        'Imagine standing on hills: if any direction still tilts downward, you can walk lower and are not at a minimum yet. Only completely flat points (∇f = 0) can be valleys.',
      keyEquation: String.raw`\nabla f(\mathbf{x}^*) = \mathbf{0}`,
      tinyExample: String.raw`On $f(x,y) = x^2 - y^2$, $(0,0)$ is flat ($\nabla f = (0,0)$), yet moving in $y$ drops immediately!`,
      bookRef: mml('§7.1 Optimization Using Gradient Descent'),
      prereqConceptId: 'partial-derivatives',
    },
    {
      id: 'saddles-outnumber-local-min',
      title: 'Hessian Eigenvalues Tell Valley vs Saddle',
      oneLine: 'All positive curvature eigenvalues = valley; mixed signs = saddle point (Pringles chip).',
      plainEnglish:
        'In 10 million dimensions, getting all 10 million curvatures positive simultaneously is rare. Most flat spots in deep learning are saddle points where SGD slips down the negative direction.',
      keyEquation: String.raw`\lambda_i(H) > 0 \;\forall i \implies \text{strict local minimum}`,
      tinyExample: String.raw`For $x^2+y^2$, $H=\text{diag}(2,2)$ (+,+ valley); for $x^2-y^2$, $H=\text{diag}(2,-2)$ (+,− saddle).`,
      bookRef: mml('§5.7 Higher-Order Derivatives'),
    },
    {
      id: 'convexity-global-guarantee',
      title: 'Convexity Means No Traps',
      oneLine: 'In a convex bowl, every flat spot is automatically the true global minimum.',
      plainEnglish:
        'Linear regression, Ridge, logistic regression, and SVMs are crafted to form convex bowls so any converging gradient solver lands at the single best solution.',
      keyEquation: String.raw`H(\mathbf{x}) \succeq 0 \;\forall \mathbf{x} \implies \text{local min} = \text{global min}`,
      tinyExample: String.raw`Quadratic MSE loss $\|X\mathbf{w}-\mathbf{y}\|^2$ has constant Hessian $2X^TX \succeq 0$: zero false valleys.`,
      bookRef: mml('§7.3 Convex Optimization'),
    },
  ],

  'lagrange': [
    {
      id: 'gradients-align-on-boundary',
      title: 'Uphill Steepest Must Align With Constraint Wall',
      oneLine: 'At a constrained optimum, you cannot slide along the fence g(x)=0 without rising.',
      plainEnglish:
        'Think of hiking along a narrow fence path: the lowest or highest spot along the path occurs right when the hill’s gradient points straight perpendicular to the fence (parallel to ∇g).',
      keyEquation: String.raw`\nabla f(\mathbf{x}) = \lambda \nabla g(\mathbf{x}), \qquad g(\mathbf{x}) = 0`,
      tinyExample: String.raw`Maximizing $xy$ along circle $x^2+y^2=2$: gradients align cleanly at $x=y=1$.`,
      bookRef: mml('§7.2 Constrained Optimization and Lagrange Multipliers'),
      prereqConceptId: 'extrema',
    },
    {
      id: 'lagrangian-unconstrained-trick',
      title: 'Packing Constraints Into One Unconstrained Function',
      oneLine: 'Adding −λ g(x) lets you take ordinary zero gradients over (x, λ).',
      plainEnglish:
        'Instead of solving awkward restricted boundaries directly, Lagrange multipliers introduce one extra scalar λ pricing the constraint violation and let standard gradient = 0 solve both.',
      keyEquation: String.raw`\mathcal{L}(\mathbf{x}, \lambda) = f(\mathbf{x}) - \lambda g(\mathbf{x}), \qquad \nabla_{\mathbf{x}, \lambda} \mathcal{L} = 0`,
      tinyExample: String.raw`In PCA, maximizing $\mathbf{v}^T S\mathbf{v} - \lambda(\mathbf{v}^T\mathbf{v}-1)$ gives $S\mathbf{v}=\lambda\mathbf{v}$ directly!`,
      bookRef: mml('§7.2 Constrained Optimization and Lagrange Multipliers'),
    },
    {
      id: 'kkt-duality-in-ml',
      title: 'Duality & KKT Unlock SVM Margins',
      oneLine: 'Lagrange duality turns margin geometry into pairwise dot products (kernel trick).',
      plainEnglish:
        'For inequality rules like "stay outside the margin" in SVMs, nonzero multipliers αᵢ > 0 highlight only the critical boundary points — literally called support vectors.',
      keyEquation: String.raw`\alpha_i \big(y_i(\mathbf{w}^T\mathbf{x}_i+b) - 1\big) = 0 \quad (\text{complementary slackness})`,
      tinyExample: String.raw`95% of safe training points get $\alpha_i = 0$ and never affect the SVM boundary at inference.`,
      bookRef: mml('§12.3 Dual Support Vector Machine'),
    },
  ],

  'jacobian': [
    {
      id: 'matrix-of-all-partials',
      title: 'Every Output Row × Every Input Column',
      oneLine: 'For vector-to-vector map y = f(x), the Jacobian stacks every output’s gradient row-by-row.',
      plainEnglish:
        'When a function outputs a vector instead of a single number (like a neural network layer transforming 128 features into 64 features), you need 64×128 slopes packed cleanly into one matrix.',
      keyEquation: String.raw`J_{ij} = \frac{\partial y_i}{\partial x_j}, \qquad J \in \mathbb{R}^{m \times n}`,
      tinyExample: String.raw`For $f(r,\theta) = (r\cos\theta,\, r\sin\theta)$, row 1 slopes w.r.t. $(r,\theta)$ sit atop row 2 slopes.`,
      bookRef: mml('§5.3 Gradients of Vector-Valued Functions'),
      prereqConceptId: 'partial-derivatives',
    },
    {
      id: 'vector-chain-rule-matmul',
      title: 'Vector Chain Rule = Jacobian Matrix Multiply',
      oneLine: 'Differentiating composed vector layers g(f(x)) multiplies their Jacobians.',
      plainEnglish:
        'The same chain rule from 1D calculus works on multi-dimensional layers: multiply the upstream gradient vector by each layer’s Jacobian matrix — without ever flattening them blindly.',
      keyEquation: String.raw`J_{g \circ f}(\mathbf{x}) = J_g(f(\mathbf{x})) \cdot J_f(\mathbf{x})`,
      tinyExample: String.raw`Linear layer $\mathbf{y} = W\mathbf{x}$ has constant Jacobian $J = W$, so chain backprop multiplies by $W^T$.`,
      bookRef: mml('§5.3 Gradients of Vector-Valued Functions'),
    },
    {
      id: 'det-j-volume-stretch',
      title: '|det J| Scales Area/Volume Under Warping',
      oneLine: 'Transforming random samples warps space; dividing by |det J| keeps probabilities summing to 1.',
      plainEnglish:
        'If a map stretches a tiny patch to 3× area, density must drop to 1/3 so total probability stays 1. Normalizing Flows and continuous change-of-variables rely on |det J| directly.',
      keyEquation: String.raw`p_{\mathbf{y}}(\mathbf{y}) = p_{\mathbf{x}}(\mathbf{x}) \left|\det \frac{\partial \mathbf{x}}{\partial \mathbf{y}}\right|`,
      tinyExample: String.raw`Polar integration uses $dx\,dy = r\,dr\,d\theta$ because $\det J_{\text{polar}} = r$.`,
      bookRef: mml('§6.7.2 Change of Variables'),
    },
  ],

  'dot-product': [
    {
      id: 'multiply-and-sum-scalar',
      title: 'Multiply Matching Entries, Then Add Into ONE Number',
      oneLine: 'Unlike element-wise product, dot product collapses two vectors into a single scalar score.',
      plainEnglish:
        'Line up two feature lists side by side, multiply matching positions, and add every term together. That single summary score measures total alignment.',
      keyEquation: String.raw`\mathbf{a} \cdot \mathbf{b} = \sum_{i=1}^d a_i b_i \in \mathbb{R}`,
      tinyExample: String.raw`$(1,2)\cdot(3,4) = 1\cdot 3 + 2\cdot 4 = 3 + 8 = \mathbf{11}$ (a scalar, NOT $(3,8)$).`,
      bookRef: mml('§3.2.1 Dot Product'),
      prereqConceptId: 'vectors',
    },
    {
      id: 'alignment-and-orthogonality',
      title: 'Angle & Zero Means Perpendicular',
      oneLine: 'Dot product = ||a|| ||b|| cos θ: positive means same direction, zero means 90° unrelated.',
      plainEnglish:
        'Dividing dot product by lengths isolates cos θ from −1 to +1. Whenever two non-zero vectors have dot product zero, they sit at exact right angles and carry zero shared projection.',
      keyEquation: String.raw`\mathbf{a}\cdot\mathbf{b} = \|\mathbf{a}\|\|\mathbf{b}\|\cos\theta, \qquad \mathbf{a}\perp\mathbf{b} \iff \mathbf{a}\cdot\mathbf{b} = 0`,
      tinyExample: String.raw`$(2, -1)\cdot(1, 2) = 2 - 2 = 0 \implies$ orthogonal ($90^\circ$), NOT parallel.`,
      bookRef: mml('§3.4 Angles and Orthogonality'),
    },
    {
      id: 'linear-neuron-and-attention',
      title: 'Every Neuron, SVM & Attention Head Runs on Dot Products',
      oneLine: 'Scores wᵀx + b and Transformer q·k / √dₖ literally compute similarity via dot products.',
      plainEnglish:
        'In deep learning, a neuron checks "how much does input x match learned template w?" — just one dot product plus bias. Self-attention compares Query and Key vectors the exact same way.',
      keyEquation: String.raw`\text{score}(q, k) = \frac{\mathbf{q}\cdot\mathbf{k}}{\sqrt{d_k}}`,
      tinyExample: String.raw`Embedding search picks the document whose unit vector gives the highest cosine similarity with the query.`,
      bookRef: mml('§3.2 Inner Products'),
    },
  ],

  'vector-spaces': [
    {
      id: 'subspace-closure-rules',
      title: 'A Room Closed Under Adding & Scaling (Must Include Zero)',
      oneLine: 'Any valid subspace allows arbitrary linear combinations and never leaves the room.',
      plainEnglish:
        'Not every cloud of vectors forms a vector space — a flat plane missing the origin (0,0,0) fails scaling by 0. Subspaces are lines, planes, and hyperplanes anchored cleanly at zero.',
      keyEquation: String.raw`\mathbf{u}, \mathbf{v} \in S \implies \alpha\mathbf{u} + \beta\mathbf{v} \in S \quad \forall \alpha, \beta \in \mathbb{R}`,
      tinyExample: String.raw`The shifted line $y = x + 1$ is affine (not a subspace), while $y = x$ through $(0,0)$ IS a subspace.`,
      bookRef: mml('§2.4.3 Vector Subspaces'),
      prereqConceptId: 'vectors',
    },
    {
      id: 'span-and-independence',
      title: 'Span = Reach; Independence = Zero Redundancy',
      oneLine: 'Span is every point reachable by mixing vectors; independence means none can be forged from the rest.',
      plainEnglish:
        'Think of paint colors: Red + Blue can span purple tones, so throwing Purple in the kit adds zero new reachable colors (dependent!). An independent kit contains zero duplicates.',
      keyEquation: String.raw`\sum c_i \mathbf{v}_i = \mathbf{0} \implies c_1 = \dots = c_k = 0`,
      tinyExample: String.raw`$\{(1,0), (0,1), (2,3)\}$ spans all of $\mathbb{R}^2$, yet $(2,3)=2(1,0)+3(0,1)$ is redundant.`,
      bookRef: mml('§2.5 Linear Independence'),
    },
    {
      id: 'basis-and-dimension',
      title: 'Basis = Minimal Independent Coordinate Axes',
      oneLine: 'Dimension equals the exact count of basis vectors needed for unique coordinates.',
      plainEnglish:
        'Every point in a subspace gets ONE unique recipe from its basis vectors. PCA learns a rotated low-dimensional basis so complex 1000-D inputs reduce to a few informative coordinates.',
      keyEquation: String.raw`\text{Basis} = \text{Minimal spanning set} = \text{Maximal independent set}`,
      tinyExample: String.raw`Any line in $\mathbb{R}^{100}$ still has dimension $1$ because a single direction vector spans it all.`,
      bookRef: mml('§2.6.1 Generating Set and Basis'),
    },
  ],

  'four-subspaces': [
    {
      id: 'image-column-space',
      title: 'Image (Column Space) = Everything Ax Can Reach',
      oneLine: 'All linear combinations of A’s columns form the exact space of solvable right-hand sides b.',
      plainEnglish:
        'Even if A transforms 5D vectors into 3D vectors, maybe A only reaches a 2D plane inside 3D space. Any target b lying off that reachable sheet has no exact Ax = b solution.',
      keyEquation: String.raw`\text{Im}(A) = \text{span}(\text{cols of } A), \qquad \dim(\text{Im}(A)) = r`,
      tinyExample: String.raw`A $2\times 2$ rank-1 matrix can only output points along a single line — its reachable image has dimension 1.`,
      bookRef: mml('§2.7.3 Image and Kernel'),
      prereqConceptId: 'vector-spaces',
    },
    {
      id: 'kernel-null-space',
      title: 'Kernel (Null Space) = Everything Crushed to Zero',
      oneLine: 'Vectors x with Ax = 0 represent hidden directions invisible to matrix A.',
      plainEnglish:
        'If two inputs differ by a null-space vector, A outputs the exact same result for both. In deep models, weight perturbations inside the null space leave outputs unchanged.',
      keyEquation: String.raw`\ker(A) = \{\mathbf{x} \in \mathbb{R}^n : A\mathbf{x} = \mathbf{0}\}`,
      tinyExample: String.raw`For $A=[1,\, 1]$, any vector $(t, -t)^T$ sums to zero, forming a 1D kernel line.`,
      bookRef: mml('§2.7.3 Image and Kernel'),
    },
    {
      id: 'rank-nullity-conservation',
      title: 'Rank–Nullity: Reachable + Crushed = Input Dimensions',
      oneLine: 'Every input dimension is either preserved into output or squashed into the kernel.',
      plainEnglish:
        'Dimensions never vanish into thin air: if A takes 100 inputs and can only reach 40 independent outputs, then a 60-dimensional kernel gets crushed to zero.',
      keyEquation: String.raw`\text{rank}(A) + \dim(\ker(A)) = n`,
      tinyExample: String.raw`For a $3 \times 5$ matrix of rank $2$, $\dim(\ker(A)) = 5 - 2 = 3$.`,
      bookRef: strang('Ch. 3 The Four Fundamental Subspaces'),
    },
  ],

  'orthogonality': [
    {
      id: 'orthonormal-easy-coords',
      title: 'Perpendicular Axes Read Coordinates via Plain Dot Products',
      oneLine: 'With orthonormal basis Q (QᵀQ = I), finding coordinates avoids solving matrix equations.',
      plainEnglish:
        'In tilted non-perpendicular axes, changing one coordinate forces adjusting the others. With unit perpendicular axes, each coordinate is just a fast independent dot product — and Q⁻¹ = Qᵀ.',
      keyEquation: String.raw`Q^T Q = I \implies \mathbf{x} = \sum_i (\mathbf{q}_i^T \mathbf{x})\mathbf{q}_i`,
      tinyExample: String.raw`Rotating 2D vectors by $R(\theta)$ preserves lengths because $R^T R = I$.`,
      bookRef: mml('§3.5 Orthonormal Basis'),
      prereqConceptId: 'dot-product',
    },
    {
      id: 'orthogonal-projection-closest',
      title: 'Orthogonal Projection Finds the Closest Shadow',
      oneLine: 'Drop a 90° perpendicular onto subspace S to minimize distance ||x − proj_S(x)||.',
      plainEnglish:
        'If your target y does not live inside the subspace your model can build, the shortest possible error arrow happens when residual y − ŷ stands strictly perpendicular to the model plane.',
      keyEquation: String.raw`\text{proj}_{\mathbf{u}}(\mathbf{x}) = \frac{\mathbf{u}^T\mathbf{x}}{\mathbf{u}^T\mathbf{u}}\mathbf{u}, \qquad \mathbf{u} \perp (\mathbf{x} - \text{proj}_{\mathbf{u}}(\mathbf{x}))`,
      tinyExample: String.raw`Projecting $(3,4)$ onto the $x$-axis $(1,0)$ drops straight down to $(3,0)$, leaving perpendicular residual $(0,4)$.`,
      bookRef: mml('§3.8.1 Projection onto One-Dimensional Subspaces (Lines)'),
    },
    {
      id: 'gram-schmidt-qr',
      title: 'Gram–Schmidt & QR Turn Any Basis Perpendicular',
      oneLine: 'Subtract each prior shadow one vector at a time to produce Q (orthonormal) and R (triangular).',
      plainEnglish:
        'Even if raw features overlap at weird angles, subtracting projections sequentially leaves clean independent axes without changing what space they span. That factorization A = QR powers stable regression.',
      keyEquation: String.raw`\tilde{\mathbf{u}}_k = \mathbf{v}_k - \sum_{j<k} \text{proj}_{\mathbf{u}_j}(\mathbf{v}_k), \qquad A = QR`,
      tinyExample: String.raw`Stable ` + '`np.linalg.lstsq`' + ` solves $R\mathbf{x} = Q^T\mathbf{y}$ via QR/SVD instead of squaring condition numbers in $X^TX$.`,
      bookRef: mml('§3.8.3 Gram-Schmidt Orthogonalization'),
    },
  ],

  'diagonalization': [
    {
      id: 'rotate-stretch-rotate-back',
      title: 'Rotate to Eigenbasis, Stretch Fast, Rotate Back',
      oneLine: 'Writing A = PΛP⁻¹ turns ugly coupled matrix powers Aᵏ into simple scalar powers λᵏ.',
      plainEnglish:
        'A matrix mixes x and y together, making powers A¹⁰⁰ exhausting. Changing into its eigenvector basis untangles the axes so A acts like separate independent scalars, then rotates back.',
      keyEquation: String.raw`A = P\Lambda P^{-1} \implies A^k = P\Lambda^k P^{-1}`,
      tinyExample: String.raw`Computing $A^{10}$ drops from $10$ full matrix products to just taking $\lambda_i^{10}$ on the diagonal.`,
      bookRef: mml('§4.4 Eigendecomposition and Diagonalization'),
      prereqConceptId: 'eigenvalues',
    },
    {
      id: 'spectral-theorem-symmetric',
      title: 'Symmetric Matrices Always Have Orthogonal Real Axes',
      oneLine: 'Covariance matrices (S = Sᵀ) diagonalize as QΛQᵀ with guaranteed real λ and Q⁻¹ = Qᵀ.',
      plainEnglish:
        'Unlike arbitrary asymmetric matrices that may lack full eigenvectors or have complex numbers, symmetric matrices (like covariances and Hessians) ALWAYS give real eigenvalues on perpendicular axes.',
      keyEquation: String.raw`S = S^T \implies S = Q\Lambda Q^T, \qquad Q^TQ = I,\; \lambda_i \in \mathbb{R}`,
      tinyExample: String.raw`This theorem is why PCA’s principal component axes are guaranteed mutually perpendicular.`,
      bookRef: mml('§4.4 Eigendecomposition and Diagonalization'),
    },
    {
      id: 'positive-definite-bowls',
      title: 'All λ > 0 Defines a Strictly Convex Bowl',
      oneLine: 'Symmetric matrix S is positive definite iff xᵀSx > 0 for all nonzero x (every λᵢ > 0).',
      plainEnglish:
        'Checking eigenvalues of a Hessian or covariance tells you instantly whether the quadratic form curves strictly upward like a clean valley or flips upside down along an unstable axis.',
      keyEquation: String.raw`\lambda_i(S) > 0 \;\forall i \iff \mathbf{x}^T S\mathbf{x} > 0 \;\forall \mathbf{x} \neq \mathbf{0}`,
      tinyExample: String.raw`Gaussian covariance $\Sigma$ must have $\lambda_i > 0$ so probability contours form valid closed ellipses.`,
      bookRef: mml('§3.2.3 Symmetric, Positive Definite Matrices'),
    },
  ],

  'svd': [
    {
      id: 'rotate-stretch-rotate-any-shape',
      title: 'Works on ANY Rectangular m×n Matrix',
      oneLine: 'A = UΣVᵀ factors any matrix into input rotation Vᵀ, non-negative axis stretch Σ, output rotation U.',
      plainEnglish:
        'Eigendecomposition fails on rectangular data tables (like 10,000 users × 500 movies). SVD generalizes it cleanly: find best perpendicular input directions V, stretch each by σᵢ ≥ 0, land on perpendicular outputs U.',
      keyEquation: String.raw`A = U \Sigma V^T, \qquad U^TU = I_m,\; V^TV = I_n,\; \sigma_1 \ge \sigma_2 \ge \dots \ge 0`,
      tinyExample: String.raw`A $2 \times 3$ matrix cannot have eigenvalues, yet SVD cleanly maps unit spheres in $\mathbb{R}^3$ to ellipses in $\mathbb{R}^2$.`,
      bookRef: mml('§4.5 Singular Value Decomposition'),
      prereqConceptId: 'diagonalization',
    },
    {
      id: 'svd-vs-eigen-link',
      title: 'Built From Symmetric Eigenbases of AᵀA and AAᵀ',
      oneLine: 'Right singular vectors V are eigenvectors of AᵀA, with singular values σᵢ = √λᵢ.',
      plainEnglish:
        'Multiplying AᵀA builds a square symmetric matrix whose eigenvectors give V and whose square-root eigenvalues give positive stretches σᵢ — explaining why SVD is always stable and real.',
      keyEquation: String.raw`A^T A = V \Sigma^2 V^T, \qquad \sigma_i = \sqrt{\lambda_i(A^TA)}`,
      tinyExample: String.raw`Running SVD directly on centered data $X$ avoids forming $X^TX$ explicitly, cutting numerical squaring error in half!`,
      bookRef: mml('§4.5.2 Construction of the SVD'),
    },
    {
      id: 'eckart-young-compression',
      title: 'Low-Rank Approximation & LoRA Compression',
      oneLine: 'Keeping top k singular triples gives the mathematically closest rank-k matrix (Eckart–Young).',
      plainEnglish:
        'Sorting singular values from largest to smallest orders patterns by energy. Keeping just top k builds Netflix recommendations, image compression, and Low-Rank Adaptation (LoRA) in LLMs.',
      keyEquation: String.raw`A_k = \sum_{i=1}^k \sigma_i \mathbf{u}_i \mathbf{v}_i^T`,
      tinyExample: String.raw`Keeping top $16$ out of $4096$ directions stores $100\times$ fewer weights while capturing core update signal.`,
      bookRef: mml('§4.6 Matrix Approximation'),
    },
  ],

  'pseudoinverse': [
    {
      id: 'normal-equations-closest',
      title: 'When Exact Fails, Drop Perpendicular to Nearest Solution',
      oneLine: 'Least squares solves XᵀXw = Xᵀy so the residual error is perpendicular to every feature column.',
      plainEnglish:
        'With 1,000 noisy training rows and 5 weights, no line hits every point exactly. Projecting y onto the column space of X finds weights giving the smallest possible sum of squared errors.',
      keyEquation: String.raw`X^T X \mathbf{w}^* = X^T \mathbf{y} \implies \mathbf{w}^* = (X^TX)^{-1}X^T\mathbf{y}`,
      tinyExample: String.raw`If $X^T(\mathbf{y} - X\mathbf{w}^*) = \mathbf{0}$, no feature correlates with the leftover mistake anymore.`,
      bookRef: mml('§3.8.2 Projection onto General Subspaces'),
      prereqConceptId: 'orthogonality',
    },
    {
      id: 'moore-penrose-via-svd',
      title: 'Moore–Penrose Pseudoinverse Handles Zero Pivots Cleanly',
      oneLine: 'Even when XᵀX is non-invertible, X⁺ = VΣ⁺Uᵀ flips non-zero singular values and zeroes the rest.',
      plainEnglish:
        'Ordinary matrix inverse crashes if any column is redundant (σᵢ = 0) or if you have fewer rows than columns. The pseudoinverse cleanly skips zero singular values and returns the shortest-length solution.',
      keyEquation: String.raw`A^+ = V \Sigma^+ U^T, \qquad \sigma_i^+ = \begin{cases} 1/\sigma_i & \sigma_i > 0 \\ 0 & \sigma_i = 0 \end{cases}`,
      tinyExample: String.raw`For wide matrix $[1, 1]$ solving $w_1+w_2=4$, $A^+ = [0.5, 0.5]^T$ returns minimum-norm $(2, 2)$.`,
      bookRef: dl('§2.9 The Moore-Penrose Pseudoinverse'),
      prereqConceptId: 'svd',
    },
    {
      id: 'ridge-stabilizes-inversion',
      title: 'Why Small Ridge Penalty λI Prevents Explosion',
      oneLine: 'Tiny singular values blow up 1/σᵢ; Ridge shifts eigenvalues upward by λ.',
      plainEnglish:
        'Noise along a nearly flat column makes σ ≈ 0.001, so 1/σ multiplies noise by 1,000×. Adding λI (Ridge / L2 weight decay) stabilizes weights automatically.',
      keyEquation: String.raw`\mathbf{w}_{\text{ridge}} = (X^TX + \lambda I)^{-1} X^T\mathbf{y}`,
      tinyExample: String.raw`Adding $\lambda = 0.01$ lifts $\sigma = 0.001$ smoothly so noisy weights stop oscillating wildly.`,
      bookRef: mml('§9.2.4 MAP Estimation as Regularization'),
    },
  ],

  'probability-basics': [
    {
      id: 'events-and-total-one',
      title: 'Sample Space Rules Sum Cleanly to 1',
      oneLine: 'Probabilities sit in [0,1] and disjoint full outcomes always sum to 100%.',
      plainEnglish:
        'A probability model simply splits certainty (total 1.0) across possible outcomes. Knowing one complement 1 − P(A) immediately bounds everything left.',
      keyEquation: String.raw`0 \le P(A) \le 1, \qquad P(A \cup B) = P(A) + P(B) - P(A \cap B)`,
      tinyExample: String.raw`Softmax outputs turn raw class logits into valid probabilities in $[0,1]$ summing to $1$.`,
      bookRef: mml('§6.1 Construction of a Probability Space'),
    },
    {
      id: 'conditional-vs-joint',
      title: 'Zooming In: Joint P(A,B) vs Conditional P(A|B)',
      oneLine: 'Conditioning shrinks your universe down to only cases where B already happened.',
      plainEnglish:
        'P(A,B) asks how often BOTH happen out of everyone. P(A|B) zooms exclusively inside circle B and asks what fraction of B also has A — crucial to avoid flipping P(disease|pos) with P(pos|disease).',
      keyEquation: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}`,
      tinyExample: String.raw`If $20\%$ carry umbrellas and $15\%$ have rain+umbrella, $P(\text{rain} \mid \text{umbrella}) = 0.15/0.20 = 0.75$.`,
      bookRef: mml("§6.3 Sum Rule, Product Rule, and Bayes' Theorem"),
    },
    {
      id: 'independence-factors-product',
      title: 'Independence Lets Joint Probabilities Multiply',
      oneLine: 'Events A and B are independent iff knowing B reveals zero information about A.',
      plainEnglish:
        'If variables do not influence each other, P(A,B) breaks apart cleanly as P(A)·P(B). Machine learning uses log(P(x₁)P(x₂)...) = Σ log P(xᵢ) for i.i.d. data likelihoods.',
      keyEquation: String.raw`P(A \cap B) = P(A)P(B) \iff P(A \mid B) = P(A)`,
      tinyExample: String.raw`Naive Bayes explicitly assumes words inside an email are conditionally independent given spam/ham.`,
      bookRef: mml('§6.4.5 Statistical Independence'),
    },
  ],

  'bayes-theorem': [
    {
      id: 'invert-evidence-to-cause',
      title: 'Inverting Evidence P(E|H) Into Cause Belief P(H|E)',
      oneLine: 'Bayes combines how common a cause is (prior) with how well it explains the clue (likelihood).',
      plainEnglish:
        'Tests measure P(positive | disease), yet a patient needs P(disease | positive). You CANNOT flip a conditional blindly — you must weigh how rare the disease was beforehand.',
      keyEquation: String.raw`P(H \mid E) = \frac{P(E \mid H)\, P(H)}{P(E)}`,
      tinyExample: String.raw`A $99\%$ accurate test on a $1$-in-$1000$ rare condition gives only $\approx 9\%$ chance positive means true disease!`,
      bookRef: mml("§6.3 Sum Rule, Product Rule, and Bayes' Theorem"),
      prereqConceptId: 'probability-basics',
    },
    {
      id: 'base-rate-and-evidence',
      title: 'Prior Base Rate Anchors Posterior & Marginal Sums Total',
      oneLine: 'P(E) sums all ways the clue could occur: true positives plus false alarms.',
      plainEnglish:
        'The denominator P(E) = P(E|H)P(H) + P(E|¬H)P(¬H) is simply a normalizing constant making posterior beliefs sum back to 1. MAP drops P(E) since it never depends on candidate H.',
      keyEquation: String.raw`P(E) = \sum_{h} P(E \mid h)P(h)`,
      tinyExample: String.raw`Out of $1000$ emails ($200$ spam, $800$ normal), if $160$ spam and $40$ normal contain "FREE", $P(\text{spam}\mid\text{"FREE"}) = \frac{160}{160+40}=80\%$.`,
      bookRef: mml("§6.3 Sum Rule, Product Rule, and Bayes' Theorem"),
    },
    {
      id: 'generative-classifiers-map',
      title: 'Why Weight Regularization Equals a Gaussian Prior',
      oneLine: 'Maximizing posterior P(w|data) gives MLE fit plus L2/L1 penalty from prior P(w).',
      plainEnglish:
        'Taking −log(likelihood × prior) turns Bayesian belief updating directly into loss + regularization: data likelihood fits targets while the prior keeps weights small and calm.',
      keyEquation: String.raw`-\log P(\mathbf{w} \mid \mathcal{D}) = -\log P(\mathcal{D} \mid \mathbf{w}) - \log P(\mathbf{w}) + \text{const}`,
      tinyExample: String.raw`Zero-mean Gaussian prior $\mathcal{N}(0, \tau^2 I)$ adds exact L2 penalty $\frac{1}{2\tau^2}\|\mathbf{w}\|^2$.`,
      bookRef: mml('§8.3.2 Maximum A Posteriori Estimation'),
    },
  ],

  'random-variables': [
    {
      id: 'map-outcome-to-number',
      title: 'A Random Variable Numbers Every Random Outcome',
      oneLine: 'Maps messy real-world events (spam/ham, clicks) to numbers you can average and differentiate.',
      plainEnglish:
        'Computers cannot differentiate "spam vs not spam" directly; labeling outcomes $X \in \{0, 1\}$ or pixel intensities $X \in \mathbb{R}$ lets probability connect directly to calculus.',
      keyEquation: String.raw`X : \Omega \to \mathbb{R}`,
      tinyExample: String.raw`Sum of two dice maps $(3, 5) \mapsto 8$, letting us ask $P(X \ge 8)$ cleanly.`,
      bookRef: mml('§6.1.2 Probability and Random Variables'),
      prereqConceptId: 'probability-basics',
    },
    {
      id: 'pmf-vs-pdf-height',
      title: 'Discrete PMF Gives Probability; Continuous PDF Gives Density',
      oneLine: 'At a single continuous point P(X = x) = 0; probability lives strictly in area under the PDF curve.',
      plainEnglish:
        'A discrete PMF bar has height equal to probability (all heights ≤ 1). A continuous PDF can exceed height 1 on a narrow spike because only the area (integral) over an interval equals probability.',
      keyEquation: String.raw`P(a \le X \le b) = \int_a^b f_X(x)\,dx, \qquad \int_{-\infty}^\infty f_X(x)\,dx = 1`,
      tinyExample: String.raw`A uniform density on $[0, 0.25]$ has constant height $f(x) = 4 > 1$ because $4 \times 0.25 = 1$.`,
      bookRef: mml('§6.2 Discrete and Continuous Probabilities'),
    },
    {
      id: 'cdf-links-all',
      title: 'CDF F(x) = P(X ≤ x) Unifies Both Worlds',
      oneLine: 'CDF starts at 0, climbs monotonically to 1, and differentiates back to the PDF.',
      plainEnglish:
        'Cumulative probability works identically for dice tables and bell curves — and inverting F⁻¹(u) on uniform U ~ [0,1] samples any custom distribution in code.',
      keyEquation: String.raw`F_X(x) = P(X \le x), \qquad f_X(x) = \frac{dF_X}{dx}`,
      tinyExample: String.raw`Inverse CDF sampling transforms ` + '`np.random.rand()`' + ` into exponential or Gaussian draws.`,
      bookRef: mml('§6.2.2 Continuous Probabilities'),
    },
  ],

  'expectation-variance': [
    {
      id: 'weighted-average-expectation',
      title: 'Expectation = Probability-Weighted Center of Mass',
      oneLine: 'E[X] weights every possible outcome value by how likely it is to happen.',
      plainEnglish:
        'An ordinary average treats every point equally; expectation weights outcomes by probability. In reinforcement learning, expected return weights rewards along future uncertain trajectories.',
      keyEquation: String.raw`\mathbb{E}[X] = \sum_x x\, p(x) \quad \text{or} \quad \int x\, f(x)\, dx`,
      tinyExample: String.raw`A game paying $10$ pts ($20\%$ chance) or $0$ pts ($80\%$ chance) has $\mathbb{E}[X] = 10(0.2)+0(0.8) = 2$.`,
      bookRef: mml('§6.4 Summary Statistics and Independence'),
      prereqConceptId: 'random-variables',
    },
    {
      id: 'linearity-of-expectation',
      title: 'Expectation Splits Sums Even When Variables Correlate',
      oneLine: 'E[aX + bY] = aE[X] + bE[Y] ALWAYS holds — independence NOT required.',
      plainEnglish:
        'This miracle property lets stochastic gradient descent average tiny mini-batches unbiasedly: the expectation of mini-batch loss equals full dataset risk without independence assumptions.',
      keyEquation: String.raw`\mathbb{E}[aX + bY] = a\mathbb{E}[X] + b\mathbb{E}[Y]`,
      tinyExample: String.raw`Expected total loss over $B$ samples splits cleanly into sum of individual sample expectations.`,
      bookRef: mml('§6.4 Summary Statistics and Independence'),
    },
    {
      id: 'variance-squares-spread',
      title: 'Variance Measures Expected Squared Surprise (Scales by a²)',
      oneLine: 'Var(X) = E[(X − μ)²] penalizes spread; scaling X by constant a scales variance by a².',
      plainEnglish:
        'Variance measures how wildly numbers wobble around the mean. Because it squares differences, doubling weights scales variance by 4 — why Xavier/He initialization scales weights by 1/√n.',
      keyEquation: String.raw`\text{Var}(X) = \mathbb{E}[X^2] - (\mathbb{E}[X])^2, \qquad \text{Var}(aX + b) = a^2\text{Var}(X)`,
      tinyExample: String.raw`If standard normal variance is $1$, scaling by $1/\sqrt{d}$ in Attention keeps dot-product variance $= 1$!`,
      bookRef: mml('§6.4.1 Means and Covariances'),
    },
  ],

  'normal-distribution': [
    {
      id: 'mean-and-spread-shape',
      title: 'Two Knobs Control Everything: Center μ and Width σ',
      oneLine: 'μ shifts where the bell sits; σ controls wide vs sharp peak while area stays 1.',
      plainEnglish:
        'Unlike complicated tables, a Gaussian curve is completely locked in by just mean μ and variance σ². Squeezing σ narrower forces the peak taller so total integral stays 1.',
      keyEquation: String.raw`\mathcal{N}(x \mid \mu, \sigma^2) = \frac{1}{\sqrt{2\pi\sigma^2}} \exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)`,
      tinyExample: String.raw`Doubling $\sigma$ spreads scores wider and halves peak height (via $1/\sqrt{2\pi\sigma^2}$).`,
      bookRef: mml('§6.5 Gaussian Distribution'),
      prereqConceptId: 'expectation-variance',
    },
    {
      id: 'z-score-standardization',
      title: 'Z-Score Turns Every Bell Into Universal Units',
      oneLine: 'Subtracting μ and dividing by σ centers mean at 0 with unit spread (68–95–99.7% rule).',
      plainEnglish:
        'Feature scaling (StandardScaler) and BatchNorm apply z-scoring so height in centimeters and salary in rupees share comparable magnitude during optimization.',
      keyEquation: String.raw`z = \frac{x - \mu}{\sigma} \sim \mathcal{N}(0, 1)`,
      tinyExample: String.raw`$x = 18$ when $\mu = 12, \sigma = 3$ is $z = +2$ standard deviations above average.`,
      bookRef: mml('§6.5 Gaussian Distribution'),
    },
    {
      id: 'log-gaussian-equals-mse',
      title: 'Maximizing Gaussian Likelihood = Minimizing MSE',
      oneLine: 'Taking −log of exp(−(y − ŷ)² / 2σ²) drops the curve cleanly down to squared error.',
      plainEnglish:
        'Squared error is not a random heuristic! Assuming predictions have Gaussian noise around truth automatically yields L2/MSE loss when taking negative log-likelihood.',
      keyEquation: String.raw`-\log \mathcal{N}(y \mid \hat{y}, \sigma^2) = \frac{(y-\hat{y})^2}{2\sigma^2} + \text{const}`,
      tinyExample: String.raw`In VAEs, Gaussian reconstruction loss + KL divergence gives smooth continuous sampling via $z = \mu + \sigma \odot \varepsilon$.`,
      bookRef: mml('§9.2.1 Maximum Likelihood Estimation'),
    },
  ],

  'covariance-matrix': [
    {
      id: 'variance-on-diagonal-cov-off',
      title: 'Diagonal Holds Individual Spread; Off-Diagonal Holds Tilt',
      oneLine: 'Entry Σᵢⱼ measures whether feature i and feature j rise together (+) or opposite (−).',
      plainEnglish:
        'In d dimensions, variance alone misses correlations — height and weight do not vary independently! Covariance matrix Σ stores every pair’s joint co-movement symmetrically (Σ = Σᵀ).',
      keyEquation: String.raw`\Sigma = \frac{1}{n} X_c^T X_c, \qquad \Sigma_{ij} = \text{Cov}(X_i, X_j)`,
      tinyExample: String.raw`If height and weight rise together, $\Sigma_{12} > 0$, tilting the data cloud diagonally uphill.`,
      bookRef: mml('§6.4.1 Means and Covariances'),
      prereqConceptId: 'expectation-variance',
    },
    {
      id: 'geometry-eigenvectors-of-sigma',
      title: 'Eigenvectors of Σ Point Along Cloud Axes',
      oneLine: 'Symmetric Σ guarantees perpendicular eigenvectors aligned with the data ellipse.',
      plainEnglish:
        'Every covariance ellipse has a longest stretch direction (top eigenvector) and perpendicular minor widths. PCA diagonalizes Σ specifically to rotate features into uncorrelated axes.',
      keyEquation: String.raw`\Sigma \mathbf{v}_k = \lambda_k \mathbf{v}_k \implies \text{Var}(\mathbf{v}_k^T \mathbf{x}) = \lambda_k`,
      tinyExample: String.raw`A diagonal covariance matrix means off-diagonals are zero and ellipse axes align cleanly with coordinate axes.`,
      bookRef: mml('§10.2 Maximum Variance Perspective'),
      prereqConceptId: 'diagonalization',
    },
    {
      id: 'zero-cov-vs-independence',
      title: 'Zero Covariance ≠ Independent (Except for Gaussians)',
      oneLine: 'Covariance only sees straight-line trends; curved patterns like y = x² give Cov = 0.',
      plainEnglish:
        'Two variables tightly linked along a U-shape cancel positive and negative halves cleanly, scoring Cov = 0 even though knowing x tells you y exactly. Only jointly Gaussian variables guarantee Cov = 0 ⇒ independent.',
      keyEquation: String.raw`X \perp Y \implies \text{Cov}(X,Y) = 0 \quad (\text{converse fails for nonlinear } Y=X^2)`,
      tinyExample: String.raw`Sampling $X \in \{-1, 0, 1\}$ with $Y = X^2$ yields $\text{Cov}(X, Y) = 0$ despite perfect dependence.`,
      bookRef: mml('§6.4.5 Statistical Independence'),
    },
  ],

  'mle': [
    {
      id: 'flip-parameter-as-knob',
      title: 'Turn the Parameter Knob to Make Observed Data Most Probable',
      oneLine: 'Likelihood treats data as fixed and scores candidate model parameters θ.',
      plainEnglish:
        'Probability fixes fair coin (0.5) and asks P(7 heads | 0.5). Likelihood reverses the lens: you already observed 7/10 heads, so tune θ to maximize P(data | θ) — landing at θ̂ = 0.7.',
      keyEquation: String.raw`\hat{\theta}_{\text{MLE}} = \arg\max_\theta \prod_{i=1}^n p(x_i \mid \theta)`,
      tinyExample: String.raw`Seeing 7 heads in 10 flips maximizes $\theta^7(1-\theta)^3$ exactly at $\hat{\theta} = 7/10 = 0.7$.`,
      bookRef: mml('§8.3.1 Maximum Likelihood Estimation'),
      prereqConceptId: 'probability-basics',
    },
    {
      id: 'log-turns-product-into-sum',
      title: 'Taking Log Stops Underflow & Yields Additive Loss',
      oneLine: 'Multiplying 100,000 tiny numbers vanishes to 0 in float64; log turns products into stable sums.',
      plainEnglish:
        'Because log increases monotonically, maximizing log L(θ) picks the exact same best parameter θ̂ as maximizing L(θ). Flipping sign gives Negative Log-Likelihood (NLL) minimization.',
      keyEquation: String.raw`\hat{\theta}_{\text{MLE}} = \arg\min_\theta \Big( -\sum_{i=1}^n \log p(x_i \mid \theta) \Big)`,
      tinyExample: String.raw`Gaussian NLL becomes MSE, and Categorical NLL becomes Cross-Entropy classification loss.`,
      bookRef: mml('§8.3.1 Maximum Likelihood Estimation'),
    },
    {
      id: 'map-adds-prior-shield',
      title: 'Overfitting Fix: MAP Adds Prior Belief Against Extreme θ',
      oneLine: 'Seeing 3 heads in 3 flips makes MLE guess θ̂ = 1.0; adding a prior softens overfitting.',
      plainEnglish:
        'On tiny datasets, pure MLE memorizes noise (100% confident from 3 samples!). Maximum A Posteriori multiplies likelihood by prior P(θ), preventing impossible 0/1 extremes.',
      keyEquation: String.raw`\hat{\theta}_{\text{MAP}} = \arg\max_\theta \big(\log p(\mathcal{D}\mid\theta) + \log p(\theta)\big)`,
      tinyExample: String.raw`Laplace smoothing (+1 pseudocount) in Naive Bayes is literally MAP with a Beta/Dirichlet prior.`,
      bookRef: mml('§8.3.2 Maximum A Posteriori Estimation'),
      prereqConceptId: 'bayes-theorem',
    },
  ],

  'least-squares': [
    {
      id: 'vertical-residuals-squared',
      title: 'Minimize Vertical Prediction Errors Squared',
      oneLine: 'OLS picks line weights w minimizing Σ (yᵢ − wᵀxᵢ)² = ||y − Xw||₂².',
      plainEnglish:
        'Instead of absolute mistakes that create kinks, squaring vertical errors penalizes big misses harshly and forms one smooth bowl whose unique bottom can be solved cleanly.',
      keyEquation: String.raw`\min_{\mathbf{w}} \|\mathbf{y} - X\mathbf{w}\|_2^2`,
      tinyExample: String.raw`Errors $(-1, +2)$ score $1 + 4 = 5$, letting outliers pull the line harder than small errors do.`,
      bookRef: mml('§9.1 Problem Formulation'),
      prereqConceptId: 'pseudoinverse',
    },
    {
      id: 'normal-equations-geometry',
      title: 'Calculus Setting ∇ = 0 Matches Perpendicular Projection',
      oneLine: 'Both differentiation and 90° column-space projection produce XᵀXw = Xᵀy.',
      plainEnglish:
        'Taking the gradient of ||y − Xw||² and setting it to zero lands on the exact same equation as dropping y perpendicularly onto X’s column space: error residual is orthogonal to every input column.',
      keyEquation: String.raw`\nabla_{\mathbf{w}}\|\mathbf{y}-X\mathbf{w}\|^2 = -2X^T(\mathbf{y}-X\mathbf{w}) = \mathbf{0} \iff X^TX\mathbf{w} = X^T\mathbf{y}`,
      tinyExample: String.raw`When $X$ has shape $1000\times 10$, solving $10\times 10$ $X^TX\mathbf{w}=X^T\mathbf{y}$ takes microseconds.`,
      bookRef: mml('§9.4 Maximum Likelihood as Orthogonal Projection'),
    },
    {
      id: 'nonlinear-basis-linear-in-w',
      title: 'Still "Linear" Even With Curved Basis Features Φ(x)',
      oneLine: 'y = w₀ + w₁x + w₂x² is linear in weights w even though the plotted curve bends.',
      plainEnglish:
        'Linear regression only means linear in the unknown parameters w! Feeding transformed features [1, x, x², sin(x)] keeps the convex closed-form solution while fitting complex curves.',
      keyEquation: String.raw`\hat{y} = \mathbf{w}^T \boldsymbol{\phi}(\mathbf{x})`,
      tinyExample: String.raw`Random Fourier features and polynomial regression fit wavy trends via exact least squares.`,
      bookRef: mml('§9.2 Parameter Estimation'),
    },
  ],

  'gradient': [
    {
      id: 'gradient-arrow-steepest-ascent',
      title: 'Points Straight Uphill; Negative Points Straight Downhill',
      oneLine: '∇f stacks all partial derivatives into one vector maximizing directional increase.',
      plainEnglish:
        'Among every compass direction you could step from a hillside spot, ∇f points in the exact steepest uphill direction, and its length tells how steep that slope is. So −∇f goes steepest downhill.',
      keyEquation: String.raw`\nabla f(\mathbf{x}) = [\partial f/\partial x_1,\;\dots,\;\partial f/\partial x_d]^T`,
      tinyExample: String.raw`On bowl $f(x,y)=x^2+3y^2$ at $(2,1)$, $\nabla f=(4,6)$, so downhill walks along $(-4,-6)$.`,
      bookRef: mml('§5.2 Partial Differentiation and Gradients'),
      prereqConceptId: 'partial-derivatives',
    },
    {
      id: 'directional-derivative-projection',
      title: 'Slope Along Any Unit Direction = ∇f · u',
      oneLine: 'Dotting the gradient with unit direction u gives the exact slope along u.',
      plainEnglish:
        'Because D_u f = ||∇f|| cos θ, moving perpendicular to ∇f (along a contour line of constant elevation) gives zero slope, while cos θ = 1 along +∇f gives maximum rise.',
      keyEquation: String.raw`D_{\mathbf{u}} f = \nabla f \cdot \mathbf{u} = \|\nabla f\|\cos\theta`,
      tinyExample: String.raw`Whenever two level sets touch at a constrained optimum, their gradients must point parallel so no sideways walk drops lower.`,
      bookRef: mml('§5.2 Partial Differentiation and Gradients'),
      prereqConceptId: 'dot-product',
    },
    {
      id: 'gradient-scales-each-weight',
      title: 'Sensitive Weights Get Larger Gradient Steps',
      oneLine: 'Zero partial means changing that weight does nothing; large partial demands bigger updates.',
      plainEnglish:
        'Every parameter gets its own slice of the gradient: parameters hurting loss most get nudged hardest, while already flat directions stay quiet.',
      keyEquation: String.raw`w_i \leftarrow w_i - \eta \frac{\partial L}{\partial w_i}`,
      tinyExample: String.raw`If $\partial L/\partial w_1 = 8$ and $\partial L/\partial w_2 = 0.05$, weight $1$ updates $160\times$ more per step.`,
      bookRef: mml('§7.1 Optimization Using Gradient Descent'),
    },
  ],

  'gradient-descent': [
    {
      id: 'step-size-learning-rate',
      title: 'Learning Rate η Controls Convergence vs Explosion',
      oneLine: 'Too small crawls forever; too large jumps clear across the valley and diverges.',
      plainEnglish:
        'Because −∇f only promises downhill for tiny steps, setting η too big overshoots the valley floor onto higher ground on the opposite wall. Sweet-spot η shrinks error exponentially.',
      keyEquation: String.raw`\mathbf{w}_{t+1} = \mathbf{w}_t - \eta \nabla L(\mathbf{w}_t)`,
      tinyExample: String.raw`On $L(w) = w^2$, $\eta = 0.1$ multiplies $w$ by $0.8$ each step; $\eta = 1.1$ multiplies by $-1.2$ and explodes!`,
      bookRef: mml('§7.1.1 Step-size'),
      prereqConceptId: 'gradient',
    },
    {
      id: 'momentum-smooths-canyons',
      title: 'Momentum Dampens Zig-Zag in Narrow Ravines',
      oneLine: 'Exponentially averaging past gradients cancels sideways bounce and accelerates downhill.',
      plainEnglish:
        'Narrow ill-conditioned valleys make raw gradient descent bounce wildly wall-to-wall while creeping forward. Momentum keeps a velocity ball rolling smoothly down the canyon center.',
      keyEquation: String.raw`\mathbf{v}_{t+1} = \beta \mathbf{v}_t + \nabla L(\mathbf{w}_t), \qquad \mathbf{w}_{t+1} = \mathbf{w}_t - \eta \mathbf{v}_{t+1}`,
      tinyExample: String.raw`With $\beta = 0.9$, opposite wall bounces average out while consistent downhill pulls stack up cleanly.`,
      bookRef: mml('§7.1.2 Gradient Descent With Momentum'),
    },
    {
      id: 'sgd-mini-batch-noise',
      title: 'Stochastic Mini-Batches Trade Precision for 1000× Speed',
      oneLine: 'Computing gradients on 32 examples instead of 10M runs fast AND helps escape shallow saddles.',
      plainEnglish:
        'Wait for all 10 million examples per tiny weight nudge and training stalls. Noisy gradients from small random batches are unbiased on average and actually shake models out of flat traps.',
      keyEquation: String.raw`\mathbf{g}_t = \frac{1}{B} \sum_{i \in \mathcal{B}_t} \nabla \ell_i(\mathbf{w}_t), \qquad \mathbb{E}[\mathbf{g}_t] = \nabla L(\mathbf{w}_t)`,
      tinyExample: String.raw`Adam stacks Momentum (first moment) + per-parameter RMS scaling (second moment) on top of mini-batch SGD.`,
      bookRef: mml('§7.1.3 Stochastic Gradient Descent'),
    },
  ],

  'bias-variance': [
    {
      id: 'error-three-pieces',
      title: 'Test Error = Bias² + Variance + Irreducible Noise',
      oneLine: 'Total expected test error splits cleanly into underfitting rigidity plus overfitting jitter.',
      plainEnglish:
        'Bias is systematic error from assuming the world is too simple (fitting a straight line to a parabola). Variance is sensitivity to random quirks in one particular training sample.',
      keyEquation: String.raw`\mathbb{E}[(y - \hat{f}(x))^2] = \text{Bias}[\hat{f}(x)]^2 + \text{Var}(\hat{f}(x)) + \sigma_\varepsilon^2`,
      tinyExample: String.raw`Degree-1 line misses a curved trend (high bias); degree-15 polynomial wiggles wildly between points (high variance).`,
      bookRef: dl('§5.4 Bias and Variance'),
      prereqConceptId: 'expectation-variance',
    },
    {
      id: 'train-vs-val-diagnoses',
      title: 'Comparing Train Loss vs Val Loss Separates Both Failure Modes',
      oneLine: 'Both high = High Bias (underfit); Train near 0 while Val high = High Variance (overfit).',
      plainEnglish:
        'Never tune blindly: if training score itself is bad, add features or capacity (more variance won’t hurt yet). Only when train shines and validation lags should you add data, dropout, or L2 penalty.',
      keyEquation: String.raw`\text{Generalization Gap} = \mathcal{L}_{\text{val}} - \mathcal{L}_{\text{train}}`,
      tinyExample: String.raw`Train $99\%$, Val $62\%$ means memorization (fix variance via Ridge/early stopping/data), not a deeper model.`,
      bookRef: mml('§8.2.3 Regularization to Reduce Overfitting'),
    },
    {
      id: 'cross-val-and-regularization',
      title: 'Cross-Validation & Regularization Find the Sweet Spot',
      oneLine: 'Tune penalty λ via held-out K-fold validation, NEVER by peeking at the final test set.',
      plainEnglish:
        'Adding regularization deliberately injects tiny bias to slash variance sharply, lowering total error. K-fold cross-validation measures true out-of-sample generalization cleanly.',
      keyEquation: String.raw`\min_{\mathbf{w}} \frac{1}{n}\sum \ell_i(\mathbf{w}) + \lambda \|\mathbf{w}\|_2^2`,
      tinyExample: String.raw`Doubling training data shrinks variance too; tuning $\lambda$ on K-fold val picks the clean bottom of the U-curve.`,
      bookRef: mml('§8.2.4 Cross-Validation to Assess the Generalization Performance'),
    },
  ],

  'naive-bayes': [
    {
      id: 'generative-bayes-flip',
      title: 'Scores Classes via P(y)·P(x|y) Without Computing P(x)',
      oneLine: 'Since P(x) is identical across candidate classes, compare P(y)∏P(xⱼ|y) directly.',
      plainEnglish:
        'Instead of learning one boundary directly, Naive Bayes models how each class generates features. When predicting spam vs normal, it flips likelihood × prior using Bayes’ rule.',
      keyEquation: String.raw`\hat{y} = \arg\max_y \Big(\log P(y) + \sum_{j=1}^d \log P(x_j \mid y)\Big)`,
      tinyExample: String.raw`Words "prize" and "urgent" boost spam log-odds linearly against common class prior $P(\text{ham})$.`,
      bookRef: mml('§8.4 Probabilistic Modeling and Inference'),
      prereqConceptId: 'bayes-theorem',
    },
    {
      id: 'conditional-independence-shortcut',
      title: 'The "Naive" Assumption Cuts Exponential Tables to Linear Size',
      oneLine: 'Assuming P(x₁,...,x_d | y) = ∏ P(xⱼ | y) shrinks parameters from O(2^d) down to O(d).',
      plainEnglish:
        'Modeling every pair of words jointly in a 50,000-word vocabulary would need more parameters than atoms in the universe. Naive independence counts each word separately — fast even on small datasets.',
      keyEquation: String.raw`P(\mathbf{x} \mid y) \approx \prod_{j=1}^d P(x_j \mid y)`,
      tinyExample: String.raw`Even when probability calibration is overconfident from correlated words, argmax classification accuracy stays high!`,
      bookRef: dl('§3.11 Bayes’ Rule'),
    },
    {
      id: 'laplace-smoothing-zero-fix',
      title: 'Laplace (+α) Smoothing Prevents Zero-Probability Wipeouts',
      oneLine: 'One unseen word sets P(xⱼ | y) = 0, multiplying the whole product straight to zero.',
      plainEnglish:
        'Adding a tiny pseudocount α (usually 1) to every word count ensures rare test words never kill all other clues in the sentence.',
      keyEquation: String.raw`\hat{P}(x_j \mid y) = \frac{\text{count}(x_j, y) + \alpha}{N_y + \alpha |V|}`,
      tinyExample: String.raw`Adding $+1$ to numerator and $+|V|$ to denominator keeps probabilities strictly positive.`,
      bookRef: mml('§8.3.2 Maximum A Posteriori Estimation'),
    },
  ],

  'logistic-regression': [
    {
      id: 'logit-to-sigmoid-prob',
      title: 'Squash Linear Score z = wᵀx + b Into (0, 1) Probability',
      oneLine: 'Sigmoid turns unbounded straight-line evidence z into smooth probability σ(z) = 1/(1+e⁻ᶻ).',
      plainEnglish:
        'Ordinary linear regression shoots below 0 or above 1 for binary labels. Passing z = wᵀx + b through sigmoid maps −∞ → 0, 0 → 0.50, and +∞ → 1 smoothly.',
      keyEquation: String.raw`P(y=1\mid \mathbf{x}) = \sigma(\mathbf{w}^T\mathbf{x}+b) = \frac{1}{1 + e^{-(\mathbf{w}^T\mathbf{x}+b)}}`,
      tinyExample: String.raw`At $z = 0$, $\sigma(0) = 0.5$; moving $+2.2$ pushes $\sigma(2.2) \approx 0.90$ ($90\%$ confident).`,
      bookRef: dl('§5.7.1 Probabilistic Supervised Learning'),
      prereqConceptId: 'dot-product',
    },
    {
      id: 'binary-cross-entropy-convex',
      title: 'Use Log-Loss Instead of MSE so Loss Stays Convex',
      oneLine: 'Using MSE on σ(z) builds non-convex plateaus; Negative Log-Likelihood restores a clean bowl.',
      plainEnglish:
        'If a confident prediction is wrong, sigmoid’s flat tail kills MSE’s slope (vanishing gradient!). Taking −log σ(z) cancels the exponential cleanly so error gradient stays large and clean: ŷ − y.',
      keyEquation: String.raw`\mathcal{L}_{\text{BCE}} = -\big[y\log\hat{y} + (1-y)\log(1-\hat{y})\big], \qquad \nabla_{\mathbf{w}} \mathcal{L} = (\hat{y}-y)\mathbf{x}`,
      tinyExample: String.raw`Predicting $\hat{y} = 0.01$ when true $y = 1$ charges $-\log(0.01) \approx 4.6$ loss and full error slope $-0.99\mathbf{x}$.`,
      bookRef: mml('§8.3.1 Maximum Likelihood Estimation'),
      prereqConceptId: 'mle',
    },
    {
      id: 'linear-hyperplane-boundary',
      title: 'Decision Boundary Is Still a Flat Line wᵀx + b = 0',
      oneLine: 'Predicting probability ≥ 0.5 corresponds cleanly to checking wᵀx + b ≥ 0.',
      plainEnglish:
        'Every point on the 50/50 dividing hyperplane sits orthogonal to weight vector w. Every point on the +w side leans positive; the −w side leans negative.',
      keyEquation: String.raw`P(y=1\mid \mathbf{x}) = 0.5 \iff \mathbf{w}^T\mathbf{x} + b = 0`,
      tinyExample: String.raw`Because w is perpendicular to the dividing hyperplane, weight magnitude tunes steepness of confidence around that boundary.`,
      bookRef: mml('§12.1 Separating Hyperplanes'),
    },
  ],

  'backprop': [
    {
      id: 'forward-caches-activations',
      title: 'Forward Pass Computes Loss AND Caches Intermediate Nodes',
      oneLine: 'Backprop needs each layer’s intermediate activations saved from the forward run.',
      plainEnglish:
        'A derivative like ∂(a·b)/∂a equals b! To know how much early weights shaped the final loss, the backward pass multiplies saved local values stored during forward execution.',
      keyEquation: String.raw`z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}, \qquad a^{(l)} = \phi(z^{(l)})`,
      tinyExample: String.raw`Doubling ` + '`loss.backward()`' + ` without gradient checkpointing frees cached activations right after computing gradients.`,
      bookRef: mml('§5.6.2 Automatic Differentiation'),
      prereqConceptId: 'chain-rule',
    },
    {
      id: 'backward-upstream-times-local',
      title: 'Backward Rule: Upstream Signal × Local Derivative',
      oneLine: 'Each node receives δ from above and splits it downstream proportionally to local slope.',
      plainEnglish:
        'Every computation node follows one simple handshake: ask the output above you "how much do you care about me?" (upstream δ), then multiply by "how much does my input move me?" (local derivative).',
      keyEquation: String.raw`\frac{\partial L}{\partial x} = \underbrace{\frac{\partial L}{\partial z}}_{\text{upstream }\delta} \cdot \underbrace{\frac{\partial z}{\partial x}}_{\text{local}}`,
      tinyExample: String.raw`At multiply gate $z = x \cdot y$, upstream $\delta$ routes $\delta \cdot y$ to $x$ and $\delta \cdot x$ to $y$!`,
      bookRef: mml('§5.6 Backpropagation and Automatic Differentiation'),
    },
    {
      id: 'vanishing-and-exploding-products',
      title: 'Repeated Derivatives < 1 Shrink Exponentially in Deep Nets',
      oneLine: 'Multiplying twenty sigmoid slopes ≤ 0.25 shrinks signal by (0.25)²⁰ ≈ 10⁻¹² (vanishing gradient).',
      plainEnglish:
        'Chain rule across 20 deep layers multiplies 20 local slopes together. If each slope sits around 0.2 (saturated sigmoid), early layers learn zero signal — fixed by ReLU, LayerNorm, and skip connections.',
      keyEquation: String.raw`\left|\frac{\partial L}{\partial W^{(1)}}\right| \propto \prod_{k=2}^L \|\phi'(z^{(k)}) W^{(k)}\|`,
      tinyExample: String.raw`ReLU keeps derivative $= 1$ when active ($z>0$), and residual $y = x + F(x)$ guarantees an open gradient highway $+1$.`,
      bookRef: dl('§6.5 Back-Propagation'),
    },
  ],

  'softmax-cross-entropy': [
    {
      id: 'exp-turns-logits-positive',
      title: 'Exponentiate + Normalize Turns Raw Logits Into Probabilities',
      oneLine: 'exp(zᵢ) guarantees positive numbers; dividing by Σ exp(zⱼ) ensures sum = 1.',
      plainEnglish:
        'Neural networks output arbitrary unconstrained logits (even −4 or +9). Softmax amplifies relative differences smoothly into positive probabilities — preserving rank order cleanly.',
      keyEquation: String.raw`\text{softmax}(\mathbf{z})_i = \frac{e^{z_i}}{\sum_j e^{z_j}}`,
      tinyExample: String.raw`Logits $[2, 1, -1]$ become $[e^2, e^1, e^{-1}] / \text{sum} \approx [0.70,\, 0.26,\, 0.04]$.`,
      bookRef: dl('§4.1 Overflow and Underflow; §6.2.2 Output Units'),
      prereqConceptId: 'mle',
    },
    {
      id: 'log-sum-exp-stability',
      title: 'Subtract max(z) Before exp() So Computers Never Overflow',
      oneLine: 'Shifting every logit by constant −M gives identical probabilities while keeping exp ≤ 1.',
      plainEnglish:
        'exp(1000) hits Infinity in IEEE-754 floats, turning softmax straight into NaN! Subtracting max(z) cancels identically in numerator and denominator and guarantees largest exponent is exp(0) = 1.',
      keyEquation: String.raw`\frac{e^{z_i - M}}{\sum_j e^{z_j - M}} = \frac{e^{z_i}}{\sum_j e^{z_j}}, \qquad M = \max_k z_k`,
      tinyExample: String.raw`Logits $[1002, 1001]$ shift cleanly to $[0, -1]$, computing exact $[0.73, 0.27]$ instead of ` + '`NaN / NaN`' + `.`,
      bookRef: dl('§4.1 Overflow and Underflow'),
    },
    {
      id: 'cross-entropy-cancels-clean-grad',
      title: 'Cross-Entropy Minus True Log-Prob Yields Clean Gradient p̂ − y',
      oneLine: 'Punishes low confidence on the correct label (−log p_true) and gives linear gradient error.',
      plainEnglish:
        'Combining softmax with cross-entropy cancels exponentials and logs cleanly: the gradient w.r.t. logits is simply predicted probability vector minus true one-hot vector!',
      keyEquation: String.raw`\mathcal{L}_{\text{CE}} = -\log p_{\text{true}}, \qquad \frac{\partial \mathcal{L}_{\text{CE}}}{\partial \mathbf{z}} = \hat{\mathbf{p}} - \mathbf{y}`,
      tinyExample: String.raw`Always call ` + '`F.cross_entropy(logits, target)`' + ` on raw logits — never double-apply softmax beforehand.`,
      bookRef: mml('§8.3.1 Maximum Likelihood Estimation'),
    },
  ],

  'pca': [
    {
      id: 'center-first-subtract-mean',
      title: 'Always Center Data (Subtract Mean) Before Rotating',
      oneLine: 'Without x − μ, the top direction points at the cloud offset instead of true spread.',
      plainEnglish:
        'PCA rotates axes around the origin to catch largest scatter. If features sit far from (0,0) (e.g., heights around 170cm), the first vector wastes energy pointing from 0 to 170 rather than along variation.',
      keyEquation: String.raw`X_c = X - \mathbf{1}\boldsymbol{\mu}^T, \qquad S = \frac{1}{n}X_c^T X_c`,
      tinyExample: String.raw`Standardize scales too (z-score) when one column is meters and another is millimeters — otherwise larger units dominate variance.`,
      bookRef: mml('§10.6 Key Steps of PCA in Practice'),
      prereqConceptId: 'covariance-matrix',
    },
    {
      id: 'max-var-equals-min-error',
      title: 'Maximum Variance = Minimum Reconstruction Mistake',
      oneLine: 'By Pythagoras, maximizing variance along kept axes minimizes squared error dropped perpendicular.',
      plainEnglish:
        'Two ways lead to the exact same axes: either keep the direction with widest shadow (eigenvalues of S) OR minimize total perpendicular distance lost when projecting data flat onto a plane.',
      keyEquation: String.raw`\max_{\|\mathbf{v}\|=1} \mathbf{v}^T S \mathbf{v} = \lambda_1 \quad \Longleftrightarrow \quad \min \|\mathbf{x} - \mathbf{v}\mathbf{v}^T\mathbf{x}\|_2^2`,
      tinyExample: String.raw`Top $k$ eigenvalues carry fraction $\frac{\sum_{i=1}^k \lambda_i}{\sum_{i=1}^d \lambda_i}$ of total variance.`,
      bookRef: mml('§10.2 Maximum Variance Perspective'),
      prereqConceptId: 'eigenvalues',
    },
    {
      id: 'project-via-svd-top-k',
      title: 'Compress & Reconstruct With Top-k Right Singular Vectors',
      oneLine: 'Encode z = X_c V_k and reconstruct back to original space via X̂ = z V_kᵀ + μ.',
      plainEnglish:
        'Multiplying centered n×d data by d×k matrix V_k compresses features down to k uncorrelated numbers without throwing out core story.',
      keyEquation: String.raw`Z = X_c V_k \in \mathbb{R}^{n \times k}, \qquad \hat{X} = Z V_k^T + \mathbf{1}\boldsymbol{\mu}^T`,
      tinyExample: String.raw`Eigenfaces project 4096-pixel images down to 50 PCA weights while retaining recognizable faces.`,
      bookRef: mml('§10.3 Projection Perspective'),
      prereqConceptId: 'svd',
    },
  ],

  'gmm-em': [
    {
      id: 'soft-clustering-bell-mix',
      title: 'Overlapping Elliptical Bells Instead of Hard Spheres',
      oneLine: 'p(x) mixes K weighted Gaussians, letting each cluster tilt and give soft probabilities.',
      plainEnglish:
        'K-means forces hard 0/1 assignments and assumes round equal-sized blobs. A Gaussian Mixture lets each cluster stretch into an ellipse and lets border points stay 60% Group A, 40% Group B.',
      keyEquation: String.raw`p(\mathbf{x}) = \sum_{k=1}^K \pi_k\,\mathcal{N}(\mathbf{x} \mid \boldsymbol{\mu}_k, \Sigma_k), \qquad \sum \pi_k = 1`,
      tinyExample: String.raw`Two overlapping heights clouds split cleanly via posterior cluster responsibility instead of arbitrary hard cuts.`,
      bookRef: mml('§11.1 Gaussian Mixture Model'),
      prereqConceptId: 'normal-distribution',
    },
    {
      id: 'chicken-and-egg-em',
      title: 'EM Breaks the Chicken-and-Egg Loop in Two Alternating Steps',
      oneLine: 'E-step guesses soft cluster weights; M-step refits Gaussian means/covariances from those weights.',
      plainEnglish:
        'If you knew which cluster owned each point, fitting μₖ, Σₖ would be trivial. If you knew μₖ, Σₖ, Bayes’ rule would give cluster odds. EM alternates both steps until likelihood stops rising.',
      keyEquation: String.raw`\gamma_{ik} = \frac{\pi_k \mathcal{N}(\mathbf{x}_i \mid \boldsymbol{\mu}_k, \Sigma_k)}{\sum_j \pi_j \mathcal{N}(\mathbf{x}_i \mid \boldsymbol{\mu}_j, \Sigma_j)}`,
      tinyExample: String.raw`Every EM round is guaranteed never to drop log-likelihood — climbing smoothly to a stable local peak.`,
      bookRef: mml('§11.3 EM Algorithm'),
      prereqConceptId: 'bayes-theorem',
    },
    {
      id: 'singularity-collapse-pitfall',
      title: 'Pitfall: Single Point Collapse Gives Infinite Likelihood',
      oneLine: 'If one Gaussian collapses onto 1 point (σ → 0), height explodes to infinity unless regularized.',
      plainEnglish:
        'Maximum likelihood on raw GMMs loves shrinking one component’s variance around an outlier to reach +∞ density. Adding a tiny floor εI onto Σ keeps EM numerically safe.',
      keyEquation: String.raw`\Sigma_k \leftarrow \frac{1}{N_k}\sum_{i=1}^n \gamma_{ik}(\mathbf{x}_i-\boldsymbol{\mu}_k)(\mathbf{x}_i-\boldsymbol{\mu}_k)^T + \varepsilon I`,
      tinyExample: String.raw`Scikit-learn ` + '`GaussianMixture(reg_covar=1e-6)`' + ` applies this exact diagonal safeguard by default.`,
      bookRef: mml('§11.2 Parameter Learning via Maximum Likelihood'),
      prereqConceptId: 'covariance-matrix',
    },
  ],

  'svm': [
    {
      id: 'widest-street-margin',
      title: 'Pick the Boundary With the Widest Safety Street',
      oneLine: 'Margin equals 2/||w||: minimizing ||w||² maximizes margin width cleanly.',
      plainEnglish:
        'Many lines separate two clean point clouds, yet lines brushing close to points fail on noisy test points. SVMs push the separating road as wide as physically possible.',
      keyEquation: String.raw`\min_{\mathbf{w}, b} \frac{1}{2}\|\mathbf{w}\|^2 + C\sum_{i=1}^n \max\big(0,\, 1 - y_i(\mathbf{w}^T\mathbf{x}_i+b)\big)`,
      tinyExample: String.raw`Doubling weights without moving the boundary changes nothing physically unless $y_i(\mathbf{w}^T\mathbf{x}_i+b)\ge 1$ anchors street width to $2/\|\mathbf{w}\|$.`,
      bookRef: mml('§12.2 Primal Support Vector Machine'),
      prereqConceptId: 'lagrange',
    },
    {
      id: 'support-vectors-only-matter',
      title: 'Only Edge Points (Support Vectors) Hold Up the Boundary',
      oneLine: 'Deep interior points get Lagrange weight αᵢ = 0 and can be deleted with zero boundary change.',
      plainEnglish:
        'By KKT slackness, points sitting safely beyond the margin street contribute nothing to weight vector w = Σ αᵢ yᵢ xᵢ. Only tough edge points touching the curb hold the boundary in place.',
      keyEquation: String.raw`\mathbf{w}^* = \sum_{i \in \text{SV}} \alpha_i y_i \mathbf{x}_i, \qquad \alpha_i > 0`,
      tinyExample: String.raw`Move an interior safe point slightly and the SVM line stays frozen; nudge a single edge support vector and the boundary pivots.`,
      bookRef: mml('§12.3 Dual Support Vector Machine'),
    },
    {
      id: 'kernel-trick-dot-product',
      title: 'Kernel Trick Replaces Feature Expansion With Dot Products',
      oneLine: 'Compute ⟨φ(xᵢ), φ(xⱼ)⟩ directly in high dimensions without ever building infinite vectors φ(x).',
      plainEnglish:
        'Because dual optimization only asks for pairwise dot products xᵢᵀxⱼ, replacing the dot product with Gaussian RBF exp(−||xᵢ−xⱼ||² / 2σ²) acts inside an infinite-dimensional space at low cost.',
      keyEquation: String.raw`k(\mathbf{x}_i, \mathbf{x}_j) = \langle \phi(\mathbf{x}_i), \phi(\mathbf{x}_j) \rangle = \exp\!\left(-\frac{\|\mathbf{x}_i-\mathbf{x}_j\|^2}{2\sigma^2}\right)`,
      tinyExample: String.raw`Concentric circles impossible to split by any 2D straight line become cleanly sliceable by adding $z = x^2+y^2$ implicitly via RBF.`,
      bookRef: mml('§12.4 Kernels'),
      prereqConceptId: 'dot-product',
    },
  ],

  'kl-divergence': [
    {
      id: 'extra-bits-wrong-code',
      title: 'Extra Surprise Bits From Guessing Q Instead of Truth P',
      oneLine: 'D_KL(P || Q) = Σ P(x) log(P(x) / Q(x)) ≥ 0; zero iff P equals Q everywhere.',
      plainEnglish:
        'Suppose truth distribution is P, and your model predicts Q. KL divergence measures the extra wasted surprise (or code bits) per event suffered because Q put probability in the wrong places.',
      keyEquation: String.raw`D_{\text{KL}}(P \,\|\, Q) = \sum_x P(x)\log\frac{P(x)}{Q(x)} = H(P, Q) - H(P) \ge 0`,
      tinyExample: String.raw`Since $H(P)$ is fixed data entropy, minimizing Cross-Entropy $H(P,Q)$ is literally identical to minimizing $D_{\text{KL}}(P\|Q)$!`,
      bookRef: dl('§3.13 Information Theory'),
      prereqConceptId: 'entropy',
    },
    {
      id: 'asymmetric-forward-vs-reverse',
      title: 'Not Symmetric: Mode-Covering vs Mode-Seeking',
      oneLine: 'D_KL(P || Q) ≠ D_KL(Q || P): zeros in Q blow up forward KL; reverse KL locks onto one peak.',
      plainEnglish:
        'Forward KL punishes Q brutally anywhere truth P > 0 has Q ≈ 0, forcing Q wide to cover every mode. Reverse KL punishes Q where P ≈ 0, letting Q ignore small modes safely.',
      keyEquation: String.raw`D_{\text{KL}}(P \,\|\, Q) \neq D_{\text{KL}}(Q \,\|\, P)`,
      tinyExample: String.raw`Distilling an LLM or training a VAE picks forward vs reverse KL deliberately depending on spread vs sharp focus.`,
      bookRef: dl('§3.13 Information Theory'),
    },
    {
      id: 'vae-elbo-anchor',
      title: 'VAEs & RLHF Use KL as an Anchor Tether',
      oneLine: 'KL keeps learned latent codes near N(0,I) in VAEs and keeps RLHF policies close to base LLMs.',
      plainEnglish:
        'Without a KL tether, a VAE would hide each image at isolated arbitrary spikes (zero generation ability), and RLHF chatbots would exploit reward hacks into gibberish.',
      keyEquation: String.raw`\mathcal{L}_{\text{ELBO}} = \mathbb{E}_q[\log p(x\mid z)] - D_{\text{KL}}\big(q(z\mid x)\,\|\,p(z)\big)`,
      tinyExample: String.raw`Closed-form Gaussian KL adds two simple closed terms without needing Monte Carlo sampling.`,
      bookRef: dl('§20.10.3 Variational Autoencoders'),
    },
  ],

  'attention': [
    {
      id: 'qkv-soft-dictionary',
      title: 'Soft Dictionary Lookup via Query, Key & Value Projections',
      oneLine: 'Every token projects a Query (what I need), Key (what I offer), and Value (what I send).',
      plainEnglish:
        'Unlike RNNs squeezing sentence history into one fixed pipe, attention lets every word directly scan every other word in parallel — computing similarity weights between Query and Key, then mixing Values.',
      keyEquation: String.raw`\text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V`,
      tinyExample: String.raw`In "The cat sat because **it** was tired", "it"’s Query matches "cat"’s Key strongly to pull "cat"’s Value features.`,
      bookRef: dl('§12.4.5 Neural Machine Translation (Attention context)'),
      prereqConceptId: 'dot-product',
    },
    {
      id: 'sqrt-dk-variance-fix',
      title: 'Why Dividing by √d_k Stops Softmax Saturation',
      oneLine: 'Summing d_k independent dot-product terms inflates variance to d_k; dividing by √d_k resets variance to 1.',
      plainEnglish:
        'For d_k = 64 or 128, raw dot products swing up to ±30. Feeding 30 into softmax pushes probabilities to [1.000, 0.000] where gradients die completely! Dividing by √d_k = 8 keeps softmax healthy.',
      keyEquation: String.raw`\text{Var}\!\left(\sum_{i=1}^{d_k} q_i k_i\right) = d_k \implies \text{Var}\!\left(\frac{\mathbf{q}\cdot\mathbf{k}}{\sqrt{d_k}}\right) = 1`,
      tinyExample: String.raw`At $d_k = 64$, dividing scores by $\sqrt{64} = 8$ prevents one-hot saturation during initialization.`,
      bookRef: mml('§6.4.1 Means and Covariances'),
      prereqConceptId: 'softmax-cross-entropy',
    },
    {
      id: 'quadratic-cost-and-multihead',
      title: 'Multi-Head Views & O(n²d) Memory Bottleneck',
      oneLine: 'Multiple parallel heads attend to grammar vs meaning simultaneously, at quadratic O(n²) sequence cost.',
      plainEnglish:
        'One single weight map blends grammar, pronouns, and factual references poorly. Splitting Q,K,V across 8–32 smaller heads lets each specialize — while $n \times n$ score tables create the long-context cost.',
      keyEquation: String.raw`\text{MultiHead} = \text{Concat}(\text{head}_1,\dots,\text{head}_h)W^O, \qquad \text{Cost} = \mathcal{O}(n^2 d)`,
      tinyExample: String.raw`Doubling context length from $4\text{K}$ to $8\text{K}$ multiplies the attention score grid by $4\times$.`,
      bookRef: dl('§12.4.5 Sequence Attention'),
      prereqConceptId: 'matrices-basics',
    },
  ],

  'vae': [
    {
      id: 'smooth-generative-latent-space',
      title: 'Map Inputs Into Distributions (μ, σ) Instead of Sharp Points',
      oneLine: 'Autoencoders leave empty holes between points; VAEs spread clouds smoothly so decoding noise creates valid data.',
      plainEnglish:
        'If an ordinary autoencoder memorizes discrete coordinates for "dog" and "cat", picking the point halfway draws static garbage. Mapping each input to a blurry Gaussian forces continuous overlapping clusters.',
      keyEquation: String.raw`q_\phi(\mathbf{z}\mid\mathbf{x}) = \mathcal{N}\big(\boldsymbol{\mu}_\phi(\mathbf{x}),\, \text{diag}(\boldsymbol{\sigma}_\phi^2(\mathbf{x}))\big)`,
      tinyExample: String.raw`Interpolating cleanly between two latent codes morphs smiling into neutral faces smoothly frame by frame.`,
      bookRef: dl('§20.10.3 Variational Autoencoders'),
      prereqConceptId: 'normal-distribution',
    },
    {
      id: 'reparameterization-trick-backprop',
      title: 'Reparameterization Moves Randomness Outside the Gradient Path',
      oneLine: 'Write z = μ + σ ⊙ ε (with ε ~ N(0,I)) so gradients flow deterministically through μ and σ.',
      plainEnglish:
        'Backprop cannot differentiate straight through a random dice roll node! Separating deterministic transform μ + σ⊙ε from parameter-free noise ε turns random sampling back into ordinary arithmetic.',
      keyEquation: String.raw`\mathbf{z} = \boldsymbol{\mu} + \boldsymbol{\sigma} \odot \boldsymbol{\varepsilon}, \qquad \boldsymbol{\varepsilon} \sim \mathcal{N}(\mathbf{0}, I)`,
      tinyExample: String.raw`Derivatives flow cleanly: $\partial z / \partial \mu = 1$ and $\partial z / \partial \sigma = \varepsilon$.`,
      bookRef: mml('§6.5.4 Sampling from Multivariate Gaussian Distributions'),
      prereqConceptId: 'backprop',
    },
    {
      id: 'elbo-reconstruction-vs-kl',
      title: 'ELBO Balances Reconstruction Accuracy Against KL Regularity',
      oneLine: 'Reconstruct clearly (don’t blur everything) while paying KL penalty to keep latent codes near N(0,I).',
      plainEnglish:
        'Too little KL lets codes scatter arbitrarily far; too much KL pushes every image to identical N(0,I) ignoring inputs (posterior collapse). ELBO negotiates both forces cleanly.',
      keyEquation: String.raw`\mathcal{L}_{\text{VAE}} = \|\mathbf{x}-\hat{\mathbf{x}}\|^2 + D_{\text{KL}}\big(\mathcal{N}(\boldsymbol{\mu},\boldsymbol{\sigma}^2) \,\|\, \mathcal{N}(\mathbf{0}, I)\big)`,
      tinyExample: String.raw`Sampling $\mathbf{z}\sim\mathcal{N}(0,I)$ at generation time works only because KL pulled encoded clouds onto zero-mean unit balls.`,
      bookRef: dl('§20.10.3 Variational Autoencoders'),
      prereqConceptId: 'kl-divergence',
    },
  ],
};

function findDependents(conceptId: string): Concept[] {
  return CONCEPTS.filter((item) => item.prereqs.includes(conceptId));
}

function buildGeneratedCoreConcepts(concept: Concept): CoreConcept[] {
  const mmlSections = (concept.books ?? [])
    .filter((b) => b.book === 'MML')
    .flatMap((b) => resolveMmlSectionsFromRef(b.ref));
  const primaryBook = concept.books?.[0];
  const prereqObjects = concept.prereqs
    .map((id) => CONCEPT_BY_ID[id])
    .filter((c): c is Concept => Boolean(c));
  const dependents = findDependents(concept.id);

  const cards: CoreConcept[] = [];

  // Card 1: Core Idea from syllabus plain intuition + verified textbook summary
  const firstSection = mmlSections[0] ?? (primaryBook?.book === 'MML' ? MML_SECTIONS['1.1'] : undefined);
  cards.push({
    id: `${concept.id}-core-idea`,
    title: `${concept.title.split('(')[0].trim()}: Core Idea`,
    oneLine: concept.plain,
    plainEnglish: mmlSections.length
      ? `${concept.plain} In Mathematics for Machine Learning (§${mmlSections[0].section} ${mmlSections[0].title}), this centers on: ${mmlSections[0].summary}`
      : `${concept.plain} Introduced in Semester ${concept.semester} (${concept.course}), this builds practical reasoning before diving into heavy symbolic proofs.`,
    tinyExample:
      concept.aliases && concept.aliases.length > 0
        ? `Commonly encountered under terms like ${concept.aliases.slice(0, 3).join(', ')} inside ${concept.course} problems.`
        : `Think first in 2–3 concrete numbers or a 2D picture before scaling formulas up to higher dimensions.`,
    bookRef:
      primaryBook ??
      (firstSection
        ? mml(`§${firstSection.section} ${firstSection.title}`)
        : { book: 'Other', ref: `Sem ${concept.semester} (${concept.course})` }),
  });

  // Card 2 & 3 (optional): Direct Prerequisite Foundations
  prereqObjects.slice(0, 2).forEach((prereq) => {
    const pMml = (prereq.books ?? []).find((b) => b.book === 'MML');
    const pSections = pMml ? resolveMmlSectionsFromRef(pMml.ref) : [];
    cards.push({
      id: `${concept.id}-foundation-${prereq.id}`,
      title: `Built Directly on ${prereq.title.split('(')[0].trim()}`,
      oneLine: prereq.plain,
      plainEnglish: pSections.length
        ? `Without ${prereq.title}, ${concept.title} feels like magic symbols. Remember from Sem ${prereq.semester}: ${prereq.plain} (MML §${pSections[0].section}: ${pSections[0].summary}).`
        : `${concept.title} assumes ${prereq.title} from Semester ${prereq.semester}: ${prereq.plain}`,
      tinyExample: `Quick check: if a formula in ${concept.title} stalls, verify your intuition for ${prereq.title} first using a 2-variable example.`,
      bookRef: prereq.books?.[0],
      prereqConceptId: prereq.id,
    });
  });

  // Optional Extra Card if concept has additional MML section not yet surfaced
  if (mmlSections.length > 1 && cards.length < 4) {
    const sec2 = mmlSections[1];
    cards.push({
      id: `${concept.id}-mml-${sec2.section.replace(/\./g, '-')}`,
      title: `MML §${sec2.section}: ${sec2.title}`,
      oneLine: sec2.summary,
      plainEnglish: `Mathematics for Machine Learning (§${sec2.section}, PDF p. ${sec2.pdfPage}) connects ${concept.title} directly to ${sec2.title.toLowerCase()}: ${sec2.summary}`,
      tinyExample: `Focus on why §${sec2.section} exists before memorizing manipulation steps — ask what breaks if this property failed.`,
      bookRef: mml(`§${sec2.section} ${sec2.title}`),
    });
  }

  // Final Card: Where It Shows Up in AI/ML & Exams (Forward Bridge)
  if (cards.length < 4) {
    const depNames = dependents.slice(0, 3).map((d) => d.title.split('(')[0].trim());
    cards.push({
      id: `${concept.id}-ai-payoff`,
      title: depNames.length > 0 ? 'Where It Feeds Forward Into AI/ML' : 'Practical Role & Exam Signal',
      oneLine:
        depNames.length > 0
          ? `Directly unlocks ${depNames.join(', ')}.`
          : `Essential modeling tool across Semester ${concept.semester} (${concept.course}) coursework.`,
      plainEnglish:
        depNames.length > 0
          ? `Students forget ${concept.title} because exams test formulas alone. Inside AI models, ${depNames.join(', ')} depend directly on getting this concept right.`
          : `${concept.title} combines conceptual reasoning in ${concept.course} with real ML implementation constraints like numerical stability and dimensionality.`,
      tinyExample:
        depNames.length > 0
          ? `Whenever you debug ${depNames[0]}, trace backwards straight to ${concept.title} to spot shape, scale, or sign mistakes fast.`
          : `In exams and labs, write the plain-English check first ("what size should this output be?") before computing numbers.`,
      bookRef: primaryBook,
    });
  }

  return cards.slice(0, 5);
}

/**
 * Returns 3–5 digestible, textbook-grounded Core Concepts for ANY of the 112
 * syllabus concepts (curated where available, deterministic decomposition otherwise).
 */
export function getCoreConceptsForTopic(conceptOrId: string | Concept): CoreConcept[] {
  const concept = typeof conceptOrId === 'string' ? CONCEPT_BY_ID[conceptOrId] : conceptOrId;
  if (!concept) return [];
  const curated = CURATED_CORE_CONCEPTS[concept.id];
  if (curated && curated.length >= 2) return curated;
  return buildGeneratedCoreConcepts(concept);
}
