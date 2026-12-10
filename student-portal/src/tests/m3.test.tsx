import React from 'react';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TOPIC_NODES, getTopicById } from '@/data/curriculum';
import { PortalProvider } from '@/context/PortalContext';
import {
  buildTutorSystemPrompt,
  DEFAULT_GROQ_MODEL,
  GROQ_MODELS,
} from '@/lib/groqPrompt';
import { GET as getGroqStatus } from '@/app/api/groq/status/route';
import { POST as postGroq } from '@/app/api/groq/route';
import { GroqTutorPanel } from '@/components/tutor/GroqTutorPanel';
import { InteractiveSimulator } from '@/components/studio/InteractiveSimulator';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import type { CapabilityProfile } from '@/types/portal';

const SAMPLE_BEGINNER_PROFILE: CapabilityProfile = {
  topicId: 'gradient-descent',
  score: 1,
  total: 5,
  percentage: 20,
  level: 'Beginner',
  weakConcepts: ['Chain rule', 'Matrix transpose .T'],
  strongConcepts: ['Learning rate sign'],
  timeSpentSeconds: 180,
  submittedVia: 'manual',
  completedAt: '2026-12-09T09:00:00Z',
};

const SAMPLE_ADVANCED_PROFILE: CapabilityProfile = {
  topicId: 'eigenvalues-pca',
  score: 5,
  total: 5,
  percentage: 100,
  level: 'Advanced',
  weakConcepts: [],
  strongConcepts: ['Dot product projections', 'Covariance centering', 'Symmetric eigh'],
  timeSpentSeconds: 95,
  submittedVia: 'manual',
  completedAt: '2026-12-09T09:05:00Z',
};

function renderWithPortal(ui: React.ReactElement) {
  return render(<PortalProvider>{ui}</PortalProvider>);
}

describe('buildTutorSystemPrompt', () => {
  it('embeds topic details and Beginner Quiz 1 CapabilityProfile with scaffolding instructions', () => {
    const topic = getTopicById('gradient-descent');
    const prompt = buildTutorSystemPrompt(topic, SAMPLE_BEGINNER_PROFILE, 'lesson');

    expect(prompt).toContain(topic.title);
    expect(prompt).toContain(topic.summary);
    expect(prompt).toContain('Beginner');
    expect(prompt).toContain('1/5 (20%)');
    expect(prompt).toContain('Chain rule, Matrix transpose .T');
    expect(prompt).toContain('Learning rate sign');
    expect(prompt).toMatch(/intuition|step-by-step|scaffolding/i);
    expect(prompt).toContain('ADAPTIVE LESSON');
  });

  it('tailors pedagogy for Intermediate and Advanced profiles and Explain-It-Back checkpoints', () => {
    const pcaTopic = getTopicById('eigenvalues-pca');
    const intermediatePrompt = buildTutorSystemPrompt(
      pcaTopic,
      { ...SAMPLE_ADVANCED_PROFILE, level: 'Intermediate', score: 3, percentage: 60 },
      'qa'
    );
    expect(intermediatePrompt).toContain('Intermediate');
    expect(intermediatePrompt).toContain('NumPy');

    const advancedPrompt = buildTutorSystemPrompt(
      pcaTopic,
      SAMPLE_ADVANCED_PROFILE,
      'explain-back',
      'We center X first and take top k eigenvectors.'
    );
    expect(advancedPrompt).toContain('Advanced');
    expect(advancedPrompt).toContain('mathematical rigor');
    expect(advancedPrompt).toContain('We center X first and take top k eigenvectors.');
    expect(advancedPrompt).toContain(pcaTopic.explainBack.checkpoints[0].label);
  });
});

