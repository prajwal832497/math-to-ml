import { z } from 'zod';

export const explanationModeSchema = z.enum(['intuition', 'balanced', 'exam']);
export const learnerPersonaSchema = z.enum([
  'intuition_first',
  'builder',
  'exam_sprint',
  'pre_class',
]);
export const symbolComfortSchema = z.enum(['anxious', 'comfortable', 'proof_ready']);
export const academicYearSchema = z.coerce.number().int().min(1).max(4);
export const masteryStatusSchema = z.enum(['refresh', 'getting_clear', 'solid']);

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const signUpSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const preferencesSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name.').max(60, 'Display name must be 60 characters or fewer.'),
  year: academicYearSchema.default(3),
  semester: z.coerce.number().int().min(1).max(8).default(5),
  mode: explanationModeSchema,
  persona: learnerPersonaSchema.default('intuition_first'),
  symbolComfort: symbolComfortSchema.default('comfortable'),
  lastConceptId: z.string().max(64).nullable().optional(),
  passwordSet: z.boolean().optional(),
  setupDone: z.boolean().optional(),
});

export const progressSchema = z.object({
  conceptId: z.string().trim().min(1).max(64),
  status: masteryStatusSchema,
});

export const weakQueueSchema = z.object({
  conceptId: z.string().trim().min(1).max(64),
  rootId: z.string().trim().min(1).max(64),
  sourceQuiz: z.string().trim().min(1).max(120).default('Gap Check'),
});

export const noteSchema = z.object({
  conceptId: z.string().trim().min(1).max(64),
  body: z.string().max(5000, 'Note must be 5,000 characters or fewer.'),
});

export const explainRequestSchema = z.object({
  conceptId: z.string().trim().min(1).max(64),
  mode: explanationModeSchema,
  question: z.string().trim().min(3, 'Enter a question of at least 3 characters.').max(400),
});

export function getPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;
  return {
    score: score as 0 | 1 | 2 | 3 | 4,
    label: labels[score] ?? 'Too short',
  };
}
