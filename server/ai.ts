import { GoogleGenAI } from '@google/genai';
import { resolvesToPublicAddress } from './store.ts';
import type { RouteMode } from '../src/types.ts';

export interface AnswerRequest {
  gateway: { baseUrl: string; apiKey: string; maxTokens: number; systemPrompt: string };
  model: string;
  /** Used for the second attempt when `model` fails with a temporary error. */
  fallbackModel: string;
  modelLabel: string;
  mode: RouteMode;
  history: Array<{ role: string; text: string }>;
  message: string;
  /** Aborted when the visitor leaves. */
  signal: AbortSignal;
  onModel: (model: string) => void;
  onText: (text: string) => void;
}

export interface Answer {
  /** Empty when no provider answered. */
  text: string;
  model: string;
}

const GATEWAY_TIMEOUT_MS = 90_000;
const RETRY_DELAY_MS = 700;
const AVOID_MS = 5 * 60_000;

// Models that just failed, and until when to start with the fallback instead, so visitors do not wait for the same failure.
const avoidUntil = new Map<string, number>();

class GatewayError extends Error {
  readonly temporary: boolean;
  constructor(message: string, temporary = false) {
    super(message);
    this.temporary = temporary;
  }
}

async function streamGateway(req: AnswerRequest, model: string, answer: Answer): Promise<void> {
  const { gateway } = req;
  if (!(await resolvesToPublicAddress(gateway.baseUrl))) throw new GatewayError('Gateway address is not public https');

  const upstream = await fetch(`${gateway.baseUrl}/chat/completions`, {
    method: 'POST',
    redirect: 'error', // never carry the key to another address
    headers: { Authorization: `Bearer ${gateway.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: gateway.systemPrompt },
        ...req.history.map((h) => ({ role: h.role, content: h.text })),
        { role: 'user', content: req.message },
      ],
      max_tokens: gateway.maxTokens,
      stream: true,
    }),
    signal: AbortSignal.any([req.signal, AbortSignal.timeout(GATEWAY_TIMEOUT_MS)]),
  });
  if (!upstream.ok) {
    await upstream.body?.cancel().catch(() => {});
    throw new GatewayError(`Gateway HTTP ${upstream.status}`, [502, 503, 504].includes(upstream.status));
  }
  if (!upstream.body) throw new GatewayError('Gateway body unavailable');

  const readLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:') || trimmed === 'data: [DONE]') return;
    try {
      const json = JSON.parse(trimmed.slice(5)) as {
        model?: string;
        choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
      };
      if (json.model) answer.model = json.model;
      const text = json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content ?? '';
      if (text) {
        answer.text += text;
        req.onText(text);
      }
    } catch {
      // ignore malformed stream line
    }
  };

  const decoder = new TextDecoder();
  let buffer = '';
  const reader = upstream.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    lines.forEach(readLine);
  }
  readLine(buffer);
}

async function streamGemini(req: AnswerRequest, answer: Answer, apiKey: string): Promise<void> {
  answer.model = req.mode === 'deep' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
  req.onModel(answer.model);
  const stream = await new GoogleGenAI({ apiKey }).models.generateContentStream({
    model: answer.model,
    contents: [
      ...req.history.map((h) => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: req.message }] },
    ],
    config: { maxOutputTokens: req.gateway.maxTokens, systemInstruction: req.gateway.systemPrompt },
  });
  for await (const chunk of stream) {
    if (req.signal.aborted) return;
    if (chunk.text) {
      answer.text += chunk.text;
      req.onText(chunk.text);
    }
  }
}

/**
 * Two attempts at most, and never a second one after text has reached the visitor.
 * The second attempt is Gemini when its key is set, otherwise the gateway's fallback model
 * after a temporary error (502, 503, 504).
 */
export async function streamAnswer(req: AnswerRequest): Promise<Answer> {
  const answer: Answer = { text: '', model: req.modelLabel };
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (req.gateway.apiKey) {
    let model = (avoidUntil.get(req.model) ?? 0) > Date.now() ? req.fallbackModel : req.model;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await streamGateway(req, model, answer);
        break;
      } catch (err) {
        console.warn('Gateway request failed:', err instanceof Error ? err.message : 'unknown');
        const temporary = err instanceof GatewayError && err.temporary;
        if (temporary && model !== req.fallbackModel) avoidUntil.set(model, Date.now() + AVOID_MS);
        if (!temporary || geminiKey || req.signal.aborted) break;
        model = req.fallbackModel;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        if (req.signal.aborted) break;
      }
    }
  }

  if (!answer.text && geminiKey && !req.signal.aborted) {
    try {
      await streamGemini(req, answer, geminiKey);
    } catch (err) {
      console.warn('Gemini fallback failed:', err instanceof Error ? err.name : 'unknown');
    }
  }
  return answer;
}
