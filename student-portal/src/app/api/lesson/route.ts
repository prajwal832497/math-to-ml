import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { CURATED_LESSONS } from '@/data/lessons';
import {
  buildLessonPrompt,
  callGroqChat,
  extractJsonObject,
  resolveGroqKey,
  sanitizeLessonPayload,
} from '@/lib/aiPrompt';
import { buildOfflineSyllabusLesson } from '@/lib/lessonFallback';
import { CURRENT_LESSON_SCHEMA_VERSION } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const requestId = randomUUID().slice(0, 8);
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: { message: 'Invalid JSON request body.' } }, { status: 400 });
  }

  const conceptId = typeof body.conceptId === 'string' ? body.conceptId.trim() : undefined;
  const customTopic = typeof body.customTopic === 'string' ? body.customTopic.trim() : undefined;
  const studentContext = typeof body.studentContext === 'string' ? body.studentContext.trim().slice(0, 600) : undefined;
  const forceRegenerate = body.forceRegenerate === true;

  if (!conceptId && !customTopic) {
    return NextResponse.json({ error: { message: 'Provide conceptId or customTopic.' } }, { status: 400 });
  }

  if (conceptId && !forceRegenerate && CURATED_LESSONS[conceptId]) {
    return NextResponse.json({
      lesson: CURATED_LESSONS[conceptId],
      extraBooks: [],
      cached: true,
      schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
      requestId,
    });
  }

  const apiKey = resolveGroqKey(req.headers.get('x-groq-api-key'));
  if (!apiKey) {
    // Graceful offline syllabus synthesis when requesting a syllabus topic without a Groq key
    if (conceptId) {
      const offline = buildOfflineSyllabusLesson(conceptId);
      if (offline) {
        return NextResponse.json({
          lesson: offline,
          extraBooks: [],
          offlineFallback: true,
          schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
          requestId,
        });
      }
    }
    return NextResponse.json(
      {
        error: {
          code: 'NO_API_KEY',
          message: 'No Groq API key found on server or header. Add a free Groq API key in settings to build AI lessons for any custom topic.',
        },
      },
      { status: 401 }
    );
  }

  const prompt = buildLessonPrompt({ conceptId, customTopic, studentContext });

  try {
    const { content, model } = await callGroqChat({
      apiKey,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
      temperature: 0.3,
      maxTokens: 6144,
      jsonMode: true,
      requestId,
    });

    const parsed = extractJsonObject(content);
    if (!parsed) {
      return NextResponse.json(
        { error: { code: 'BAD_AI_JSON', message: 'The AI returned a malformed lesson format. Please retry.' }, requestId },
        { status: 502 }
      );
    }

    const result = sanitizeLessonPayload(parsed, prompt.targetId, prompt.title, prompt.widget);
    return NextResponse.json({
      lesson: result.lesson,
      extraBooks: result.extraBooks,
      videoQuery: result.videoQuery,
      model,
      schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
      requestId,
    });
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 502;
    const message = err instanceof Error ? err.message : 'Unable to generate lesson right now.';
    return NextResponse.json({ error: { message }, requestId }, { status });
  }
}
