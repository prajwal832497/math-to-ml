import { CapabilityLevel, CapabilityProfile, QuizQuestion, TopicId } from '@/types/portal';

export interface EvaluateQuiz1Input {
  topicId: TopicId;
  questions: QuizQuestion[];
  answers: Array<number | null | undefined>;
  timeSpentSeconds: number;
  submittedVia: 'manual' | 'timeout';
  completedAt?: string;
}

export function getCapabilityLevel(percentage: number): CapabilityLevel {
  if (percentage >= 80) return 'Advanced';
  if (percentage >= 50) return 'Intermediate';
  return 'Beginner';
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function evaluateQuiz1(input: EvaluateQuiz1Input): CapabilityProfile {
  const { topicId, questions, answers, timeSpentSeconds, submittedVia, completedAt } = input;
  const total = questions.length;
  let score = 0;

  const weakSet = new Set<string>();
  const strongSet = new Set<string>();

  questions.forEach((question, idx) => {
    const selected = answers[idx];
    const isCorrect = typeof selected === 'number' && selected === question.correctIndex;
    if (isCorrect) {
      score += 1;
      strongSet.add(question.conceptTag);
    } else {
      weakSet.add(question.conceptTag);
    }
  });

  // If a conceptTag appeared in both weak and strong, keep it in weakConcepts only
  for (const weak of weakSet) {
    strongSet.delete(weak);
  }

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const level = getCapabilityLevel(percentage);
  const clampedTime = Number.isFinite(timeSpentSeconds)
    ? Math.max(0, Math.min(600, Math.round(timeSpentSeconds)))
    : 0;

  return {
    topicId,
    score,
    total,
    percentage,
    level,
    weakConcepts: Array.from(weakSet),
    strongConcepts: Array.from(strongSet),
    timeSpentSeconds: clampedTime,
    submittedVia,
    completedAt: completedAt ?? new Date().toISOString(),
  };
}
