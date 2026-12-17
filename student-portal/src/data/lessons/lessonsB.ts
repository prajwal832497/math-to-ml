import type { Lesson } from '@/lib/types';

const L = String.raw;

export const LESSONS_B: Lesson[] = [
  /* ------------------------------------------------------------------ */
  {
    conceptId: 'chain-rule',
    source: 'curated',
    hook: 'Backpropagation — the algorithm that trains every neural network — is the chain rule from your Sem 1 syllabus, applied over and over.',
    intuition: L`When one quantity depends on a second, and the second depends on a third, the rates multiply. If turning a knob doubles the voltage, and doubling the voltage triples the brightness, then the knob changes brightness 2 × 3 = 6 times as fast. A neural network is a long chain of functions: weights → weighted sum → activation → next layer → … → loss. To find how a weight affects the loss, multiply the local slopes along the chain. If many of those slopes are small (like sigmoid’s, at most 0.25), the product shrinks towards zero — the vanishing gradient problem.`,
    quickCheck: [
      {
        q: L`$\frac{d}{dx}(3x+1)^2=$`,
        options: [L`$2(3x+1)$`, L`$6(3x+1)$`, L`$6x$`, L`$(3x+1)$`],
        answer: 1,
        why: L`Outer slope $2(3x+1)$ times inner slope $3$.`,
        coreConceptId: 'rate-multiplication',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-inner-derivative',
            whatWentWrong: 'You differentiated the outer square u² → 2u, but forgot to multiply by the inner slope d(3x+1)/dx = 3!',
            plainFix: 'Chain rule ALWAYS multiplies BOTH links: outer slope 2(3x+1) × inner slope 3 = 6(3x+1).',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.2.2 Chain Rule',
          },
          2: {
            misconceptionTag: 'expanded-incorrectly',
            whatWentWrong: '(3x+1)² = 9x² + 6x + 1, whose derivative is 18x + 6 = 6(3x+1), NOT 6x.',
            plainFix: 'Keep inner expression u = 3x+1 intact: derivative of u² wrt u is 2u, then multiply by du/dx = 3.',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.2.2 Chain Rule',
          },
          3: {
            misconceptionTag: 'missed-exponent-factor',
            whatWentWrong: 'Dropping both the exponent 2 AND the inner factor 3 leaves only the inside function.',
            plainFix: 'Bring exponent 2 down in front, multiply by inner derivative 3 → 6(3x+1).',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.2.2 Chain Rule',
          },
        },
        followUpCheck: {
          q: L`Using the exact same two-step rule, what is $\frac{d}{dx}(5x - 2)^2$?`,
          options: ['2(5x−2)', '10(5x−2)', '5(5x−2)'],
          answer: 1,
          why: 'Outer derivative 2(5x−2) × inner derivative 5 = 10(5x−2).',
        },
      },
      {
        q: L`$y=\sigma(z)$, $z=wx$. What is $\partial y/\partial w$?`,
        options: [L`$\sigma'(z)$`, L`$\sigma'(z)\cdot x$`, L`$x$`, L`$\sigma(z)\cdot w$`],
        answer: 1,
        why: L`$\frac{\partial y}{\partial z}\cdot\frac{\partial z}{\partial w}=\sigma'(z)\cdot x$.`,
        coreConceptId: 'foundation-of-backprop',
        diagnoses: {
          0: {
            misconceptionTag: 'stopped-at-preactivation-delta',
            whatWentWrong: 'σ’(z) is ∂y/∂z (how y responds to z), stopping halfway before propagating across z = wx into weight w!',
            plainFix: 'Multiply by ∂z/∂w = x: weight sensitivity = activation slope × incoming input x.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.2.2 Chain Rule',
          },
          2: {
            misconceptionTag: 'dropped-outer-activation-slope',
            whatWentWrong: 'x alone is ∂z/∂w before factoring how curved activation σ amplifies or damps changes in z.',
            plainFix: 'If sigmoid saturates (σ’(z) ≈ 0), multiplying by σ’(z) shrinks ∂y/∂w to zero even if x is large.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.6.1 Gradients in a Deep Network',
          },
          3: {
            misconceptionTag: 'confused-value-vs-derivative',
            whatWentWrong: 'You need the derivative σ’(z) (not σ(z)) multiplied by x (not w — differentiate wrt w leaves x!).',
            plainFix: 'When differentiating z = w·x with respect to w, w disappears leaving partner x.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §5.2 Partial Differentiation and Gradients',
          },
        },
        followUpCheck: {
          q: L`If $x = 0$ on that neuron ($z = w \cdot 0 = 0$), what is $\partial y/\partial w$?`,
          options: ['0.25', '0 (a zero input sends zero gradient to its weight!)', 'w'],
          answer: 1,
          why: 'σ’(0) · 0 = 0: weights connected to zero inputs receive zero update.',
        },
      },
      {
        q: 'The largest possible slope of the sigmoid function is…',
        options: ['1', '0.5', '0.25', '0.1'],
        answer: 2,
        why: L`$\sigma'(z)=\sigma(1-\sigma)$ peaks at $0.5\times0.5=0.25$ when $z=0$. Ten sigmoid layers can shrink a gradient by $0.25^{10}\approx10^{-6}$.`,
        coreConceptId: 'foundation-of-backprop',
        diagnoses: {
          0: {
            misconceptionTag: 'confused-sigmoid-value-max-with-slope',
            whatWentWrong: 'Sigmoid’s VALUE approaches 1 as z → +∞, where it goes totally flat (slope → 0)! Maximum SLOPE is far smaller: 0.25.',
            plainFix: 'Slope σ’(z) = σ(1−σ) is steepest at z = 0 where σ = 0.5, giving 0.5 × 0.5 = 0.25.',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §5.6 Backpropagation and Automatic Differentiation',
          },
          1: {
            misconceptionTag: 'half-value-not-derivative-product',
            whatWentWrong: '0.5 is σ(0) itself (the halfway y-height), NOT σ’(0) = 0.5 × (1 − 0.5) = 0.25.',
            plainFix: 'Multiply 0.5 × 0.5 = 0.25 — meaning EVERY sigmoid layer multiplies deep backward gradients by ≤ 1/4!',
            bookSectionHint: 'DL §6.5 Back-Propagation',
          },
          3: {
            misconceptionTag: 'underestimated-peak-slope',
            whatWentWrong: '0.1 occurs out in the tails (around z ≈ ±2), whereas right at the center z=0 slope reaches 0.25.',
            plainFix: 'Evaluate σ(0)(1−σ(0)) = 0.5 × 0.5 = 0.25.',
            bookSectionHint: 'MML §5.6 Backpropagation and Automatic Differentiation',
          },
        },
        followUpCheck: {
          q: 'Why do modern deep nets use ReLU + skip connections instead of stacking 20 sigmoids?',
          options: ['Because ReLU has slope 1 when active instead of ≤ 0.25 shrinking gradients exponentially', 'Because ReLU guarantees every output sums to 1', 'Because ReLU needs zero matrix multiplies'],
          answer: 0,
          why: 'Keeping slopes near 1 stops gradients from shrinking by (0.25)²⁰ across deep layers.',
        },
      },
    ],
    translator: [
      { symbol: L`\frac{dz}{dx}=\frac{dz}{dy}\cdot\frac{dy}{dx}`, plain: 'Multiply the rates along the chain.', why: 'The entire mechanism of backpropagation.' },
      { symbol: L`\frac{\partial L}{\partial w}`, plain: 'How much the final loss changes when this one weight changes.', why: 'What every weight needs in order to update.' },
      { symbol: L`\sigma'(z)=\sigma(z)\bigl(1-\sigma(z)\bigr)`, plain: 'Sigmoid’s slope, at most 0.25.', why: 'Explains why deep sigmoid networks stop learning and why ReLU (slope 1) replaced it.' },
      { symbol: L`\delta^{(l)}=(W^{(l+1)})^\top\delta^{(l+1)}\odot f'(z^{(l)})`, plain: 'The error at a layer = error from the next layer, sent back through the weights, times the local slope.', why: 'The backprop equation in matrix form (AI253IA Unit II).' },
    ],
    useCase: {
      title: 'Backpropagation through a tiny network',
      story: L`A network computes z = w·x, then y = σ(z), then loss L = (y − 1)². The chain rule says ∂L/∂w = (∂L/∂y)(∂y/∂z)(∂z/∂w) = 2(y − 1) · σ(z)(1 − σ(z)) · x. Each factor is a local slope that the layer can compute by itself. Backprop runs the network forward once, then walks backwards multiplying these factors. A 100-layer network is the same story with 100 factors.`,
    },
    whatIf: {
      question: 'What if the chain rule were missing?',
      failure: 'There would be no practical way to compute gradients for networks with more than one layer, so no backpropagation, no CNNs, RNNs or transformers. You also could not understand why deep networks with sigmoid suffer vanishing gradients, why ReLU, residual connections and LSTM gates were invented, or how autograd libraries work.',
      widget: 'vanishing-gradient',
    },
    cheatSheet: {
      formulas: [
        { latex: L`(f\circ g)'(x)=f'(g(x))\,g'(x)`, label: 'Single variable' },
        { latex: L`\frac{\partial L}{\partial x}=\sum_j\frac{\partial L}{\partial y_j}\frac{\partial y_j}{\partial x}`, label: 'Multiple paths add up' },
        { latex: L`J_{f\circ g}=J_f\,J_g`, label: 'Vector form: Jacobians multiply' },
        { latex: L`\sigma'=\sigma(1-\sigma),\;\tanh'=1-\tanh^2,\;\text{ReLU}'=[z>0]`, label: 'Activation slopes' },
      ],
      keyIdeas: ['Work from the outside in, multiply slopes.', 'If a variable affects the output through several paths, add the contributions.', 'Backprop = chain rule + reuse of shared factors.', 'Many factors < 1 → vanishing; many > 1 → exploding.'],
      pitfalls: ['Forgetting the inner derivative.', 'Evaluating the outer derivative at x instead of at g(x).', 'Dropping one of several paths in a graph.'],
    },
    demo: [
      { title: 'Forward pass', body: L`$x=2,\;w=0.5\Rightarrow z=1,\;y=\sigma(1)\approx0.731,\;L=(0.731-1)^2\approx0.072$.`, seconds: 35 },
      { title: 'Last link', body: L`$\partial L/\partial y=2(y-1)\approx-0.538$.`, seconds: 30 },
      { title: 'Middle link', body: L`$\partial y/\partial z=\sigma(1-\sigma)\approx0.197$.`, seconds: 35 },
      { title: 'First link', body: L`$\partial z/\partial w=x=2$.`, seconds: 25 },
      { title: 'Multiply', body: L`$-0.538\times0.197\times2\approx-0.212$. PyTorch prints the same number.`, seconds: 55 },
    ],
    codeMatch: {
      library: 'PyTorch autograd',
      equation: L`\frac{\partial L}{\partial w}=\underbrace{2(y-1)}_{\partial L/\partial y}\cdot\underbrace{\sigma(z)(1-\sigma(z))}_{\partial y/\partial z}\cdot\underbrace{x}_{\partial z/\partial w}`,
      code: `import torch

x = torch.tensor(2.0)
w = torch.tensor(0.5, requires_grad=True)

z = w * x                 # inner function
y = torch.sigmoid(z)      # outer function
L = (y - 1.0) ** 2        # loss
L.backward()

print(w.grad)             # tensor(-0.2115)`,
      parts: [
        { latex: L`z=wx`, code: 'w * x', why: 'Innermost link; its local slope with respect to w is x.' },
        { latex: L`y=\sigma(z)`, code: 'torch.sigmoid(z)', why: 'Middle link; PyTorch remembers that its slope is σ(z)(1 − σ(z)).' },
        { latex: L`L=(y-1)^2`, code: '(y - 1.0) ** 2', why: 'Outer link; slope 2(y − 1).' },
        { latex: L`\prod\text{ local slopes}`, code: 'L.backward()', why: 'Walks the chain backwards multiplying the three slopes — the chain rule, automated.' },
      ],
      hiddenWork: 'Each operation creates a node (MulBackward, SigmoidBackward, PowBackward) holding the values it needs for its local derivative. backward() starts with ∂L/∂L = 1 and passes the running product down the graph, node by node. That is reverse-mode automatic differentiation — MML §5.6.',
    },
    practice: {
      problem: L`Find $\frac{dy}{dx}$ at $x=1$ for $y=(2x+1)^3$, naming the inner and outer functions.`,
      answer: '54',
      hint: L`Let $u=2x+1$.`,
      steps: [
        { title: 'Name the links', body: L`Inner $u=2x+1$, outer $y=u^3$.` },
        { title: 'Inner slope', body: L`$du/dx=2$.` },
        { title: 'Outer slope', body: L`$dy/du=3u^2$.` },
        { title: 'Multiply', body: L`$dy/dx=3u^2\cdot2=6(2x+1)^2$.` },
        { title: 'Plug in', body: L`At $x=1$: $u=3$, so $6\times9=54$.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'softmax-cross-entropy',
    source: 'curated',
    hook: 'When an image classifier says "92% cat" or ChatGPT picks its next word, softmax produced those probabilities and cross-entropy is how the model was punished for getting them wrong.',
    intuition: L`A network outputs raw scores (logits) that can be any size, even negative. Softmax makes them all positive with the exponential function and divides by their total, so they add to 1 — now they are probabilities. Cross-entropy then asks: how much probability did the model give to the correct answer? If it gave 1, the loss is 0. If it gave 0.01, the loss is large (−log 0.01 ≈ 4.6). Minimising this loss is the same as maximum likelihood estimation from Sem 3 statistics.`,
    quickCheck: [
      {
        q: 'Softmax outputs always sum to…',
        options: ['0', '1', 'The number of classes', 'Depends on the inputs'],
        answer: 1,
        why: 'Each exponential is divided by the sum of all of them.',
        coreConceptId: 'exp-turns-logits-positive',
        diagnoses: {
          0: {
            misconceptionTag: 'zero-sum-myth',
            whatWentWrong: 'All exp(zᵢ) terms are strictly positive (> 0), so dividing positive scores by their sum cannot possibly sum to 0.',
            plainFix: 'Think percentages across classes: p₁ + p₂ + ... + p_K = 100% = 1.0.',
            prereqConceptId: 'probability-basics',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
          2: {
            misconceptionTag: 'unnormalized-count-myth',
            whatWentWrong: 'You forgot the division by Σ exp(zⱼ) — normalizing fractions ensures the total is always 1, NOT K.',
            plainFix: 'Each class gets share exp(zᵢ) / total, so shares always add cleanly to 1.0.',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
          3: {
            misconceptionTag: 'ignored-normalization-denominator',
            whatWentWrong: 'Raw logits can be anything, yet softmax divides EVERY exp(zᵢ) by the sum of all exp(zⱼ), forcing total = 1 always.',
            plainFix: 'No matter how big or negative inputs are, softmax returns a proper probability distribution summing to 1.',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
        },
        followUpCheck: {
          q: 'If a class logit becomes hugely negative (−100), its softmax probability becomes…',
          options: ['Negative', 'Tiny positive close to 0', 'Greater than 1'],
          answer: 1,
          why: 'exp(−100) > 0 is tiny, so softmax probabilities ALWAYS stay strictly positive in (0, 1).',
        },
      },
      {
        q: L`Softmax of scores $(2,2,2)$?`,
        options: ['(2, 2, 2)', '(1/3, 1/3, 1/3)', '(1, 0, 0)', '(0.5, 0.25, 0.25)'],
        answer: 1,
        why: 'Equal scores give equal probabilities. Adding the same constant to all scores never changes softmax.',
        coreConceptId: 'log-sum-exp-stability',
        diagnoses: {
          0: {
            misconceptionTag: 'skipped-normalization-step',
            whatWentWrong: '(2, 2, 2) sums to 6, not 1 — those are still raw logits before softmax.',
            plainFix: 'Every entry equals e²/(e²+e²+e²) = 1/3 (subtracting max=2 turns [2,2,2] into [0,0,0] → [1,1,1]/3).',
            bookSectionHint: 'DL §4.1 Overflow and Underflow',
          },
          2: {
            misconceptionTag: 'confused-softmax-with-argmax',
            whatWentWrong: '(1, 0, 0) puts 100% weight on class 1, violating symmetry when all three logits are tied at 2!',
            plainFix: 'Softmax is soft: tied scores split certainty evenly (1/3, 1/3, 1/3).',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
          3: {
            misconceptionTag: 'broke-permutation-symmetry',
            whatWentWrong: 'All three input scores are identical (2, 2, 2), so softmax cannot favor slot 1 with 0.5 over slots 2 and 3.',
            plainFix: 'Equal inputs MUST output equal probabilities summing to 1 → 1/3 each.',
            bookSectionHint: 'DL §6.2.2 Output Units',
          },
        },
        followUpCheck: {
          q: 'Why does subtracting M = 1000 from logits [1002, 1002, 1002] produce the exact same softmax without NaN?',
          options: ['Because multiplying numerator & denominator by e⁻¹⁰⁰⁰ cancels identically', 'Because softmax ignores differences larger than 10', 'Because it rounds logits to 0'],
          answer: 0,
          why: 'Shift-invariance lets implementations compute exp(zᵢ − max(z)) safely without overflow.',
        },
      },
      {
        q: 'Cross-entropy loss if the model gives the correct class probability 1?',
        options: ['1', '0', '∞', '−1'],
        answer: 1,
        why: L`$-\log 1=0$: no surprise, no penalty.`,
        coreConceptId: 'cross-entropy-cancels-clean-grad',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-minus-log-step',
            whatWentWrong: '1 is the predicted probability itself! Loss must measure MISTAKE — perfect prediction pays 0 penalty via −log(1) = 0.',
            plainFix: 'Recall log(1) = 0, so −log(p_true = 1) = 0 zero loss.',
            prereqConceptId: 'mle',
            bookSectionHint: 'MML §8.3.1 Maximum Likelihood Estimation',
          },
          2: {
            misconceptionTag: 'flipped-p1-with-p0',
            whatWentWrong: '∞ happens when you predict probability 0 for the TRUE class (−log 0 = ∞), NOT when confidence = 1.',
            plainFix: 'p = 1 → loss 0 (zero surprise); p → 0 → loss → ∞ (maximum surprise).',
            prereqConceptId: 'mle',
            bookSectionHint: 'DL §3.13 Information Theory',
          },
          3: {
            misconceptionTag: 'sign-error-on-loss',
            whatWentWrong: 'Cross-entropy is ALWAYS ≥ 0 because p ≤ 1 makes log(p) ≤ 0, and the minus sign flips it non-negative.',
            plainFix: '−log(1) = −0 = 0 (never negative).',
            bookSectionHint: 'MML §8.3.1 Maximum Likelihood Estimation',
          },
        },
        followUpCheck: {
          q: 'If a wrong model gives the TRUE class only 0.01 probability, its gradient w.r.t. true logit is roughly:',
          options: ['Zero (stuck)', 'p̂ − y = 0.01 − 1 = −0.99 (strong push upward!)', '100'],
          answer: 1,
          why: 'Softmax + Cross-Entropy keeps gradient linear in error (p̂ − y), avoiding flat plateaus.',
        },
      },
    ],
    translator: [
      { symbol: L`p_k=\frac{e^{z_k}}{\sum_j e^{z_j}}`, plain: 'Make every score positive, then share out 100% in proportion.', why: 'Final layer of almost every classifier and language model.' },
      { symbol: L`L=-\sum_k y_k\log p_k=-\log p_{\text{true}}`, plain: 'Penalty = surprise at the correct answer.', why: 'The standard classification loss: nn.CrossEntropyLoss.' },
      { symbol: L`p_k\propto e^{z_k/T}`, plain: 'Temperature T: low = confident and sharp, high = flat and random.', why: 'The "temperature" setting in ChatGPT, and the scaling inside attention.' },
      { symbol: L`\frac{\partial L}{\partial z_k}=p_k-y_k`, plain: 'Gradient = predicted minus true.', why: 'Why softmax + cross-entropy trains so cleanly.' },
    ],
    useCase: {
      title: 'Cat, dog or bird?',
      story: L`An image classifier outputs logits (2.0, 1.0, 0.1) for cat, dog, bird. Softmax turns them into (0.66, 0.24, 0.10). The true label is cat, so the loss is −log 0.66 ≈ 0.42. Backprop pushes the cat score up and the others down by exactly (p − y) = (−0.34, 0.24, 0.10). A language model does the same over 50,000 possible next words.`,
    },
    whatIf: {
      question: 'What if softmax and cross-entropy were missing?',
      failure: 'Classifiers would output arbitrary scores with no probability meaning, so you could not say "92% confident", compare models fairly, or sample the next word in a language model. Training with plain squared error on class labels learns slowly and badly. Attention (softmax over dot products) would not exist either.',
      widget: 'softmax',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\operatorname{softmax}(\mathbf{z})_k=\frac{e^{z_k}}{\sum_j e^{z_j}}`, label: 'Softmax' },
        { latex: L`H(\mathbf{y},\mathbf{p})=-\sum_k y_k\log p_k`, label: 'Cross-entropy' },
        { latex: L`\nabla_{\mathbf{z}}L=\mathbf{p}-\mathbf{y}`, label: 'Gradient w.r.t. logits' },
        { latex: L`\log\sum_j e^{z_j}=m+\log\sum_j e^{z_j-m}`, label: 'Log-sum-exp trick, m = max z' },
      ],
      keyIdeas: ['Softmax keeps order: the biggest score gets the biggest probability.', 'Adding a constant to all logits changes nothing.', 'Cross-entropy = negative log-likelihood.', 'Lower temperature → sharper distribution.'],
      pitfalls: ['Do not apply softmax before nn.CrossEntropyLoss — it expects raw logits.', 'exp of large numbers overflows; subtract the max first.', 'log(0) = −∞: clip or use log-softmax.'],
    },
    demo: [
      { title: 'Raw scores', body: 'Logits (2.0, 1.0, 0.1) for cat, dog, bird.', seconds: 25 },
      { title: 'Exponentiate', body: L`$e^{2}=7.39,\;e^{1}=2.72,\;e^{0.1}=1.11$; total 11.21.`, seconds: 40 },
      { title: 'Divide', body: 'Probabilities 0.66, 0.24, 0.10.', seconds: 30 },
      { title: 'Score the guess', body: L`True class cat: $L=-\log 0.66\approx0.42$.`, seconds: 40 },
      { title: 'Turn the temperature', body: 'Use the slider above: T = 0.2 makes "cat" ≈ 99%; T = 5 makes everything ≈ 33%.', seconds: 45 },
    ],
    codeMatch: {
      library: 'PyTorch',
      equation: L`p_k = \frac{e^{z_k}}{\sum_j e^{z_j}},\qquad L = -\log p_{y}`,
      code: `import torch
import torch.nn.functional as F

logits = torch.tensor([2.0, 1.0, 0.1])   # raw scores: cat, dog, bird
target = torch.tensor(0)                 # correct answer: cat

probs = torch.exp(logits) / torch.exp(logits).sum()
loss = -torch.log(probs[target])

print(probs)    # tensor([0.6590, 0.2424, 0.0986])
print(loss, F.cross_entropy(logits[None], target[None]))   # both 0.4170`,
      parts: [
        { latex: L`e^{z_k}`, code: 'torch.exp(logits)', why: 'Exponential makes every score positive and exaggerates differences.' },
        { latex: L`\sum_j e^{z_j}`, code: 'torch.exp(logits).sum()', why: 'The total used to normalise, so probabilities add to 1.' },
        { latex: L`-\log p_y`, code: '-torch.log(probs[target])', why: 'Pick the probability of the correct class and take its negative log.' },
        { latex: L`L`, code: 'F.cross_entropy', why: 'The built-in does softmax + log + pick in one stable step — same answer.' },
      ],
      hiddenWork: 'F.cross_entropy never computes softmax directly. It uses log_softmax, which subtracts the largest logit before exponentiating (the log-sum-exp trick, Goodfellow §4.1), so huge logits like 1000 do not overflow to infinity. The backward pass uses the shortcut gradient p − y.',
    },
    practice: {
      problem: L`A 3-class model outputs logits $(1,\,0,\,-1)$. Compute the softmax probabilities and the cross-entropy loss if the true class is the second one.`,
      answer: 'p ≈ (0.665, 0.245, 0.090); loss ≈ 1.41',
      hint: L`$e^{1}\approx2.718$, $e^{-1}\approx0.368$.`,
      steps: [
        { title: 'Exponentiate', body: L`$e^{1}=2.718,\;e^{0}=1,\;e^{-1}=0.368$.` },
        { title: 'Sum', body: L`$2.718+1+0.368=4.086$.` },
        { title: 'Divide', body: L`$p=(0.665,\;0.245,\;0.090)$.` },
        { title: 'Pick the true class', body: L`$p_{\text{true}}=0.245$.` },
        { title: 'Loss', body: L`$-\ln 0.245\approx1.41$ — high, because the model favoured class 1.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'normal-distribution',
    source: 'curated',
    hook: 'Network weights are initialised from it, VAEs sample from it, diffusion models add it as noise, and mean-squared-error loss quietly assumes it.',
    intuition: L`Measure lots of things that come from many small random effects — heights, exam scores, sensor noise — and the histogram takes the shape of a bell. The peak sits at the mean μ; the width is set by the standard deviation σ. About 68% of values fall within one σ of the mean, 95% within two, 99.7% within three. Any normal variable can be made from a standard one: x = μ + σ·ε with ε ~ N(0, 1). That one line is the "reparameterisation trick" that makes VAEs trainable.`,
    quickCheck: [
      {
        q: 'Roughly what percent of values lie within 1σ of the mean?',
        options: ['50%', '68%', '95%', '99.7%'],
        answer: 1,
        why: 'The 68–95–99.7 rule.',
        coreConceptId: 'mean-and-spread-shape',
        diagnoses: {
          0: {
            misconceptionTag: 'halved-bell-median-confusion',
            whatWentWrong: '50% is the area on ONE side of the mean μ (left or right), NOT ±1σ around it (which covers 68%).',
            plainFix: 'Empirical Gaussian rule: ±1σ ≈ 68%, ±2σ ≈ 95%, ±3σ ≈ 99.7%.',
            prereqConceptId: 'expectation-variance',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
          2: {
            misconceptionTag: 'confused-1sigma-with-2sigma',
            whatWentWrong: '95% belongs to ±2σ (two standard deviations), whereas ±1σ captures roughly 68%.',
            plainFix: '1σ → 68%, 2σ → 95%, 3σ → 99.7%.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
          3: {
            misconceptionTag: 'confused-1sigma-with-3sigma',
            whatWentWrong: '99.7% spans out to ±3σ (almost the whole distribution), while ±1σ covers 68%.',
            plainFix: 'Keep 68–95–99.7 paired cleanly with 1σ, 2σ, 3σ.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
        },
        followUpCheck: {
          q: 'If an anomaly detector flags points beyond ±3σ, roughly what percentage of normal samples exceed ±3σ?',
          options: ['~32%', '~5%', '~0.3%'],
          answer: 2,
          why: '100% − 99.7% = 0.3% lie in the two extreme tails beyond ±3σ.',
        },
      },
      {
        q: L`If $X\sim\mathcal N(10,\,4)$ (variance 4), its standard deviation is…`,
        options: ['4', '2', '16', '10'],
        answer: 1,
        why: L`The second number is the variance $\sigma^2$; $\sigma=\sqrt4=2$.`,
        coreConceptId: 'mean-and-spread-shape',
        diagnoses: {
          0: {
            misconceptionTag: 'read-variance-as-std-dev',
            whatWentWrong: 'Careful! N(μ, σ²) notation stores VARIANCE σ² = 4 in the second slot, so standard deviation is √4 = 2.',
            plainFix: 'Standard deviation σ sits in the SAME units as x, so always take √variance → √4 = 2.',
            prereqConceptId: 'expectation-variance',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
          2: {
            misconceptionTag: 'squared-instead-of-sqrt',
            whatWentWrong: '16 = 4² squared variance instead of taking √4 = 2!',
            plainFix: 'Variance = σ² = 4, so σ = √4 = 2 (always smaller than variance when σ² > 1).',
            bookSectionHint: 'MML §6.4.1 Means and Covariances',
          },
          3: {
            misconceptionTag: 'picked-mean-instead-of-spread',
            whatWentWrong: '10 is the center mean μ (first slot), NOT the spread σ.',
            plainFix: 'Slot 1 = mean μ (10); Slot 2 = variance σ² (4) → σ = √4 = 2.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
        },
        followUpCheck: {
          q: L`If a feature is initialized using ` + '`N(0, 0.01)`' + ` (variance 0.01), its standard deviation is:`,
          options: ['0.01', '0.1', '0.0001'],
          answer: 1,
          why: '√0.01 = 0.1! Mixing σ vs σ² in `torch.randn` weight init is a classic bug.',
        },
      },
      {
        q: L`z-score of $x=16$ when $\mu=10,\ \sigma=2$?`,
        options: ['6', '3', '8', '1.6'],
        answer: 1,
        why: L`$z=(16-10)/2=3$ — three standard deviations above the mean.`,
        coreConceptId: 'z-score-standardization',
        diagnoses: {
          0: {
            misconceptionTag: 'forgot-to-divide-by-sigma',
            whatWentWrong: '6 = 16 − 10 is the raw offset before dividing by step width σ = 2.',
            plainFix: 'Z-score counts HOW MANY σ steps away from μ you are: (16 − 10) / 2 = 3.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
          2: {
            misconceptionTag: 'divided-x-only-forgot-mean',
            whatWentWrong: '8 = 16 / 2 forgot to subtract the center μ = 10 first!',
            plainFix: 'Always subtract mean FIRST: (x − μ) / σ = (16 − 10) / 2 = 3.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
          3: {
            misconceptionTag: 'decimal-guess',
            whatWentWrong: 'x = 16 sits 6 units above μ = 10 in steps of width σ = 2, giving clean integer 3.',
            plainFix: 'Compute (16 − 10) / 2 = 6 / 2 = 3 standard deviations.',
            bookSectionHint: 'MML §6.5 Gaussian Distribution',
          },
        },
        followUpCheck: {
          q: L`What z-score does ` + '`StandardScaler`' + ` assign to $x = 8$ when $\mu = 10, \sigma = 2$?`,
          options: ['+1', '−1', '−2'],
          answer: 1,
          why: '(8 − 10)/2 = −1 (one σ below the mean).',
        },
      },
    ],
    translator: [
      { symbol: L`X\sim\mathcal N(\mu,\sigma^2)`, plain: 'X is bell-shaped with centre μ and spread σ.', why: 'Notation used for noise, priors and weight initialisation in every paper.' },
      { symbol: L`p(x)=\frac{1}{\sqrt{2\pi\sigma^2}}e^{-\frac{(x-\mu)^2}{2\sigma^2}}`, plain: 'Height of the bell at x; drops fast as x moves away from μ.', why: 'Taking −log of this gives squared error — that is why MSE assumes Gaussian noise.' },
      { symbol: L`z=\frac{x-\mu}{\sigma}`, plain: 'How many standard deviations x is from the mean.', why: 'Feature standardisation (StandardScaler) and BatchNorm both compute this.' },
      { symbol: L`x=\mu+\sigma\varepsilon,\;\varepsilon\sim\mathcal N(0,1)`, plain: 'Make any normal sample from a standard one.', why: 'The reparameterisation trick in VAEs and the noise step in diffusion models.' },
    ],
    useCase: {
      title: 'Why your loss function is "mean squared error"',
      story: L`Suppose the true price of a house is your model’s prediction plus some normal noise. The probability of the observed price is the bell curve centred on your prediction. Maximising that probability over all houses (MLE) means minimising Σ(yᵢ − ŷᵢ)² — mean squared error. So every time you pick MSE, you are assuming Gaussian noise. Diffusion models go further: they add Gaussian noise step by step until an image is pure static, then learn to reverse it.`,
    },
    whatIf: {
      question: 'What if you did not know the normal distribution?',
      failure: 'You could not justify MSE loss, standardise features, set sensible weight initialisations (Xavier/He), build confidence intervals or hypothesis tests (Sem 3), understand the Central Limit Theorem behind mini-batch training, or follow VAEs, GMMs, Kalman filters and diffusion models (Sem 5–6).',
      widget: 'gaussian',
    },
    cheatSheet: {
      formulas: [
        { latex: L`p(x)=\tfrac{1}{\sqrt{2\pi\sigma^2}}\exp\!\left(-\tfrac{(x-\mu)^2}{2\sigma^2}\right)`, label: 'PDF' },
        { latex: L`z=(x-\mu)/\sigma`, label: 'Standardise' },
        { latex: L`x=\mu+\sigma\varepsilon`, label: 'Reparameterise' },
        { latex: L`-\log p(y\mid\hat y)=\tfrac{(y-\hat y)^2}{2\sigma^2}+\text{const}`, label: 'Gaussian NLL = scaled MSE' },
      ],
      keyIdeas: ['68–95–99.7 rule.', 'Sum of independent normals is normal.', 'CLT: averages of almost anything look normal.', 'Multivariate version uses a mean vector and covariance matrix.'],
      pitfalls: ['N(μ, σ²) — the second number is usually the variance, but PyTorch Normal(μ, σ) takes the standard deviation.', 'A PDF value can be greater than 1; only areas are probabilities.', 'Not all data is normal — income and word counts are heavily skewed.'],
    },
    demo: [
      { title: 'Histogram of exam scores', body: 'Many small effects add up → a bell.', seconds: 30 },
      { title: 'Move μ', body: 'The bell slides left and right.', seconds: 25 },
      { title: 'Change σ', body: 'Small σ: tall and narrow. Large σ: short and wide. Area stays 1.', seconds: 35 },
      { title: 'Sample by reparameterising', body: L`$\mu+\sigma\cdot\texttt{randn()}$ gives samples with the right mean and spread.`, seconds: 40 },
      { title: 'In AI', body: 'He initialisation: weights ~ N(0, 2/fan_in). VAE latent: z = μ + σε. Diffusion: add N(0, βI) each step.', seconds: 50 },
    ],
    codeMatch: {
      library: 'NumPy',
      equation: L`p(x)=\frac{1}{\sqrt{2\pi\sigma^2}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right),\qquad x=\mu+\sigma\varepsilon`,
      code: `import numpy as np

mu, sigma = 0.0, 1.0
x = np.linspace(-4, 4, 9)

pdf = np.exp(-(x - mu)**2 / (2 * sigma**2)) / np.sqrt(2 * np.pi * sigma**2)
samples = mu + sigma * np.random.randn(10_000)   # reparameterisation trick

print(pdf.round(3))
print(samples.mean().round(2), samples.std().round(2))   # about 0.0 and 1.0`,
      parts: [
        { latex: L`\exp\!\left(-\tfrac{(x-\mu)^2}{2\sigma^2}\right)`, code: 'np.exp(-(x - mu)**2 / (2 * sigma**2))', why: 'The bell shape: squared distance from the mean, scaled by spread, then exponential decay.' },
        { latex: L`\sqrt{2\pi\sigma^2}`, code: 'np.sqrt(2 * np.pi * sigma**2)', why: 'Normalising constant so the total area under the curve is exactly 1.' },
        { latex: L`\mu+\sigma\varepsilon`, code: 'mu + sigma * np.random.randn(10_000)', why: 'Shift and stretch standard-normal noise — the trick VAEs use so gradients can flow through sampling.' },
      ],
      hiddenWork: 'np.random.randn uses the Ziggurat algorithm to turn uniform random bits into standard-normal samples quickly. torch.distributions.Normal(mu, sigma).rsample() does exactly mu + sigma * eps, which is why it supports gradients, whereas .sample() does not.',
    },
    practice: {
      problem: L`Exam scores are $\mathcal N(70,\,10^2)$. About what fraction of students score above 90?`,
      answer: '≈ 2.3% (exact table value 2.28%)',
      hint: 'Convert 90 to a z-score, then use the 68–95–99.7 rule.',
      steps: [
        { title: 'Identify μ and σ', body: L`$\mu=70$, $\sigma=10$.` },
        { title: 'z-score', body: L`$z=(90-70)/10=2$.` },
        { title: 'Use the rule', body: L`About 95% lie within $\pm2\sigma$, so 5% lie outside.` },
        { title: 'Use symmetry', body: 'Half of that 5% is above: about 2.5%.' },
        { title: 'Refine with a table', body: L`$P(Z>2)=1-0.9772=0.0228\approx2.3\%$.` },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'bayes-theorem',
    source: 'curated',
    hook: 'Spam filters, medical-test reasoning, Naive Bayes classifiers and the "posterior" in every Bayesian model are one formula: Bayes’ theorem.',
    intuition: L`You usually know how likely the evidence is if a cause is true — "spam emails contain the word free 60% of the time." What you want is the reverse — "this email contains free; how likely is it spam?" Bayes’ theorem flips the question. Start with how common the cause is (the prior), multiply by how well it explains the evidence (the likelihood), and divide by how common the evidence is overall. The result is your updated belief (the posterior).`,
    quickCheck: [
      {
        q: L`$P(A\mid B)$ means…`,
        options: ['Probability of A and B', 'Probability of A given that B happened', 'Probability of B given A', 'A divided by B'],
        answer: 1,
        why: 'The bar reads "given": we already know B happened.',
        coreConceptId: 'invert-evidence-to-cause',
        diagnoses: {
          0: {
            misconceptionTag: 'confused-conditional-with-joint',
            whatWentWrong: '"A AND B" is joint probability P(A ∩ B) out of the whole universe, BEFORE zooming exclusively inside circle B.',
            plainFix: 'The vertical bar `|` means "given": restrict your universe ONLY to cases where B already happened.',
            prereqConceptId: 'probability-basics',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
          2: {
            misconceptionTag: 'reversed-conditional-order',
            whatWentWrong: 'That flips the bar backwards (`P(B | A)`). Left of `|` is what you ask about; right of `|` is what you ALREADY know!',
            plainFix: 'Read P(A | B) left-to-right as: "chance of A, GIVEN we already know B".',
            prereqConceptId: 'probability-basics',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
          3: {
            misconceptionTag: 'treated-bar-as-division',
            whatWentWrong: 'You cannot divide events A/B directly; `|` means restricting the sample space down to event B via P(A∩B)/P(B).',
            plainFix: 'Vertical bar is conditioning ("given"), not arithmetic division.',
            prereqConceptId: 'probability-basics',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
        },
        followUpCheck: {
          q: 'Which expression represents "chance the email is SPAM given it contains WIN"?',
          options: ['P(WIN | SPAM)', 'P(SPAM | WIN)', 'P(SPAM + WIN)'],
          answer: 1,
          why: 'We ALREADY observed the clue WIN (right of bar) and want probability of cause SPAM (left of bar).',
        },
      },
      {
        q: 'A disease affects 1% of people. A test catches 99% of cases and gives a false positive 1% of the time. You test positive. Chance you have it?',
        options: ['99%', '50%', '1%', '90%'],
        answer: 1,
        why: '0.99×0.01 = 0.0099 true positives vs 0.01×0.99 = 0.0099 false positives — equal, so 50%.',
        coreConceptId: 'base-rate-and-evidence',
        diagnoses: {
          0: {
            misconceptionTag: 'base-rate-neglect-flipped-test',
            whatWentWrong: 'Classic base-rate trap! 99% is P(Positive | Sick), ignoring that 99% of people are HEALTHY, producing just as many false alarms!',
            plainFix: 'Imagine 10,000 people: 100 sick (99 positive), 9,900 healthy (99 false positives!). Out of 198 positives, only 99/198 = 50% are truly sick!',
            prereqConceptId: 'probability-basics',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
          2: {
            misconceptionTag: 'stuck-at-prior-ignored-test',
            whatWentWrong: '1% is the raw PRIOR before taking the test! Seeing a 99%-sensitive positive test lifts your odds substantially from 1% up to 50%.',
            plainFix: 'Bayes updates prior (1%) using evidence likelihood ratio (99× boost) to arrive at 50%.',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
          3: {
            misconceptionTag: 'guessed-high-without-normalizing',
            whatWentWrong: 'With 100 sick and 9,900 healthy people, 1% false positives on 9,900 healthy equals ~99 false alarms — matching true alarms 1-to-1.',
            plainFix: 'Always count True Positives vs ALL Positives: 99 / (99 + 99) = 50%.',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
        },
        followUpCheck: {
          q: 'If the same 99%-accurate test were run on a COMMON disease affecting 50% of clinic patients, would P(Disease | +) be:',
          options: ['Still 50%', '99% (because true positives outnumber false alarms 99 to 1!)', '1%'],
          answer: 1,
          why: 'When base rate matches 50/50, 99 true positives vs 1 false positive yields 99/100 = 99%!',
        },
      },
      {
        q: L`Is $P(A\mid B)$ always equal to $P(B\mid A)$?`,
        options: ['Yes', 'No'],
        answer: 1,
        why: 'P(spots | measles) is high, P(measles | spots) is low. Mixing them up is the "base-rate fallacy".',
        coreConceptId: 'invert-evidence-to-cause',
        diagnoses: {
          0: {
            misconceptionTag: 'prosecutor-inverse-fallacy',
            whatWentWrong: 'Flipping P(A|B) = P(B|A) ignores prior base rates! P(wet street | rain) ≈ 1, yet P(rain | wet street) could be low if sprinklers exist.',
            plainFix: 'P(A|B) and P(B|A) share numerator P(A∩B), yet divide by DIFFERENT denominators P(B) vs P(A)!',
            prereqConceptId: 'probability-basics',
            bookSectionHint: "MML §6.3 Sum Rule, Product Rule, and Bayes' Theorem",
          },
        },
        followUpCheck: {
          q: 'When DOES P(A|B) equal P(B|A)?',
          options: ['Only when P(A) = P(B) (assuming intersection > 0)', 'Whenever A and B are independent', 'Always'],
          answer: 0,
          why: 'Since P(A|B)=P(A∩B)/P(B) and P(B|A)=P(A∩B)/P(A), they only match when denominators P(A)=P(B)!',
        },
      },
    ],
    translator: [
      { symbol: L`P(A\mid B)=\frac{P(B\mid A)\,P(A)}{P(B)}`, plain: 'Updated belief = how well A explains B × how common A was, divided by how common B is.', why: 'Basis of Naive Bayes, Bayesian inference and HMM decoding.' },
      { symbol: L`P(A)`, plain: 'Prior: belief before seeing evidence.', why: 'Class frequencies in your training data.' },
      { symbol: L`P(B)=\sum_a P(B\mid a)P(a)`, plain: 'Total chance of the evidence across all possible causes.', why: 'The normaliser — often skipped when comparing classes.' },
    ],
    useCase: {
      title: 'Is this email spam?',
      story: L`30% of emails are spam. The word "free" appears in 60% of spam and 5% of normal mail. An email arrives containing "free". Bayes: P(spam | free) = 0.6 × 0.3 / (0.6×0.3 + 0.05×0.7) = 0.18 / 0.215 ≈ 84%. A Naive Bayes filter does this for every word and multiplies the evidence, assuming words are independent given the class.`,
    },
    whatIf: {
      question: 'What if Bayes’ theorem were not in your toolkit?',
      failure: 'You could not build Naive Bayes classifiers (Sem 4), decode Hidden Markov Models (Sem 6), reason about uncertainty, or interpret test results without falling for the base-rate fallacy. Bayesian views of regularisation (a prior on weights) and probabilistic models like VAEs would make no sense.',
      widget: 'bayes',
    },
    cheatSheet: {
      formulas: [
        { latex: L`P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}`, label: 'Bayes’ theorem' },
        { latex: L`P(A\cap B)=P(A\mid B)P(B)`, label: 'Product rule' },
        { latex: L`P(B)=\textstyle\sum_i P(B\mid A_i)P(A_i)`, label: 'Total probability' },
        { latex: L`P(c\mid x_1..x_n)\propto P(c)\prod_i P(x_i\mid c)`, label: 'Naive Bayes' },
      ],
      keyIdeas: ['Posterior ∝ likelihood × prior.', 'Rare causes stay unlikely unless evidence is very strong.', 'Use logs to multiply many small probabilities safely.', 'Each new piece of evidence turns the posterior into the next prior.'],
      pitfalls: ['Confusing P(A|B) with P(B|A).', 'Ignoring the base rate (prior).', 'A zero count makes the whole product zero — use Laplace smoothing.'],
    },
    demo: [
      { title: 'Prior', body: '30 of every 100 emails are spam.', seconds: 30 },
      { title: 'Likelihoods', body: '"free" shows up in 18 of those 30 spam emails, and in 3.5 of the 70 normal ones.', seconds: 40 },
      { title: 'Count the evidence', body: '18 + 3.5 = 21.5 emails contain "free".', seconds: 30 },
      { title: 'Flip it', body: '18 / 21.5 ≈ 84% of emails with "free" are spam.', seconds: 35 },
      { title: 'Slide the prior', body: 'Use the slider above: if spam were only 1% of mail, the same word gives a much lower posterior.', seconds: 45 },
    ],
    codeMatch: {
      library: 'Plain Python (what sklearn MultinomialNB does per word)',
      equation: L`P(\text{spam}\mid\text{word})=\frac{P(\text{word}\mid\text{spam})\,P(\text{spam})}{P(\text{word})}`,
      code: `p_spam = 0.30                    # prior: 30% of mail is spam
p_word_given_spam = 0.60         # "free" appears in 60% of spam
p_word_given_ham = 0.05          # ...and in 5% of normal mail

p_word = p_word_given_spam * p_spam + p_word_given_ham * (1 - p_spam)
p_spam_given_word = p_word_given_spam * p_spam / p_word

print(round(p_spam_given_word, 3))   # 0.837`,
      parts: [
        { latex: L`P(\text{spam})`, code: 'p_spam = 0.30', why: 'The prior: how common spam is before reading the email.' },
        { latex: L`P(\text{word}\mid\text{spam})`, code: 'p_word_given_spam = 0.60', why: 'The likelihood: how typical this word is of spam.' },
        { latex: L`P(\text{word})`, code: 'p_word_given_spam * p_spam + p_word_given_ham * (1 - p_spam)', why: 'Total probability: the word can come from spam or from normal mail.' },
        { latex: L`P(\text{spam}\mid\text{word})`, code: 'p_word_given_spam * p_spam / p_word', why: 'The posterior — Bayes’ formula line for line.' },
      ],
      hiddenWork: 'sklearn.naive_bayes.MultinomialNB counts word frequencies per class during fit(), adds Laplace smoothing (alpha = 1) so unseen words do not zero out the product, and at predict() time adds log-probabilities instead of multiplying probabilities to avoid underflow.',
    },
    practice: {
      problem: 'Machine A makes 60% of a factory’s bolts and machine B makes 40%. 2% of A’s bolts and 5% of B’s are defective. A randomly chosen bolt is defective. What is the probability it came from B?',
      answer: '0.625 (62.5%)',
      hint: 'Find P(defective) with total probability first.',
      steps: [
        { title: 'Write what you know', body: L`$P(A)=0.6,\;P(B)=0.4,\;P(D\mid A)=0.02,\;P(D\mid B)=0.05$.` },
        { title: 'Total probability of defect', body: L`$P(D)=0.02\times0.6+0.05\times0.4=0.012+0.020=0.032$.` },
        { title: 'Apply Bayes', body: L`$P(B\mid D)=\frac{0.05\times0.4}{0.032}$.` },
        { title: 'Compute', body: L`$0.020/0.032=0.625$.` },
        { title: 'Sense-check', body: 'B makes fewer bolts but is far more error-prone, so most defects come from B. ✓' },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  {
    conceptId: 'least-squares',
    source: 'curated',
    hook: 'The very first "loss function" you met in Sem 1 statistics is the one that trains linear regression, and the reason MSE is the default loss in deep learning.',
    intuition: L`You have scattered data points and want one straight line through them. Any line misses most points by some amount (the residual). Least squares picks the line that makes the sum of squared misses as small as possible. Squaring stops positive and negative misses cancelling out, punishes big misses more, and gives a smooth bowl-shaped error that calculus can minimise exactly. In matrix form the answer is the famous normal equation — and it is also the orthogonal projection of y onto the space your features can reach.`,
    quickCheck: [
      {
        q: 'Least squares minimises…',
        options: ['The sum of errors', 'The sum of squared vertical errors', 'The largest error', 'The number of wrong points'],
        answer: 1,
        why: 'Squared residuals: smooth, always positive, and big misses count more.',
        coreConceptId: 'vertical-residuals-squared',
        diagnoses: {
          0: {
            misconceptionTag: 'cancellation-of-raw-errors',
            whatWentWrong: 'Minimizing raw signed errors (y − ŷ) lets +100 and −100 cancel to zero even on an awful horizontal line!',
            plainFix: 'Squaring makes every residual positive (e²) AND makes calculus smooth everywhere.',
            prereqConceptId: 'partial-derivatives',
            bookSectionHint: 'MML §9.1 Problem Formulation',
          },
          2: {
            misconceptionTag: 'minimax-vs-least-squares',
            whatWentWrong: 'Minimizing max|eᵢ| is Chebyshev/minimax fitting — one single outlier dominates completely and isn’t smooth for calculus.',
            plainFix: 'OLS minimizes Σ (yᵢ − wᵀxᵢ)² = ||y − Xw||₂².',
            bookSectionHint: 'MML §9.1 Problem Formulation',
          },
          3: {
            misconceptionTag: 'zero-one-count-vs-distance',
            whatWentWrong: 'Counting wrong points (step loss) has zero slope almost everywhere and ignores how far predictions miss.',
            plainFix: 'Regression cares about Euclidean squared distance Σ rᵢ².',
            bookSectionHint: 'MML §9.2 Parameter Estimation',
          },
        },
        followUpCheck: {
          q: 'How does minimizing MSE relate to probability theory?',
          options: ['It equals maximizing likelihood under Gaussian prediction noise', 'It equals minimizing softmax entropy', 'It drops all outliers automatically'],
          answer: 0,
          why: 'Taking −log of Gaussian errors exp(−(y−ŷ)² / 2σ²) drops straight down to squared residuals!',
        },
      },
      {
        q: 'The normal equations are…',
        options: [L`$X\theta=y$`, L`$X^\top X\theta=X^\top y$`, L`$XX^\top\theta=y$`, L`$\theta=X^\top y$`],
        answer: 1,
        why: L`Set the gradient of $\|X\theta-y\|^2$ to zero: $2X^\top(X\theta-y)=0$.`,
        coreConceptId: 'normal-equations-geometry',
        diagnoses: {
          0: {
            misconceptionTag: 'assumed-exact-square-system',
            whatWentWrong: 'Xθ = y usually has NO exact solution because tall rectangular X (1000 rows × 5 cols) has noisy points off any straight hyperplane!',
            plainFix: 'Multiply BOTH sides on the left by Xᵀ to project orthogonally onto X’s columns → XᵀX θ = Xᵀ y.',
            prereqConceptId: 'orthogonality',
            bookSectionHint: 'MML §3.8.2 Projection onto General Subspaces',
          },
          2: {
            misconceptionTag: 'swapped-gram-shape-xxt',
            whatWentWrong: 'For N samples × d features, XXᵀ is N×N and CANNOT even multiply weight vector θ (length d)!',
            plainFix: 'Check inner shapes: Xᵀ(d×N) @ X(N×d) produces square d×d matching θ(d×1).',
            prereqConceptId: 'matrices-basics',
            bookSectionHint: 'MML §9.2 Parameter Estimation',
          },
          3: {
            misconceptionTag: 'forgot-xtx-inverse-normalization',
            whatWentWrong: 'θ = Xᵀ y only works when X’s columns are already orthonormal (XᵀX = I)! Correlated or scaled features need (XᵀX)⁻¹ too.',
            plainFix: 'Full normal equations: XᵀX θ = Xᵀ y.',
            prereqConceptId: 'pseudoinverse',
            bookSectionHint: 'MML §9.4 Maximum Likelihood as Orthogonal Projection',
          },
        },
        followUpCheck: {
          q: 'Why does Ridge regression turn XᵀX into (XᵀX + λI)?',
          options: ['To guarantee invertibility and shrink unstable weights when features correlate', 'To delete data points', 'To avoid centering y'],
          answer: 0,
          why: 'Adding λ > 0 to diagonal lifts zero/tiny eigenvalues so inversion never explodes.',
        },
      },
      {
        q: 'Why square the errors instead of just adding them?',
        options: ['Positive and negative errors would cancel', 'It is faster', 'Squares are always integers', 'No real reason'],
        answer: 0,
        why: 'Also: smooth to differentiate, and equals maximum likelihood when noise is Gaussian.',
        coreConceptId: 'vertical-residuals-squared',
        diagnoses: {
          1: {
            misconceptionTag: 'speed-myth',
            whatWentWrong: 'Squaring is actually slightly MORE arithmetic than raw addition — the real mathematical issue is +10 and −10 canceling out to 0!',
            plainFix: 'Squaring prevents error cancellation AND creates a smooth differentiable parabola instead of V-shaped kinks like |e|.',
            prereqConceptId: 'derivatives',
            bookSectionHint: 'MML §9.1 Problem Formulation',
          },
          2: {
            misconceptionTag: 'integer-myth',
            whatWentWrong: 'Real-valued residuals like 0.3² = 0.09 stay continuous floats, not integers.',
            plainFix: 'Squaring forces every non-zero mistake positive and keeps derivatives continuous everywhere.',
            bookSectionHint: 'MML §9.1 Problem Formulation',
          },
          3: {
            misconceptionTag: 'missed-statistical-reason',
            whatWentWrong: 'There are THREE deep reasons: non-cancellation, smoothness at 0, and equivalence to Gaussian MLE!',
            plainFix: 'Notice also why L2 penalizes one big outlier way harder than L1 absolute error.',
            prereqConceptId: 'normal-distribution',
            bookSectionHint: 'MML §9.2.1 Maximum Likelihood Estimation',
          },
        },
        followUpCheck: {
          q: 'Compared to squared error (L2), when might engineers swap in absolute/Huber loss (L1)?',
          options: ['When a dataset has wild extreme outliers that would skew a squared-error line too hard', 'When there is zero noise', 'Only on categorical images'],
          answer: 0,
          why: 'Because squaring magnifies 10× outliers by 100×, absolute/Huber loss stays robust.',
        },
      },
    ],
    translator: [
      { symbol: L`\min_\theta \|X\theta-\mathbf{y}\|^2`, plain: 'Find weights that make total squared error smallest.', why: 'Linear regression training objective; ×1/N gives MSE.' },
      { symbol: L`\hat\theta=(X^\top X)^{-1}X^\top\mathbf{y}`, plain: 'One-shot formula for the best weights.', why: 'sklearn LinearRegression solves this (via a stable decomposition).' },
      { symbol: L`r_i=y_i-\hat y_i`, plain: 'Residual: how far a point is from the line.', why: 'Residual plots diagnose whether a linear model fits.' },
    ],
    useCase: {
      title: 'Predicting house prices from size',
      story: L`Plot 100 houses: size on x, price on y. Least squares draws the line that best balances all of them. Add more features (rooms, age, distance) and the line becomes a flat plane in higher dimensions, solved by the same matrix formula. Add an L2 penalty and you get ridge regression. Replace the line with a neural network and the closed-form formula disappears — but the squared-error loss stays, minimised with gradient descent.`,
    },
    whatIf: {
      question: 'What if least squares were missing?',
      failure: 'No linear regression, no MSE loss, no ridge regression, no Kalman filter (recursive least squares), no pseudoinverse, and no understanding of the bias–variance trade-off. Most regression models in Sem 4–7, including multiple regression and ANOVA (MA375TGO), are built on it.',
      widget: 'least-squares',
    },
    cheatSheet: {
      formulas: [
        { latex: L`\text{MSE}=\tfrac1N\textstyle\sum_i(y_i-\hat y_i)^2`, label: 'Loss' },
        { latex: L`X^\top X\hat\theta=X^\top\mathbf{y}`, label: 'Normal equations' },
        { latex: L`b=\frac{n\sum xy-\sum x\sum y}{n\sum x^2-(\sum x)^2}`, label: 'Slope (Sem 1 formula)' },
        { latex: L`\hat\theta=X^{+}\mathbf{y}`, label: 'Pseudoinverse form' },
      ],
      keyIdeas: ['Squared error = bowl → unique minimum (if features independent).', 'Solution = projection of y onto the column space of X.', 'Residuals are perpendicular to every feature column.', 'Outliers pull the line strongly because errors are squared.'],
      pitfalls: ['Inverting XᵀX directly is unstable — use solve or lstsq.', 'Add a column of ones for the intercept.', 'A high R² does not mean causation.'],
    },
    demo: [
      { title: 'Four points', body: '(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8).', seconds: 25 },
      { title: 'Try a line', body: 'Every line leaves residuals. Square and add them.', seconds: 35 },
      { title: 'Find the bottom of the bowl', body: 'Set derivatives to zero → normal equations.', seconds: 40 },
      { title: 'Solve', body: L`Slope 1.94, intercept 0.15: $\hat y=0.15+1.94x$.`, seconds: 35 },
      { title: 'Drag a point', body: 'Use the slider widget above to move a point and watch the line and error react.', seconds: 45 },
    ],
    codeMatch: {
      library: 'NumPy (what sklearn LinearRegression solves)',
      equation: L`\hat\theta=(X^\top X)^{-1}X^\top\mathbf{y}`,
      code: `import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0])
y = np.array([2.1, 3.9, 6.2, 7.8])

X = np.column_stack([np.ones_like(x), x])     # design matrix [1, x]
theta = np.linalg.solve(X.T @ X, X.T @ y)     # normal equations
residuals = y - X @ theta
print(theta.round(3), (residuals**2).sum().round(3))   # [0.15 1.94] 0.082`,
      parts: [
        { latex: L`X`, code: 'np.column_stack([np.ones_like(x), x])', why: 'Design matrix: a column of 1s (for the intercept) next to the feature.' },
        { latex: L`X^\top X`, code: 'X.T @ X', why: 'How features relate to each other (2×2 here).' },
        { latex: L`X^\top\mathbf{y}`, code: 'X.T @ y', why: 'How each feature relates to the target.' },
        { latex: L`(\cdot)^{-1}`, code: 'np.linalg.solve', why: 'Solves the system instead of forming the inverse — faster and more accurate.' },
      ],
      hiddenWork: 'sklearn.linear_model.LinearRegression calls scipy.linalg.lstsq, which uses an SVD-based LAPACK routine. That is the pseudoinverse from MA231TE Unit V: it still works when features are perfectly correlated, where XᵀX has no inverse.',
    },
    practice: {
      problem: L`Fit $y=a+bx$ by least squares to the points $(0,1),(1,3),(2,4)$.`,
      answer: 'y ≈ 1.167 + 1.5x',
      hint: 'Use the Sem 1 slope formula with n = 3.',
      steps: [
        { title: 'Sums', body: L`$n=3,\;\sum x=3,\;\sum y=8,\;\sum xy=11,\;\sum x^2=5$.` },
        { title: 'Slope', body: L`$b=\frac{3(11)-3(8)}{3(5)-3^2}=\frac{9}{6}=1.5$.` },
        { title: 'Intercept', body: L`$a=\frac{\sum y-b\sum x}{n}=\frac{8-4.5}{3}\approx1.167$.` },
        { title: 'Residuals', body: L`Predictions $1.167, 2.667, 4.167$ → residuals $-0.167, 0.333, -0.167$; they sum to 0 ✓.` },
        { title: 'Interpret', body: 'Each extra unit of x adds about 1.5 to y.' },
      ],
    },
  },
];
