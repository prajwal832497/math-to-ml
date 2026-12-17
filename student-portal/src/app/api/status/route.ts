import { NextResponse } from 'next/server';
import { DEFAULT_GROQ_MODEL, resolveGroqKey } from '@/lib/aiPrompt';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { CURRENT_LESSON_SCHEMA_VERSION } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const key = resolveGroqKey();
  return NextResponse.json({
    hasServerKey: Boolean(key),
    defaultModel: DEFAULT_GROQ_MODEL,
    supabaseConfigured: isSupabaseConfigured(),
    lessonSchemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
  });
}