describe('Groq API routes (/api/groq/status & /api/groq)', () => {
  const originalGroqKey = process.env.GROQ_API_KEY;
  const originalPublicGroqKey = process.env.NEXT_PUBLIC_GROQ_API_KEY;

  beforeEach(() => {
    delete process.env.GROQ_API_KEY;
    delete process.env.NEXT_PUBLIC_GROQ_API_KEY;
  });

  afterEach(() => {
    if (originalGroqKey !== undefined) {
      process.env.GROQ_API_KEY = originalGroqKey;
    } else {
      delete process.env.GROQ_API_KEY;
    }
    if (originalPublicGroqKey !== undefined) {
      process.env.NEXT_PUBLIC_GROQ_API_KEY = originalPublicGroqKey;
    } else {
      delete process.env.NEXT_PUBLIC_GROQ_API_KEY;
    }
    vi.restoreAllMocks();
  });

  it('GET /api/groq/status reflects server env key presence and allowed models', async () => {
    const res1 = await getGroqStatus();
    const json1 = await res1.json();
    expect(res1.status).toBe(200);
    expect(json1).toEqual({
      hasServerKey: false,
      defaultModel: DEFAULT_GROQ_MODEL,
      availableModels: [...GROQ_MODELS],
    });

    process.env.GROQ_API_KEY = 'gsk_server_test';
    const res2 = await getGroqStatus();
    const json2 = await res2.json();
    expect(json2.hasServerKey).toBe(true);
  });

  it('POST /api/groq returns 400 MISSING_API_KEY with zero fake fallback when key is missing', async () => {
    const req = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'lesson',
        messages: [{ role: 'user', content: 'Teach me gradient descent' }],
      }),
    });

    const res = await postGroq(req);
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json.error?.code).toBe('MISSING_API_KEY');
    expect(json.content).toBeUndefined();
  });

  it('POST /api/groq maps upstream 401 to INVALID_API_KEY and 429 to RATE_LIMITED', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Invalid API Key' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const req401 = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-groq-api-key': 'gsk_bad',
      },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'qa',
        messages: [{ role: 'user', content: 'Why minus alpha?' }],
      }),
    });

    const res401 = await postGroq(req401);
    const json401 = await res401.json();
    expect(res401.status).toBe(401);
    expect(json401.error?.code).toBe('INVALID_API_KEY');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '12' },
      })
    );

    const req429 = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-groq-api-key': 'gsk_rate_limited',
      },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'qa',
        messages: [{ role: 'user', content: 'Why minus alpha?' }],
      }),
    });

    const res429 = await postGroq(req429);
    const json429 = await res429.json();
    expect(res429.status).toBe(429);
    expect(json429.error?.code).toBe('RATE_LIMITED');
    expect(json429.error?.retryAfterSeconds).toBe(12);
  });

  it('POST /api/groq maps network abort to 504 GROQ_TIMEOUT and network failure to 502 GROQ_UNREACHABLE', async () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abortErr);

    const reqTimeout = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-groq-api-key': 'gsk_ok' },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'qa',
        messages: [{ role: 'user', content: 'Hello' }],
      }),
    });

    const resTimeout = await postGroq(reqTimeout);
    expect(resTimeout.status).toBe(504);
    expect((await resTimeout.json()).error?.code).toBe('GROQ_TIMEOUT');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const reqNet = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-groq-api-key': 'gsk_ok' },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'qa',
        messages: [{ role: 'user', content: 'Hello' }],
      }),
    });

    const resNet = await postGroq(reqNet);
    expect(resNet.status).toBe(502);
    expect((await resNet.json()).error?.code).toBe('GROQ_UNREACHABLE');
  });

  it('POST /api/groq forwards calibrated system prompt containing level & weakConcepts to api.groq.com', async () => {
    process.env.GROQ_API_KEY = 'gsk_env_fallback';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: 'openai/gpt-oss-120b',
          usage: { total_tokens: 120 },
          choices: [
            {
              message: {
                role: 'assistant',
                content: 'Here is a Beginner lesson addressing Chain rule.',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const req = new NextRequest('http://localhost:3000/api/groq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-groq-api-key': 'gsk_header_override',
      },
      body: JSON.stringify({
        topicId: 'gradient-descent',
        capabilityProfile: SAMPLE_BEGINNER_PROFILE,
        mode: 'lesson',
        model: 'openai/gpt-oss-120b',
        messages: [],
      }),
    });

    const res = await postGroq(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.content).toContain('Beginner lesson');
    expect(json.appliedContext).toEqual({
      topicId: 'gradient-descent',
      level: 'Beginner',
      score: 1,
      total: 5,
      weakConcepts: ['Chain rule', 'Matrix transpose .T'],
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer gsk_header_override'
    );

    const sentBody = JSON.parse(String(init?.body));
    expect(sentBody.model).toBe('openai/gpt-oss-120b');
    expect(sentBody.messages[0].role).toBe('system');
    expect(sentBody.messages[0].content).toContain('Beginner');
    expect(sentBody.messages[0].content).toContain('Chain rule');
    expect(sentBody.messages[0].content).toContain('Matrix transpose .T');
  });

  it.skipIf(!process.env.GROQ_API_KEY)(
    'live Groq integration returns calibrated completion when GROQ_API_KEY is set',
    async () => {
      const req = new NextRequest('http://localhost:3000/api/groq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId: 'gradient-descent',
          capabilityProfile: SAMPLE_BEGINNER_PROFILE,
          mode: 'qa',
          model: 'openai/gpt-oss-20b',
          messages: [{ role: 'user', content: 'In one sentence, what does alpha do?' }],
        }),
      });

      const res = await postGroq(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(typeof json.content).toBe('string');
      expect(json.content.length).toBeGreaterThan(10);
      expect(json.appliedContext.level).toBe('Beginner');
    }
  );
});

