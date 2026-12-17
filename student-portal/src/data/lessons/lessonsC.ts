import type { Lesson } from '@/lib/types';

const L = String.raw;

export const LESSONS_C: Lesson[] = [
  /* ------------------------------------------------------------------ */
  {
    conceptId: 'backprop',
    source: 'curated',
    hook: 'Training a deep network means blaming millions of weights for one error at the end. Backpropagation does that in a single backward sweep using the chain rule from Sem 1.',
    intuition: L`Run an input forward layer by layer until you get a prediction and compute the loss. Now walk backwards from the loss toward the input. At every layer, take the error signal arriving from the right, multiply it by the local activation slope, and use it in two ways: multiply by the layer’s incoming activations to update this layer’s weights, and multiply by the weight matrix transpose to pass the blame one layer further left. Nothing is recomputed from scratch — every layer reuses the signals computed ahead of it.`,
    quickCheck: [
      { q: 'Why does backpropagation store intermediate layer values during the forward pass?', options: ['To draw prettier charts', 'Because local derivatives like σ′(z) and x depend on forward values', 'To sort the weights', 'Only for CNNs'], answer: 1, why: 'To compute ∂L/∂W = δ · xᵀ you need the forward input x and the pre-activation z.' },
      { q: L`In $\delta^{(l)}=(W^{(l+1)})^\top\delta^{(l+1)}\odot f'(z^{(l)})$, what does $\odot$ mean?`, options: ['Matrix multiplication', 'Element-wise multiplication', 'Division', 'Dot product into one number'], answer: 1, why: 'Each neuron scales its incoming error by its own activation derivative.' },
      { q: 'What happens if every activation slope f′(z) along a 20-layer chain is around 0.2?', options: ['Gradients explode', 'Gradients shrink toward zero (vanishing gradient)', 'Weights double every step', 'Loss hits zero immediately'], answer: 1, why: L`$0.2^{20}\approx10^{-14}$ — early layers barely move.` },
    ],
    translator: [
      { symbol: L`\delta^{(L)}=\nabla_{\mathbf{a}}L\odot f'(\mathbf{z}^{(L)})`, plain: 'Error at the final layer.', why: 'Starts the backward sweep; with softmax + cross-entropy this simplifies to (p − y).' },
      { symbol: L`\delta^{(l)}=(W^{(l+1)})^\top\delta^{(l+1)}\odot f'(\mathbf{z}^{(l)})`, plain: 'Send error backwards through Wᵀ, then scale by each neuron’s slope.', why: 'Core propagation rule inside MLP, CNN and RNN backward passes.' },
      { symbol: L`\nabla_{W^{(l)}}L=\delta^{(l)}\left(\mathbf{a}^{(l-1)}\right)^\top`, plain: 'Weight gradient = outgoing error × incoming activation.', why: 'Tells optimizer.step() exactly how much to nudge every weight in layer l.' },
    ],
    useCase: {
      title: 'Why an MLP learns XOR when a single perceptron fails',
      story: L`A single perceptron can only draw one straight cut, so it fails XOR (AI253IA Unit II). Stack two layers with a non-linear bend in between and backprop automatically tunes the hidden neurons to fold the input space so the second layer can separate the classes with a line. Residual connections (x + F(x)) add a gradient highway whose local derivative includes "+ 1", stopping gradients from vanishing even in 100+ layer networks.`,
    },
    whatIf: {
      question: 'What if backpropagation did not exist (and you tried perturbing weights one by one)?',
      failure: 'For a 1-billion-weight network you would need a billion separate forward passes just to take one gradient step. Reverse-mode backprop gets all billion partial derivatives in roughly the cost of two forward passes. Without it, modern deep learning is computationally impossible.',
      widget: 'vanishing-gradient',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\mathbf{z}^{(l)}=W^{(l)}\mathbf{a}^{(l-1)}+\mathbf{b}^{(l)},\quad \mathbf{a}^{(l)}=f(\mathbf{z}^{(l)})`, label: 'Forward step' },
        { latex: L`\delta^{(l)}=(W^{(l+1)})^\top\delta^{(l+1)}\odot f'(\mathbf{z}^{(l)})`, label: 'Backward error' },
        { latex: L`\frac{\partial L}{\partial W^{(l)}}=\delta^{(l)}(\mathbf{a}^{(l-1)})^\top,\quad \frac{\partial L}{\partial \mathbf{b}^{(l)}}=\delta^{(l)}`, label: 'Parameter gradients' },
      ],
      keyIdeas: ['Forward saves activations; backward reuses them.', 'Always a chain rule + Jacobian transpose product.', 'Vanishing gradient happens when slopes < 1 multiply over depth.', 'ReLU and skip connections keep gradient magnitude healthy.'],
      pitfalls: ['Forgetting optimizer.zero_grad() accumulates gradients across batches.', 'Dead ReLU neurons (z < 0 everywhere) pass zero gradient back.', 'Applying in-place tensor edits in PyTorch breaks saved forward values.'],
    },
    demo: [
      { title: 'Forward pass caches values', body: L`Inputs $\mathbf{x}$ pass through $W_1, \text{ReLU}, W_2$ to produce prediction $\hat y$ and loss $L$.`, seconds: 35 },
      { title: 'Start at the loss', body: L`Compute $\delta^{(2)}=\partial L/\partial z^{(2)}=\hat y - y$.`, seconds: 30 },
      { title: 'Blame layer 2 weights', body: L`$\nabla_{W_2}L = \delta^{(2)} (\mathbf{a}^{(1)})^\top$.`, seconds: 35 },
      { title: 'Pass blame through W₂ᵀ', body: L`$\delta^{(1)} = W_2^\top \delta^{(2)} \odot \text{ReLU}'(\mathbf{z}^{(1)})$.`, seconds: 45 },
      { title: 'Update all layers together', body: 'One optimizer step moves both layers down the loss surface.', seconds: 35 },
    ],
    codeMatch: {
      library: 'PyTorch vs manual chain rule',
      equation: L`\delta^{(1)} = (W_2^\top \delta^{(2)})\odot \mathbf{1}_{z_1>0},\qquad \nabla_{W_1}L = \delta^{(1)}\mathbf{x}^\top`,
      code: `import torch

x = torch.tensor([[1.0], [2.0]])
W1 = torch.tensor([[0.5, -0.5]], requires_grad=True)
W2 = torch.tensor([[2.0]], requires_grad=True)

z1 = W1 @ x                  # shape (1, 1)
a1 = torch.relu(z1)          # activation
pred = W2 @ a1               # output
loss = 0.5 * (pred - 3.0) ** 2
loss.backward()              # fills W2.grad and W1.grad

# Manual check:
# err = (pred - 3.0), dW2 = err * a1, delta1 = W2.T * err * (z1 > 0)
print(W1.grad, W2.grad)`,
      parts: [
        { latex: L`\mathbf{z}_1=W_1\mathbf{x}`, code: 'W1 @ x', why: 'Forward linear step; PyTorch saves x and W1 for the backward pass.' },
        { latex: L`\mathbf{a}_1=\text{ReLU}(\mathbf{z}_1)`, code: 'torch.relu(z1)', why: 'Non-linearity; its backward rule passes gradient untouched if z1 > 0 else 0.' },
        { latex: L`L=\tfrac12(\hat y-3)^2`, code: '0.5 * (pred - 3.0) ** 2', why: 'Squared error chosen so its derivative is simply (pred − 3).' },
        { latex: L`\delta^{(1)}, \nabla_{W_1}L`, code: 'loss.backward()', why: 'Executes the reverse graph: multiplies transposed weights and activation masks back to W1.' },
      ],
      hiddenWork: 'PyTorch creates a dynamic Directed Acyclic Graph (DAG) during the forward pass. Calling loss.backward() walks the DAG in reverse topological order, multiplying each node’s incoming upstream gradient by its Jacobian-vector product (JVP) without ever materialising huge full Jacobian matrices.',
    },
    practice: {
      problem: L`For $x=2$, weight $w_1=1$, ReLU activation $a_1=\max(0, w_1 x)$, output $\hat y=w_2 a_1$ with $w_2=3$, and loss $L=\tfrac12(\hat y-2)^2$, compute $\partial L/\partial w_1$ and $\partial L/\partial w_2$ by hand.`,
      answer: '∂L/∂w₂ = 8, ∂L/∂w₁ = 24',
      hint: 'Compute forward values first: z₁, a₁, ŷ, then differentiate backwards from L.',
      steps: [
        { title: 'Forward pass', body: L`$z_1=1\cdot2=2>0\Rightarrow a_1=2$, $\hat y=3\cdot2=6$, $L=\tfrac12(6-2)^2=8$.` },
        { title: 'Output error', body: L`$\partial L/\partial \hat y = \hat y - 2 = 6 - 2 = 4$.` },
        { title: 'Gradient for w₂', body: L`$\partial L/\partial w_2 = (\partial L/\partial \hat y)\,a_1 = 4\cdot2 = 8$.` },
        { title: 'Pass through w₂ and ReLU', body: L`$\partial L/\partial z_1 = (\partial L/\partial \hat y)\,w_2\cdot 1 = 4\cdot3\cdot1 = 12$.` },
        { title: 'Gradient for w₁', body: L`$\partial L/\partial w_1 = (\partial L/\partial z_1)\,x = 12\cdot2 = 24$. Notice $w_1$ gets 3× larger signal because $w_2=3$.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'attention',
    source: 'curated',
    hook: 'Every LLM — GPT, Claude, Gemini, BERT — runs on one mechanism: letting each word dynamically blend information from every other word using dot products and softmax.',
    intuition: L`Old RNNs read a sentence word by word through a narrow memory bottleneck. Self-attention lets every word look at the entire sentence at once. Each word creates three vectors using learned matrices: a Query ("what am I looking for?"), a Key ("what do I advertise?"), and a Value ("what info do I pass along if picked?"). Taking dot products between Queries and Keys measures relevance, dividing by √d stops gradients from saturating, softmax turns scores into weights summing to 1, and multiplying by Values blends the right words together.`,
    quickCheck: [
      { q: 'Why does scaled dot-product attention divide QKᵀ by √dₖ before softmax?', options: ['To speed up Python loops', 'Because large dot products push softmax into tiny-gradient saturation', 'To convert vectors to integers', 'To drop half the tokens'], answer: 1, why: 'Variance of dot product grows with dimension dₖ; dividing by √dₖ keeps variance near 1 so softmax stays responsive.' },
      { q: 'What are the weights that multiply the Value vectors V?', options: ['Random noise', 'Softmax probabilities over Query·Key scores', 'Eigenvalues of V', 'Word frequencies'], answer: 1, why: 'Each row sums to 1, forming a weighted average of the Value vectors.' },
      { q: 'Time and memory cost of full self-attention for sequence length n?', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], answer: 2, why: 'Every token attends to all n tokens, building an n×n matrix.' },
    ],
    translator: [
      { symbol: L`Q=XW_Q,\;K=XW_K,\;V=XW_V`, plain: 'Project each token embedding into Question, Label, and Payload vectors.', why: 'Three linear layers (matrix multiplications from Sem 1) let each word play three roles.' },
      { symbol: L`QK^\top/\sqrt{d_k}`, plain: 'All pairwise dot-product similarity scores, scaled so variance stays near 1.', why: 'Finds which earlier tokens are relevant to the current word ("bank" attending to "river" vs "money").' },
      { symbol: L`\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`, plain: 'Turn relevance scores into percentages and blend the Value vectors.', why: 'Produces the new context-aware representation of every word in parallel.' },
    ],
    useCase: {
      title: 'Knowing what "it" refers to in a sentence',
      story: L`In "The trophy did not fit in the suitcase because it was too big", what does "it" mean? The Query vector for "it" dots strongly with the Key vector for "trophy" (because "big" matches a large object not fitting), giving "trophy" a high softmax weight (say 0.72) and "suitcase" a small one. Multiplying by V mixes trophy’s meaning directly into "it". Change "big" to "small" and attention weights flip to "suitcase".`,
    },
    whatIf: {
      question: 'What if dot products, matrix multiplication, and softmax were missing?',
      failure: 'There would be no self-attention, no Transformers, no BERT or GPT-style LLMs, and no modern multimodal models. Without √dₖ scaling (Sem 3 variance rule!), deep transformer layers would stall during training because softmax saturates and gradients vanish.',
      widget: 'softmax',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\text{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`, label: 'Scaled dot-product attention' },
        { latex: L`\operatorname{Var}(\mathbf{q}\cdot\mathbf{k})=d_k`, label: 'Why we divide by √dₖ (unit-var q, k)' },
        { latex: L`\text{MultiHead}=\text{Concat}(\text{head}_1,\dots,\text{head}_h)W_O`, label: 'Multiple attention patterns' },
      ],
      keyIdeas: ['Query · Key = similarity score (Sem 3 dot product).', 'Softmax = probability weights (Sem 5).', 'Weighted sum of V = vector space linear combination (Sem 3).', 'Causal masking sets future scores to −∞ before softmax.'],
      pitfalls: ['Attention alone has no sense of word order — requires positional embeddings.', 'O(n²) matrix blows up GPU memory on huge contexts.', 'Forgetting √dₖ causes flat gradients early in training.'],
    },
    demo: [
      { title: 'Word embeddings enter', body: 'Three tokens form matrix X of shape (3 × d).', seconds: 30 },
      { title: 'Make Q, K, V', body: 'Three matrix multiplies produce Query, Key, and Value matrices.', seconds: 30 },
      { title: 'Score every pair', body: L`$QK^\top/\sqrt{d_k}$ produces a 3×3 score table.`, seconds: 35 },
      { title: 'Normalise rows', body: 'Softmax across each row turns scores into weights adding to 1.', seconds: 40 },
      { title: 'Blend Values', body: 'Multiplying weights by V gives each token a context-aware vector.', seconds: 45 },
    ],
    codeMatch: {
      library: 'PyTorch (what F.scaled_dot_product_attention runs)',
      equation: L`\text{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`,
      code: `import math, torch
import torch.nn.functional as F

Q = torch.randn(4, 8)   # 4 tokens, dim 8
K = torch.randn(4, 8)
V = torch.randn(4, 8)

scores = (Q @ K.T) / math.sqrt(Q.size(-1))
weights = F.softmax(scores, dim=-1)
out = weights @ V
print(out.shape)        # torch.Size([4, 8])`,
      parts: [
        { latex: L`QK^\top`, code: 'Q @ K.T', why: 'All pairwise dot products between Queries and Keys in one matrix multiply.' },
        { latex: L`\sqrt{d_k}`, code: 'math.sqrt(Q.size(-1))', why: 'Scales scores down by √dimension so softmax gradients stay strong.' },
        { latex: L`\operatorname{softmax}(\cdot)`, code: 'F.softmax(scores, dim=-1)', why: 'Normalises each token’s attention weights across keys so each row sums to 1.' },
        { latex: L`\cdot\,V`, code: 'weights @ V', why: 'Builds each output vector as a weighted mix of Value vectors.' },
      ],
      hiddenWork: 'F.scaled_dot_product_attention fuses this into FlashAttention on GPUs: it tiles Q, K, V inside fast on-chip SRAM and computes softmax incrementally without writing the huge n×n attention matrix to main GPU memory.',
    },
    practice: {
      problem: L`For two tokens with $d_k=4$, suppose $Q=\begin{pmatrix}2&0&0&0\\0&2&0&0\end{pmatrix}$, $K=Q$, and $V=\begin{pmatrix}10&0\\0&20\end{pmatrix}$. Compute the attention output for token 1.`,
      answer: L`Output ≈ (8.81, 2.38) using softmax weights (0.881, 0.119)`,
      hint: 'First compute row 1 of QKᵀ / √4, then take softmax.',
      steps: [
        { title: 'Divide factor', body: L`$\sqrt{d_k}=\sqrt4=2$.` },
        { title: 'Scores for token 1', body: L`$q_1\cdot k_1=4$, $q_1\cdot k_2=0$. Divided by 2: $(2, 0)$.` },
        { title: 'Softmax', body: L`$e^2\approx7.389,\;e^0=1\Rightarrow w=(7.389/8.389,\;1/8.389)\approx(0.881,\;0.119)$.` },
        { title: 'Weighted sum of V', body: L`$0.881\cdot(10,0)+0.119\cdot(0,20)=(8.81,\;2.38)$.` },
        { title: 'Interpret', body: 'Token 1 mostly keeps its own Value (88%) and borrows 12% of Token 2’s Value.' },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'svd',
    source: 'curated',
    hook: 'Every matrix — even rectangular ones with no inverse or eigenvectors — splits cleanly into "rotate, stretch, rotate". That powers PCA, pseudoinverses, and LoRA fine-tuning of LLMs.',
    intuition: L`Eigendecomposition only works on square matrices and can fail when a matrix isn’t symmetric. Singular Value Decomposition (SVD) works on any rectangular matrix. It says every linear map A does three simple geometric things: rotate input axes (Vᵀ), stretch or zero out along perpendicular axes (Σ), and rotate into output space (U). Dropping the smallest stretch values (singular values) gives the mathematically closest low-rank approximation — compressing images, matrices, or massive weight updates.`,
    quickCheck: [
      { q: 'Which matrices have an SVD?', options: ['Only square invertible ones', 'Only symmetric ones', 'Every real matrix (any shape m×n)', 'Only 2×2 matrices'], answer: 2, why: 'Unlike eigendecomposition, SVD exists for every matrix.' },
      { q: 'In SVD of an m×n matrix A = UΣVᵀ, what is true about the columns of U and V?', options: ['They are all zeros', 'They are mutually perpendicular unit vectors', 'They match the rows of A', 'They must be positive'], answer: 1, why: 'U and V are orthogonal (orthonormal) matrices — pure rotations/reflections.' },
      { q: 'How does LoRA (fine-tuning LLMs cheaply) use the low-rank SVD idea?', options: ['Deletes the weights', 'Approximates weight changes ΔW ≈ B·A with tiny rank r', 'Doubles matrix size', 'Uses random primes'], answer: 1, why: 'Task adaptations have a few large singular values, so rank-r factorisation matches full fine-tuning at 1% of the memory.' },
    ],
    translator: [
      { symbol: L`A=U\Sigma V^\top`, plain: 'Any matrix = rotate (Vᵀ), stretch along axes (Σ), rotate again (U).', why: 'Universal matrix anatomy in MA231TE and AI255TBC.' },
      { symbol: L`\sigma_1 \ge \sigma_2 \ge \dots \ge 0`, plain: 'Singular values: how strongly A stretches along each direction, sorted largest first.', why: 'Tells you the effective rank of data and weights.' },
      { symbol: L`A_k=\sum_{i=1}^k \sigma_i \mathbf{u}_i\mathbf{v}_i^\top`, plain: 'Keep only the top k rank-1 layers.', why: 'Best possible rank-k compression (Eckart–Young theorem), used in recommender systems and weight compression.' },
    ],
    useCase: {
      title: 'Why SVD beats covariance matrices in PCA & powers LoRA',
      story: L`In sklearn PCA, computing XᵀX squares tiny errors and fails on wide datasets (more features than samples). Running SVD directly on centred data Xc = UΣVᵀ immediately hands you the exact principal directions (columns of V) and singular values (σᵢ = √(Nλᵢ)) without squaring. Meanwhile, the Moore–Penrose pseudoinverse A⁺ = VΣ⁺Uᵀ solves under- or over-determined regression problems in one formula.`,
    },
    whatIf: {
      question: 'What if SVD were missing from linear algebra?',
      failure: 'You could only diagonalise clean square matrices. Numerical PCA would lose precision, solving ill-posed least squares via pseudoinverse would break, recommender-system matrix factorisation would lose its theoretical baseline, and low-rank neural weight compression (LoRA, latent semantic analysis) would lack its geometric foundation.',
      widget: 'pca',
    },
    cheatSheet: {
      formulas: [
        { latex: L`A_{m\times n}=U_{m\times m}\Sigma_{m\times n}V_{n\times n}^\top`, label: 'Full SVD' },
        { latex: L`A^\top A=V(\Sigma^\top\Sigma)V^\top`, label: 'Connection to eigenvalues of AᵀA' },
        { latex: L`A^+=V\Sigma^+U^\top`, label: 'Moore–Penrose pseudoinverse' },
      ],
      keyIdeas: ['Works on every matrix.', 'Singular values σᵢ = √(eigenvalues of AᵀA).', 'Rank of A = number of non-zero singular values.', 'Zero out small σᵢ to invert safely or compress.'],
      pitfalls: ['U and V are orthogonal (UᵀU = I), not necessarily symmetric.', 'In NumPy np.linalg.svd returns Vt already transposed!', 'Do not confuse singular values (always ≥ 0) with eigenvalues (can be negative or complex).'],
    },
    demo: [
      { title: 'Start with a rectangle', body: 'Any 2×3 or 100×784 matrix A cannot have eigenvalues directly.', seconds: 25 },
      { title: 'Square it conceptually', body: 'Look at AᵀA — symmetric and positive semidefinite, so orthogonal eigenvectors exist (V).', seconds: 40 },
      { title: 'Extract stretches σᵢ', body: 'Take square roots of eigenvalues: the singular values σ₁ ≥ σ₂ ≥ …', seconds: 35 },
      { title: 'Find output axes U', body: 'uᵢ = (1/σᵢ)Avᵢ gives perpendicular directions in output space.', seconds: 40 },
      { title: 'Truncate for compression', body: 'Keeping the largest few σᵢ drops noise and shrinks storage dramatically.', seconds: 40 },
    ],
    codeMatch: {
      library: 'NumPy',
      equation: L`A \approx \sum_{i=1}^k \sigma_i\,\mathbf{u}_i\mathbf{v}_i^\top`,
      code: `import numpy as np

A = np.array([[3.0, 2.0, 2.0],
              [2.0, 3.0, -2.0]])

U, S, Vt = np.linalg.svd(A, full_matrices=False)
# Reconstruct with rank-1 vs full rank:
A_rank1 = S[0] * np.outer(U[:, 0], Vt[0, :])
A_full = (U * S) @ Vt
print("Singular values:", S.round(2))   # [5. 3.]`,
      parts: [
        { latex: L`U,\Sigma,V^\top`, code: 'np.linalg.svd(A, full_matrices=False)', why: 'Factors A into left rotations U, singular values S (1-D array), and transposed right rotations Vt.' },
        { latex: L`\sigma_1 \mathbf{u}_1\mathbf{v}_1^\top`, code: 'S[0] * np.outer(U[:, 0], Vt[0, :])', why: 'The single biggest rank-1 layer — best rank-1 approximation possible.' },
        { latex: L`U\Sigma V^\top`, code: '(U * S) @ Vt', why: 'Scaling columns of U by S avoids building a full diagonal matrix.' },
      ],
      hiddenWork: 'np.linalg.svd calls LAPACK dgesdd, which reduces A to bidiagonal form via Householder reflections and runs divide-and-conquer iteration. TruncatedSVD in scikit-learn uses a fast randomised algorithm so it never materialises the full U or V for huge matrices.',
    },
    practice: {
      problem: L`For $A=\begin{pmatrix}3&0\\0&-2\end{pmatrix}$, what are the singular values and eigenvalues? Explain why they differ in sign.`,
      answer: 'Singular values: 3 and 2; eigenvalues: 3 and −2',
      hint: 'Check AᵀA for singular values (stretches are always non-negative; flips live inside U or V).',
      steps: [
        { title: 'Eigenvalues directly', body: 'A is diagonal, so eigenvalues are 3 and −2.' },
        { title: 'Form AᵀA', body: L`$A^\top A=\begin{pmatrix}9&0\\0&4\end{pmatrix}$.` },
        { title: 'Singular values', body: L`Square roots of 9 and 4 give $\sigma_1=3,\;\sigma_2=2$.` },
        { title: 'Where did the minus go?', body: L`$A = I \begin{pmatrix}3&0\\0&2\end{pmatrix} \begin{pmatrix}1&0\\0&-1\end{pmatrix}$ — the flip moves into $V^\top$ so stretches stay $\ge 0$.` },
      ],
    },
  },
];
