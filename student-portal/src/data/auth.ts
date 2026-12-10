export interface StudentCredentials {
  email: string;
  password: string;
  name: string;
  studentId: string;
}

export const DEMO_STUDENT_ACCOUNT: StudentCredentials = {
  email: 'student@mathtoml.edu',
  password: 'math2ml-2026',
  name: 'Alex Rivera',
  studentId: 'STU-2026-01',
};

export function authenticateStudent(
  email: string,
  password: string
): { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return { ok: false, error: 'Please enter your student email address.' };
  }
  if (!password || !password.trim()) {
    return { ok: false, error: 'Please enter your password.' };
  }
  if (normalizedEmail !== DEMO_STUDENT_ACCOUNT.email.toLowerCase()) {
    return {
      ok: false,
      error: 'Unrecognized student email. Use demo account student@mathtoml.edu.',
    };
  }
  if (password !== DEMO_STUDENT_ACCOUNT.password) {
    return {
      ok: false,
      error: 'Incorrect password. Check the demo credentials and try again.',
    };
  }
  return {
    ok: true,
    student: {
      email: DEMO_STUDENT_ACCOUNT.email,
      name: DEMO_STUDENT_ACCOUNT.name,
      studentId: DEMO_STUDENT_ACCOUNT.studentId,
    },
  };
}
