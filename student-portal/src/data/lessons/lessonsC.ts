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
      {
        q: 'Why does backpropagation store intermediate layer values during the forward pass?',
        options: ['To draw prettier charts', 'Because local derivatives like σ′(z) and x depend on forward values', 'To sort the weights', 'Only for CNNs'],
        answer: 1,
        why: 'To compute ∂L/∂W = δ · xᵀ you need the forward input x and the pre-activation z.',
        coreConceptId: 'forward-caches-activations',
        diagnoses: {
          0: {
            misconceptionTag: 'ui-charting-myth',
            whatWentWrong: 'Charts are optional logging; PyTorch caches activations inside the autograd tape out of mathematical necessity!',
            plainFix: 'Derivative of z = w · x wrt w is literally x — without keeping forward x in RAM, you cannot compute the gradient!',
            prereqConceptId: 'chain-rule',
            bookSectionHint: 'MML §5.6.2 Automatic Differentiation',
          },
          2: {
            misconceptionTag: 'sorting-weights-myth',
            whatWentWrong: 'Backprop never sorts weights; it differentiates the exact computation graph backward.',
            plainFix: 'Reverse-mode autodiff saves forward activations (like z = Wx + b) so local slopes are ready during backward sweep.',
            bookSectionHint: 'MML §5.6.2 Automatic Differentiation',
          },
          3: {
            misconceptionTag: 'cnn-only-myth',
            whatWentWrong: 'EVERY deep network — MLPs, Transformers, CNNs, RNNs — must cache intermediate activations unless recomputing via gradient checkpointing.',
            plainFix: 'Think product gate z = x · y: backward gradient wrt x is y · δ, requiring saved forward y.',
            prereqConceptId: 'chain-rule',
            bookSectionHint: 'DL §6.5 Back-Propagation',
          },
        },
        followUpCheck: {
          q: 'Why does training an LLM use ~4×–10× more GPU VRAM than inference on the exact same model?',
          options: ['Because forward pass must save intermediate activations across all layers for backward()', 'Because inference uses 64-bit strings', 'Because weights triple in size'],
          answer: 0,
          why: 'Caching activations for the backward pass dominates training VRAM (`torch.no_grad()` skips caching during inference!).',
        },
      },
      {
        q: L`In $\delta^{(l)}=(W^{(l+1)})^\top\delta^{(l+1)}\odot f'(z^{(l)})$, what does $\odot$ mean?`,
        options: ['Matrix multiplication', 'Element-wise multiplication', 'Division', 'Dot product into one number'],
        answer: 1,
        why: 'Each neuron scales its incoming error by its own activation derivative.',
        coreConceptId: 'backward-upstream-times-local',
        diagnoses: {
          0: {
            misconceptionTag: 'confused-hadamard-with-matmul',
            whatWentWrong: 'Matrix multiplication already happened at `(W^(l+1))ᵀ δ^(l+1)`. The circle-dot `⊙` scales each neuron’s entry individually against its own `f’(zᵢ)`!',
            plainFix: 'In code this is plain `*`: upstream_vec * relu_mask(z).',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §5.6.1 Gradients in a Deep Network',
          },
          2: {
            misconceptionTag: 'confused-symbol-division',
            whatWentWrong: 'Chain rule MULTIPLIES local derivatives by upstream error, never divides!',
            plainFix: 'Each neuron multiplies upstream gradient by its own local slope f’(zᵢ).',
            prereqConceptId: 'chain-rule',
            bookSectionHint: 'MML §5.2.2 Chain Rule',
          },
          3: {
            misconceptionTag: 'collapsed-to-scalar-dot',
            whatWentWrong: 'You need an error signal δᵢ per neuron to keep routing downstream — collapsing to one scalar would erase per-neuron blame!',
            plainFix: '⊙ multiplies position-by-position, keeping a full vector of error signals for layer l.',
            prereqConceptId: 'dot-product',
            bookSectionHint: 'MML §5.6.1 Gradients in a Deep Network',
          },
        },
        followUpCheck: {
          q: L`When using ReLU (` + '`max(0, z)`' + `), what happens to a neuron with ` + '`z < 0`' + ` during backward ⊙ ` + '`f\'(z)`' + `?`,
          options: ['Gradient passes cleanly doubled', 'Gradient is multiplied by 0 (zeroed out — "dead ReLU" if stuck < 0)', 'Gradient flips sign'],
          answer: 1,
          why: 'ReLU slope is 0 when z < 0, blocking upstream δ cleanly at inactive neurons.',
        },
      },
      {
        q: 'What happens if every activation slope f′(z) along a 20-layer chain is around 0.2?',
        options: ['Gradients explode', 'Gradients shrink toward zero (vanishing gradient)', 'Weights double every step', 'Loss hits zero immediately'],
        answer: 1,
        why: L`$0.2^{20}\approx10^{-14}$ — early layers barely move.`,
        coreConceptId: 'vanishing-and-exploding-products',
        diagnoses: {
          0: {
            misconceptionTag: 'shrinking-vs-exploding-swap',
            whatWentWrong: 'Slopes > 1 explode (e.g. 2²⁰ = 1M), whereas slopes < 1 like 0.2 SHRINK toward zero: 0.2²⁰ ≈ 10⁻¹⁴!',
            plainFix: '< 1 repeated multiplication → Vanishing; > 1 repeated multiplication → Exploding.',
            prereqConceptId: 'chain-rule',
            bookSectionHint: 'DL §6.5 Back-Propagation',
          },
          2: {
            misconceptionTag: 'misunderstood-learning-update',
            whatWentWrong: 'Multiplying 0.2 across layers kills the backward gradient to ~0, meaning early layer weights freeze instead of doubling.',
            plainFix: 'Chain rule multiplies local slopes layer after layer: small factors collapse exponential signal.',
            bookSectionHint: 'MML §5.6.1 Gradients in a Deep Network',
          },
          3: {
            misconceptionTag: 'zero-gradient-equals-solved-myth',
            whatWentWrong: 'Near-zero gradient in layer 1 means early layers STOP LEARNING while loss stays TERRIBLE (vanishing gradient paralysis), NOT solved!',
            plainFix: 'Only when ALL layer gradients reach 0 at a valley is loss minimized — vanishing gradients trap early layers before learning starts.',
            bookSectionHint: 'DL §6.5 Back-Propagation',
          },
        },
        followUpCheck: {
          q: 'Which two standard deep learning architectural fixes solve vanishing gradients directly?',
          options: ['Skip / residual connections (`y = x + F(x)`) and ReLU / normalization', 'Doubling sigmoid count', 'Removing transpose from backprop'],
          answer: 0,
          why: 'Residual +1 provides an unbroken backward gradient highway regardless of depth.',
        },
      },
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
      {
        q: 'Why does scaled dot-product attention divide QKᵀ by √dₖ before softmax?',
        options: ['To speed up Python loops', 'Because large dot products push softmax into tiny-gradient saturation', 'To convert vectors to integers', 'To drop half the tokens'],
        answer: 1,
        why: 'Variance of dot product grows with dimension dₖ; dividing by √dₖ keeps variance near 1 so softmax stays responsive.',
        coreConceptId: 'sqrt-dk-variance-fix',
        diagnoses: {
          0: {
            misconceptionTag: 'python-runtime-myth',
            whatWentWrong: 'Dividing by a constant adds arithmetic, not speed — it exists purely for statistical variance stabilization!',
            plainFix: 'Think probability variance: summing dₖ independent terms adds variances up to dₖ, so standard deviation grows by √dₖ!',
            prereqConceptId: 'expectation-variance',
            bookSectionHint: 'MML §6.4.1 Means and Covariances',
          },
          2: {
            misconceptionTag: 'rounding-myth',
            whatWentWrong: 'Everything stays continuous float16/float32 — √dₖ shrinks variance smoothly back down to ~1.',
            plainFix: 'Recall Var(q·k) = dₖ when entries have unit variance; dividing by √dₖ brings Var((q·k)/√dₖ) = dₖ/dₖ = 1!',
            prereqConceptId: 'softmax-cross-entropy',
            bookSectionHint: 'MML §6.4.1 Means and Covariances',
          },
          3: {
            misconceptionTag: 'confused-scaling-with-masking',
            whatWentWrong: 'Causal masking (`−∞` upper triangle) drops future tokens; √dₖ only scales score magnitudes BEFORE softmax.',
            plainFix: 'Large unscaled dot products push softmax into flat ~0 gradients; scaling by 1/√dₖ keeps learning alive.',
            prereqConceptId: 'softmax-cross-entropy',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
        },
        followUpCheck: {
          q: 'Suppose attention head dimension dₖ grows from 64 to 256. How does the raw variance of Q·K change before scaling?',
          options: ['Grows 4× bigger, pushing softmax closer to saturation without √dₖ division', 'Shrinks by 4×', 'Stays unchanged'],
          answer: 0,
          why: 'More summed terms = larger spread (Var = dₖ), which dividing by √256 = 16 fixes cleanly.',
        },
      },
      {
        q: 'What are the weights that multiply the Value vectors V?',
        options: ['Random noise', 'Softmax probabilities over Query·Key scores', 'Eigenvalues of V', 'Word frequencies'],
        answer: 1,
        why: 'Each row sums to 1, forming a weighted average of the Value vectors.',
        coreConceptId: 'qkv-soft-dictionary',
        diagnoses: {
          0: {
            misconceptionTag: 'ignored-learned-similarity',
            whatWentWrong: 'If attention multiplied V by random numbers, context meaning would dissolve! Learned projections W_Q and W_K compute token relevance via dot products.',
            plainFix: 'Query asks "who is relevant?", Key answers, and softmax turns scores into mixing weights over Value vectors.',
            prereqConceptId: 'dot-product',
            bookSectionHint: 'MML §3.2.1 Dot Product',
          },
          2: {
            misconceptionTag: 'mixed-pca-eigen-into-attention',
            whatWentWrong: 'Eigenvalues belong to linear decompositions (PCA), whereas Transformer attention weights come dynamically from softmax(QKᵀ / √dₖ).',
            plainFix: 'Softmax makes attention input-dependent — weights change dynamically for every single sentence!',
            prereqConceptId: 'softmax-cross-entropy',
            bookSectionHint: 'DL §12.4.5 Sequence Attention',
          },
          3: {
            misconceptionTag: 'static-tf-idf-confusion',
            whatWentWrong: 'Static corpus word counts ignore context ("bank" near "river" vs "loan"). Attention blends V dynamically per token pair.',
            plainFix: 'Contextual weights = softmax(Q_i · K_j / √dₖ) across all keys j.',
            bookSectionHint: 'DL §12.4.5 Sequence Attention',
          },
        },
        followUpCheck: {
          q: 'If softmax puts weight 0.90 on token #2 ("cat") and 0.10 across others when updating "it", the output vector for "it" is roughly:',
          options: ['90% V[cat] blended with 10% other Values', 'Unchanged K[cat]', 'Dropped to zero'],
          answer: 0,
          why: 'Softmax weights sum to 1, creating an intuitive soft dictionary lookup blending Value payloads.',
        },
      },
      {
        q: 'Time and memory cost of full self-attention for sequence length n?',
        options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
        answer: 2,
        why: 'Every token attends to all n tokens, building an n×n matrix.',
        coreConceptId: 'quadratic-cost-and-multihead',
        diagnoses: {
          0: {
            misconceptionTag: 'linear-rnn-vs-quadratic-attention',
            whatWentWrong: 'RNNs / Linear Attention run in O(n), whereas full self-attention computes ALL n×n Query·Key pairs (n rows × n cols = n²)!',
            plainFix: 'Because Q has shape (n×d) and Kᵀ has shape (d×n), Q @ Kᵀ produces an n×n grid → O(n²) memory and work.',
            prereqConceptId: 'asymptotics',
            bookSectionHint: 'DL §12.4.5 Sequence Attention',
          },
          1: {
            misconceptionTag: 'binary-search-confusion',
            whatWentWrong: 'Logarithmic trees don’t process all token pairs directly; full attention scores every pair in an n×n matrix.',
            plainFix: 'Matrix multiplication (n×d) @ (d×n) produces n×n outputs → O(n²).',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §2.2.1 Matrix Addition and Multiplication',
          },
          3: {
            misconceptionTag: 'constant-time-myth',
            whatWentWrong: 'Doubling prompt tokens multiplies pairwise comparisons by 4× — that is WHY 128K token contexts require FlashAttention / KV tricks!',
            plainFix: 'n tokens attending to n keys builds n² attention scores.',
            prereqConceptId: 'asymptotics',
            bookSectionHint: 'DL §12.4.5 Sequence Attention',
          },
        },
        followUpCheck: {
          q: 'If a context length jumps from 2,000 tokens to 10,000 tokens (5× longer), the n×n attention score matrix grows by:',
          options: ['5× larger', '25× larger (5²)', '2× larger'],
          answer: 1,
          why: '5² = 25× more pairwise token scores!',
        },
      },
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
      {
        q: 'Which matrices have an SVD?',
        options: ['Only square invertible ones', 'Only symmetric ones', 'Every real matrix (any shape m×n)', 'Only 2×2 matrices'],
        answer: 2,
        why: 'Unlike eigendecomposition, SVD exists for every matrix.',
        coreConceptId: 'rotate-stretch-rotate-any-shape',
        diagnoses: {
          0: {
            misconceptionTag: 'confused-svd-with-matrix-inverse',
            whatWentWrong: 'Invertibility needs square + full rank; SVD exists for EVERY m×n matrix — even tall 1000×5 tables or zero-rank singular matrices!',
            plainFix: 'Whereas eigendecomposition requires square matrices, SVD splits inputs (Vᵀ) from outputs (U), working on ANY shape.',
            prereqConceptId: 'diagonalization',
            bookSectionHint: 'MML §4.5.3 Eigenvalue Decomposition vs. Singular Value Decomposition',
          },
          1: {
            misconceptionTag: 'confused-svd-with-spectral-theorem',
            whatWentWrong: 'Spectral theorem (QΛQᵀ) requires symmetric matrices; SVD handles asymmetrical and rectangular data cleanly!',
            plainFix: 'Remember: AᵀA is symmetric even when A isn’t — so SVD borrows orthogonal eigenbases for ANY shape A.',
            prereqConceptId: 'diagonalization',
            bookSectionHint: 'MML §4.5 Singular Value Decomposition',
          },
          3: {
            misconceptionTag: 'toy-dimension-myth',
            whatWentWrong: '2×2 is just for textbook drawings; SVD compresses billion-entry embedding and image matrices routinely.',
            plainFix: 'A = UΣVᵀ holds for every dimension m×n.',
            bookSectionHint: 'MML §4.5 Singular Value Decomposition',
          },
        },
        followUpCheck: {
          q: 'Why can SVD factor a 10,000-user × 500-movie matrix while eigendecomposition cannot?',
          options: ['Because eigendecomposition requires mapping n-D back to the exact same n-D square space', 'Because SVD ignores movie columns', 'Because users must equal movies'],
          answer: 0,
          why: 'Different input (V ∈ ℝ⁵⁰⁰ˣ⁵⁰⁰) and output (U ∈ ℝ¹⁰⁰⁰⁰ˣ⁵⁰⁰) spaces handle arbitrary shapes cleanly.',
        },
      },
      {
        q: 'In SVD of an m×n matrix A = UΣVᵀ, what is true about the columns of U and V?',
        options: ['They are all zeros', 'They are mutually perpendicular unit vectors', 'They match the rows of A', 'They must be positive'],
        answer: 1,
        why: 'U and V are orthogonal (orthonormal) matrices — pure rotations/reflections.',
        coreConceptId: 'svd-vs-eigen-link',
        diagnoses: {
          0: {
            misconceptionTag: 'zero-vectors-myth',
            whatWentWrong: 'Zero columns would lose all input length! Each column has unit length 1 and points at 90° to all other columns.',
            plainFix: 'UᵀU = I and VᵀV = I mean pure length-preserving orthonormal coordinate axes.',
            prereqConceptId: 'orthogonality',
            bookSectionHint: 'MML §4.5.1 Geometric Intuitions for the SVD',
          },
          2: {
            misconceptionTag: 'raw-rows-myth',
            whatWentWrong: 'Raw rows of A are usually skewed and stretched; U and V rotate into clean perpendicular principal directions, isolating stretch in Σ.',
            plainFix: 'Rotate (Vᵀ) → Stretch along perpendicular axes (Σ) → Rotate to output axes (U).',
            prereqConceptId: 'orthogonality',
            bookSectionHint: 'MML §4.5.1 Geometric Intuitions for the SVD',
          },
          3: {
            misconceptionTag: 'positive-only-confusion',
            whatWentWrong: 'SINGULAR VALUES σᵢ in Σ are ≥ 0 (non-negative stretches), whereas entries inside orthogonal axes U and V freely carry + and − coordinates!',
            plainFix: 'Σ ≥ 0 holds stretches; U and V hold unit orthogonal directions (+ or −).',
            bookSectionHint: 'MML §4.5.2 Construction of the SVD',
          },
        },
        followUpCheck: {
          q: 'If you know singular values of A are σ₁ = 5, σ₂ = 2, what are the eigenvalues of symmetric AᵀA?',
          options: ['5 and 2', '25 and 4 (since σᵢ² = λᵢ of AᵀA)', '√5 and √2'],
          answer: 1,
          why: 'Since AᵀA = VΣ²Vᵀ, singular values are square roots of AᵀA’s eigenvalues!',
        },
      },
      {
        q: 'How does LoRA (fine-tuning LLMs cheaply) use the low-rank SVD idea?',
        options: ['Deletes the weights', 'Approximates weight changes ΔW ≈ B·A with tiny rank r', 'Doubles matrix size', 'Uses random primes'],
        answer: 1,
        why: 'Task adaptations have a few large singular values, so rank-r factorisation matches full fine-tuning at 1% of the memory.',
        coreConceptId: 'eckart-young-compression',
        diagnoses: {
          0: {
            misconceptionTag: 'deletion-vs-low-rank-factor',
            whatWentWrong: 'Pretrained base weights W₀ stay frozen intact! LoRA adds a thin rank-r update B·A without deleting model knowledge.',
            plainFix: 'Eckart–Young says a few large singular components capture almost all change — rank r ≈ 8 suffices instead of full 4096×4096.',
            prereqConceptId: 'rank-echelon',
            bookSectionHint: 'MML §4.6 Matrix Approximation',
          },
          2: {
            misconceptionTag: 'size-confusion',
            whatWentWrong: 'Factoring (4096×4096) = 16.7M entries as (4096×8)·(8×4096) drops trainable parameters to just 65K (~0.4%)!',
            plainFix: 'Multiplying tall (m×r) by wide (r×n) creates an m×n matrix update at tiny rank-r parameter cost.',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §4.6 Matrix Approximation',
          },
          3: {
            misconceptionTag: 'primes-myth',
            whatWentWrong: 'LoRA relies purely on low-rank linear algebra (outer-product sum of r directions), not number theory.',
            plainFix: 'Keep top-r subspace directions via continuous B·A factorization.',
            bookSectionHint: 'MML §4.6 Matrix Approximation',
          },
        },
        followUpCheck: {
          q: 'Which theorem proves keeping the top k singular layers U_k Σ_k V_kᵀ minimizes reconstruction error ||A − A_k||?',
          options: ['Eckart–Young Theorem', 'Bayes Theorem', 'Pythagorean Inverse Rule'],
          answer: 0,
          why: 'Eckart–Young guarantees top-k SVD is the mathematically closest rank-k approximation.',
        },
      },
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
