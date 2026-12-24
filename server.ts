import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  attachOptionalAuth,
  requireAdmin,
  requireAuth,
  type AuthedRequest,
} from './server/auth.ts';
import {
  appendMessagesToChat,
  createSkill,
  createUserChat,
  deleteSkill,
  deleteUserChat,
  exportUserChats,
  getAdminOverviewStats,
  getAdminSettings,
  getPublicConfig,
  getQuotaStatusForGuest,
  getQuotaStatusForUser,
  getResolvedGatewayConfig,
  getUserChat,
  isSafeExternalUrl,
  listAllSkills,
  listAllUsers,
  listUserChats,
  recordUsageLog,
  refundQuota,
  renameUserChat,
  reserveQuota,
  setMessageFeedback,
  updateAdminSettings,
  updateSkill,
  updateUserAdminFields,
} from './server/store.ts';
import { ready } from './server/db.ts';
import type { ChatMessage, RouteMode } from './src/types.ts';

// server.ts runs from the root in development and from dist-server/ in production.
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = fs.existsSync(path.join(here, 'package.json')) ? here : path.dirname(here);

function sanitizeMode(input: unknown): RouteMode {
  if (input === 'fast' || input === 'deep' || input === 'auto') return input;
  return 'auto';
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health & stream check endpoints. The address fields only show visitors their own connection.
  app.get('/api/health', async (req, res) => {
    const database = await ready().then(() => 'ok', () => 'unavailable');
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      app: 'tariq-ai',
      database,
      yourIp: req.ip,
      proxyChain: String(req.headers['x-forwarded-for'] || '').split(',').filter(Boolean).length,
    });
  });

  app.get('/api/stream-test', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    let i = 1;
    const interval = setInterval(() => {
      if (i > 5 || res.writableEnded) {
        clearInterval(interval);
        res.end();
        return;
      }
      res.write(`data: ${i}\n\n`);
      i++;
    }, 300);
    req.on('close', () => clearInterval(interval));
  });

  // Public bootstrap (config, enabled skills, quota, current user if signed in)
  app.get('/api/bootstrap', attachOptionalAuth, async (req: AuthedRequest, res) => {
    const config = await getPublicConfig();
    const user = req.user || null;
    const quota = user
      ? await getQuotaStatusForUser(user)
      : await getQuotaStatusForGuest(req.guestId || 'anon');

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      config,
      quota,
      user,
      isAdmin: Boolean(user && user.role === 'admin'),
    });
  });

  // Authenticated user profile
  app.get('/api/me', requireAuth, async (req: AuthedRequest, res) => {
    const user = req.user!;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      user,
      quota: await getQuotaStatusForUser(user),
      isAdmin: user.role === 'admin',
    });
  });

  // User chat history endpoints (strict ownership isolation)
  app.get('/api/chats', requireAuth, async (req: AuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ chats: await listUserChats(req.user!.uid) });
  });

  app.get('/api/chats/export/all', requireAuth, async (req: AuthedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      exportedAt: new Date().toISOString(),
      userId: req.user!.uid,
      chats: await exportUserChats(req.user!.uid),
    });
  });

  app.get('/api/chats/:id', requireAuth, async (req: AuthedRequest, res) => {
    const chatId = String(req.params.id || '');
    const chat = await getUserChat(req.user!.uid, chatId);
    if (!chat) {
      res.status(404).json({ error: { code: 'not_found', message: 'চ্যাটটি পাওয়া যায়নি।' } });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ chat });
  });

  app.post('/api/chats', requireAuth, async (req: AuthedRequest, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title : undefined;
    const chat = await createUserChat(req.user!.uid, title);
    res.status(201).json({ chat });
  });

  app.patch('/api/chats/:id', requireAuth, async (req: AuthedRequest, res) => {
    const chatId = String(req.params.id || '');
    const title = typeof req.body?.title === 'string' ? req.body.title : '';
    if (!title.trim()) {
      res.status(400).json({ error: { code: 'invalid_title', message: 'সঠিক শিরোনাম দিন।' } });
      return;
    }
    const chat = await renameUserChat(req.user!.uid, chatId, title);
    if (!chat) {
      res.status(404).json({ error: { code: 'not_found', message: 'চ্যাটটি পাওয়া যায়নি।' } });
      return;
    }
    res.json({ chat });
  });

  app.delete('/api/chats/:id', requireAuth, async (req: AuthedRequest, res) => {
    const chatId = String(req.params.id || '');
    const ok = await deleteUserChat(req.user!.uid, chatId);
    if (!ok) {
      res.status(404).json({ error: { code: 'not_found', message: 'চ্যাটটি পাওয়া যায়নি।' } });
      return;
    }
    res.json({ deleted: true });
  });

  app.post('/api/chats/:id/messages/:msgId/feedback', requireAuth, async (req: AuthedRequest, res) => {
    const chatId = String(req.params.id || '');
    const msgId = String(req.params.msgId || '');
    const raw = req.body?.feedback;
    const feedback = raw === 'up' || raw === 'down' ? raw : null;
    const ok = await setMessageFeedback(req.user!.uid, chatId, msgId, feedback);
    if (!ok) {
      res.status(404).json({ error: { code: 'not_found', message: 'মেসেজটি পাওয়া যায়নি।' } });
      return;
    }
    res.json({ saved: true, feedback });
  });

  // Streaming AI Chat Route (enforces guest 3-msg daily cap, user cap, budget stop, and safe error refund)
  app.post('/api/chat', attachOptionalAuth, async (req: AuthedRequest, res) => {
    const startedAt = Date.now();
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const mode = sanitizeMode(req.body?.mode);
    const chatId = typeof req.body?.chatId === 'string' ? req.body.chatId : undefined;
    const rawHistory: unknown[] = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!rawMessage) {
      res.status(400).json({ error: { code: 'empty_message', message: 'অনুগ্রহ করে একটি প্রশ্ন লিখুন।' } });
      return;
    }
    if (rawMessage.length > 6000) {
      res.status(400).json({ error: { code: 'message_too_long', message: 'প্রশ্নটি অনেক বড়। একটু ছোট করে লিখুন।' } });
      return;
    }

    const reservation = await reserveQuota({ user: req.user, guestId: req.guestId, networkId: req.networkId });
    if (!reservation.allowed) {
      if (reservation.code === 'login_required') {
        res.status(401).json({
          error: {
            code: 'login_required',
            message: 'আপনার আজকের ফ্রি মেসেজ শেষ হয়েছে। চালিয়ে যেতে Google দিয়ে লগইন করুন।',
          },
          quota: reservation.quota,
        });
        return;
      }
      if (reservation.code === 'banned') {
        res.status(403).json({
          error: { code: 'banned', message: 'আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ আছে।' },
          quota: reservation.quota,
        });
        return;
      }
      if (reservation.code === 'maintenance') {
        res.status(503).json({
          error: { code: 'maintenance', message: 'সাইটে আপডেটের কাজ চলছে। একটু পরে চেষ্টা করুন।' },
          quota: reservation.quota,
        });
        return;
      }
      if (reservation.code === 'budget_exceeded') {
        res.status(429).json({
          error: { code: 'budget_exceeded', message: 'এই মাসের ফ্রি বাজেট শেষ হয়ে গেছে। পরের মাসে আবার চালু হবে।' },
          quota: reservation.quota,
        });
        return;
      }
      res.status(429).json({
        error: { code: 'quota_exceeded', message: 'আজকের মেসেজ লিমিট শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।' },
        quota: reservation.quota,
      });
      return;
    }

    const safeHistory = rawHistory
      .slice(-10)
      .filter((h: unknown): h is { role: string; text: string } => {
        if (!h || typeof h !== 'object') return false;
        const item = h as Record<string, unknown>;
        return (item.role === 'user' || item.role === 'assistant') && typeof item.text === 'string';
      })
      .map((h) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        text: h.text.slice(0, 3000),
      }));

    const gw = await getResolvedGatewayConfig();
    const targetModel =
      mode === 'fast' ? gw.fastModel : mode === 'deep' ? gw.deepModel : gw.defaultModel;
    const modeLabel =
      mode === 'fast'
        ? `Router · Fast (${targetModel})`
        : mode === 'deep'
          ? `Router · Deep (${targetModel})`
          : `Router · Auto (${targetModel})`;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    sendEvent({ type: 'meta', model: modeLabel, mode, quota: reservation.quota });

    const abortController = new AbortController();
    let clientLeft = false;
    res.on('close', () => {
      if (res.writableEnded) return;
      clientLeft = true;
      abortController.abort();
    });

    let fullReply = '';
    let usedModel = modeLabel;
    let providerSucceeded = false;

    // 1. Try configured OpenAI-compatible AI Gateway
    if (gw.apiKey && isSafeExternalUrl(gw.baseUrl)) {
      const timeoutId = setTimeout(() => abortController.abort(), 90_000);
      try {
        const messages = [
          { role: 'system', content: gw.systemPrompt },
          ...safeHistory.map((h) => ({ role: h.role, content: h.text })),
          { role: 'user', content: rawMessage },
        ];

        const upstream = await fetch(`${gw.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${gw.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: targetModel,
            messages,
            max_tokens: gw.maxTokens,
            stream: true,
          }),
          signal: abortController.signal,
        });

        if (!upstream.ok) {
          throw new Error(`Gateway HTTP ${upstream.status}`);
        }

        const reader = upstream.body?.getReader();
        if (!reader) throw new Error('Gateway body unavailable');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(':') || trimmed === 'data: [DONE]') continue;
            if (!trimmed.startsWith('data: ')) continue;
            try {
              const json = JSON.parse(trimmed.slice(6)) as {
                model?: string;
                choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
              };
              if (json.model) {
                usedModel = json.model;
              }
              const delta =
                json.choices?.[0]?.delta?.content ??
                json.choices?.[0]?.message?.content ??
                '';
              if (delta) {
                fullReply += delta;
                sendEvent({ type: 'chunk', text: delta });
              }
            } catch {
              // ignore malformed stream line
            }
          }
        }

        clearTimeout(timeoutId);
        if (fullReply.trim().length > 0) {
          providerSucceeded = true;
        }
      } catch (err) {
        clearTimeout(timeoutId);
        console.warn('Gateway request failed:', err instanceof Error ? err.message : 'unknown');
      }
    }

    // 2. Optional server-side Gemini fallback when configured in env and gateway hasn't emitted text
    if (!providerSucceeded && fullReply.length === 0 && process.env.GEMINI_API_KEY?.trim()) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
        const geminiModel = mode === 'deep' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
        usedModel = geminiModel;
        sendEvent({ type: 'meta', model: geminiModel, mode, quota: reservation.quota });

        const stream = await ai.models.generateContentStream({
          model: geminiModel,
          contents: [
            ...safeHistory.map((h) => ({
              role: h.role === 'user' ? 'user' : 'model',
              parts: [{ text: h.text }],
            })),
            { role: 'user', parts: [{ text: rawMessage }] },
          ],
          config: {
            maxOutputTokens: gw.maxTokens,
            systemInstruction: gw.systemPrompt,
          },
        });

        for await (const chunk of stream) {
          if (abortController.signal.aborted) break;
          if (chunk.text) {
            fullReply += chunk.text;
            sendEvent({ type: 'chunk', text: chunk.text });
          }
        }
        if (fullReply.trim().length > 0) {
          providerSucceeded = true;
        }
      } catch (err) {
        console.warn('Gemini fallback failed:', err instanceof Error ? err.message : 'unknown');
      }
    }

    // 3. Handle failure cleanly: refund quota & return plain Bangla error
    if (!providerSucceeded && fullReply.length === 0) {
      // No refund when the visitor closed the page: the provider may already have charged for the call.
      if (clientLeft) return;
      const refunded = await refundQuota({ user: req.user, guestId: req.guestId, networkId: req.networkId });
      const msg =
        gw.source === 'none' && !process.env.GEMINI_API_KEY?.trim()
          ? 'এআই সার্ভার কী এখনো সেট করা হয়নি। অ্যাডমিন প্যানেল থেকে Base URL ও API Key সেট করুন অথবা সার্ভারে UNIFIED_API_KEY যোগ করুন।'
          : 'এই মুহূর্তে এআই সার্ভারে সংযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।';
      sendEvent({ type: 'error', message: msg, quota: refunded });
      res.end();
      return;
    }

    const latencyMs = Date.now() - startedAt;
    const estTokens = estimateTokens(rawMessage) + estimateTokens(fullReply);

    await recordUsageLog({
      actorType: req.user ? 'user' : 'guest',
      actorId: req.user ? req.user.uid : req.guestId || 'anon',
      mode,
      model: usedModel,
      estimatedTokens: estTokens,
      latencyMs,
    });

    let savedChatId: string | undefined;
    let assistantMsgId = crypto.randomUUID();

    if (req.user) {
      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text: rawMessage,
        mode,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        text: fullReply,
        model: usedModel,
        mode,
        feedback: null,
        createdAt: now,
      };
      const saved = await appendMessagesToChat(req.user.uid, chatId, userMsg, assistantMsg);
      savedChatId = saved.id;
    }

    sendEvent({
      type: 'done',
      model: usedModel,
      chatId: savedChatId,
      messageId: assistantMsgId,
      quota: reservation.quota,
    });
    res.end();
  });

  // Owner / Admin Routes (strict Firebase ID token + server-side role === 'admin')
  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ stats: await getAdminOverviewStats() });
  });

  app.get('/api/admin/settings', requireAuth, requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ settings: await getAdminSettings() });
  });

  app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
    const result = await updateAdminSettings((req.body || {}) as Record<string, unknown>);
    if (result.error) {
      res.status(400).json({ error: { code: 'invalid_settings', message: result.error } });
      return;
    }
    res.json({ settings: result.settings });
  });

  app.post('/api/admin/test-gateway', requireAuth, requireAdmin, async (_req, res) => {
    const gw = await getResolvedGatewayConfig();
    if (!gw.apiKey) {
      res.status(400).json({ ok: false, message: 'No API key configured on the server.' });
      return;
    }
    if (!isSafeExternalUrl(gw.baseUrl)) {
      res.status(400).json({ ok: false, message: 'Gateway URL is invalid or blocked.' });
      return;
    }
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      const resp = await fetch(`${gw.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${gw.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: gw.fastModel || 'auto:fast',
          messages: [{ role: 'user', content: 'Say OK' }],
          max_tokens: 16,
          stream: false,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const latencyMs = Date.now() - start;
      if (!resp.ok) {
        res.json({ ok: false, status: resp.status, latencyMs, message: `Gateway responded with HTTP ${resp.status}.` });
        return;
      }
      const data = (await resp.json()) as { model?: string };
      res.json({
        ok: true,
        status: resp.status,
        latencyMs,
        model: data.model || gw.fastModel,
        message: `Connected successfully in ${latencyMs} ms.`,
      });
    } catch (err) {
      res.json({
        ok: false,
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : 'Connection failed.',
      });
    }
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ users: await listAllUsers() });
  });

  app.patch('/api/admin/users/:uid', requireAuth, requireAdmin, async (req: AuthedRequest, res) => {
    const targetUid = String(req.params.uid || '');
    const result = await updateUserAdminFields(targetUid, req.user!.uid, req.body || {});
    if (result.error) {
      res.status(400).json({ error: { code: 'update_failed', message: result.error } });
      return;
    }
    res.json({ user: result.user });
  });

  app.get('/api/admin/skills', requireAuth, requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ skills: await listAllSkills() });
  });

  app.post('/api/admin/skills', requireAuth, requireAdmin, async (req, res) => {
    const result = await createSkill(req.body || {});
    if (result.error) {
      res.status(400).json({ error: { code: 'invalid_skill', message: result.error } });
      return;
    }
    res.status(201).json({ skill: result.skill });
  });

  app.patch('/api/admin/skills/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = String(req.params.id || '');
    const result = await updateSkill(id, req.body || {});
    if (result.error) {
      res.status(404).json({ error: { code: 'not_found', message: result.error } });
      return;
    }
    res.json({ skill: result.skill });
  });

  app.delete('/api/admin/skills/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = String(req.params.id || '');
    const ok = await deleteSkill(id);
    if (!ok) {
      res.status(404).json({ error: { code: 'not_found', message: 'Skill not found.' } });
      return;
    }
    res.json({ deleted: true });
  });

  // Unknown API paths answer JSON, not the page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Not found.' } });
  });

  // Vite middleware integration for development
  if (process.env.NODE_ENV === 'development') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(ROOT, 'dist')));
    app.use((_req, res) => {
      res.sendFile(path.join(ROOT, 'dist', 'index.html'));
    });
  }

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Request failed:', err.message);
    if (res.headersSent) {
      res.end();
      return;
    }
    res.status(503).json({ error: { code: 'server_error', message: 'সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।' } });
  });

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tariq AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
