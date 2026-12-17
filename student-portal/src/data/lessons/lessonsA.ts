import type { Lesson } from '@/lib/types';

const L = String.raw;

export const LESSONS_A: Lesson[] = [
  /* ------------------------------------------------------------------ */
  {
    conceptId: 'dot-product',
    source: 'curated',
    hook: 'Every time Spotify suggests a song, Google finds a matching page, or ChatGPT decides which words to focus on, a dot product made the call.',
    intuition: L`A vector is a list of numbers that you can draw as an arrow. The dot product multiplies matching entries and adds them up. The result is big when two arrows point the same way, zero when they are at right angles, and negative when they point apart. Divide by both lengths and you get the cosine of the angle — a pure "how aligned are these?" score from −1 to 1 that ignores how long the arrows are.`,
    quickCheck: [
      {
        q: L`What is $\mathbf{a}\cdot\mathbf{b}$ for $\mathbf{a}=(1,2)$ and $\mathbf{b}=(3,4)$?`,
        options: ['11', '10', '(3, 8)', '7'],
        answer: 0,
        why: L`Multiply matching entries and add: $1\cdot3 + 2\cdot4 = 11$. The answer is one number, not a vector.`,
        coreConceptId: 'multiply-and-sum-scalar',
        diagnoses: {
          1: {
            misconceptionTag: 'crossed-or-added-wrong',
            whatWentWrong: 'You got 10 — likely added (1+4)+(2+3) or made an arithmetic slip instead of matching coordinates 1·3 + 2·4.',
            plainFix: 'Line up coordinates vertically: first×first = 1×3 = 3, second×second = 2×4 = 8, then sum 3 + 8 = 11.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.2.1 Dot Product',
          },
          2: {
            misconceptionTag: 'elementwise-vs-scalar',
            whatWentWrong: 'You computed element-wise multiplication `(3, 8)` (Hadamard product) and stopped before adding into one number.',
            plainFix: 'A dot product ALWAYS finishes with `+`: 3 + 8 = 11 (one single scalar, never a tuple).',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.2.1 Dot Product',
          },
          3: {
            misconceptionTag: 'sum-then-dot-slip',
            whatWentWrong: '7 is just 3 + 4 from b alone rather than pairing a₁b₁ + a₂b₂.',
            plainFix: 'Multiply matching entries first (1×3=3, 2×4=8), then add the products together to get 11.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.2.1 Dot Product',
          },
        },
        followUpCheck: {
          q: L`Try a quick check: what is $(2, -1) \cdot (4, 3)$?`,
          options: ['(8, -3)', '5', '11', '6'],
          answer: 1,
          why: '2·4 + (−1)·3 = 8 − 3 = 5 (one scalar number).',
        },
      },
      {
        q: L`If $\mathbf{a}\cdot\mathbf{b}=0$ (and neither is zero), the vectors are…`,
        options: ['Parallel', 'Perpendicular', 'Equal', 'Opposite'],
        answer: 1,
        why: L`$\cos 90^\circ = 0$, so a zero dot product means the arrows are at right angles — they share no direction.`,
        coreConceptId: 'alignment-and-orthogonality',
        diagnoses: {
          0: {
            misconceptionTag: 'zero-dot-means-parallel-myth',
            whatWentWrong: 'Zero dot product does NOT mean parallel — parallel vectors reinforce each other and give maximum dot product ±||a|| ||b||.',
            plainFix: 'Dot product = ||a|| ||b|| cos θ. At θ = 90° (perpendicular), cos 90° = 0, making dot product zero.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.4 Angles and Orthogonality',
          },
          2: {
            misconceptionTag: 'equal-gives-zero-myth',
            whatWentWrong: 'Equal non-zero vectors point identically (θ = 0°), giving a·a = ||a||² > 0, never zero.',
            plainFix: 'Zero dot product means zero directional overlap (90° right angle).',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.4 Angles and Orthogonality',
          },
          3: {
            misconceptionTag: 'opposite-gives-zero-myth',
            whatWentWrong: 'Opposite vectors sit at 180°, giving negative dot product −||a|| ||b||, not 0.',
            plainFix: '+ means same general direction, − means opposite, and 0 sits halfway at 90° perpendicular.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.4 Angles and Orthogonality',
          },
        },
        followUpCheck: {
          q: L`Which pair is orthogonal (perpendicular)?`,
          options: ['(1, 0) and (2, 0)', '(1, 2) and (−2, 1)', '(1, 1) and (2, 2)'],
          answer: 1,
          why: '(1)(−2) + (2)(1) = −2 + 2 = 0, so they meet at 90°.',
        },
      },
      {
        q: L`Cosine similarity of $(2,0)$ and $(5,0)$?`,
        options: ['10', '0.4', '1', '2.5'],
        answer: 2,
        why: 'They point in exactly the same direction. Cosine ignores length, so the score is 1.',
        coreConceptId: 'linear-neuron-and-attention',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-to-normalize-lengths',
            whatWentWrong: '10 is the raw unnormalized dot product (2×5 + 0×0 = 10) before dividing by vector lengths 2 × 5.',
            plainFix: 'Cosine similarity divides dot product by ||a|| ||b|| = 2 × 5 = 10, so 10 / 10 = 1.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.4 Angles and Orthogonality',
          },
          1: {
            misconceptionTag: 'divided-lengths-only',
            whatWentWrong: '0.4 is simply the ratio of lengths 2/5, ignoring dot alignment completely.',
            plainFix: 'Both (2,0) and (5,0) point strictly along +x (θ = 0°), so cos(0°) = 1 regardless of size.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.3 Lengths and Distances',
          },
          3: {
            misconceptionTag: 'ratio-of-norms-trap',
            whatWentWrong: '2.5 = 5/2 compares sizes, whereas cosine similarity cancels lengths cleanly.',
            plainFix: 'Normalized direction vectors are both (1,0), whose dot product is 1.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §3.3 Lengths and Distances',
          },
        },
        followUpCheck: {
          q: 'If two documents say the exact same thing twice as long, their cosine similarity stays:',
          options: ['Double (2.0)', 'Unchanged (1.0)', 'Zero (0.0)'],
          answer: 1,
          why: 'Scaling a vector by 2 leaves its direction untouched, so cosine similarity remains 1.0.',
        },
      },
    ],
    translator: [
      { symbol: L`\mathbf{a}\cdot\mathbf{b}=\sum_i a_i b_i`, plain: 'Multiply matching entries, then add everything up.', why: 'This is exactly what one neuron does with its inputs and weights before the activation.' },
      { symbol: L`\|\mathbf{a}\| = \sqrt{\mathbf{a}\cdot\mathbf{a}}`, plain: 'The length of the arrow (Pythagoras in many dimensions).', why: 'Used to normalise embeddings so long documents do not look "more similar" just for being long.' },
      { symbol: L`\cos\theta = \frac{\mathbf{a}\cdot\mathbf{b}}{\|\mathbf{a}\|\,\|\mathbf{b}\|}`, plain: 'How aligned two arrows are, from −1 (opposite) to 1 (same direction).', why: 'Cosine similarity is the standard score for semantic search, recommendations and RAG retrieval.' },
    ],
    useCase: {
      title: 'Vector embeddings: finding the word that means the same thing',
      story: L`A language model turns each word into a vector of, say, 768 numbers. Words used in similar sentences end up pointing in similar directions. To find the closest meaning to "king", the system computes the cosine between "king" and every other word vector and returns the highest score — "queen", "monarch", "prince". A search engine does the same with whole documents: your question becomes a vector, and the documents whose vectors have the highest cosine with it are returned. No dot product, no semantic search.`,
    },
    whatIf: {
      question: 'What if you skipped the dot product?',
      failure: 'You would have no way to measure similarity between data points. k-NN, recommendation systems, semantic search, RAG, and the attention mechanism inside every transformer would all stop working, because each one asks "how close is this vector to that one?" Even a single neuron could not compute its weighted sum.',
      widget: 'cosine',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\mathbf{a}\cdot\mathbf{b}=\sum_i a_i b_i = \|\mathbf{a}\|\|\mathbf{b}\|\cos\theta`, label: 'Two ways to compute the same number' },
        { latex: L`\|\mathbf{a}\|_2=\sqrt{\textstyle\sum_i a_i^2}`, label: 'Length (L2 norm)' },
        { latex: L`\text{cos\_sim}(\mathbf{a},\mathbf{b})=\frac{\mathbf{a}\cdot\mathbf{b}}{\|\mathbf{a}\|\|\mathbf{b}\|}`, label: 'Cosine similarity' },
        { latex: L`d(\mathbf{a},\mathbf{b})=\|\mathbf{a}-\mathbf{b}\|`, label: 'Euclidean distance (k-NN)' },
      ],
      keyIdeas: ['Positive = same general direction, 0 = unrelated, negative = opposite.', 'Cosine only cares about direction, not length.', 'A matrix–vector product is just many dot products stacked.', 'Attention scores are dot products between query and key vectors.'],
      pitfalls: ['The dot product is a number, not a vector.', 'Both vectors must have the same length (dimension).', 'A big dot product can come from long vectors, not similar ones — normalise first.'],
    },
    demo: [
      { title: 'Words become arrows', body: 'An embedding model maps "king", "queen" and "banana" to vectors. Picture them as arrows from the origin.', seconds: 30 },
      { title: 'Multiply and add', body: L`For $\mathbf{a}=(0.9,0.1,0.4)$ and $\mathbf{b}=(0.8,0.2,0.5)$: $0.72+0.02+0.20=0.94$.`, seconds: 35 },
      { title: 'Divide by lengths', body: L`$\|\mathbf{a}\|\approx0.99$, $\|\mathbf{b}\|\approx0.96$, so $\cos\theta\approx 0.94/0.955\approx0.985$ — almost the same direction.`, seconds: 40 },
      { title: 'Compare with an unrelated word', body: '"banana" points elsewhere, so its cosine with "king" is near 0. The search engine ranks "queen" first.', seconds: 35 },
      { title: 'Where you will see it next', body: 'k-NN (Sem 4), the perceptron (Sem 5), word embeddings and self-attention (Sem 6), RAG (Sem 6 elective).', seconds: 40 },
    ],
    codeMatch: {
      library: 'NumPy',
      equation: L`\cos\theta = \frac{\mathbf{a}\cdot\mathbf{b}}{\|\mathbf{a}\|\,\|\mathbf{b}\|}`,
      code: `import numpy as np

a = np.array([0.9, 0.1, 0.4])   # "king"
b = np.array([0.8, 0.2, 0.5])   # "queen"

dot = np.dot(a, b)
len_a = np.linalg.norm(a)
len_b = np.linalg.norm(b)
cos = dot / (len_a * len_b)
print(round(cos, 3))            # 0.985`,
      parts: [
        { latex: L`\mathbf{a}\cdot\mathbf{b}`, code: 'np.dot(a, b)', why: 'np.dot multiplies matching entries and adds them — the numerator, the "raw agreement".' },
        { latex: L`\|\mathbf{a}\|`, code: 'np.linalg.norm(a)', why: 'norm computes the square root of the sum of squares — the length of "king".' },
        { latex: L`\|\mathbf{b}\|`, code: 'np.linalg.norm(b)', why: 'Same for "queen". Dividing by both lengths removes the effect of size.' },
        { latex: L`\frac{\;\cdot\;}{\;\cdot\;}`, code: 'dot / (len_a * len_b)', why: 'The fraction itself: agreement divided by sizes gives a pure direction score.' },
      ],
      hiddenWork: 'np.dot hands the loop to a compiled BLAS routine that uses CPU vector instructions. Libraries like sentence-transformers (util.cos_sim) and vector databases (FAISS, Pinecone) do this same calculation for millions of vectors at once by normalising every vector first, so that one matrix multiplication gives all the cosines.',
    },
    practice: {
      problem: L`Three words have 2-D embeddings: cat $=(2,1)$, dog $=(3,2)$, car $=(-1,3)$. Using cosine similarity, which word is closest in meaning to "cat"?`,
      answer: 'dog (cosine ≈ 0.992 vs ≈ 0.141 for car)',
      hint: 'Compute two dot products and three lengths, then two fractions.',
      steps: [
        { title: 'Dot products with cat', body: L`cat·dog $=2\cdot3+1\cdot2=8$; cat·car $=2\cdot(-1)+1\cdot3=1$.` },
        { title: 'Lengths', body: L`$\|\text{cat}\|=\sqrt5\approx2.236$, $\|\text{dog}\|=\sqrt{13}\approx3.606$, $\|\text{car}\|=\sqrt{10}\approx3.162$.` },
        { title: 'Cosine for dog', body: L`$8/(2.236\times3.606)=8/8.062\approx0.992$.` },
        { title: 'Cosine for car', body: L`$1/(2.236\times3.162)=1/7.071\approx0.141$.` },
        { title: 'Decide', body: 'The larger cosine wins: "dog" points almost the same way as "cat", so it is the most similar word.' },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'matrices-basics',
    source: 'curated',
    hook: 'A neural-network layer is nothing more than a matrix multiplication followed by a bend. If you can multiply matrices by hand, you can read any network diagram.',
    intuition: L`A matrix is a grid of numbers that acts like a machine: feed in a vector, get a new vector out. Each output number is a dot product of one row of the matrix with the input. Multiplying two matrices means running one machine after the other. The shapes must line up — the inner sizes have to match — and the outer sizes give the shape of the result.`,
    quickCheck: [
      {
        q: L`Shape of $A_{2\times3}\,B_{3\times4}$?`,
        options: ['3×3', '2×4', '4×2', 'Not defined'],
        answer: 1,
        why: 'Inner sizes (3 and 3) match and disappear; outer sizes 2 and 4 give the result.',
        coreConceptId: 'shape-matching-rule',
        diagnoses: {
          0: {
            misconceptionTag: 'kept-inner-dims-instead-of-outer',
            whatWentWrong: 'You kept the matched inner size 3×3 instead of canceling it and keeping the outer sizes 2 and 4.',
            plainFix: 'Think (out_rows × shared) @ (shared × out_cols) = (out_rows × out_cols) → (2 × 4).',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
          2: {
            misconceptionTag: 'swapped-outer-order',
            whatWentWrong: '4×2 reverses rows and columns; A gives output rows (2) and B gives output columns (4).',
            plainFix: 'Read left-to-right outer edges: first number of A (2) by last number of B (4) → 2×4.',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
          3: {
            misconceptionTag: 'false-shape-mismatch',
            whatWentWrong: 'A has 3 columns and B has 3 rows, so inner sizes DO match cleanly (3 = 3).',
            plainFix: 'It is only undefined when inner dims disagree (like 2×3 times 2×4). Here 3 matches 3!',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
        },
        followUpCheck: {
          q: L`In neural net batching, inputs $X_{32\times 128}$ times weights $W_{128\times 10}$ produces:`,
          options: ['128×128', '32×10', '10×32'],
          answer: 1,
          why: 'Inner 128 cancels cleanly, leaving 32 samples × 10 class logits.',
        },
      },
      {
        q: L`Can you compute $A_{2\times3}\,B_{2\times3}$?`,
        options: ['Yes, result 2×3', 'Yes, result 3×3', 'No — inner sizes 3 and 2 differ', 'Only if square'],
        answer: 2,
        why: 'Columns of A (3) must equal rows of B (2). They do not, so the product is undefined — the classic "shape mismatch" error in PyTorch.',
        coreConceptId: 'shape-matching-rule',
        diagnoses: {
          0: {
            misconceptionTag: 'confused-elementwise-add-with-matmul',
            whatWentWrong: '2×3 + 2×3 works for element-wise addition/Hadamard, NOT matrix multiplication (@).',
            plainFix: 'Matrix multiply takes rows of A (length 3) dotted with columns of B (length 2) — mismatched! You need `A @ B.T` instead.',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
          1: {
            misconceptionTag: 'guessed-3x3-from-mismatch',
            whatWentWrong: 'You cannot multiply (2×3) by (2×3) directly because 3 ≠ 2.',
            plainFix: 'Transpose one factor first (`A.T @ B` is 3×2 · 2×3 → 3×3, or `A @ B.T` → 2×2).',
            bookSectionHint: 'MML §2.2.2 Inverse and Transpose',
          },
          3: {
            misconceptionTag: 'square-only-myth',
            whatWentWrong: 'Rectangular matrices CAN multiply whenever inner dimensions match (e.g. 2×3 times 3×5).',
            plainFix: 'Squareness is not needed — only columns(left) === rows(right).',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
        },
        followUpCheck: {
          q: L`How do you fix $A_{2\times3}$ and $B_{2\times3}$ so matrix multiply succeeds?`,
          options: ['A + B.T', 'A @ B.T', 'B * A'],
          answer: 1,
          why: 'B.T has shape 3×2, so A(2×3) @ B.T(3×2) multiplies cleanly into 2×2.',
        },
      },
      {
        q: L`$\begin{pmatrix}1&0\\0&2\end{pmatrix}\begin{pmatrix}3\\4\end{pmatrix}=$`,
        options: ['(3, 8)', '(3, 4)', '(4, 6)', '(1, 2)'],
        answer: 0,
        why: L`Row 1: $1\cdot3+0\cdot4=3$. Row 2: $0\cdot3+2\cdot4=8$. This matrix doubles the second coordinate.`,
        coreConceptId: 'matrix-as-linear-map',
        diagnoses: {
          1: {
            misconceptionTag: 'ignored-matrix-scaling',
            whatWentWrong: '(3, 4) would require the identity matrix diag(1, 1); row 2 has a 2 multiplying the 4.',
            plainFix: 'Row 2 performs 0·3 + 2·4 = 8, stretching the vertical axis by 2×.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §2.7.1 Matrix Representation of Linear Mappings',
          },
          2: {
            misconceptionTag: 'added-columns-instead-of-multiplying',
            whatWentWrong: 'It looks like entries were added rather than dotted row-by-column.',
            plainFix: 'Each output row dots matrix row i with the whole column vector (3, 4).',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
          3: {
            misconceptionTag: 'copied-diagonal-ignoring-input',
            whatWentWrong: '(1, 2) is just the matrix diagonal, ignoring input vector (3, 4).',
            plainFix: 'Multiply each input coordinate by its diagonal scale: (1×3, 2×4) = (3, 8).',
            bookSectionHint: 'MML §2.7.1 Matrix Representation of Linear Mappings',
          },
        },
        followUpCheck: {
          q: L`What does $\begin{pmatrix}0&1\\1&0\end{pmatrix}\begin{pmatrix}3\\4\end{pmatrix}$ output?`,
          options: ['(3, 4)', '(4, 3)', '(0, 0)'],
          answer: 1,
          why: 'Row 1 picks 4, row 2 picks 3 — this swaps coordinates!',
        },
      },
    ],
    translator: [
      { symbol: L`W\mathbf{x}`, plain: 'Feed vector x through the machine W.', why: 'This is the forward pass of one dense layer.' },
      { symbol: L`(AB)_{ij}=\sum_k A_{ik}B_{kj}`, plain: 'Entry (i, j) = row i of A dotted with column j of B.', why: 'Batches of inputs are processed together as one matrix product on a GPU.' },
      { symbol: L`W\in\mathbb{R}^{m\times n}`, plain: 'W has m rows and n columns of real numbers.', why: 'Papers state layer sizes this way: n inputs in, m features out.' },
      { symbol: L`A^\top`, plain: 'Flip rows and columns.', why: 'Transposes appear everywhere in backprop: gradients flow back through Wᵀ.' },
    ],
    useCase: {
      title: 'A dense layer that reads handwritten digits',
      story: L`An MNIST image is 28×28 = 784 pixel values, flattened into one vector. The first layer of a digit classifier is a 128×784 weight matrix. Multiplying it with the image gives 128 numbers — each one a dot product that measures how strongly the image matches one learned pattern (a stroke, a loop). Stack three such multiplications with ReLU in between and you have a network that reads digits with about 98% accuracy.`,
    },
    whatIf: {
      question: 'What if you did not understand matrix multiplication?',
      failure: 'Every "shape mismatch" error in PyTorch would be a mystery. You could not read network diagrams, could not batch data for GPUs, and later topics — linear transformations, eigenvalues, PCA, attention (Q·Kᵀ) — would have no foundation, because all of them are written as matrix products.',
      widget: 'matrix-transform',
    },
    cheatSheet: {
      formulas: [
        { latex: L`(m\times n)(n\times p)\to(m\times p)`, label: 'Shape rule' },
        { latex: L`(AB)_{ij}=\textstyle\sum_k A_{ik}B_{kj}`, label: 'Row × column' },
        { latex: L`(AB)^\top=B^\top A^\top`, label: 'Transpose of a product' },
        { latex: L`\mathbf{y}=W\mathbf{x}+\mathbf{b}`, label: 'Dense layer' },
      ],
      keyIdeas: ['Each output entry is a dot product.', 'Matrix product = doing one transformation after another.', 'Order matters: AB ≠ BA in general.', 'The identity matrix I leaves vectors unchanged.'],
      pitfalls: ['Element-wise (*) is not matrix multiplication (@).', 'Check inner dimensions before multiplying.', 'PyTorch nn.Linear stores W as (out, in) and computes x @ W.T.'],
    },
    demo: [
      { title: 'Image to vector', body: 'Flatten a 28×28 digit into a column of 784 numbers.', seconds: 30 },
      { title: 'One row = one detector', body: 'Row 1 of W holds 784 weights. Its dot product with the image scores one pattern.', seconds: 40 },
      { title: '128 rows at once', body: L`$W_{128\times784}\,\mathbf{x}_{784}$ gives 128 scores in one shot.`, seconds: 35 },
      { title: 'Add bias, bend', body: 'Add b, apply ReLU, and feed the result into the next matrix.', seconds: 35 },
      { title: 'Shapes tell the story', body: '784 → 128 → 64 → 10. The last 10 numbers are the digit scores.', seconds: 40 },
    ],
    codeMatch: {
      library: 'PyTorch',
      equation: L`\mathbf{y} = W\mathbf{x} + \mathbf{b}`,
      code: `import torch

x = torch.randn(784)          # one flattened 28x28 image
W = torch.randn(128, 784)     # layer weights (out, in)
b = torch.zeros(128)          # layer bias

y = W @ x + b                 # what nn.Linear(784, 128) computes
print(y.shape)                # torch.Size([128])`,
      parts: [
        { latex: L`\mathbf{x}`, code: 'torch.randn(784)', why: 'The input vector: 784 pixel values.' },
        { latex: L`W`, code: 'torch.randn(128, 784)', why: 'The weight matrix: 128 rows (detectors) × 784 columns (one weight per pixel).' },
        { latex: L`W\mathbf{x}`, code: 'W @ x', why: 'The @ operator is matrix multiplication — 128 dot products at once.' },
        { latex: L`+\,\mathbf{b}`, code: '+ b', why: 'The bias shifts each score so a detector can fire even when inputs are small.' },
      ],
      hiddenWork: 'nn.Linear creates W and b for you, initialises them with small random values (Kaiming-uniform), and on a batch of inputs computes X @ W.T + b as a single GPU matrix multiplication. Autograd records the operation so that during backprop it can send gradients back through W.T.',
    },
    practice: {
      problem: L`Compute $\begin{pmatrix}1&2\\0&1\end{pmatrix}\begin{pmatrix}3&1\\2&4\end{pmatrix}$.`,
      answer: L`[[7, 9], [2, 4]]`,
      hint: 'Row of the left matrix · column of the right matrix, four times.',
      steps: [
        { title: 'Check shapes', body: '2×2 times 2×2: inner sizes match, result is 2×2.' },
        { title: 'Top-left', body: L`Row 1 · column 1 $=1\cdot3+2\cdot2=7$.` },
        { title: 'Top-right', body: L`Row 1 · column 2 $=1\cdot1+2\cdot4=9$.` },
        { title: 'Bottom row', body: L`Row 2 · column 1 $=0\cdot3+1\cdot2=2$; Row 2 · column 2 $=0\cdot1+1\cdot4=4$.` },
        { title: 'Result', body: L`$\begin{pmatrix}7&9\\2&4\end{pmatrix}$. The left matrix is a "shear": it adds 2× the second row to the first.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'eigenvalues',
    source: 'curated',
    hook: 'PCA, Google PageRank, and the reason RNN gradients explode all come down to one question: which directions does this matrix only stretch?',
    intuition: L`Most vectors get turned when you multiply them by a matrix. A few special vectors do not turn — they only get longer, shorter, or flipped. Those are eigenvectors, and the stretch factor is the eigenvalue. Knowing them tells you what the matrix "really does": its main directions and how strongly it acts along each. If you apply a matrix many times, the direction with the biggest eigenvalue takes over.`,
    quickCheck: [
      {
        q: L`Eigenvalues of $\begin{pmatrix}3&0\\0&5\end{pmatrix}$?`,
        options: ['3 and 5', '8', '15', '0 and 8'],
        answer: 0,
        why: 'For a diagonal matrix the eigenvalues are the diagonal entries; the axes are the eigenvectors.',
        coreConceptId: 'invariant-axis-meaning',
        diagnoses: {
          1: {
            misconceptionTag: 'trace-vs-eigenvalues',
            whatWentWrong: '8 = 3 + 5 is the TRACE (sum of eigenvalues), not an individual eigenvalue.',
            plainFix: 'Each coordinate axis stretches independently by its own diagonal slot: λ₁ = 3, λ₂ = 5.',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §4.1 Determinant and Trace',
          },
          2: {
            misconceptionTag: 'det-vs-eigenvalues',
            whatWentWrong: '15 = 3 × 5 is the DETERMINANT (product of eigenvalues), not a single eigenvalue.',
            plainFix: 'A 2×2 diagonal matrix stretches x by 3 and y by 5 → two eigenvalues: 3 and 5.',
            bookSectionHint: 'MML §4.1 Determinant and Trace',
          },
          3: {
            misconceptionTag: 'mixed-zero-trace',
            whatWentWrong: 'Neither eigenvalue is zero because det = 15 ≠ 0 (the matrix collapses nothing).',
            plainFix: 'Solve (3−λ)(5−λ) = 0 directly → λ = 3 and λ = 5.',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
        },
        followUpCheck: {
          q: L`Quick check: what is the trace + determinant check for diag(2, 6)?`,
          options: ['λ sum = 8, product = 12', 'λ sum = 12, product = 8', 'λ sum = 4, product = 4'],
          answer: 0,
          why: 'Trace = 2 + 6 = 8 and determinant = 2 × 6 = 12.',
        },
      },
      {
        q: L`If $A\mathbf{v}=2\mathbf{v}$, what does A do to $\mathbf{v}$?`,
        options: ['Rotates it 90°', 'Doubles its length without turning it', 'Sends it to zero', 'Halves it'],
        answer: 1,
        why: 'That is the definition: same direction, scaled by the eigenvalue 2.',
        coreConceptId: 'invariant-axis-meaning',
        diagnoses: {
          0: {
            misconceptionTag: 'eigen-means-rotate-myth',
            whatWentWrong: 'If A rotated v by 90°, Av would point in a totally new line, NOT parallel to 2v.',
            plainFix: 'Eigenvectors are the special directions that refuse to rotate under A — only scaled by λ = 2.',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
          2: {
            misconceptionTag: 'confused-zero-eigenvalue',
            whatWentWrong: 'Sending v to zero would mean λ = 0 (null space), whereas here λ = 2.',
            plainFix: 'Av = 2v doubles every entry of v cleanly.',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
          3: {
            misconceptionTag: 'inverted-eigenvalue',
            whatWentWrong: 'Halving would mean Av = 0.5 v (λ = 1/2), not λ = 2.',
            plainFix: 'λ = 2 multiplies length by 2 (1/λ = 0.5 would apply to A⁻¹).',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
        },
        followUpCheck: {
          q: L`If instead $A\mathbf{v} = -\mathbf{v}$, what does A do geometrically to $\mathbf{v}$?`,
          options: ['Reverses v cleanly along the exact same line (λ = −1)', 'Rotates v by 90°', 'Scales v by 0'],
          answer: 0,
          why: 'λ = −1 keeps v on the exact same line while flipping its arrow backward.',
        },
      },
      {
        q: L`Eigenvalues of $\begin{pmatrix}2&1\\1&2\end{pmatrix}$?`,
        options: ['2 and 2', '1 and 3', '0 and 4', '−1 and 3'],
        answer: 1,
        why: L`$\det(A-\lambda I)=(2-\lambda)^2-1=0 \Rightarrow \lambda=1,3$.`,
        coreConceptId: 'characteristic-polynomial',
        diagnoses: {
          0: {
            misconceptionTag: 'read-diagonal-of-non-diagonal',
            whatWentWrong: 'Reading the diagonal directly (2 and 2) ONLY works when off-diagonals are zero!',
            plainFix: 'Notice trace = 2+2 = 4 and det = 4−1 = 3. Only {1, 3} sum to 4 AND multiply to 3.',
            prereqConceptId: 'linear-systems',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
          2: {
            misconceptionTag: 'forgot-det-check',
            whatWentWrong: '0 and 4 sum to trace 4, yet their product is 0 while det(A) = 2·2 − 1·1 = 3.',
            plainFix: 'Always check BOTH trace (sum = 4) and det (product = 3) → 1 + 3 = 4, 1 × 3 = 3!',
            bookSectionHint: 'MML §4.1 Determinant and Trace',
          },
          3: {
            misconceptionTag: 'sign-error-in-det',
            whatWentWrong: '−1 + 3 = 2 ≠ trace 4, and (−1)(3) = −3 ≠ det 3.',
            plainFix: 'Expand (2−λ)² − 1 = 0 → 2 − λ = ±1 → λ = 3 or λ = 1.',
            bookSectionHint: 'MML §4.2 Eigenvalues and Eigenvectors',
          },
        },
        followUpCheck: {
          q: L`By trace and det alone, what must eigenvalues of $\begin{pmatrix}4&1\\0&2\end{pmatrix}$ be?`,
          options: ['4 and 2', '3 and 3', '6 and 0'],
          answer: 0,
          why: 'Triangular matrices also show eigenvalues on the diagonal: sum = 6, product = 8 → 4 and 2.',
        },
      },
    ],
    translator: [
      { symbol: L`A\mathbf{v}=\lambda\mathbf{v}`, plain: 'Multiplying by A only scales v by λ — no turning.', why: 'PCA keeps the eigenvectors of the covariance matrix with the largest λ.' },
      { symbol: L`\det(A-\lambda I)=0`, plain: 'The values of λ that make (A − λI) squash some vector to zero.', why: 'How you find eigenvalues by hand in exams; libraries use faster iterative methods.' },
      { symbol: L`|\lambda|>1`, plain: 'Repeated multiplication blows that direction up.', why: 'In RNNs, recurrent weights with |λ| > 1 cause exploding gradients; |λ| < 1 makes them vanish.' },
    ],
    useCase: {
      title: 'PageRank and PCA — two billion-dollar eigenvectors',
      story: L`Google's original PageRank modelled the web as a matrix of links. The ranking of pages is the eigenvector with eigenvalue 1 of that matrix, found with the power method from your Sem 1 syllabus. PCA does the same with the covariance matrix of your data: its top eigenvectors are the directions where data spreads most, and the eigenvalues say how much spread each one captures.`,
    },
    whatIf: {
      question: 'What if eigenvalues did not exist in your toolkit?',
      failure: 'No PCA or dimensionality reduction, no spectral clustering, no PageRank, no way to explain why deep RNNs have vanishing/exploding gradients, and no understanding of whether a loss surface is a bowl or a saddle (Hessian eigenvalues). SVD in Sem 3 is built directly on this idea.',
      widget: 'matrix-transform',
    },
    cheatSheet: {
      formulas: [
        { latex: L`A\mathbf{v}=\lambda\mathbf{v}`, label: 'Definition' },
        { latex: L`\det(A-\lambda I)=0`, label: 'Characteristic equation' },
        { latex: L`\textstyle\sum\lambda_i=\operatorname{tr}A,\;\prod\lambda_i=\det A`, label: 'Quick checks' },
        { latex: L`A=Q\Lambda Q^{\top}`, label: 'Symmetric A: eigendecomposition' },
      ],
      keyIdeas: ['Eigenvectors = directions that do not turn.', 'Eigenvalue = how much they stretch.', 'Symmetric matrices have real eigenvalues and perpendicular eigenvectors.', 'Repeated multiplication → largest |λ| dominates (power method).'],
      pitfalls: ['Any scalar multiple of an eigenvector is also an eigenvector.', 'Eigenvalues can be complex for rotation-like matrices.', 'Zero is allowed as an eigenvalue (singular matrix) but the zero vector is never an eigenvector.'],
    },
    demo: [
      { title: 'Apply a matrix to a grid', body: L`Use $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$. Most arrows tilt.`, seconds: 35 },
      { title: 'Spot the arrows that stay put', body: L`$(1,1)$ goes to $(3,3)$ — same direction, 3× longer. $(1,-1)$ goes to $(1,-1)$ — unchanged.`, seconds: 40 },
      { title: 'Name them', body: L`Eigenvalues 3 and 1, eigenvectors $(1,1)$ and $(1,-1)$.`, seconds: 30 },
      { title: 'Apply it 10 times', body: L`$3^{10}=59049$ vs $1^{10}=1$: everything swings toward $(1,1)$. That is the power method.`, seconds: 40 },
      { title: 'Connect to PCA', body: 'Replace A with a covariance matrix: the winning direction is the first principal component.', seconds: 35 },
    ],
    codeMatch: {
      library: 'NumPy',
      equation: L`A\mathbf{v} = \lambda \mathbf{v}`,
      code: `import numpy as np

A = np.array([[2.0, 1.0],
              [1.0, 2.0]])

vals, vecs = np.linalg.eig(A)
v = vecs[:, 0]
print(vals)                 # [3. 1.]
print(A @ v, vals[0] * v)   # the same vector twice`,
      parts: [
        { latex: L`\det(A-\lambda I)=0`, code: 'np.linalg.eig(A)', why: 'eig solves for every λ and v at once (using the QR algorithm, not the determinant).' },
        { latex: L`A\mathbf{v}`, code: 'A @ v', why: 'Left side: actually apply the matrix to the eigenvector.' },
        { latex: L`\lambda\mathbf{v}`, code: 'vals[0] * v', why: 'Right side: just scale the vector. The two prints match — that is the definition checked numerically.' },
      ],
      hiddenWork: 'np.linalg.eig calls LAPACK, which reduces A to a simpler (Hessenberg) form and repeatedly applies QR factorisations until the eigenvalues appear on the diagonal. For symmetric matrices, np.linalg.eigh is faster and guarantees real, sorted eigenvalues — that is what PCA implementations use.',
    },
    practice: {
      problem: L`Find the eigenvalues and eigenvectors of $A=\begin{pmatrix}4&1\\2&3\end{pmatrix}$.`,
      answer: L`λ = 5 with v = (1, 1); λ = 2 with v = (1, −2)`,
      hint: L`Expand $\det(A-\lambda I)$ into a quadratic in λ.`,
      steps: [
        { title: 'Set up', body: L`$\det\begin{pmatrix}4-\lambda&1\\2&3-\lambda\end{pmatrix}=(4-\lambda)(3-\lambda)-2$.` },
        { title: 'Solve the quadratic', body: L`$\lambda^2-7\lambda+10=0 \Rightarrow (\lambda-5)(\lambda-2)=0$, so $\lambda=5,2$.` },
        { title: 'Eigenvector for 5', body: L`$(A-5I)\mathbf{v}=\begin{pmatrix}-1&1\\2&-2\end{pmatrix}\mathbf{v}=0 \Rightarrow v_1=v_2$, so $\mathbf{v}=(1,1)$.` },
        { title: 'Eigenvector for 2', body: L`$(A-2I)\mathbf{v}=\begin{pmatrix}2&1\\2&1\end{pmatrix}\mathbf{v}=0 \Rightarrow v_2=-2v_1$, so $\mathbf{v}=(1,-2)$.` },
        { title: 'Check', body: L`Trace $=4+3=7=5+2$ and $\det=12-2=10=5\times2$. ✓` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'pca',
    source: 'curated',
    hook: 'You cannot look at 784-dimensional data. PCA finds the 2 or 3 directions that keep most of the story, so you can.',
    intuition: L`Real data is usually spread out a lot in a few directions and barely at all in others. PCA finds those main directions. First you centre the data (subtract the mean). Then you build the covariance matrix, which records how features vary together. Its eigenvectors are the principal directions and its eigenvalues are how much spread lies along each. Keep the top few, project the data onto them, and you have compressed it while keeping the shape.`,
    quickCheck: [
      {
        q: 'The first principal component is the direction of…',
        options: ['Smallest variance', 'Largest variance', 'The first feature', 'The mean'],
        answer: 1,
        why: 'PC1 is the eigenvector of the covariance matrix with the largest eigenvalue — the direction of greatest spread.',
        coreConceptId: 'max-var-equals-min-error',
        diagnoses: {
          0: {
            misconceptionTag: 'inverted-pc-ranking',
            whatWentWrong: 'Smallest variance is the LAST principal component (noise/dropped axis), whereas PC1 keeps the most information.',
            plainFix: 'Sort eigenvalues descending: largest λ₁ catches widest data spread = smallest info lost when dropping other axes.',
            prereqConceptId: 'eigenvalues',
            bookSectionHint: 'MML §10.2 Maximum Variance Perspective',
          },
          2: {
            misconceptionTag: 'raw-axis-instead-of-rotated',
            whatWentWrong: 'PCA does NOT pick one raw feature column; it builds a new rotated axis combining correlated features together.',
            plainFix: 'PC1 tilts diagonally along height + weight together rather than locking onto column 1 alone.',
            prereqConceptId: 'covariance-matrix',
            bookSectionHint: 'MML §10.1 Problem Setting',
          },
          3: {
            misconceptionTag: 'forgot-centering-confusion',
            whatWentWrong: 'You subtract the mean FIRST so the data sits at origin (0,0); otherwise the top axis mistakenly chases the mean offset!',
            plainFix: 'Mean = center location; PC1 = widest spread direction around that center.',
            prereqConceptId: 'covariance-matrix',
            bookSectionHint: 'MML §10.6 Key Steps of PCA in Practice',
          },
        },
        followUpCheck: {
          q: 'If you project centered points onto PC1, what happens to the dropped orthogonal residuals?',
          options: ['Their squared lengths are minimized', 'Their squared lengths are maximized', 'All points move to the origin'],
          answer: 0,
          why: 'Maximum variance kept = minimum perpendicular reconstruction error left behind!',
        },
      },
      {
        q: 'Data with 3 features has a covariance matrix of shape…',
        options: ['3×3', 'N×3', 'N×N', '1×3'],
        answer: 0,
        why: 'One row and column per feature; entry (i, j) is the covariance of features i and j.',
        coreConceptId: 'center-first-subtract-mean',
        diagnoses: {
          1: {
            misconceptionTag: 'confused-data-matrix-with-covariance',
            whatWentWrong: 'N×3 is the raw data matrix X itself (N samples × 3 features), NOT its covariance S = (1/N) XᵀX.',
            plainFix: 'Multiplying Xᵀ(3×N) by X(N×3) cancels sample count N completely and leaves a 3×3 feature-by-feature table.',
            prereqConceptId: 'covariance-matrix',
            bookSectionHint: 'MML §10.6 Key Steps of PCA in Practice',
          },
          2: {
            misconceptionTag: 'confused-gram-matrix-with-cov',
            whatWentWrong: 'N×N is the sample-by-sample Gram matrix XXᵀ (used in kernel tricks), whereas covariance measures pairs of the 3 features.',
            plainFix: 'Covariance has one entry per pair of FEATURES (d×d = 3×3), independent of sample count N.',
            prereqConceptId: 'covariance-matrix',
            bookSectionHint: 'MML §6.4.1 Means and Covariances',
          },
          3: {
            misconceptionTag: 'confused-mean-vector-with-cov',
            whatWentWrong: '1×3 stores the 3 feature means (average per column), whereas covariance stores all 3×3 pairwise tilts.',
            plainFix: 'Means = length 3 vector; Covariance = symmetric 3×3 matrix.',
            bookSectionHint: 'MML §6.4.1 Means and Covariances',
          },
        },
        followUpCheck: {
          q: 'Why does PCA use SVD on X directly when N = 1,000,000 vs forming XᵀX?',
          options: ['XᵀX squares tiny numerical errors and scales poorly compared to thin SVD', 'SVD ignores the mean', 'SVD only works on 2D data'],
          answer: 0,
          why: 'SVD on centered X directly extracts exact right singular vectors without squaring condition numbers.',
        },
      },
      {
        q: 'Eigenvalues are 8, 1.5, 0.5. Variance kept by PC1 alone?',
        options: ['8%', '50%', '80%', '100%'],
        answer: 2,
        why: '8 / (8 + 1.5 + 0.5) = 8 / 10 = 80%.',
        coreConceptId: 'project-via-svd-top-k',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-to-divide-by-total',
            whatWentWrong: '8 is the raw variance (eigenvalue) along PC1, NOT 8% — you must divide by total variance (8 + 1.5 + 0.5 = 10).',
            plainFix: 'Explained variance ratio = λ₁ / Σλ = 8 / 10 = 0.80 = 80%.',
            prereqConceptId: 'eigenvalues',
            bookSectionHint: 'MML §10.2 Maximum Variance Perspective',
          },
          1: {
            misconceptionTag: 'guessed-half',
            whatWentWrong: 'Dividing by 10 total variance (8 + 1.5 + 0.5) puts 8 clearly at 80%, far above 50%.',
            plainFix: 'Sum all eigenvalues (8 + 1.5 + 0.5 = 10) for denominator, then 8 / 10 = 80%.',
            bookSectionHint: 'MML §10.2 Maximum Variance Perspective',
          },
          3: {
            misconceptionTag: 'ignored-remaining-eigenvalues',
            whatWentWrong: 'It is 100% only if λ₂ = λ₃ = 0; here 1.5 + 0.5 = 2 units (20%) live on axes 2 & 3.',
            plainFix: 'Keeping PC1 captures 80% and drops 20% residual variance.',
            bookSectionHint: 'MML §10.3 Projection Perspective',
          },
        },
        followUpCheck: {
          q: 'Using those same eigenvalues (8, 1.5, 0.5), how much variance do PC1 + PC2 keep together?',
          options: ['85%', '95%', '80%'],
          answer: 1,
          why: '(8 + 1.5) / 10 = 9.5 / 10 = 95%.',
        },
      },
    ],
    translator: [
      { symbol: L`\Sigma=\tfrac1N X_c^\top X_c`, plain: 'Covariance matrix of the centred data.', why: 'Records which features rise and fall together — the redundancy PCA removes.' },
      { symbol: L`\Sigma\mathbf{u}_k=\lambda_k\mathbf{u}_k`, plain: 'Principal directions are eigenvectors; λ is the spread along each.', why: 'This is the Sem 1 eigenvalue problem, applied to data.' },
      { symbol: L`\mathbf{z}=U_k^\top(\mathbf{x}-\boldsymbol\mu)`, plain: 'New coordinates = dot products with the top k directions.', why: 'The compressed features you feed to a classifier or plot.' },
      { symbol: L`\lambda_1/\textstyle\sum_i\lambda_i`, plain: 'Fraction of total variance kept by PC1.', why: 'How you decide how many components to keep (the "explained variance" plot).' },
    ],
    useCase: {
      title: 'Seeing 10,000 handwritten digits on one screen',
      story: L`Each MNIST image has 784 pixels. Run PCA, keep the top 2 components, and plot every image as a point. Digits of the same kind form clusters — 0s here, 1s there — even though PCA never saw the labels. Keeping about 150 components reproduces the images almost perfectly from 5× less data. Face-recognition systems ("eigenfaces") and many preprocessing pipelines use exactly this.`,
    },
    whatIf: {
      question: 'What if you could not do PCA?',
      failure: 'High-dimensional data would stay unreadable and slow. You could not visualise embeddings, remove redundant correlated features, de-noise signals, or understand autoencoders (non-linear PCA) and factor analysis in Sem 6–7. Models trained on raw high-dimensional data overfit more easily.',
      widget: 'pca',
    },
    cheatSheet: {
      formulas: [
        { latex: L`X_c = X-\mathbf{1}\boldsymbol\mu^\top`, label: 'Centre' },
        { latex: L`\Sigma=\tfrac1N X_c^\top X_c`, label: 'Covariance' },
        { latex: L`\Sigma=U\Lambda U^\top`, label: 'Eigendecomposition' },
        { latex: L`Z=X_cU_k`, label: 'Project to k dimensions' },
      ],
      keyIdeas: ['Always centre first.', 'Scale features if units differ (cm vs kg).', 'PCs are perpendicular and uncorrelated.', 'SVD of X_c gives the same directions more stably.'],
      pitfalls: ['PCA is linear — curved structure needs t-SNE/UMAP/autoencoders.', 'High variance is not the same as useful for prediction.', 'Signs of eigenvectors are arbitrary.'],
    },
    demo: [
      { title: 'A tilted cloud of points', body: 'Height vs weight: a long oval leaning diagonally.', seconds: 30 },
      { title: 'Centre it', body: 'Subtract the mean so the cloud sits on the origin.', seconds: 25 },
      { title: 'Covariance → eigenvectors', body: 'The long axis of the oval is PC1, the short axis PC2.', seconds: 45 },
      { title: 'Project', body: 'Drop each point onto PC1. One number now describes each person with little loss.', seconds: 40 },
      { title: 'Scale it up', body: 'Same steps on 784 pixels → 2 numbers per image → a picture of the whole dataset.', seconds: 40 },
    ],
    codeMatch: {
      library: 'NumPy (what sklearn.decomposition.PCA does)',
      equation: L`\Sigma = \tfrac{1}{N}X_c^\top X_c,\qquad Z = X_c\,U_k`,
      code: `import numpy as np

X = np.random.randn(200, 3) @ np.array([[3, 0, 0], [1, 1, 0], [0, 0, 0.2]])
Xc = X - X.mean(axis=0)               # centre the data
S = Xc.T @ Xc / len(Xc)               # covariance matrix
vals, U = np.linalg.eigh(S)           # eigen-decomposition
U = U[:, ::-1]                        # largest variance first
Z = Xc @ U[:, :2]                     # project to 2-D`,
      parts: [
        { latex: L`X_c`, code: 'X - X.mean(axis=0)', why: 'Centring: without it PC1 would just point at the mean, not along the spread.' },
        { latex: L`\Sigma`, code: 'Xc.T @ Xc / len(Xc)', why: 'Covariance matrix: every pair of features dotted together, averaged.' },
        { latex: L`\Sigma=U\Lambda U^\top`, code: 'np.linalg.eigh(S)', why: 'eigh (for symmetric matrices) returns eigenvalues in ascending order, hence the flip on the next line.' },
        { latex: L`X_cU_k`, code: 'Xc @ U[:, :2]', why: 'Projection: dot every centred point with the top-2 directions.' },
      ],
      hiddenWork: 'sklearn.decomposition.PCA skips the covariance matrix and runs SVD directly on the centred data (X_c = UΣVᵀ). The right singular vectors V are the principal directions and σ²/N are the eigenvalues. This avoids squaring the numbers, which loses precision. For huge data it uses randomised SVD.',
    },
    practice: {
      problem: L`2-D data has covariance $\Sigma=\begin{pmatrix}5&2\\2&2\end{pmatrix}$. Find the first principal direction and the fraction of variance it explains.`,
      answer: L`Direction (2, 1)/√5, explaining 6/7 ≈ 85.7% of variance`,
      hint: 'Eigenvalues of Σ first; PC1 belongs to the larger one.',
      steps: [
        { title: 'Characteristic equation', body: L`$(5-\lambda)(2-\lambda)-4=\lambda^2-7\lambda+6=0$.` },
        { title: 'Eigenvalues', body: L`$\lambda=6$ and $\lambda=1$. Total variance $=7$ (= trace).` },
        { title: 'Eigenvector for 6', body: L`$\begin{pmatrix}-1&2\\2&-4\end{pmatrix}\mathbf{u}=0 \Rightarrow u_1=2u_2$, so $\mathbf{u}=(2,1)$.` },
        { title: 'Normalise', body: L`$\mathbf{u}_1=(2,1)/\sqrt5\approx(0.894,0.447)$.` },
        { title: 'Explained variance', body: L`$6/7\approx85.7\%$ — one number per point keeps most of the information.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'gradient',
    source: 'curated',
    hook: 'A model with a million weights needs to know, for every single weight, "should I go up or down, and how much?" The gradient answers all million questions at once.',
    intuition: L`A partial derivative is the slope in one direction while you freeze all the others. Put every partial derivative into one vector and you get the gradient. It points in the direction where the function rises fastest, and its length says how steep that rise is. To make a loss smaller, step the opposite way. The directional derivative is just the gradient dotted with the direction you choose to walk.`,
    quickCheck: [
      {
        q: L`$f(x,y)=x^2+3y$. What is $\partial f/\partial x$?`,
        options: ['2x + 3', '2x', '3', 'x²'],
        answer: 1,
        why: 'Treat y as a constant: the 3y term has zero slope in x.',
        coreConceptId: 'gradient-arrow-steepest-ascent',
        diagnoses: {
          0: {
            misconceptionTag: 'differentiated-constant-y-too',
            whatWentWrong: 'You accidentally differentiated `3y` as `+ 3` too — forgetting y is frozen constant when differentiating by x!',
            plainFix: 'Freeze y like it is the number 7: 3×7 = 21 has derivative 0 w.r.t. x, leaving only 2x.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
          2: {
            misconceptionTag: 'computed-df-dy-instead',
            whatWentWrong: '3 is ∂f/∂y (differentiating by y), NOT ∂f/∂x!',
            plainFix: 'Always check which variable sits in the denominator: ∂/∂x sees x² (slope 2x) and ignores constant 3y.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
          3: {
            misconceptionTag: 'forgot-to-differentiate-x2',
            whatWentWrong: 'x² is the original term before taking derivative 2x.',
            plainFix: 'Apply power rule to x² → 2x while dropping frozen 3y → 0.',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.1 Differentiation of Univariate Functions',
          },
        },
        followUpCheck: {
          q: L`What is $\partial f/\partial y$ for the exact same function $f(x,y) = x^2 + 3y$?`,
          options: ['2x', '3', '2x + 3'],
          answer: 1,
          why: 'Now x is frozen constant, so x² vanishes to 0 and 3y leaves 3.',
        },
      },
      {
        q: L`$\nabla f$ at $(1,2)$ for $f=x^2+y^2$?`,
        options: ['(1, 2)', '(2, 4)', '5', '(2, 2)'],
        answer: 1,
        why: L`$\nabla f=(2x,2y)=(2,4)$.`,
        coreConceptId: 'gradient-scales-each-weight',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-power-rule-factor-2',
            whatWentWrong: '(1, 2) just echoed the input point without applying the derivative (2x, 2y).',
            plainFix: 'Compute formulas first: ∇f = (2x, 2y). Plug (1, 2) → (2·1, 2·2) = (2, 4).',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.2.1 Basic Rules of Partial Differentiation',
          },
          2: {
            misconceptionTag: 'plugged-into-f-giving-scalar',
            whatWentWrong: '5 = 1² + 2² is the scalar value f(1, 2), NOT the gradient vector ∇f!',
            plainFix: 'f outputs height (a number); ∇f outputs the steepest direction arrow (a vector of partials).',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
          3: {
            misconceptionTag: 'forgot-to-plug-y2',
            whatWentWrong: 'In slot 2, 2y evaluated at y = 2 gives 2×2 = 4, not 2.',
            plainFix: 'Evaluate each partial at its own coordinate: (2·1, 2·2) = (2, 4).',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
        },
        followUpCheck: {
          q: L`Which direction does gradient descent step from $(1, 2)$?`,
          options: ['Along (+2, +4)', 'Along (−2, −4)', 'Along (+5, 0)'],
          answer: 1,
          why: 'Gradient (+2, +4) points uphill, so descent moves along −∇f = (−2, −4).',
        },
      },
      {
        q: 'The gradient points in the direction of…',
        options: ['Steepest decrease', 'Steepest increase', 'Zero change', 'The x-axis'],
        answer: 1,
        why: 'Uphill. Gradient descent therefore moves along −∇f.',
        coreConceptId: 'directional-derivative-projection',
        diagnoses: {
          0: {
            misconceptionTag: 'sign-confusion-uphill-downhill',
            whatWentWrong: 'Careful! Steepest decrease is −∇f (NEGATIVE gradient). The raw gradient +∇f always points uphill!',
            plainFix: 'If moving in direction u increases f cleanly by ∇f·u = ||∇f||||u||cos θ, maximum increase occurs at θ=0° (along +∇f).',
            prereqConceptId: 'dot-product',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
          2: {
            misconceptionTag: 'contour-vs-gradient',
            whatWentWrong: 'Zero change happens perpendicular to ∇f (walking sideways along a contour line), never along ∇f.',
            plainFix: '∇f stands at 90° to level contours, pointing straight uphill.',
            prereqConceptId: 'dot-product',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
          3: {
            misconceptionTag: 'axis-lock-myth',
            whatWentWrong: 'The gradient combines ALL partial slopes together, pointing freely in whichever diagonal rises steepest.',
            plainFix: 'Only when all other partials are zero does it align with the x-axis.',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
        },
        followUpCheck: {
          q: 'If you walk strictly perpendicular to ∇f along a hillside, your loss value…',
          options: ['Locally stays flat (directional derivative = 0)', 'Rises fastest', 'Drops fastest'],
          answer: 0,
          why: 'cos(90°) = 0 so ∇f · u = 0 along level contours.',
        },
      },
    ],
    translator: [
      { symbol: L`\frac{\partial L}{\partial w_i}`, plain: 'How much the loss changes if only weight wᵢ moves a tiny bit.', why: 'Tells each weight its own share of the blame.' },
      { symbol: L`\nabla L=\left(\frac{\partial L}{\partial w_1},\dots,\frac{\partial L}{\partial w_n}\right)`, plain: 'All the slopes collected into one arrow.', why: 'PyTorch stores this in .grad after loss.backward().' },
      { symbol: L`D_{\mathbf{u}}f=\nabla f\cdot\mathbf{u}`, plain: 'Slope when walking in direction u.', why: 'Shows why −∇f is the best descent direction (dot product is most negative there).' },
    ],
    useCase: {
      title: 'Telling every weight which way to move',
      story: L`A house-price model predicts price from size and age with two weights. The loss surface is a bowl over the (w₁, w₂) plane. At the current weights the gradient might be (8, 7): the loss climbs steeply if w₁ increases and slightly less if w₂ increases. So both weights should decrease, w₁ a bit more. In a large language model the gradient has billions of entries, but the meaning is identical.`,
    },
    whatIf: {
      question: 'What if partial derivatives and gradients did not exist?',
      failure: 'Training a model would mean randomly guessing weights. Gradient descent, backpropagation, Adam, and gradient-based explanations like Integrated Gradients and Grad-CAM (Sem 7) all need the gradient. Modern deep learning would not be possible.',
      widget: 'gradient-descent',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\nabla f=\left(\partial_x f,\;\partial_y f\right)`, label: 'Gradient in 2-D' },
        { latex: L`D_{\mathbf{u}}f=\nabla f\cdot\mathbf{u},\;\|\mathbf{u}\|=1`, label: 'Directional derivative' },
        { latex: L`\nabla_{\mathbf{w}}(\mathbf{a}^\top\mathbf{w})=\mathbf{a}`, label: 'Linear term' },
        { latex: L`\nabla_{\mathbf{w}}\|\mathbf{w}\|^2=2\mathbf{w}`, label: 'Squared length (L2 regularisation)' },
      ],
      keyIdeas: ['Freeze the other variables to take a partial.', 'Gradient ⟂ level curves (contour lines).', 'Zero gradient = flat spot: min, max, or saddle.', 'Gradient has the same shape as the weights.'],
      pitfalls: ['The gradient is a vector, the directional derivative a number.', 'Use a unit vector for directional derivatives.', 'A zero gradient does not guarantee a minimum.'],
    },
    demo: [
      { title: 'A bowl-shaped loss', body: L`$L(w_1,w_2)=w_1^2+3w_1w_2+w_2^2$ at $w=(1,2)$.`, seconds: 30 },
      { title: 'Freeze w₂', body: L`$\partial L/\partial w_1=2w_1+3w_2=8$.`, seconds: 35 },
      { title: 'Freeze w₁', body: L`$\partial L/\partial w_2=3w_1+2w_2=7$.`, seconds: 35 },
      { title: 'Gradient arrow', body: L`$\nabla L=(8,7)$ points uphill; step along $-(8,7)$.`, seconds: 40 },
      { title: 'Let PyTorch do it', body: 'loss.backward() fills w.grad with (8, 7) — the same numbers.', seconds: 40 },
    ],
    codeMatch: {
      library: 'PyTorch autograd',
      equation: L`\nabla L=\left(\tfrac{\partial L}{\partial w_1},\tfrac{\partial L}{\partial w_2}\right)=(2w_1+3w_2,\;3w_1+2w_2)`,
      code: `import torch

w = torch.tensor([1.0, 2.0], requires_grad=True)
loss = w[0]**2 + 3 * w[0] * w[1] + w[1]**2
loss.backward()
print(w.grad)   # tensor([8., 7.])`,
      parts: [
        { latex: L`\mathbf{w}`, code: 'torch.tensor([1.0, 2.0], requires_grad=True)', why: 'requires_grad=True tells PyTorch to record every operation on w so it can differentiate later.' },
        { latex: L`L(w_1,w_2)`, code: 'w[0]**2 + 3 * w[0] * w[1] + w[1]**2', why: 'The loss written exactly like the formula.' },
        { latex: L`\tfrac{\partial L}{\partial w_i}`, code: 'loss.backward()', why: 'Walks the recorded operations backwards with the chain rule, computing every partial derivative.' },
        { latex: L`\nabla L`, code: 'w.grad', why: 'The finished gradient vector, same shape as w.' },
      ],
      hiddenWork: 'PyTorch builds a computation graph as the loss is computed: each node remembers its local derivative rule (for x² it stores 2x). backward() visits the nodes in reverse order and multiplies local derivatives — reverse-mode automatic differentiation. Cost is about the same as one forward pass, no matter how many weights.',
    },
    practice: {
      problem: L`For $f(x,y)=3x^2+2xy+y^3$, find $\nabla f$ at $(1,1)$ and the directional derivative along $\mathbf{u}=(3/5,\,4/5)$.`,
      answer: L`∇f = (8, 5); directional derivative = 8.8`,
      hint: 'Two partial derivatives, then a dot product with u.',
      steps: [
        { title: 'Partial in x', body: L`$\partial f/\partial x=6x+2y$ → at (1,1): $8$.` },
        { title: 'Partial in y', body: L`$\partial f/\partial y=2x+3y^2$ → at (1,1): $5$.` },
        { title: 'Gradient', body: L`$\nabla f(1,1)=(8,5)$.` },
        { title: 'Check u is unit', body: L`$\sqrt{0.36+0.64}=1$ ✓.` },
        { title: 'Directional derivative', body: L`$(8,5)\cdot(0.6,0.8)=4.8+4=8.8$.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'gradient-descent',
    source: 'curated',
    hook: 'Every model you will train in Sem 4–8 — from logistic regression to GPT — learns with the same three-line loop: compute the gradient, take a small step against it, repeat.',
    intuition: L`Imagine standing on a foggy hillside wanting to reach the valley. You cannot see the bottom, but you can feel which way the ground slopes under your feet. Take a small step downhill, feel again, repeat. That is gradient descent. The "hill" is the loss as a function of the weights, the slope is the gradient, and the size of your step is the learning rate. Too small and you crawl; too big and you jump over the valley and climb the other side.`,
    quickCheck: [
      {
        q: 'The update rule is…',
        options: [L`$w \leftarrow w + \eta\nabla L$`, L`$w \leftarrow w - \eta\nabla L$`, L`$w \leftarrow \eta\nabla L$`, L`$w \leftarrow w - \nabla L / \eta$`],
        answer: 1,
        why: 'Subtract: move against the uphill direction, scaled by the learning rate η.',
        coreConceptId: 'step-size-learning-rate',
        diagnoses: {
          0: {
            misconceptionTag: 'gradient-ascent-sign-flip',
            whatWentWrong: '+η∇L is gradient ASCENT — you would climb UP the loss mountain and maximize error!',
            plainFix: 'Because +∇L points uphill, MINIMIZING loss always subtracts: w ← w − η∇L.',
            prereqConceptId: 'gradient',
            bookSectionHint: 'MML §7.1 Optimization Using Gradient Descent',
          },
          2: {
            misconceptionTag: 'overwrote-weight-instead-of-nudge',
            whatWentWrong: 'Setting w ← η∇L erases your previous weight position completely instead of nudging from where you stand.',
            plainFix: 'Updates are incremental steps: take current w, subtract η∇L.',
            prereqConceptId: 'vectors',
            bookSectionHint: 'MML §7.1 Optimization Using Gradient Descent',
          },
          3: {
            misconceptionTag: 'divided-by-lr',
            whatWentWrong: 'Dividing by small η = 0.01 explodes steps by 100× instead of shrinking them!',
            plainFix: 'Multiply the gradient by learning rate η (like 0.01), never divide.',
            bookSectionHint: 'MML §7.1.1 Step-size',
          },
        },
        followUpCheck: {
          q: 'When gradient slope ∇L is negative (−4) at w = 1, minus η∇L moves w…',
          options: ['Right (upward toward 0)', 'Left (more negative)', 'Nowhere'],
          answer: 0,
          why: '1 − η(−4) = 1 + 4η moves right downhill toward the minimum.',
        },
      },
      {
        q: 'If the learning rate is far too large…',
        options: ['Training is just slower', 'The loss may bounce or explode', 'The gradient becomes zero', 'Nothing changes'],
        answer: 1,
        why: 'Each step overshoots the minimum and can land higher than before — the loss diverges.',
        coreConceptId: 'step-size-learning-rate',
        diagnoses: {
          0: {
            misconceptionTag: 'too-large-vs-too-small-swap',
            whatWentWrong: 'Tiny η makes training slow; LARGE η overshoots clear up the opposite wall so loss spikes to NaN!',
            plainFix: 'Small η = slow steady crawl; Huge η = overshooting divergence.',
            bookSectionHint: 'MML §7.1.1 Step-size',
          },
          2: {
            misconceptionTag: 'step-doesnt-zero-gradient',
            whatWentWrong: 'A big step overshoots onto steeper valley walls, making gradient magnitudes BIGGER, not zero.',
            plainFix: 'Remember Taylor approximation only holds for small steps δ — huge steps amplify curvature error ½δᵀHδ.',
            prereqConceptId: 'taylor-series',
            bookSectionHint: 'MML §5.8 Linearization and Multivariate Taylor Series',
          },
          3: {
            misconceptionTag: 'ignored-step-scale',
            whatWentWrong: 'Learning rate is the single highest-leverage hyperparameter scaling every weight change.',
            plainFix: 'Think of jumping across a canyon: stride longer than canyon width climbs higher on the far cliff.',
            bookSectionHint: 'MML §7.1.1 Step-size',
          },
        },
        followUpCheck: {
          q: 'Which optimizer upgrade dampens sideways oscillation across narrow ravines?',
          options: ['Momentum (averaging past gradients)', 'Zeroing weights randomly', 'Increasing η to 10'],
          answer: 0,
          why: 'Momentum cancels opposing wall bounces while adding consistent downhill pulls.',
        },
      },
      {
        q: L`$L(w)=w^2$, $w=3$, $\eta=0.1$. Next $w$?`,
        options: ['2.4', '2.7', '3.6', '0'],
        answer: 0,
        why: L`$L'(w)=2w=6$, so $w=3-0.1\times6=2.4$.`,
        coreConceptId: 'step-size-learning-rate',
        diagnoses: {
          1: {
            misconceptionTag: 'forgot-factor-2-in-derivative',
            whatWentWrong: '2.7 = 3 − 0.1 × 3 used w itself instead of differentiating L(w)=w² to get L’(w) = 2w = 6!',
            plainFix: 'Always compute derivative FIRST: L’(3) = 2(3) = 6, then step: 3 − 0.1 × 6 = 2.4.',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.1 Differentiation of Univariate Functions',
          },
          2: {
            misconceptionTag: 'added-gradient-instead-of-subtracting',
            whatWentWrong: '3.6 = 3 + 0.1 × 6 stepped UPHILL! Loss rose from 9 to 12.96.',
            plainFix: 'Subtract ηL’(w): 3 − 0.6 = 2.4 moves cleanly toward bottom w = 0.',
            prereqConceptId: 'gradient',
            bookSectionHint: 'MML §7.1 Optimization Using Gradient Descent',
          },
          3: {
            misconceptionTag: 'assumed-one-step-to-min',
            whatWentWrong: 'Only Newton’s method (using second derivative L” = 2 → η = 1/2 = 0.5) lands at 0 in 1 jump; η = 0.1 takes 20% of the step.',
            plainFix: 'w = 3 − 0.1 × 6 = 2.4 approaches 0 smoothly over steps.',
            bookSectionHint: 'MML §7.1.1 Step-size',
          },
        },
        followUpCheck: {
          q: L`What happens after ONE MORE step from $w=2.4$ with $\eta=0.1$ on $L(w)=w^2$?`,
          options: ['1.92', '2.16', '2.88'],
          answer: 0,
          why: 'L’(2.4) = 4.8, so 2.4 − 0.1 × 4.8 = 1.92 (multiply by 0.8 each iteration!).',
        },
      },
    ],
    translator: [
      { symbol: L`\theta_{t+1}=\theta_t-\eta\,\nabla_\theta L(\theta_t)`, plain: 'New weights = old weights minus a small step in the uphill direction.', why: 'This one line is optimizer.step() in PyTorch.' },
      { symbol: L`\eta`, plain: 'Learning rate: how big each step is.', why: 'The single most important hyperparameter you will tune.' },
      { symbol: L`L(\theta)=\tfrac1N\sum_i(\hat y_i-y_i)^2`, plain: 'Average squared error over the data.', why: 'The hill being descended; comes from least squares (Sem 1).' },
    ],
    useCase: {
      title: 'Learning the rule y = 2x + 1 from four points',
      story: L`Start with w = 0, b = 0. The predictions are all 0, the errors are large, and the gradient says "increase both". After a few hundred small steps, w approaches 2 and b approaches 1 — the model has discovered the rule. Swap the straight line for a neural network and the four points for a million images, and the loop does not change. Stochastic gradient descent just uses a random mini-batch for each step to save time.`,
    },
    whatIf: {
      question: 'What if you did not understand gradient descent?',
      failure: 'Training would be a black box: you could not diagnose a loss that explodes (learning rate too high), plateaus (too low or vanishing gradients), or oscillates. Optimizers like Momentum and Adam, learning-rate schedules, and the whole of Sem 5 Optimization (AI255TBC Unit V) build on this loop.',
      widget: 'gradient-descent',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\theta\leftarrow\theta-\eta\nabla_\theta L`, label: 'Gradient descent step' },
        { latex: L`\nabla_\theta L\approx\tfrac1B\textstyle\sum_{i\in\text{batch}}\nabla_\theta \ell_i`, label: 'Mini-batch (SGD) estimate' },
        { latex: L`\mathbf{v}\leftarrow\beta\mathbf{v}+\nabla L,\;\theta\leftarrow\theta-\eta\mathbf{v}`, label: 'Momentum' },
        { latex: L`L(\theta+\Delta)\approx L(\theta)+\nabla L^\top\Delta`, label: 'Why it works (1st-order Taylor)' },
      ],
      keyIdeas: ['Small steps against the gradient reduce the loss (Taylor series).', 'Learning rate too big → diverge; too small → slow.', 'Convex bowl → one minimum; neural nets have many.', 'Scale features so the bowl is round, not a narrow valley.'],
      pitfalls: ['Forgetting the minus sign.', 'Not zeroing gradients between steps in PyTorch (optimizer.zero_grad()).', 'Judging convergence from one noisy mini-batch.'],
    },
    demo: [
      { title: 'Start anywhere', body: 'w = 0, b = 0. Loss is large.', seconds: 25 },
      { title: 'Feel the slope', body: L`Compute $\partial L/\partial w$ and $\partial L/\partial b$ from the errors.`, seconds: 40 },
      { title: 'Step downhill', body: L`$w \leftarrow w-\eta\,\partial L/\partial w$ — both weights grow.`, seconds: 35 },
      { title: 'Repeat', body: 'The loss falls fast at first, then slowly as the ground flattens.', seconds: 40 },
      { title: 'Try a big learning rate', body: 'Steps overshoot, the loss climbs, numbers blow up. Use the slider above to see it.', seconds: 40 },
    ],
    codeMatch: {
      library: 'NumPy (what optimizer.step() does)',
      equation: L`\theta \leftarrow \theta - \eta\,\nabla_\theta \tfrac{1}{N}\textstyle\sum_i (\hat y_i - y_i)^2`,
      code: `import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0])
y = np.array([3.0, 5.0, 7.0, 9.0])     # true rule: y = 2x + 1
w, b, lr = 0.0, 0.0, 0.05

for step in range(2000):
    pred = w * x + b
    err = pred - y
    grad_w = 2 * np.mean(err * x)
    grad_b = 2 * np.mean(err)
    w -= lr * grad_w
    b -= lr * grad_b

print(round(w, 2), round(b, 2))         # 2.0 1.0`,
      parts: [
        { latex: L`\hat y_i`, code: 'w * x + b', why: 'The model’s prediction for every point at once.' },
        { latex: L`\tfrac{\partial L}{\partial w}`, code: '2 * np.mean(err * x)', why: 'Derivative of the mean squared error with respect to w (chain rule: 2·error·x).' },
        { latex: L`\tfrac{\partial L}{\partial b}`, code: '2 * np.mean(err)', why: 'Same for b; the input to b is 1, so no x factor.' },
        { latex: L`\theta-\eta\nabla L`, code: 'w -= lr * grad_w', why: 'The descent step itself: move against the gradient by learning-rate-sized amounts.' },
      ],
      hiddenWork: 'In PyTorch, loss.backward() computes grad_w and grad_b for you, and torch.optim.SGD(params, lr).step() runs the "w -= lr * grad" line for every parameter tensor. Adam adds a running average of gradients (momentum) and of squared gradients (per-weight step size) on top of this exact loop.',
    },
    practice: {
      problem: L`Minimise $f(w)=(w-4)^2$ starting at $w_0=0$ with $\eta=0.25$. Give $w$ after three steps.`,
      answer: 'w₁ = 2, w₂ = 3, w₃ = 3.5 (approaching the minimum at 4)',
      hint: L`$f'(w)=2(w-4)$.`,
      steps: [
        { title: 'Derivative', body: L`$f'(w)=2(w-4)$.` },
        { title: 'Step 1', body: L`$f'(0)=-8$, so $w_1=0-0.25(-8)=2$.` },
        { title: 'Step 2', body: L`$f'(2)=-4$, so $w_2=2+1=3$.` },
        { title: 'Step 3', body: L`$f'(3)=-2$, so $w_3=3+0.5=3.5$.` },
        { title: 'Pattern', body: 'Each step halves the distance to 4. With η = 1 you would jump straight past and oscillate forever between 0 and 8.' },
      ],
    },
  },
];
