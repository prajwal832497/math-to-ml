import type { BookRef } from '@/lib/types';

export interface MmlSection {
  section: string; // e.g. "3.2" or "3.2.1"
  title: string;
  chapter: number;
  pdfPage: number;
  summary: string;
}

/**
 * Authoritative index verified directly against:
 * Deisenroth, Faisal, Ong — Mathematics for Machine Learning (mml-book.pdf, CUP 2020, 417 pp.)
 */
export const MML_SECTIONS: Record<string, MmlSection> = {
  '1.1': { section: '1.1', title: 'Finding Words for Intuitions', chapter: 1, pdfPage: 18, summary: 'Turns vague intuition about data, models, and predictors into precise mathematical questions.' },
  '1.2': { section: '1.2', title: 'Two Ways to Read This Book', chapter: 1, pdfPage: 19, summary: 'Connects foundational math pillars (Part I) to four core ML algorithms (Part II).' },

  '2.1': { section: '2.1', title: 'Systems of Linear Equations', chapter: 2, pdfPage: 25, summary: 'Represents multiple simultaneous straight-line constraints and geometric intersection points.' },
  '2.2': { section: '2.2', title: 'Matrices', chapter: 2, pdfPage: 28, summary: 'Rectangular arrays of numbers supporting addition, transpose, inverse, and row-by-column multiplication.' },
  '2.2.1': { section: '2.2.1', title: 'Matrix Addition and Multiplication', chapter: 2, pdfPage: 28, summary: 'Combines linear operations using shape rules where inner dimensions must match.' },
  '2.2.2': { section: '2.2.2', title: 'Inverse and Transpose', chapter: 2, pdfPage: 30, summary: 'Flips rows/columns (transpose) and reverses square invertible linear maps (inverse).' },
  '2.2.4': { section: '2.2.4', title: 'Compact Representations of Systems of Linear Equations', chapter: 2, pdfPage: 32, summary: 'Packs linear constraints cleanly into Ax = b.' },
  '2.3': { section: '2.3', title: 'Solving Systems of Linear Equations', chapter: 2, pdfPage: 33, summary: 'Finds particular plus null-space solutions via row reduction to echelon form.' },
  '2.3.1': { section: '2.3.1', title: 'Particular and General Solution', chapter: 2, pdfPage: 33, summary: 'Splits all solutions of Ax = b into one fixed hit plus every vector mapped to zero.' },
  '2.3.2': { section: '2.3.2', title: 'Elementary Transformations', chapter: 2, pdfPage: 34, summary: 'Row swaps, scaling, and row elimination preserve solutions cleanly (Gaussian elimination).' },
  '2.3.3': { section: '2.3.3', title: 'The Minus-1 Trick', chapter: 2, pdfPage: 38, summary: 'Reads the kernel (null space) directly out of reduced row-echelon matrices.' },
  '2.3.4': { section: '2.3.4', title: 'Algorithms for Solving a System of Linear Equations', chapter: 2, pdfPage: 40, summary: 'Direct matrix inverses, Moore–Penrose pseudoinverse overview, and iterative solvers like Jacobi/Gauss–Seidel.' },
  '2.4': { section: '2.4', title: 'Vector Spaces', chapter: 2, pdfPage: 41, summary: 'Defines vectors as objects closed under scaling and addition, plus groups and subspaces.' },
  '2.4.2': { section: '2.4.2', title: 'Vector Spaces', chapter: 2, pdfPage: 43, summary: 'Formalizes vector addition, scalar multiplication, and valid coordinate rooms.' },
  '2.4.3': { section: '2.4.3', title: 'Vector Subspaces', chapter: 2, pdfPage: 45, summary: 'Smaller flat rooms (lines, planes through origin) inside a vector space.' },
  '2.5': { section: '2.5', title: 'Linear Independence', chapter: 2, pdfPage: 46, summary: 'Tests whether any vector in a set is redundant (built from the others).' },
  '2.6': { section: '2.6', title: 'Basis and Rank', chapter: 2, pdfPage: 50, summary: 'Finds a minimal spanning coordinate basis and counts true independent directions (rank).' },
  '2.6.1': { section: '2.6.1', title: 'Generating Set and Basis', chapter: 2, pdfPage: 50, summary: 'Shows how span gives reach while minimal basis gives unique coordinates.' },
  '2.6.2': { section: '2.6.2', title: 'Rank', chapter: 2, pdfPage: 53, summary: 'Equals independent columns = independent rows = dimension of reachable output space.' },
  '2.7': { section: '2.7', title: 'Linear Mappings', chapter: 2, pdfPage: 54, summary: 'Connects structure-preserving transformations (rotations, projections, scaling) to matrix matrices.' },
  '2.7.1': { section: '2.7.1', title: 'Matrix Representation of Linear Mappings', chapter: 2, pdfPage: 56, summary: 'Encodes any linear map by storing where each basis vector lands as matrix columns.' },
  '2.7.2': { section: '2.7.2', title: 'Basis Change', chapter: 2, pdfPage: 59, summary: 'Translates transformation matrices cleanly when switching coordinate bases (P⁻¹AP).' },
  '2.7.3': { section: '2.7.3', title: 'Image and Kernel', chapter: 2, pdfPage: 64, summary: 'Defines reachable outputs (column space / image), zeroed inputs (null space / kernel), and rank–nullity.' },
  '2.8': { section: '2.8', title: 'Affine Spaces', chapter: 2, pdfPage: 67, summary: 'Shifts subspaces off the origin (Wx + b, bias terms, separating hyperplanes).' },

  '3.1': { section: '3.1', title: 'Norms', chapter: 3, pdfPage: 77, summary: 'Measures vector length (L1 Manhattan, L2 Euclidean) consistently.' },
  '3.2': { section: '3.2', title: 'Inner Products', chapter: 3, pdfPage: 78, summary: 'Introduces dot products and symmetric positive-definite matrices as geometry engines.' },
  '3.2.1': { section: '3.2.1', title: 'Dot Product', chapter: 3, pdfPage: 78, summary: 'Standard inner product in Rⁿ summing coordinate-wise products into a single scalar.' },
  '3.2.3': { section: '3.2.3', title: 'Symmetric, Positive Definite Matrices', chapter: 3, pdfPage: 79, summary: 'Matrices A with xᵀAx > 0 for nonzero x — guarantees strictly bowl-shaped objectives.' },
  '3.3': { section: '3.3', title: 'Lengths and Distances', chapter: 3, pdfPage: 81, summary: 'Derives vector magnitude and Euclidean distance d(x, y) = ||x - y|| from inner products.' },
  '3.4': { section: '3.4', title: 'Angles and Orthogonality', chapter: 3, pdfPage: 82, summary: 'Uses cosine = <x, y> / (||x||||y||) to define alignment and perpendicularity (dot = 0).' },
  '3.5': { section: '3.5', title: 'Orthonormal Basis', chapter: 3, pdfPage: 84, summary: 'Unit-length mutually perpendicular coordinate axes that make projections trivial.' },
  '3.6': { section: '3.6', title: 'Orthogonal Complement', chapter: 3, pdfPage: 85, summary: 'Every vector perpendicular to a subspace — key to residuals in regression.' },
  '3.8': { section: '3.8', title: 'Orthogonal Projections', chapter: 3, pdfPage: 87, summary: 'Finds the closest point on a line or subspace by dropping a perpendicular.' },
  '3.8.1': { section: '3.8.1', title: 'Projection onto One-Dimensional Subspaces (Lines)', chapter: 3, pdfPage: 88, summary: 'Single-direction projection formula used inside PCA and least squares.' },
  '3.8.2': { section: '3.8.2', title: 'Projection onto General Subspaces', chapter: 3, pdfPage: 91, summary: 'Normal equations (BᵀB)λ = Bᵀx and projection matrices B(BᵀB)⁻¹Bᵀ.' },
  '3.8.3': { section: '3.8.3', title: 'Gram-Schmidt Orthogonalization', chapter: 3, pdfPage: 95, summary: 'Turns any linearly independent basis vectors into perpendicular ones step by step.' },
  '3.9': { section: '3.9', title: 'Rotations', chapter: 3, pdfPage: 97, summary: 'Orthogonal transformation matrices (Rᵀ = R⁻¹, det = 1) that spin space without stretching.' },

  '4.1': { section: '4.1', title: 'Determinant and Trace', chapter: 4, pdfPage: 105, summary: 'Volume scaling factor (det = 0 means collapse/not invertible) and sum of diagonal eigenvalues (trace).' },
  '4.2': { section: '4.2', title: 'Eigenvalues and Eigenvectors', chapter: 4, pdfPage: 111, summary: 'Finds invariant directions Av = λv via det(A - λI) = 0.' },
  '4.3': { section: '4.3', title: 'Cholesky Decomposition', chapter: 4, pdfPage: 120, summary: 'Factors symmetric positive-definite matrices into LLᵀ for fast solves and Gaussian sampling.' },
  '4.4': { section: '4.4', title: 'Eigendecomposition and Diagonalization', chapter: 4, pdfPage: 121, summary: 'Writes symmetric matrices as QΛQᵀ (rotate, stretch on orthogonal axes, rotate back).' },
  '4.5': { section: '4.5', title: 'Singular Value Decomposition', chapter: 4, pdfPage: 125, summary: 'Factors ANY m×n matrix into UΣVᵀ (rotate, stretch/project, rotate).' },
  '4.5.1': { section: '4.5.1', title: 'Geometric Intuitions for the SVD', chapter: 4, pdfPage: 126, summary: 'Visualizes SVD mapping unit circles/spheres into axis-aligned ellipsoids.' },
  '4.5.2': { section: '4.5.2', title: 'Construction of the SVD', chapter: 4, pdfPage: 128, summary: 'Builds U, Σ, V from eigenbasis of symmetric AᵀA.' },
  '4.5.3': { section: '4.5.3', title: 'Eigenvalue Decomposition vs. Singular Value Decomposition', chapter: 4, pdfPage: 132, summary: 'Explains why SVD works on rectangular matrices while eigendecomposition needs square ones.' },
  '4.6': { section: '4.6', title: 'Matrix Approximation', chapter: 4, pdfPage: 135, summary: 'Eckart–Young theorem: keeping top k singular values gives closest rank-k compression.' },

  '5.1': { section: '5.1', title: 'Differentiation of Univariate Functions', chapter: 5, pdfPage: 147, summary: 'Instantaneous rate of change, product/quotient rules, and Taylor approximations.' },
  '5.1.1': { section: '5.1.1', title: 'Taylor Series', chapter: 5, pdfPage: 148, summary: 'Approximates smooth 1-D curves around a point using derivatives.' },
  '5.2': { section: '5.2', title: 'Partial Differentiation and Gradients', chapter: 5, pdfPage: 152, summary: 'Freezes other variables to take partials and packs them into the uphill gradient vector.' },
  '5.2.1': { section: '5.2.1', title: 'Basic Rules of Partial Differentiation', chapter: 5, pdfPage: 153, summary: 'Sum, product, and chain differentiation mechanics for multivariable expressions.' },
  '5.2.2': { section: '5.2.2', title: 'Chain Rule', chapter: 5, pdfPage: 154, summary: 'Multiplies and sums partial derivatives along composed dependencies.' },
  '5.3': { section: '5.3', title: 'Gradients of Vector-Valued Functions', chapter: 5, pdfPage: 155, summary: 'Organizes all output-by-input partial derivatives into the Jacobian matrix.' },
  '5.4': { section: '5.4', title: 'Gradients of Matrices', chapter: 5, pdfPage: 161, summary: 'Tracks derivatives when inputs/outputs are matrices using 3D tensors or vectorization.' },
  '5.5': { section: '5.5', title: 'Useful Identities for Computing Gradients', chapter: 5, pdfPage: 164, summary: 'Standard lookup derivatives for Ax, xᵀAx, trace, and matrix inverses.' },
  '5.6': { section: '5.6', title: 'Backpropagation and Automatic Differentiation', chapter: 5, pdfPage: 165, summary: 'Reverse-mode chain rule over a computation graph to compute all network gradients at once.' },
  '5.6.1': { section: '5.6.1', title: 'Gradients in a Deep Network', chapter: 5, pdfPage: 165, summary: 'Applies chain rule layer-by-layer from loss backwards through weight matrices.' },
  '5.6.2': { section: '5.6.2', title: 'Automatic Differentiation', chapter: 5, pdfPage: 167, summary: 'Builds computation graphs storing intermediate variables for reverse-mode passes.' },
  '5.7': { section: '5.7', title: 'Higher-Order Derivatives', chapter: 5, pdfPage: 170, summary: 'Derives the symmetric Hessian matrix measuring curvature along every pair of variables.' },
  '5.8': { section: '5.8', title: 'Linearization and Multivariate Taylor Series', chapter: 5, pdfPage: 171, summary: 'Local linear + quadratic approximations justifying gradient descent steps and curvature.' },

  '6.1': { section: '6.1', title: 'Construction of a Probability Space', chapter: 6, pdfPage: 178, summary: 'Sample space, event space, and probability rules quantifying uncertainty.' },
  '6.1.2': { section: '6.1.2', title: 'Probability and Random Variables', chapter: 6, pdfPage: 180, summary: 'Maps random outcomes to measurable real values.' },
  '6.2': { section: '6.2', title: 'Discrete and Continuous Probabilities', chapter: 6, pdfPage: 184, summary: 'PMFs for discrete tables, PDFs/CDFs for continuous densities integrating to 1.' },
  '6.2.1': { section: '6.2.1', title: 'Discrete Probabilities', chapter: 6, pdfPage: 184, summary: 'Joint, marginal, and conditional probability tables over categorical/discrete variables.' },
  '6.2.2': { section: '6.2.2', title: 'Continuous Probabilities', chapter: 6, pdfPage: 186, summary: 'Probability density functions and cumulative distribution functions over real spaces.' },
  '6.3': { section: '6.3', title: "Sum Rule, Product Rule, and Bayes' Theorem", chapter: 6, pdfPage: 189, summary: 'Two fundamental probability rules yielding Bayes’ theorem to invert likelihoods into posteriors.' },
  '6.4': { section: '6.4', title: 'Summary Statistics and Independence', chapter: 6, pdfPage: 192, summary: 'Expectation, variance, covariance, and statistical independence.' },
  '6.4.1': { section: '6.4.1', title: 'Means and Covariances', chapter: 6, pdfPage: 193, summary: 'Mean vectors, variance-covariance matrices, correlation, and bivariate spread.' },
  '6.4.5': { section: '6.4.5', title: 'Statistical Independence', chapter: 6, pdfPage: 200, summary: 'When joint probability factors into product of marginals (p(x,y) = p(x)p(y)).' },
  '6.5': { section: '6.5', title: 'Gaussian Distribution', chapter: 6, pdfPage: 203, summary: 'Univariate and multivariate bell curves, marginals, conditionals, and linear transformations.' },
  '6.5.1': { section: '6.5.1', title: 'Marginals and Conditionals of Gaussians are Gaussians', chapter: 6, pdfPage: 204, summary: 'Closed-form slice/update identities powering linear-Gaussian models and Kalman steps.' },
  '6.5.4': { section: '6.5.4', title: 'Sampling from Multivariate Gaussian Distributions', chapter: 6, pdfPage: 210, summary: 'Samples x = μ + Lε from standard normal noise via Cholesky (reparameterization foundation).' },
  '6.6': { section: '6.6', title: 'Conjugacy and the Exponential Family', chapter: 6, pdfPage: 211, summary: 'Bernoulli, Binomial, Beta, and unified exponential family probability forms.' },
  '6.7': { section: '6.7', title: 'Change of Variables/Inverse Transform', chapter: 6, pdfPage: 220, summary: 'Transforms probability densities under invertible maps using the Jacobian determinant.' },
  '6.7.2': { section: '6.7.2', title: 'Change of Variables', chapter: 6, pdfPage: 223, summary: 'Volume-stretching |det J| correction factor when transforming continuous random variables.' },

  '7.1': { section: '7.1', title: 'Optimization Using Gradient Descent', chapter: 7, pdfPage: 233, summary: 'Walks along −∇f using step sizes, momentum, and stochastic mini-batch gradients.' },
  '7.1.1': { section: '7.1.1', title: 'Step-size', chapter: 7, pdfPage: 235, summary: 'Choosing and adapting learning rate η so steps neither stall nor diverge.' },
  '7.1.2': { section: '7.1.2', title: 'Gradient Descent With Momentum', chapter: 7, pdfPage: 236, summary: 'Smooths oscillation in narrow valleys by accumulating an exponential moving average of gradients.' },
  '7.1.3': { section: '7.1.3', title: 'Stochastic Gradient Descent', chapter: 7, pdfPage: 237, summary: 'Approximates the full dataset gradient quickly on random mini-batches.' },
  '7.2': { section: '7.2', title: 'Constrained Optimization and Lagrange Multipliers', chapter: 7, pdfPage: 239, summary: 'Turns equality/inequality constraints into penalized Lagrangians and dual problems.' },
  '7.3': { section: '7.3', title: 'Convex Optimization', chapter: 7, pdfPage: 242, summary: 'Guarantees every local minimum is global when sets and functions curve upward.' },
  '7.3.1': { section: '7.3.1', title: 'Linear Programming', chapter: 7, pdfPage: 245, summary: 'Optimizes a linear objective inside a polytope of linear inequality constraints.' },

  '8.1': { section: '8.1', title: 'Data, Models, and Learning', chapter: 8, pdfPage: 257, summary: 'Represents observations as vectors in Rᵈ and casts learning as tuning model parameters.' },
  '8.2': { section: '8.2', title: 'Empirical Risk Minimization', chapter: 8, pdfPage: 264, summary: 'Trains models by minimizing average training loss plus regularization to control overfitting.' },
  '8.2.3': { section: '8.2.3', title: 'Regularization to Reduce Overfitting', chapter: 8, pdfPage: 268, summary: 'Penalizes weight size to trade slight training bias for better generalization.' },
  '8.2.4': { section: '8.2.4', title: 'Cross-Validation to Assess the Generalization Performance', chapter: 8, pdfPage: 269, summary: 'Estimates test performance fairly across held-out data splits.' },
  '8.3': { section: '8.3', title: 'Parameter Estimation', chapter: 8, pdfPage: 271, summary: 'Finds best parameters via Maximum Likelihood (MLE) or Maximum A Posteriori (MAP).' },
  '8.3.1': { section: '8.3.1', title: 'Maximum Likelihood Estimation', chapter: 8, pdfPage: 271, summary: 'Maximizes log-likelihood of observed data (gives MSE under Gaussian noise).' },
  '8.3.2': { section: '8.3.2', title: 'Maximum A Posteriori Estimation', chapter: 8, pdfPage: 274, summary: 'Adds a prior over parameters — recovers L2/L1 regularization geometrically.' },
  '8.4': { section: '8.4', title: 'Probabilistic Modeling and Inference', chapter: 8, pdfPage: 278, summary: 'Builds full generative joints p(x, y) and infers unknowns via Bayes’ rule.' },
  '8.6': { section: '8.6', title: 'Model Selection', chapter: 8, pdfPage: 289, summary: 'Balances fit vs complexity cleanly using validation sets and Occam’s razor.' },

  '9.1': { section: '9.1', title: 'Problem Formulation', chapter: 9, pdfPage: 297, summary: 'Models noisy continuous targets y = xᵀθ + ε.' },
  '9.2': { section: '9.2', title: 'Parameter Estimation', chapter: 9, pdfPage: 298, summary: 'Solves least squares via normal equations (XᵀX)⁻¹Xᵀy and nonlinear basis functions.' },
  '9.2.1': { section: '9.2.1', title: 'Maximum Likelihood Estimation', chapter: 9, pdfPage: 299, summary: 'Derives normal equations directly from Gaussian log-likelihood maximization.' },
  '9.2.4': { section: '9.2.4', title: 'MAP Estimation as Regularization', chapter: 9, pdfPage: 308, summary: 'Shows Gaussian weight priors yield Ridge regression (L2 penalty).' },
  '9.4': { section: '9.4', title: 'Maximum Likelihood as Orthogonal Projection', chapter: 9, pdfPage: 319, summary: 'Connects regression geometrically to projecting y onto the feature column space (Ch. 3).' },

  '10.1': { section: '10.1', title: 'Problem Setting', chapter: 10, pdfPage: 324, summary: 'Compresses high-dimensional vectors onto low-dimensional orthogonal subspaces.' },
  '10.2': { section: '10.2', title: 'Maximum Variance Perspective', chapter: 10, pdfPage: 326, summary: 'Finds unit directions maximizing projected spread via covariance eigenvectors.' },
  '10.3': { section: '10.3', title: 'Projection Perspective', chapter: 10, pdfPage: 331, summary: 'Equivalently finds the subspace minimizing squared reconstruction error.' },
  '10.4': { section: '10.4', title: 'Eigenvector Computation and Low-Rank Approximations', chapter: 10, pdfPage: 339, summary: 'Uses SVD on centered data and mentions power iteration for top eigenvectors.' },
  '10.6': { section: '10.6', title: 'Key Steps of PCA in Practice', chapter: 10, pdfPage: 342, summary: 'Standardize data, compute covariance/SVD, project and reconstruct.' },
  '10.7': { section: '10.7', title: 'Latent Variable Perspective', chapter: 10, pdfPage: 345, summary: 'Views PCA as probabilistic latent factors generating high-dimensional data (links to Factor Analysis).' },

  '11.1': { section: '11.1', title: 'Gaussian Mixture Model', chapter: 11, pdfPage: 355, summary: 'Models complex multimodal clusters as a weighted sum of bell curves.' },
  '11.2': { section: '11.2', title: 'Parameter Learning via Maximum Likelihood', chapter: 11, pdfPage: 356, summary: 'Soft responsibilities weight each point across Gaussian components.' },
  '11.3': { section: '11.3', title: 'EM Algorithm', chapter: 11, pdfPage: 366, summary: 'Alternates E-step (compute responsibilities) and M-step (refit means, covariances, weights).' },

  '12.1': { section: '12.1', title: 'Separating Hyperplanes', chapter: 12, pdfPage: 378, summary: 'Finds a decision boundary wᵀx + b = 0 using affine normal geometry.' },
  '12.2': { section: '12.2', title: 'Primal Support Vector Machine', chapter: 12, pdfPage: 380, summary: 'Maximizes the margin 2/||w|| cleanly with slack hinge loss for noisy data.' },
  '12.3': { section: '12.3', title: 'Dual Support Vector Machine', chapter: 12, pdfPage: 389, summary: 'Applies Lagrange multipliers so data only enters via pairwise dot products.' },
  '12.4': { section: '12.4', title: 'Kernels', chapter: 12, pdfPage: 394, summary: 'Replaces explicit dot products with kernel functions k(xᵢ, xⱼ) for nonlinear boundaries.' },
};