describe('GroqTutorPanel & GroqApiKeyModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays Quiz 1 calibration badge, shows actionable error without fake fallback when key missing, and saves sessionStorage key via modal', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/groq/status')) {
        return new Response(
          JSON.stringify({
            hasServerKey: false,
            defaultModel: DEFAULT_GROQ_MODEL,
            availableModels: [...GROQ_MODELS],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/groq')) {
        const headers = init?.headers as Record<string, string> | undefined;
        const key = headers?.['x-groq-api-key'];
        if (!key) {
          return new Response(
            JSON.stringify({
              error: {
                code: 'MISSING_API_KEY',
                message: 'No Groq API key configured.',
              },
            }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            content: 'Live Groq response: step downhill by $-\\alpha \\nabla L$.',
            model: DEFAULT_GROQ_MODEL,
            appliedContext: {
              topicId: 'gradient-descent',
              level: 'Beginner',
              score: 1,
              total: 5,
              weakConcepts: ['Chain rule', 'Matrix transpose .T'],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    const topic = getTopicById('gradient-descent');
    renderWithPortal(
      <GroqTutorPanel topic={topic} capabilityProfile={SAMPLE_BEGINNER_PROFILE} />
    );

    const badge = screen.getByTestId('tutor-calibration-badge');
    expect(badge).toHaveTextContent('Beginner');
    expect(badge).toHaveTextContent('1/5 (20%)');
    expect(badge).toHaveTextContent('Chain rule');

    // Attempt adaptive lesson with missing key -> strict error banner, zero fake lesson
    fireEvent.click(screen.getByTestId('generate-lesson-btn'));
    const errorBanner = await screen.findByTestId('tutor-error');
    expect(errorBanner).toHaveAttribute('role', 'alert');
    expect(errorBanner).toHaveTextContent('MISSING_API_KEY');

    // Open key modal, save key to sessionStorage
    fireEvent.click(screen.getByTestId('open-api-key-btn'));
    const keyInput = screen.getByTestId('api-key-input');
    fireEvent.change(keyInput, { target: { value: 'gsk_session_live_123' } });
    fireEvent.click(screen.getByTestId('api-key-save-btn'));

    expect(window.sessionStorage.getItem('math_to_ml_groq_key')).toBe('gsk_session_live_123');

    // Send Q&A question with active session key
    const input = screen.getByTestId('tutor-input');
    fireEvent.change(input, { target: { value: 'Why subtract the gradient?' } });
    fireEvent.click(screen.getByTestId('tutor-send-btn'));

    await waitFor(() => {
      expect(screen.getByText(/Live Groq response:/i)).toBeInTheDocument();
    });

    expect(screen.queryByTestId('tutor-error')).not.toBeInTheDocument();
    const postCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/api/groq'));
    expect(postCalls.length).toBe(2);
    expect((postCalls[1][1]?.headers as Record<string, string>)['x-groq-api-key']).toBe(
      'gsk_session_live_123'
    );

    // Switch to AI Explain-It-Back tab and submit explanation
    fireEvent.click(screen.getByText(/AI Explain-It-Back/i));
    fireEvent.change(screen.getByTestId('explain-back-input'), {
      target: { value: 'Predict with X @ w, compute error, use X.T for chain rule, step opposite grad.' },
    });
    fireEvent.click(screen.getByTestId('explain-back-submit-btn'));

    await waitFor(() => {
      expect(screen.getByText(/Groq Explain-It-Back Feedback/i)).toBeInTheDocument();
    });
  });

  it('renders Retry inside tutor-error on 429 RATE_LIMITED, preserves unsent Q&A input, and succeeds when Retry returns 200', async () => {
    window.sessionStorage.setItem('math_to_ml_groq_key', 'gsk_session_retry_test');
    let groqAttempts = 0;

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/groq/status')) {
        return new Response(
          JSON.stringify({
            hasServerKey: false,
            defaultModel: DEFAULT_GROQ_MODEL,
            availableModels: [...GROQ_MODELS],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/groq')) {
        groqAttempts += 1;
        if (groqAttempts === 1) {
          return new Response(
            JSON.stringify({
              error: {
                code: 'RATE_LIMITED',
                message: 'Groq rate limit hit. Please retry shortly.',
                retryAfterSeconds: 5,
              },
            }),
            { status: 429, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            content: 'Recovered after retry: the gradient points steepest ascent.',
            model: DEFAULT_GROQ_MODEL,
            appliedContext: {
              topicId: 'gradient-descent',
              level: 'Beginner',
              score: 1,
              total: 5,
              weakConcepts: ['Chain rule', 'Matrix transpose .T'],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    const topic = getTopicById('gradient-descent');
    renderWithPortal(
      <GroqTutorPanel topic={topic} capabilityProfile={SAMPLE_BEGINNER_PROFILE} />
    );

    const input = screen.getByTestId('tutor-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Why negate the gradient?' } });
    fireEvent.click(screen.getByTestId('tutor-send-btn'));

    const errorBanner = await screen.findByTestId('tutor-error');
    expect(errorBanner).toHaveTextContent('RATE_LIMITED');
    expect(input.value).toBe('Why negate the gradient?');

    const retryBtn = within(errorBanner).getByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Recovered after retry: the gradient points steepest ascent\./i)
      ).toBeInTheDocument();
    });

    expect(screen.queryByTestId('tutor-error')).not.toBeInTheDocument();
    expect(input.value).toBe('');

    const postCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/api/groq'));
    expect(postCalls.length).toBe(2);
    expect(postCalls[0][1]?.body).toBe(postCalls[1][1]?.body);
  });
});

describe('InteractiveSimulator & MathCodeXRay', () => {
  it('renders genuine interactive simulators for all 10 topics without any Phase 2 placeholder', () => {
    for (const topic of TOPIC_NODES) {
      const { container, unmount } = render(<InteractiveSimulator topic={topic} />);
      expect(container.textContent).not.toMatch(/Simulator in Phase 2/i);
      const interactiveControls = container.querySelectorAll('input[type="range"], button');
      expect(interactiveControls.length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('renders interactive Softmax simulator updating cross-entropy loss when logits change', () => {
    const softmaxTopic = getTopicById('softmax-cross-entropy');
    render(<InteractiveSimulator topic={softmaxTopic} />);

    const sim = screen.getByTestId('softmax-simulator');
    expect(sim).toHaveTextContent(/Loss −ln\(p_y\) = 0\.417/);

    const catSlider = screen.getByLabelText('Class 0 (Cat) logit');
    fireEvent.change(catSlider, { target: { value: '6.0' } });
    expect(sim).not.toHaveTextContent(/Loss −ln\(p_y\) = 0\.417/);
  });

  it('invokes optional onAskTutor hook in MathCodeXRay', () => {
    const onAskTutor = vi.fn();
    const gdTopic = getTopicById('gradient-descent');

    renderWithPortal(<MathCodeXRay topic={gdTopic} onAskTutor={onAskTutor} />);
    const askButtons = screen.getAllByTestId('xray-ask-tutor-btn');
    expect(askButtons.length).toBeGreaterThan(0);
    fireEvent.click(askButtons[0]);
    expect(onAskTutor).toHaveBeenCalledTimes(1);
    expect(onAskTutor.mock.calls[0][0]).toContain(gdTopic.title);
  });
});
