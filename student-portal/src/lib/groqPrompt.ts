import { CapabilityProfile, TopicNode, TutorMode } from '@/types/portal';

export const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
] as const;

export type GroqModelId = (typeof GROQ_MODELS)[number];

export const DEFAULT_GROQ_MODEL: GroqModelId = 'openai/gpt-oss-120b';

export function isAllowedGroqModel(model: unknown): model is GroqModelId {
  return typeof model === 'string' && (GROQ_MODELS as readonly string[]).includes(model);
}

function getLevelPedagogy(level: CapabilityProfile['level']): string {
  switch (level) {
    case 'Beginner':
      return [
        'Pedagogy for Beginner level:',
        '- Start with plain-English intuition and an everyday concrete analogy before formulas.',
        '- Use step-by-step scaffolding with small, concrete numbers; never skip intermediate algebra.',
        '- Gently repair weak concepts first before introducing NumPy vectorized notation.',
      ].join('\n');
    case 'Intermediate':
      return [
        'Pedagogy for Intermediate level:',
        '- Bridge Sem 1/2 calculus & linear algebra directly to NumPy array operations and tensor shapes like (N, d), .T, and @.',
        '- Focus explanations on closing the student’s specific weak concepts using worked numeric + code examples.',
        '- Connect each step to how it prevents real ML bugs (shape mismatches, uncentered data, or numerical overflow).',
      ].join('\n');
    case 'Advanced':
      return [
        'Pedagogy for Advanced level:',
        '- Provide full mathematical rigor (Taylor approximations, Jacobian chain rules, Lagrangian/spectral reasoning, and float64 stability).',
        '- Keep basic definitions concise and probe edge cases, failure modes, and generalization to deep learning / PyTorch autograd.',
        '- Challenge the student with one sharp follow-up check if appropriate.',
      ].join('\n');
  }
}

function getModeInstructions(
  topic: TopicNode,
  mode: TutorMode,
  explainBackText?: string
): string {
  if (mode === 'lesson') {
    return [
      'Current Task Mode: ADAPTIVE LESSON',
      `Generate a focused, interactive mini-lesson on "${topic.title}" calibrated to the student's Quiz 1 profile above.`,
      'Structure your lesson cleanly:',
      '1. Quick calibration opener acknowledging their current strengths and targeting their weak concepts.',
      '2. Core concept intuition + key KaTeX equation (use $...$ for inline math and $$...$$ for display math).',
      '3. One worked numeric example + explicit NumPy shape bridge.',
      '4. One quick check question for the student to think about.',
    ].join('\n');
  }

  if (mode === 'explain-back') {
    const checkpointList = topic.explainBack.checkpoints
      .map((cp, idx) => `  ${idx + 1}. ${cp.label}`)
      .join('\n');

    return [
      'Current Task Mode: EXPLAIN-IT-BACK EVALUATION',
      `Prompt given to student: "${topic.explainBack.prompt}"`,
      'Key conceptual checkpoints to verify:',
      checkpointList,
      explainBackText?.trim()
        ? `Student's explanation:\n"""\n${explainBackText.trim()}\n"""`
        : 'Evaluate the student explanation in the latest user message.',
      'Provide:',
      '- What the student explained accurately (referencing specific checkpoints).',
      '- Any missing or imprecise links (especially any weak concepts from Quiz 1).',
      '- A concise, level-calibrated 2-sentence refinement they can remember for the Mastery Quiz.',
    ].join('\n');
  }

  return [
    'Current Task Mode: INTERACTIVE Q&A',
    `Answer the student's question about "${topic.title}" clearly and concisely at their calibrated capability level.`,
    'Use $...$ or $$...$$ for math notation, connect back to their weak concepts when relevant, and include exact NumPy shapes when discussing code.',
  ].join('\n');
}

export function buildTutorSystemPrompt(
  topic: TopicNode,
  profile: CapabilityProfile,
  mode: TutorMode,
  explainBackText?: string
): string {
  const weakList =
    profile.weakConcepts.length > 0
      ? profile.weakConcepts.join(', ')
      : 'None identified (solid baseline across assessed concepts)';
  const strongList =
    profile.strongConcepts.length > 0
      ? profile.strongConcepts.join(', ')
      : 'None recorded yet';

  return [
    'You are an adaptive mathematics-for-machine-learning tutor inside the math-to-ml Student Portal.',
    '',
    'Selected Topic Context:',
    `- Topic: ${topic.title} (${topic.id})`,
    `- Semester Track: ${topic.semesterTag}`,
    `- Summary: ${topic.summary}`,
    '',
    'Student Quiz 1 Capability Profile (MUST calibrate response to this profile):',
    `- Capability Level: ${profile.level}`,
    `- Quiz 1 Score: ${profile.score}/${profile.total} (${profile.percentage}%)`,
    `- Weak Concepts to Prioritize: ${weakList}`,
    `- Strong Concepts Demonstrated: ${strongList}`,
    '',
    getLevelPedagogy(profile.level),
    '',
    getModeInstructions(topic, mode, explainBackText),
  ].join('\n');
}

export function buildAdaptiveLessonUserPrompt(
  topic: TopicNode,
  profile: CapabilityProfile
): string {
  const weakClause =
    profile.weakConcepts.length > 0
      ? ` Please specifically address my weak concepts: ${profile.weakConcepts.join(', ')}.`
      : ' Please challenge me to connect the math cleanly to NumPy implementation.';

  return `Generate my ${profile.level}-level adaptive lesson for "${topic.title}" based on my Quiz 1 score of ${profile.score}/${profile.total} (${profile.percentage}%).${weakClause}`;
}

export function buildExplainBackUserPrompt(
  topic: TopicNode,
  explainBackText: string
): string {
  return `Here is my explanation of "${topic.title}":\n\n${explainBackText.trim()}`;
}
