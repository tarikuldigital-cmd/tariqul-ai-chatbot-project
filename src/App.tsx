import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Plus,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  Shield,
  Menu,
  X,
  Trash2,
  Sun,
  Moon,
  LogIn,
  User as UserIcon,
} from 'lucide-react';
import { api, streamChat } from './api';
import { signInWithGoogle, signOutUser, subscribeToAuth } from './firebase';
import { ACCENTS } from './theme';
import { AuthModal } from './components/AuthModal';
import { AccountModal } from './components/AccountModal';
import { ChatView } from './components/ChatView';
import { EcommerceHub } from './components/EcommerceHub';
import { SkillsView } from './components/SkillsView';
import { AdminPanel } from './components/AdminPanel';
import type {
  AccentKey,
  ChatMessage,
  ChatSummary,
  Lang,
  PublicConfig,
  QuotaStatus,
  RouteMode,
  Skill,
  UserProfile,
} from './types';

type AppView = 'chat' | 'ecommerce' | 'skills' | 'admin';

const DEFAULT_CONFIG: PublicConfig = {
  appName: 'Tariq AI',
  guestDailyLimit: 3,
  userDailyLimit: 30,
  maintenanceMode: false,
  noticeBannerBn: '',
  noticeBannerEn: '',
  features: {
    ecommerceHub: true,
    skillsLibrary: true,
    voiceTyping: true,
    proModeEnabled: true,
    defaultEasyMode: true,
    allowGuestChat: true,
  },
  skills: [],
};

const DEFAULT_QUOTA: QuotaStatus = {
  isGuest: true,
  used: 0,
  limit: 3,
  remaining: 3,
  resetsAt: '',
};

