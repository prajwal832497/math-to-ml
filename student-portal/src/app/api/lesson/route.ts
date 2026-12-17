import { NextRequest, NextResponse } from 'next/server';
import { CURATED_LESSONS } from '@/data/lessons';
import {
  buildLessonPrompt,
  callGroqChat,
  extractJsonObject,
  resolveGroqKey,
  sanitizeLessonPayload,
} from '@/lib/aiPrompt';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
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
    return NextResponse.json({ lesson: CURATED_LESSONS[conceptId], extraBooks: [], cached: true });
  }

  const apiKey = resolveGroqKey(req.headers.get('x-groq-api-key'));
  if (!apiKey) {
    return NextResponse.json(
      {
        error: {
          code: 'NO_API_KEY',
          message: 'No Groq API key found on server or header. Add a free Groq API key in settings to build AI lessons for any topic.',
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
      temperature: 0.35,
      maxTokens: 4096,
    });

    const parsed = extractJsonObject(content);
    if (!parsed) {
      return NextResponse.json(
        { error: { code: 'BAD_AI_JSON', message: 'The AI returned a malformed lesson format. Please retry.' } },
        { status: 502 }
      );
    }

    const result = sanitizeLessonPayload(parsed, prompt.targetId, prompt.title, prompt.widget);
    return NextResponse.json({
      lesson: result.lesson,
      extraBooks: result.extraBooks,
      videoQuery: result.videoQuery,
      model,
    });
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 502;
    const message = err instanceof Error ? err.message : 'Unable to generate lesson right now.';
    return NextResponse.json({ error: { message } }, { status });
  }
}