/**
 * Valid MML section regex/lookup: handles single sections ("§3.2.1 Dot Product"),
 * ranges ("§3.1–3.4"), or semicolon lists ("§5.4; §5.5"), returning matched MmlSection entries.
 */
export function resolveMmlSectionsFromRef(refString: string): MmlSection[] {
  const found: MmlSection[] = [];
  const seen = new Set<string>();
  const matches = refString.match(/\b(?:1[0-2]|[1-9])(?:\.\d+){1,2}\b/g) ?? [];
  for (const num of matches) {
    const entry = MML_SECTIONS[num];
    if (entry && !seen.has(entry.section)) {
      seen.add(entry.section);
      found.push(entry);
    }
  }
  if (!found.length) {
    const chMatches = refString.match(/\b(?:Ch\.|Chapter)\s*(1[0-2]|[1-9])\b/gi) ?? [];
    for (const ch of chMatches) {
      const n = ch.replace(/\D+/g, '');
      const fallback = MML_SECTIONS[`${n}.1`];
      if (fallback && !seen.has(fallback.section)) {
        seen.add(fallback.section);
        found.push(fallback);
      }
    }
  }
  return found;
}

export function isVerifiedMmlRef(refString: string): boolean {
  return resolveMmlSectionsFromRef(refString).length > 0;
}

export function formatBookDisplayName(book: BookRef['book']): string {
  switch (book) {
    case 'MML':
      return 'Mathematics for Machine Learning (Deisenroth, Faisal, Ong)';
    case 'DL':
      return 'Deep Learning (Goodfellow, Bengio, Courville)';
    case 'Strang':
      return 'Introduction to Linear Algebra (Gilbert Strang)';
    case 'Ross':
      return 'Probability & Statistics (Sheldon Ross / Baron)';
    default:
      return 'RVCE Syllabus & Reference Text';
  }
}

export function getBookOnlineUrl(book: BookRef['book']): string | null {
  if (book === 'MML') return 'https://mml-book.github.io/';
  if (book === 'DL') return 'https://www.deeplearningbook.org/';
  return null;
}