export default function App() {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT_CONFIG);
  const [quota, setQuota] = useState<QuotaStatus>(DEFAULT_QUOTA);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [view, setView] = useState<AppView>(() =>
    window.location.pathname === '/admin' ? 'admin' : 'chat'
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lang, setLang] = useState<Lang>(() =>
    localStorage.getItem('tariq-lang') === 'en' ? 'en' : 'bn'
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('tariq-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [accentColor, setAccentColor] = useState<AccentKey>(() => {
    const saved = localStorage.getItem('tariq-accent') as AccentKey | null;
    return saved && saved in ACCENTS ? saved : 'emerald';
  });

  const [isProMode, setIsProMode] = useState(false);
  const [selectedMode, setSelectedMode] = useState<RouteMode>('auto');

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<'limit' | 'manual'>('manual');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const accent = ACCENTS[accentColor];

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('tariq-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('tariq-lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('tariq-accent', accentColor);
  }, [accentColor]);

  const navigate = (next: AppView) => {
    setView(next);
    setSidebarOpen(false);
    const nextPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  useEffect(() => {
    const onPop = () => {
      setView(window.location.pathname === '/admin' ? 'admin' : 'chat');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      setConfig(data.config);
      setQuota(data.quota);
      setUser(data.user);
      setIsAdmin(data.isAdmin);
      setIsProMode((prev) => (data.config.features.defaultEasyMode ? prev : true));

      if (data.user) {
        const list = await api.listChats();
        setChats(list.chats);
      } else {
        setChats([]);
      }
    } catch {
      // keep existing UI state
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth(async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setIsAdmin(false);
        setChats([]);
        setActiveChatId(undefined);
      }
      await refreshBootstrap();
      setAuthReady(true);
    });
    return unsub;
  }, [refreshBootstrap]);

  const openChat = async (id: string) => {
    try {
      const { chat } = await api.getChat(id);
      setActiveChatId(chat.id);
      setMessages(chat.messages);
      navigate('chat');
    } catch {
      notify(lang === 'bn' ? 'চ্যাটটি খোলা যায়নি।' : 'Could not open chat.');
    }
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setActiveChatId(undefined);
    setMessages([]);
    setInput('');
    navigate('chat');
  };

  const handleDeleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteChat(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
      if (activeChatId === id) {
        setActiveChatId(undefined);
        setMessages([]);
      }
    } catch {
      notify(lang === 'bn' ? 'চ্যাট মুছে ফেলা যায়নি।' : 'Could not delete chat.');
    }
  };

  const handleSend = async (overrideText?: string, isRegenerate = false) => {
    const text = (overrideText ?? input).trim();
    if (!text || isStreaming) return;

    if (quota.isGuest && quota.remaining <= 0) {
      setAuthModalReason('limit');
      setAuthModalOpen(true);
      return;
    }

    const baseMessages = isRegenerate ? messages.slice(0, -1) : messages;
    const historyPayload = baseMessages
      .slice(-10)
      .filter((m) => m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      mode: selectedMode,
      createdAt: now,
    };
    const tempAssistantId = `a_${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: tempAssistantId,
      role: 'assistant',
      text: '',
      mode: selectedMode,
      feedback: null,
      createdAt: now,
    };

    if (isRegenerate) {
      setMessages([...baseMessages, assistantMsg]);
    } else {
      setMessages([...baseMessages, userMsg, assistantMsg]);
      setInput('');
    }

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    let accText = '';
    let accModel = '';

    try {
      await streamChat(
        {
          message: text,
          mode: isProMode && config.features.proModeEnabled ? selectedMode : 'auto',
          chatId: activeChatId,
          history: historyPayload,
        },
        {
          onMeta: (info) => {
            accModel = info.model;
            if (info.quota) setQuota(info.quota);
            setMessages((prev) =>
              prev.map((m) => (m.id === tempAssistantId ? { ...m, model: info.model } : m))
            );
          },
          onChunk: (chunk) => {
            accText += chunk;
            const snapshot = accText;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, text: snapshot, model: accModel || m.model } : m
              )
            );
          },
          onDone: async (info) => {
            if (info.quota) setQuota(info.quota);
            if (info.chatId) setActiveChatId(info.chatId);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {
                      ...m,
                      id: info.messageId || m.id,
                      model: info.model || m.model,
                    }
                  : m
              )
            );
            if (user) {
              api.listChats().then((res) => setChats(res.chats)).catch(() => {});
            }
          },
          onError: (msg, code, q) => {
            if (q) setQuota(q);
            if (code === 'login_required') {
              setMessages(baseMessages);
              setInput(text);
              setAuthModalReason('limit');
              setAuthModalOpen(true);
              return;
            }
            setMessages((prev) =>
              prev.map((m) => (m.id === tempAssistantId ? { ...m, text: msg } : m))
            );
          },
        },
        controller.signal
      );
    } catch {
      if (!controller.signal.aborted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantId
              ? {
                  ...m,
                  text: lang === 'bn' ? 'সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : 'Connection failed. Please retry.',
                }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      handleSend(lastUser.text, true);
    }
  };

  const handleFeedback = async (msgId: string, feedback: 'up' | 'down') => {
    const target = messages.find((m) => m.id === msgId);
    const next = target?.feedback === feedback ? null : feedback;
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: next } : m)));
    if (activeChatId && user) {
      try {
        await api.setFeedback(activeChatId, msgId, next);
      } catch {
        // ignore feedback sync failure
      }
    }
  };

  const handleSelectSkill = (skill: Skill) => {
    setInput(skill.promptTemplate);
    navigate('chat');
  };

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
    await refreshBootstrap();
    notify(lang === 'bn' ? 'সফলভাবে লগইন হয়েছে।' : 'Signed in successfully.');
  };

  const handleSignOut = async () => {
    await signOutUser();
    setView('chat');
    setMessages([]);
    setActiveChatId(undefined);
    notify(lang === 'bn' ? 'লগআউট সম্পন্ন হয়েছে।' : 'Signed out.');
  };

  const handleExportChats = async () => {
    const data = await api.exportChats();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tariq-ai-chats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const noticeText = lang === 'bn' ? config.noticeBannerBn : config.noticeBannerEn || config.noticeBannerBn;

  return (
    <div className="flex h-screen w-full bg-[#f7f7f5] dark:bg-[#0f1312] text-[#17211d] dark:text-[#edf2f0] overflow-hidden">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#f0f0ec] dark:bg-[#131917] border-r border-neutral-200 dark:border-neutral-800 transform transition-transform duration-200 md:relative md:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <button
            onClick={() => navigate('chat')}
            className="text-base font-bold tracking-tight cursor-pointer whitespace-nowrap"
          >
            Tariq <span className={accent.text}>AI</span>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-3">
          <button
            onClick={startNewChat}
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium cursor-pointer transition ${accent.solid}`}
          >
            <Plus size={16} />
            <span>{lang === 'bn' ? 'নতুন চ্যাট' : 'New Chat'}</span>
          </button>
        </div>

        <nav className="px-2.5 pb-2 space-y-0.5 border-b border-neutral-200 dark:border-neutral-800">
          <button
            onClick={() => navigate('chat')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition ${
              view === 'chat'
                ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium'
                : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <MessageSquare size={16} className={view === 'chat' ? accent.text : 'opacity-70'} />
            <span>{lang === 'bn' ? 'চ্যাট' : 'Chat'}</span>
          </button>

          {config.features.ecommerceHub && (
            <button
              onClick={() => navigate('ecommerce')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition ${
                view === 'ecommerce'
                  ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium'
                  : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <ShoppingBag size={16} className={view === 'ecommerce' ? accent.text : 'opacity-70'} />
              <span>{lang === 'bn' ? 'ই-কমার্স হাব' : 'E-Commerce'}</span>
            </button>
          )}

          {config.features.skillsLibrary && (
            <button
              onClick={() => navigate('skills')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition ${
                view === 'skills'
                  ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium'
                  : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <Sparkles size={16} className={view === 'skills' ? accent.text : 'opacity-70'} />
              <span>{lang === 'bn' ? 'স্কিলসমূহ' : 'Skills'}</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => navigate('admin')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition ${
                view === 'admin'
                  ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium'
                  : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <Shield size={16} className={accent.text} />
              <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}</span>
            </button>
          )}
        </nav>

        {/* History */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {lang === 'bn' ? 'সাম্প্রতিক চ্যাট' : 'Recent Chats'}
          </p>
          {!user ? (
            <p className="px-2.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {lang === 'bn'
                ? 'চ্যাট হিস্ট্রি সেভ রাখতে Google দিয়ে লগইন করুন।'
                : 'Sign in with Google to save your private chat history.'}
            </p>
          ) : chats.length === 0 ? (
            <p className="px-2.5 text-xs text-neutral-500 dark:text-neutral-400">
              {lang === 'bn' ? 'এখনো কোনো পুরনো চ্যাট নেই।' : 'No saved chats yet.'}
            </p>
          ) : (
            chats.map((c) => (
              <div
                key={c.id}
                onClick={() => openChat(c.id)}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition ${
                  activeChatId === c.id && view === 'chat'
                    ? 'bg-neutral-200/80 dark:bg-neutral-800 font-medium'
                    : 'hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <span className="truncate">{c.title}</span>
                <button
                  onClick={(e) => handleDeleteChat(c.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-red-600 cursor-pointer shrink-0"
                  aria-label="Delete chat"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Bottom Quota & Account */}
        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-[11px] text-neutral-600 dark:text-neutral-400">
              <span>{lang === 'bn' ? 'আজ বাকি' : 'Left today'}</span>
              <span className="font-data font-medium">
                {quota.remaining} / {quota.limit}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${accent.solid.split(' ')[0]}`}
                style={{ width: `${Math.min(100, (quota.remaining / Math.max(1, quota.limit)) * 100)}%` }}
              />
            </div>
          </div>

          {user ? (
            <button
              onClick={() => setAccountModalOpen(true)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-left cursor-pointer transition"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${accent.soft} ${accent.text}`}>
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{user.name}</p>
                <p className="text-[10px] font-data text-neutral-500 dark:text-neutral-400 truncate">
                  ID: {user.uid.slice(0, 10)}…
                </p>
              </div>
            </button>
          ) : (
            <button
              onClick={() => {
                setAuthModalReason('manual');
                setAuthModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer transition"
            >
              <LogIn size={14} />
              <span>{lang === 'bn' ? 'Google দিয়ে লগইন' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Clean Top Bar */}
        <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-[#131917]/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <span className="text-sm font-semibold whitespace-nowrap truncate">
              {view === 'admin'
                ? lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Console'
                : view === 'ecommerce'
                  ? lang === 'bn' ? 'ই-কমার্স হাব' : 'E-Commerce Hub'
                  : view === 'skills'
                    ? lang === 'bn' ? 'স্কিলসমূহ' : 'Skills'
                    : 'Tariq AI'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsDark((d) => !d)}
              className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
            >
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
            <button
              onClick={() => setAccountModalOpen(true)}
              className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              aria-label="Account and preferences"
            >
              <UserIcon size={16} />
            </button>
          </div>
        </header>

        {/* Admin notice banner */}
        {noticeText && (
          <div className="px-4 py-2 text-xs text-center bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 shrink-0">
            {noticeText}
          </div>
        )}

        {/* Active View */}
        {!authReady ? (
          <div className="flex-1 flex items-center justify-center text-sm text-neutral-500">
            {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
          </div>
        ) : view === 'admin' ? (
          isAdmin && user ? (
            <AdminPanel
              lang={lang}
              accent={accent}
              currentUserUid={user.uid}
              onBackToApp={() => navigate('chat')}
              onConfigUpdated={refreshBootstrap}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-6 text-center space-y-4">
                <h2 className="text-lg font-semibold">
                  {lang === 'bn' ? 'শুধু অ্যাডমিনের জন্য সংরক্ষিত' : 'Admin Access Required'}
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {user
                    ? lang === 'bn'
                      ? 'এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।'
                      : 'Your signed-in account does not have admin permission.'
                    : lang === 'bn'
                      ? 'অ্যাডমিন প্যানেল দেখতে মালিকের Google অ্যাকাউন্ট দিয়ে লগইন করুন।'
                      : 'Sign in with the owner Google account to open the admin console.'}
                </p>
                <div className="flex items-center justify-center gap-2">
                  {!user && (
                    <button
                      onClick={() => {
                        setAuthModalReason('manual');
                        setAuthModalOpen(true);
                      }}
                      className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${accent.solid}`}
                    >
                      {lang === 'bn' ? 'Google লগইন' : 'Sign In'}
                    </button>
                  )}
                  <button
                    onClick={() => navigate('chat')}
                    className="px-4 py-2 rounded-lg text-xs font-medium border border-neutral-300 dark:border-neutral-700 cursor-pointer"
                  >
                    {lang === 'bn' ? 'চ্যাটে ফিরুন' : 'Back to Chat'}
                  </button>
                </div>
              </div>
            </div>
          )
        ) : view === 'ecommerce' && config.features.ecommerceHub ? (
          <EcommerceHub
            lang={lang}
            accent={accent}
            onRequireLogin={() => {
              setAuthModalReason('limit');
              setAuthModalOpen(true);
            }}
            onQuotaChange={(used, remaining, limit, isGuest) =>
              setQuota((prev) => ({ ...prev, used, remaining, limit, isGuest }))
            }
          />
        ) : view === 'skills' && config.features.skillsLibrary ? (
          <SkillsView
            skills={config.skills}
            lang={lang}
            accent={accent}
            onSelectSkill={handleSelectSkill}
          />
        ) : (
          <ChatView
            messages={messages}
            input={input}
            isStreaming={isStreaming}
            isProMode={isProMode}
            proModeAllowed={config.features.proModeEnabled}
            voiceAllowed={config.features.voiceTyping}
            selectedMode={selectedMode}
            quota={quota}
            isLoggedIn={Boolean(user)}
            lang={lang}
            accent={accent}
            onInputChange={setInput}
            onModeChange={setSelectedMode}
            onToggleProMode={() => setIsProMode((p) => !p)}
            onSend={(t) => handleSend(t)}
            onStop={handleStop}
            onRegenerate={handleRegenerate}
            onFeedback={handleFeedback}
            onOpenLogin={() => {
              setAuthModalReason('manual');
              setAuthModalOpen(true);
            }}
            onOpenEcommerce={() => navigate('ecommerce')}
          />
        )}
      </div>

      {/* Modals */}
      <AuthModal
        open={authModalOpen}
        reason={authModalReason}
        guestLimit={config.guestDailyLimit}
        userLimit={config.userDailyLimit}
        lang={lang}
        accent={accent}
        onClose={() => setAuthModalOpen(false)}
        onGoogleLogin={handleGoogleLogin}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        quota={quota}
        lang={lang}
        isDark={isDark}
        accentColor={accentColor}
        accent={accent}
        onClose={() => setAccountModalOpen(false)}
        onToggleTheme={setIsDark}
        onChangeAccent={setAccentColor}
        onChangeLang={setLang}
        onExportChats={handleExportChats}
        onSignOut={handleSignOut}
        onOpenLogin={() => {
          setAuthModalReason('manual');
          setAuthModalOpen(true);
        }}
        onOpenAdmin={isAdmin ? () => navigate('admin') : undefined}
      />
    </div>
  );
}
