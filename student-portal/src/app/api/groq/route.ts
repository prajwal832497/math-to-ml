import { NextRequest, NextResponse } from 'next/server';
import { TOPIC_NODES } from '@/data/curriculum';
import {
  buildAdaptiveLessonUserPrompt,
  buildExplainBackUserPrompt,
  buildTutorSystemPrompt,
  DEFAULT_GROQ_MODEL,
  isAllowedGroqModel,
} from '@/lib/groqPrompt';
import { CapabilityLevel, CapabilityProfile, TutorMode } from '@/types/portal';

export const dynamic = 'force-dynamic';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 25_000;

const VALID_LEVELS = new Set<CapabilityLevel>(['Beginner', 'Intermediate', 'Advanced']);
const VALID_MODES = new Set<TutorMode>(['lesson', 'qa', 'explain-back']);

function isCapabilityProfile(value: unknown): value is CapabilityProfile {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.topicId === 'string' &&
    typeof obj.score === 'number' &&
    typeof obj.total === 'number' &&
    typeof obj.percentage === 'number' &&
    typeof obj.level === 'string' &&
    VALID_LEVELS.has(obj.level as CapabilityLevel) &&
    Array.isArray(obj.weakConcepts) &&
    Array.isArray(obj.strongConcepts)
  );
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function sanitizeMessages(value: unknown): IncomingMessage[] {
  if (!Array.isArray(value)) return [];
  const clean: IncomingMessage[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) continue;
    const msg = item as Record<string, unknown>;
    if (
      (msg.role === 'user' || msg.role === 'assistant') &&
      typeof msg.content === 'string' &&
      msg.content.trim().length > 0
    ) {
      clean.push({
        role: msg.role,
        content: msg.content.trim(),
      });
    }
  }
  return clean;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: { code: 'INVALID_REQUEST', message: 'Request body must be a JSON object.' } },
        { status: 400 }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'Malformed JSON request body.' } },
      { status: 400 }
    );
  }

  const topicId = typeof body.topicId === 'string' ? body.topicId : '';
  const topic = TOPIC_NODES.find((node) => node.id === topicId);
  if (!topic) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: `Unknown topicId: "${topicId}".` } },
      { status: 400 }
    );
  }

  if (!isCapabilityProfile(body.capabilityProfile)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_REQUEST',
          message: 'A valid Quiz 1 capabilityProfile is required to calibrate the AI tutor.',
        },
      },
      { status: 400 }
    );
  }
  const capabilityProfile = body.capabilityProfile;

  const mode: TutorMode =
    typeof body.mode === 'string' && VALID_MODES.has(body.mode as TutorMode)
      ? (body.mode as TutorMode)
      : 'qa';

  const explainBackText =
    typeof body.explainBackText === 'string' ? body.explainBackText : undefined;

  // Resolve API key strictly in contract order: header -> server env -> public env
  const resolvedKey =
    req.headers.get('x-groq-api-key')?.trim() ||
    process.env.GROQ_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim() ||
    '';

  if (!resolvedKey) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_API_KEY',
          message:
            'No Groq API key configured. Set GROQ_API_KEY on the server or enter your live Groq API key in the tutor settings.',
        },
      },
      { status: 400 }
    );
  }

  const selectedModel = isAllowedGroqModel(body.model)
    ? body.model
    : DEFAULT_GROQ_MODEL;

  const systemPrompt = buildTutorSystemPrompt(
    topic,
    capabilityProfile,
    mode,
    explainBackText
  );

  const incomingMessages = sanitizeMessages(body.messages);
  if (incomingMessages.length === 0) {
    if (mode === 'lesson') {
      incomingMessages.push({
        role: 'user',
        content: buildAdaptiveLessonUserPrompt(topic, capabilityProfile),
      });
    } else if (mode === 'explain-back' && explainBackText?.trim()) {
      incomingMessages.push({
        role: 'user',
        content: buildExplainBackUserPrompt(topic, explainBackText),
      });
    } else {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_REQUEST',
            message: 'At least one user message is required.',
          },
        },
        { status: 400 }
      );
    }
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resolvedKey}`,
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: 'system', content: systemPrompt },
          ...incomingMessages,
        ],
        temperature: mode === 'explain-back' ? 0.3 : 0.45,
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutHandle);
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));

    if (isAbort) {
      return NextResponse.json(
        {
          error: {
            code: 'GROQ_TIMEOUT',
            message: 'Groq API request timed out after 25 seconds. Please retry.',
          },
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'GROQ_UNREACHABLE',
          message: 'Unable to reach Groq API (api.groq.com). Verify internet connectivity and retry.',
        },
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  let upstreamPayload: Record<string, unknown> | null = null;
  try {
    upstreamPayload = (await upstreamRes.json()) as Record<string, unknown>;
  } catch {
    upstreamPayload = null;
  }

  if (!upstreamRes.ok) {
    const upstreamErr =
      upstreamPayload &&
      typeof upstreamPayload.error === 'object' &&
      upstreamPayload.error !== null
        ? (upstreamPayload.error as Record<string, unknown>)
        : null;
    const upstreamMsg =
      upstreamErr && typeof upstreamErr.message === 'string'
        ? upstreamErr.message
        : '';

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_API_KEY',
            message:
              upstreamMsg ||
              'Groq rejected the API key as invalid or unauthorized. Update your Groq API key and try again.',
          },
        },
        { status: 401 }
      );
    }

    if (upstreamRes.status === 429) {
      const retryHeader = upstreamRes.headers.get('retry-after');
      const parsedRetry = retryHeader ? Number.parseInt(retryHeader, 10) : NaN;
      const retryAfterSeconds =
        Number.isFinite(parsedRetry) && parsedRetry > 0 ? parsedRetry : undefined;

      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message:
              upstreamMsg ||
              'Groq API rate limit reached. Wait a moment or switch to openai/gpt-oss-20b.',
            ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
          },
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'GROQ_UPSTREAM_ERROR',
          message:
            upstreamMsg || `Groq API request failed with HTTP ${upstreamRes.status}.`,
        },
      },
      { status: 502 }
    );
  }

  const choices = Array.isArray(upstreamPayload?.choices)
    ? upstreamPayload.choices
    : [];
  const firstChoice =
    choices[0] && typeof choices[0] === 'object'
      ? (choices[0] as Record<string, unknown>)
      : null;
  const assistantMessage =
    firstChoice?.message && typeof firstChoice.message === 'object'
      ? (firstChoice.message as Record<string, unknown>)
      : null;
  const content =
    assistantMessage && typeof assistantMessage.content === 'string'
      ? assistantMessage.content.trim()
      : '';

  if (!content) {
    return NextResponse.json(
      {
        error: {
          code: 'GROQ_EMPTY_RESPONSE',
          message: 'Groq API returned an empty response. Please retry.',
        },
      },
      { status: 502 }
    );
  }

  const returnedModel =
    typeof upstreamPayload?.model === 'string'
      ? upstreamPayload.model
      : selectedModel;

  return NextResponse.json({
    content,
    model: returnedModel,
    usage: upstreamPayload?.usage,
    appliedContext: {
      topicId: topic.id,
      level: capabilityProfile.level,
      score: capabilityProfile.score,
      total: capabilityProfile.total,
      weakConcepts: capabilityProfile.weakConcepts,
    },
  });
}
