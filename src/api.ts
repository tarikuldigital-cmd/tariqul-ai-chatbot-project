import { getCurrentIdToken } from './firebase';
import type {
  AdminOverviewStats,
  AdminSettings,
  BootstrapResponse,
  ChatSession,
  ChatSummary,
  QuotaStatus,
  RouteMode,
  Skill,
  UserProfile,
} from './types';

const GUEST_ID_KEY = 'tariq-guest-id';

function getGuestId(): string {
  try {
    let existing = localStorage.getItem(GUEST_ID_KEY);
    if (!existing || !/^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      existing = 'gid_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(GUEST_ID_KEY, existing);
    }
    return existing;
  } catch {
    return 'gid_ephemeral01';
  }
}

async function buildHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'x-guest-id': getGuestId(),
  };
  if (includeJson) headers['Content-Type'] = 'application/json';
  const token = await getCurrentIdToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export class ApiError extends Error {
  status: number;
  code: string;
  quota?: QuotaStatus;

  constructor(status: number, code: string, message: string, quota?: QuotaStatus) {
    super(message);
    this.status = status;
    this.code = code;
    this.quota = quota;
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = await buildHeaders(Boolean(options.body));
  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> | undefined) },
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
    quota?: QuotaStatus;
  } & T;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data.error?.code || 'request_failed',
      data.error?.message || 'একটু সমস্যা হয়েছে, আবার চেষ্টা করুন।',
      data.quota
    );
  }
  return data;
}

export const api = {
  bootstrap: () => requestJson<BootstrapResponse>('/api/bootstrap'),
  listChats: () => requestJson<{ chats: ChatSummary[] }>('/api/chats'),
  getChat: (id: string) => requestJson<{ chat: ChatSession }>(`/api/chats/${encodeURIComponent(id)}`),
  createChat: (title?: string) =>
    requestJson<{ chat: ChatSession }>('/api/chats', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  renameChat: (id: string, title: string) =>
    requestJson<{ chat: ChatSession }>(`/api/chats/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),
  deleteChat: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/chats/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  setFeedback: (chatId: string, msgId: string, feedback: 'up' | 'down' | null) =>
    requestJson<{ saved: boolean }>(`/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(msgId)}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    }),
  exportChats: () =>
    requestJson<{ exportedAt: string; userId: string; chats: ChatSession[] }>('/api/chats/export/all'),

  // Admin
  adminOverview: () => requestJson<{ stats: AdminOverviewStats }>('/api/admin/overview'),
  adminGetSettings: () => requestJson<{ settings: AdminSettings }>('/api/admin/settings'),
  adminUpdateSettings: (patch: Record<string, unknown>) =>
    requestJson<{ settings: AdminSettings }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  adminTestGateway: () =>
    requestJson<{ ok: boolean; status?: number; latencyMs?: number; model?: string; message: string }>(
      '/api/admin/test-gateway',
      { method: 'POST' }
    ),
  adminListUsers: () => requestJson<{ users: UserProfile[] }>('/api/admin/users'),
  adminUpdateUser: (uid: string, patch: { role?: 'user' | 'admin'; banned?: boolean; dailyLimitOverride?: number | null }) =>
    requestJson<{ user: UserProfile }>(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  adminListSkills: () => requestJson<{ skills: Skill[] }>('/api/admin/skills'),
  adminCreateSkill: (skill: Partial<Skill>) =>
    requestJson<{ skill: Skill }>('/api/admin/skills', {
      method: 'POST',
      body: JSON.stringify(skill),
    }),
  adminUpdateSkill: (id: string, patch: Partial<Skill>) =>
    requestJson<{ skill: Skill }>(`/api/admin/skills/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  adminDeleteSkill: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/admin/skills/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

export interface StreamCallbacks {
  onMeta?: (info: { model: string; quota?: QuotaStatus }) => void;
  onChunk: (text: string) => void;
  onDone: (info: { model: string; chatId?: string; messageId?: string; quota?: QuotaStatus }) => void;
  onError: (message: string, code?: string, quota?: QuotaStatus) => void;
}

export async function streamChat(
  payload: {
    message: string;
    mode: RouteMode;
    chatId?: string;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
  },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as {
      error?: { code?: string; message?: string };
      quota?: QuotaStatus;
    };
    callbacks.onError(
      data.error?.message || 'একটু সমস্যা হয়েছে, আবার চেষ্টা করুন।',
      data.error?.code,
      data.quota
    );
    return;
  }

  const reader = res.body?.getReader();
  if (!reader) {
    callbacks.onError('স্ট্রিমিং সংযোগ পাওয়া যায়নি।');
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;
      try {
        const evt = JSON.parse(trimmed.slice(6)) as {
          type?: string;
          text?: string;
          model?: string;
          chatId?: string;
          messageId?: string;
          message?: string;
          quota?: QuotaStatus;
        };
        if (evt.type === 'meta' && evt.model) {
          callbacks.onMeta?.({ model: evt.model, quota: evt.quota });
        } else if (evt.type === 'chunk' && evt.text) {
          callbacks.onChunk(evt.text);
        } else if (evt.type === 'error') {
          finished = true;
          callbacks.onError(evt.message || 'একটু সমস্যা হয়েছে।', 'provider_error', evt.quota);
        } else if (evt.type === 'done') {
          finished = true;
          callbacks.onDone({
            model: evt.model || 'Tariq AI',
            chatId: evt.chatId,
            messageId: evt.messageId,
            quota: evt.quota,
          });
        }
      } catch {
        // skip partial json
      }
    }
  }

  if (!finished) {
    callbacks.onDone({ model: 'Tariq AI' });
  }
}
