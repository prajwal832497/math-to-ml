import { NextRequest, NextResponse } from 'next/server';
import { CONCEPT_MAP } from '@/data/concepts';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { explainRequestSchema } from '@/lib/validation';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 15;
const rateHits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (rateHits.get(key) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    rateHits.set(key, recent);
    return true;
  }
  recent.push(now);
  rateHits.set(key, recent);
  return false;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: 'Server AI key (GROQ_API_KEY) is not configured by the developer.',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = explainRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid request payload.' },
      { status: 400 }
    );
  }

  const { conceptId, mode, question } = parsed.data;
  const concept = CONCEPT_MAP[conceptId];
  if (!concept) {
    return NextResponse.json({ error: 'Unknown concept ID.' }, { status: 404 });
  }

  const { user } = await getVerifiedServerUser();
  const rateKey =
    user?.id ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'local';
  if (isRateLimited(rateKey)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  const modeInstructions =
    mode === 'intuition'
      ? 'Explain what it is first in plain English with geometric intuition before formal symbols.'
      : mode === 'exam'
        ? 'Provide clear mathematical reasoning, key derivation steps, and pitfalls.'
        : 'Balance clear mathematical intuition with how ML algorithms use it.';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14_000);

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.3,
        max_tokens: 450,
        messages: [
          {
            role: 'system',
            content: `You are a concise mathematics-to-ML tutor. Concept: "${concept.title}" (${concept.domain}). ${modeInstructions} If the student proposes their own valid or better approach to solving a problem, explicitly acknowledge it, validate why it works, and build on their approach rather than forcing only one rigid method. Keep answers under 180 words.`,
          },
          {
            role: 'user',
            content: question,
          },
        ],
      }),
    });

    if (res.status === 429) {
      return NextResponse.json(
        { error: 'AI provider rate limit reached. Try again in a moment.' },
        { status: 429 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `AI provider returned HTTP ${res.status}.` },
        { status: 502 }
      );
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const answer = payload.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return NextResponse.json(
        { error: 'AI provider returned an empty response.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      answer,
      model: payload.model ?? 'llama-3.3-70b-versatile',
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json({ error: 'AI request timed out after 14s.' }, { status: 504 });
    }
    return NextResponse.json({ error: 'Failed to reach AI provider.' }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
