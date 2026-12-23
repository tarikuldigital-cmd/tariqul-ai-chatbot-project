import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  KeyRound,
  Users,
  Sparkles,
  ToggleLeft,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  X,
  Search,
  Copy,
  Activity,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../api';
import type {
  AdminOverviewStats,
  AdminSettings,
  AppFeatures,
  Lang,
  Skill,
  UserProfile,
} from '../types';
import type { AccentTheme } from '../theme';

type AdminTab = 'overview' | 'gateway' | 'users' | 'skills' | 'features';

interface AdminPanelProps {
  lang: Lang;
  accent: AccentTheme;
  currentUserUid: string;
  onBackToApp: () => void;
  onConfigUpdated: () => Promise<void>;
}

const EMPTY_SKILL: Partial<Skill> = {
  titleBn: '',
  titleEn: '',
  descBn: '',
  descEn: '',
  promptTemplate: '',
  category: 'writing',
  enabled: true,
};

export function AdminPanel({
  lang,
  accent,
  currentUserUid,
  onBackToApp,
  onConfigUpdated,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [newApiKey, setNewApiKey] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingGateway, setTestingGateway] = useState(false);
  const [gatewayTestResult, setGatewayTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  const [skills, setSkills] = useState<Skill[]>([]);
  const [editingSkill, setEditingSkill] = useState<Partial<Skill> | null>(null);
  const [savingSkill, setSavingSkill] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, st, us, sk] = await Promise.all([
        api.adminOverview(),
        api.adminGetSettings(),
        api.adminListUsers(),
        api.adminListSkills(),
      ]);
      setStats(ov.stats);
      setSettings(st.settings);
      setUsers(us.users);
      setSkills(sk.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setGatewayTestResult(null);
    try {
      const payload: Record<string, unknown> = {
        gatewayBaseUrl: settings.gatewayBaseUrl,
        defaultModel: settings.defaultModel,
        fastModel: settings.fastModel,
        deepModel: settings.deepModel,
        maxTokens: Number(settings.maxTokens),
        systemPrompt: settings.systemPrompt,
        guestDailyLimit: Number(settings.guestDailyLimit),
        userDailyLimit: Number(settings.userDailyLimit),
        monthlyBudgetMessages: Number(settings.monthlyBudgetMessages),
        maintenanceMode: settings.maintenanceMode,
        noticeBannerBn: settings.noticeBannerBn,
        noticeBannerEn: settings.noticeBannerEn,
        features: settings.features,
      };
      if (newApiKey.trim()) {
        payload.newApiKey = newApiKey.trim();
      }
      const res = await api.adminUpdateSettings(payload);
      setSettings(res.settings);
      setNewApiKey('');
      await onConfigUpdated();
      notify(lang === 'bn' ? 'সেটিংস সংরক্ষিত হয়েছে।' : 'Settings saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleClearAdminKey = async () => {
    setSavingSettings(true);
    try {
      const res = await api.adminUpdateSettings({ newApiKey: '__CLEAR__' });
      setSettings(res.settings);
      notify(lang === 'bn' ? 'সংরক্ষিত API key মুছে ফেলা হয়েছে।' : 'Stored API key cleared.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to clear key.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestGateway = async () => {
    setTestingGateway(true);
    setGatewayTestResult(null);
    try {
      const res = await api.adminTestGateway();
      setGatewayTestResult({ ok: res.ok, message: res.message });
    } catch (err) {
      setGatewayTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Connection test failed.',
      });
    } finally {
      setTestingGateway(false);
    }
  };

  const handleUpdateUser = async (
    uid: string,
    patch: { role?: 'user' | 'admin'; banned?: boolean; dailyLimitOverride?: number | null }
  ) => {
    try {
      const res = await api.adminUpdateUser(uid, patch);
      setUsers((prev) => prev.map((u) => (u.uid === uid ? res.user : u)));
      notify(lang === 'bn' ? 'ইউজার আপডেট হয়েছে।' : 'User updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update user.');
    }
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkill) return;
    setSavingSkill(true);
    try {
      if (editingSkill.id) {
        const res = await api.adminUpdateSkill(editingSkill.id, editingSkill);
        setSkills((prev) => prev.map((s) => (s.id === res.skill.id ? res.skill : s)));
      } else {
        const res = await api.adminCreateSkill(editingSkill);
        setSkills((prev) => [...prev, res.skill]);
      }
      setEditingSkill(null);
      await onConfigUpdated();
      notify(lang === 'bn' ? 'স্কিল সংরক্ষিত হয়েছে।' : 'Skill saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save skill.');
    } finally {
      setSavingSkill(false);
    }
  };

  const handleToggleSkill = async (skill: Skill) => {
    try {
      const res = await api.adminUpdateSkill(skill.id, { enabled: !skill.enabled });
      setSkills((prev) => prev.map((s) => (s.id === skill.id ? res.skill : s)));
      await onConfigUpdated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not toggle skill.');
    }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      await api.adminDeleteSkill(id);
      setSkills((prev) => prev.filter((s) => s.id !== id));
      await onConfigUpdated();
      notify(lang === 'bn' ? 'স্কিল মুছে ফেলা হয়েছে।' : 'Skill deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete skill.');
    }
  };

  const updateFeature = (key: keyof AppFeatures, value: boolean) => {
    setSettings((prev) =>
      prev ? { ...prev, features: { ...prev.features, [key]: value } } : prev
    );
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  const tabs: Array<{ id: AdminTab; bn: string; en: string; icon: React.ReactNode }> = [
    { id: 'overview', bn: 'ওভারভিউ', en: 'Overview', icon: <BarChart3 size={15} /> },
    { id: 'gateway', bn: 'AI গেটওয়ে ও API', en: 'AI Gateway & API', icon: <KeyRound size={15} /> },
    { id: 'users', bn: 'ইউজার ব্যবস্থাপনা', en: 'Users', icon: <Users size={15} /> },
    { id: 'skills', bn: 'স্কিল ব্যবস্থাপনা', en: 'Skills', icon: <Sparkles size={15} /> },
    { id: 'features', bn: 'ফিচার ও ইন্টারফেস', en: 'Interface & Flags', icon: <ToggleLeft size={15} /> },
  ];

  const maxDaily = Math.max(1, ...(stats?.dailyBreakdown.map((d) => d.total) || [1]));

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 bg-[#f7f7f5] dark:bg-[#0f1312]">
      <div className="max-w-6xl mx-auto space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium shadow-lg">
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <div className="space-y-1">
            <button
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>{lang === 'bn' ? 'চ্যাটে ফিরে যান' : 'Back to user app'}</span>
            </button>
            <h1 className="text-2xl font-bold tracking-tight">
              {lang === 'bn' ? 'ওনার অ্যাডমিন প্যানেল' : 'Owner Admin Console'}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {lang === 'bn'
                ? 'AI বেস URL, API কী, দৈনিক ফ্রি লিমিট, ইউজার ও ফিচার নিয়ন্ত্রণ করুন।'
                : 'Manage AI gateway URL, API key, daily limits, users, skills, and interface features.'}
            </p>
          </div>

          <button
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer self-start shrink-0"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/70 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition shrink-0 ${
                tab === t.id
                  ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              {t.icon}
              <span>{lang === 'bn' ? t.bn : t.en}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* TAB: OVERVIEW */}
            {tab === 'overview' && stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      labelBn: 'মোট ইউজার',
                      labelEn: 'Total Users',
                      value: stats.totalUsers,
                      sub: lang === 'bn' ? `আজ সক্রিয়: ${stats.activeUsersToday}` : `Active today: ${stats.activeUsersToday}`,
                    },
                    {
                      labelBn: 'আজকের মেসেজ',
                      labelEn: 'Messages Today',
                      value: stats.messagesToday,
                      sub: lang === 'bn'
                        ? `গেস্ট: ${stats.guestMessagesToday} · লগইন: ${stats.registeredMessagesToday}`
                        : `Guest: ${stats.guestMessagesToday} · User: ${stats.registeredMessagesToday}`,
                    },
                    {
                      labelBn: 'মোট মেসেজ',
                      labelEn: 'All-time Messages',
                      value: stats.totalMessages,
                      sub: lang === 'bn' ? `মোট চ্যাট: ${stats.totalChats}` : `Total chats: ${stats.totalChats}`,
                    },
                    {
                      labelBn: 'মাসিক বাজেট ব্যবহার',
                      labelEn: 'Monthly Budget Used',
                      value: `${stats.monthlyMessagesUsed}/${stats.monthlyBudgetMessages}`,
                      sub: stats.gatewayConfigured
                        ? lang === 'bn' ? 'গেটওয়ে কনফিগার করা আছে' : 'Gateway configured'
                        : lang === 'bn' ? 'গেটওয়ে কী সেট হয়নি' : 'Gateway key missing',
                    },
                  ].map((kpi, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-4 space-y-1.5"
                    >
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {lang === 'bn' ? kpi.labelBn : kpi.labelEn}
                      </p>
                      <p className="text-2xl font-bold font-data">{kpi.value}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* 7-day bar chart */}
                  <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">
                        {lang === 'bn' ? 'গত ৭ দিনের মেসেজ সংখ্যা' : 'Messages (Last 7 Days)'}
                      </h2>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 font-data">
                        ~{stats.totalEstimatedTokens.toLocaleString()} tokens est.
                      </span>
                    </div>

                    <div className="h-44 flex items-end gap-2 sm:gap-3 pt-4">
                      {stats.dailyBreakdown.map((d) => {
                        const pct = Math.max(d.total > 0 ? 8 : 2, (d.total / maxDaily) * 100);
                        return (
                          <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[11px] font-data text-neutral-500 dark:text-neutral-400">
                              {d.total}
                            </span>
                            <div
                              className={`w-full rounded-t-md transition-all ${d.total > 0 ? accent.solid.split(' ')[0] : 'bg-neutral-200 dark:bg-neutral-800'}`}
                              style={{ height: `${pct}%` }}
                              title={`${d.date}: ${d.total} total (${d.guest} guest, ${d.user} user)`}
                            />
                            <span className="text-[10px] font-data text-neutral-500 dark:text-neutral-400">
                              {d.date.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Model usage breakdown */}
                  <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                    <h2 className="text-sm font-semibold">
                      {lang === 'bn' ? 'মডেল অনুযায়ী ব্যবহার' : 'Usage by Model'}
                    </h2>
                    {stats.modelBreakdown.length === 0 ? (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 py-8 text-center">
                        {lang === 'bn' ? 'এখনো কোনো চ্যাট রেকর্ড হয়নি।' : 'No messages recorded yet.'}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stats.modelBreakdown.map((m) => (
                          <div key={m.model} className="flex items-center justify-between gap-3 text-xs">
                            <span className="font-data truncate">{m.model}</span>
                            <span className="font-data font-semibold shrink-0">{m.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: AI GATEWAY & API */}
            {tab === 'gateway' && settings && (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-4">
                  <div>
                    <h2 className="text-base font-semibold">
                      {lang === 'bn' ? 'AI বেস URL, API কী ও রাউটিং' : 'AI Gateway URL, Key & Routing'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {lang === 'bn'
                        ? 'API কী শুধু সার্ভারে এনক্রিপ্ট করে রাখা হয় — ব্রাউজারে কখনো পাঠানো হয় না।'
                        : 'API keys are encrypted on the server and never sent back to browsers.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestGateway}
                    disabled={testingGateway}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0 self-start"
                  >
                    <Activity size={14} className={testingGateway ? 'animate-spin' : ''} />
                    <span>{lang === 'bn' ? 'সংযোগ পরীক্ষা' : 'Test Gateway'}</span>
                  </button>
                </div>

                {gatewayTestResult && (
                  <div
                    className={`rounded-lg px-4 py-2.5 text-xs border ${
                      gatewayTestResult.ok
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                        : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-800 dark:text-red-300'
                    }`}
                  >
                    {gatewayTestResult.message}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      OpenAI-compatible Base URL
                    </label>
                    <input
                      type="url"
                      value={settings.gatewayBaseUrl}
                      onChange={(e) => setSettings({ ...settings, gatewayBaseUrl: e.target.value })}
                      placeholder="https://ai.bunonfabrics.com/v1"
                      className="w-full px-3.5 py-2.5 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium text-neutral-600 dark:text-neutral-400">
                        {lang === 'bn' ? 'নতুন API Key (রাইট-অনলি)' : 'New API Key (write-only)'}
                      </label>
                      <span className="font-data text-neutral-500 dark:text-neutral-400">
                        {settings.apiKeyConfigured
                          ? `Active (${settings.apiKeySource}) ····${settings.apiKeyLast4}`
                          : 'Not set'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={newApiKey}
                        onChange={(e) => setNewApiKey(e.target.value)}
                        placeholder={lang === 'bn' ? 'পরিবর্তন করতে নতুন key দিন' : 'Paste key to replace'}
                        autoComplete="new-password"
                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                      />
                      {settings.apiKeySource === 'admin' && (
                        <button
                          type="button"
                          onClick={handleClearAdminKey}
                          className="px-3 py-2 rounded-lg text-xs border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer shrink-0"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Auto Model
                    </label>
                    <input
                      type="text"
                      value={settings.defaultModel}
                      onChange={(e) => setSettings({ ...settings, defaultModel: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Fast Model
                    </label>
                    <input
                      type="text"
                      value={settings.fastModel}
                      onChange={(e) => setSettings({ ...settings, fastModel: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Deep Model
                    </label>
                    <input
                      type="text"
                      value={settings.deepModel}
                      onChange={(e) => setSettings({ ...settings, deepModel: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      {lang === 'bn' ? 'গেস্ট ফ্রি লিমিট / দিন' : 'Guest Limit / Day'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={settings.guestDailyLimit}
                      onChange={(e) => setSettings({ ...settings, guestDailyLimit: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      {lang === 'bn' ? 'লগইন ইউজার / দিন' : 'User Limit / Day'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={settings.userDailyLimit}
                      onChange={(e) => setSettings({ ...settings, userDailyLimit: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      {lang === 'bn' ? 'মাসিক মেসেজ বাজেট' : 'Monthly Cap (msgs)'}
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={settings.monthlyBudgetMessages}
                      onChange={(e) => setSettings({ ...settings, monthlyBudgetMessages: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Max Output Tokens
                    </label>
                    <input
                      type="number"
                      min={128}
                      max={8192}
                      value={settings.maxTokens}
                      onChange={(e) => setSettings({ ...settings, maxTokens: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {lang === 'bn' ? 'গ্লোবাল সিস্টেম নির্দেশনা' : 'Global System Prompt'}
                  </label>
                  <textarea
                    rows={4}
                    value={settings.systemPrompt}
                    onChange={(e) => setSettings({ ...settings, systemPrompt: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none resize-y"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className={`px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-60 ${accent.solid}`}
                  >
                    {savingSettings
                      ? lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'
                      : lang === 'bn' ? 'সেটিংস সংরক্ষণ করুন' : 'Save Gateway Settings'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: USERS */}
            {tab === 'users' && (
              <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">
                      {lang === 'bn' ? `নিবন্ধিত ইউজার (${users.length})` : `Registered Users (${users.length})`}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {lang === 'bn'
                        ? 'Google দিয়ে লগইন করা প্রতিটি ইউজার ও তার আলাদা আইডি এখানে দেখা যাবে।'
                        : 'Every Google-authenticated account with its unique UID and daily usage.'}
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder={lang === 'bn' ? 'নাম, ইমেইল বা ID খুঁজুন' : 'Search name, email, UID'}
                      className="w-full pl-8 pr-3 py-2 rounded-lg text-xs bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    {lang === 'bn' ? 'কোনো ইউজার পাওয়া যায়নি।' : 'No users found.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 dark:bg-[#0f1312] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">User</th>
                          <th className="py-2.5 px-4 font-medium">UID</th>
                          <th className="py-2.5 px-4 font-medium">Role</th>
                          <th className="py-2.5 px-4 font-medium text-right">Today / Total</th>
                          <th className="py-2.5 px-4 font-medium text-right">Limit Override</th>
                          <th className="py-2.5 px-4 font-medium text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {filteredUsers.map((u) => {
                          const isSelf = u.uid === currentUserUid;
                          return (
                            <tr key={u.uid} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40">
                              <td className="py-3 px-4">
                                <p className="font-medium text-neutral-900 dark:text-neutral-100">{u.name}</p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{u.email}</p>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(u.uid);
                                    setCopiedUid(u.uid);
                                    setTimeout(() => setCopiedUid(null), 1500);
                                  }}
                                  className="inline-flex items-center gap-1 font-data text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                                  title={u.uid}
                                >
                                  <span>{u.uid.slice(0, 10)}…</span>
                                  {copiedUid === u.uid ? <Check size={12} className={accent.text} /> : <Copy size={12} />}
                                </button>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={u.role}
                                  disabled={isSelf}
                                  onChange={(e) =>
                                    handleUpdateUser(u.uid, { role: e.target.value as 'user' | 'admin' })
                                  }
                                  className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs disabled:opacity-60"
                                >
                                  <option value="user">user</option>
                                  <option value="admin">admin</option>
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right font-data">
                                {u.messagesToday} / {u.totalMessages}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  defaultValue={u.dailyLimitOverride ?? ''}
                                  placeholder="default"
                                  onBlur={(e) => {
                                    const val = e.target.value.trim();
                                    const next = val === '' ? null : Math.max(0, Number(val));
                                    if (next !== u.dailyLimitOverride) {
                                      handleUpdateUser(u.uid, { dailyLimitOverride: next });
                                    }
                                  }}
                                  className="w-20 px-2 py-1 text-right font-data rounded border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs"
                                />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  disabled={isSelf}
                                  onClick={() => handleUpdateUser(u.uid, { banned: !u.banned })}
                                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer disabled:opacity-40 ${
                                    u.banned
                                      ? 'text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900'
                                      : 'text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                  }`}
                                >
                                  {u.banned ? 'Suspended' : 'Active'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: SKILLS */}
            {tab === 'skills' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">
                    {lang === 'bn' ? 'স্কিল লাইব্রেরি' : 'Skills Library'}
                  </h2>
                  <button
                    onClick={() => setEditingSkill({ ...EMPTY_SKILL })}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${accent.solid}`}
                  >
                    <Plus size={14} />
                    <span>{lang === 'bn' ? 'নতুন স্কিল' : 'Add Skill'}</span>
                  </button>
                </div>

                {editingSkill && (
                  <form
                    onSubmit={handleSaveSkill}
                    className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">
                        {editingSkill.id ? 'Edit Skill' : 'New Skill'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingSkill(null)}
                        className="p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Title (Bangla)"
                        value={editingSkill.titleBn || ''}
                        onChange={(e) => setEditingSkill({ ...editingSkill, titleBn: e.target.value })}
                        className="px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                      />
                      <input
                        placeholder="Title (English)"
                        value={editingSkill.titleEn || ''}
                        onChange={(e) => setEditingSkill({ ...editingSkill, titleEn: e.target.value })}
                        className="px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                      />
                      <input
                        placeholder="Description (Bangla)"
                        value={editingSkill.descBn || ''}
                        onChange={(e) => setEditingSkill({ ...editingSkill, descBn: e.target.value })}
                        className="px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                      />
                      <select
                        value={editingSkill.category || 'writing'}
                        onChange={(e) =>
                          setEditingSkill({ ...editingSkill, category: e.target.value as Skill['category'] })
                        }
                        className="px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                      >
                        <option value="marketing">Marketing</option>
                        <option value="writing">Writing</option>
                        <option value="learning">Learning</option>
                        <option value="code">Code</option>
                        <option value="business">Business</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="Prompt template inserted when user selects this skill"
                      value={editingSkill.promptTemplate || ''}
                      onChange={(e) => setEditingSkill({ ...editingSkill, promptTemplate: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSkill(null)}
                        className="px-3.5 py-2 rounded-lg text-xs border border-neutral-300 dark:border-neutral-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingSkill}
                        className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${accent.solid}`}
                      >
                        {savingSkill ? 'Saving...' : 'Save Skill'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800">
                  {skills.map((s) => (
                    <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <span>{s.titleBn}</span>
                          <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                            · {s.category}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {s.descBn || s.promptTemplate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleToggleSkill(s)}
                          className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer ${
                            s.enabled
                              ? 'border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400'
                              : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'
                          }`}
                        >
                          {s.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          onClick={() => setEditingSkill(s)}
                          className="px-2.5 py-1 rounded text-xs border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSkill(s.id)}
                          className="p-1.5 rounded text-neutral-500 hover:text-red-600 cursor-pointer"
                          aria-label="Delete skill"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: INTERFACE & FEATURE FLAGS */}
            {tab === 'features' && settings && (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 space-y-6"
              >
                <div>
                  <h2 className="text-base font-semibold">
                    {lang === 'bn' ? 'ইউজার ইন্টারফেস ও ফিচার কন্ট্রোল' : 'User Interface & Feature Flags'}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {lang === 'bn'
                      ? 'সাধারণ ইউজারদের চ্যাট ইন্টারফেসে কোন কোন ফিচার দেখা যাবে তা এখান থেকে চালু বা বন্ধ করুন।'
                      : 'Control which features appear in the normal user interface without redeploying.'}
                  </p>
                </div>

                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {([
                    { key: 'allowGuestChat', bn: 'গেস্ট ফ্রি চ্যাট চালু', en: 'Allow Guest Free Messages', desc: 'Visitors get free daily messages before Google sign-in.' },
                    { key: 'ecommerceHub', bn: 'ই-কমার্স হাব দেখাও', en: 'Show E-Commerce Hub', desc: 'Product Kit Generator & Profit Calculator tab.' },
                    { key: 'skillsLibrary', bn: 'স্কিল লাইব্রেরি দেখাও', en: 'Show Skills Library', desc: 'Preset workflow cards managed from this console.' },
                    { key: 'voiceTyping', bn: 'ভয়েস টাইপিং চালু', en: 'Enable Voice Typing', desc: 'Browser speech-to-text microphone button.' },
                    { key: 'proModeEnabled', bn: 'প্রো মোড সুইচ চালু', en: 'Allow Pro Mode Selector', desc: 'Lets users switch Auto / Fast / Deep routing.' },
                    { key: 'defaultEasyMode', bn: 'ডিফল্ট সহজ মোড', en: 'Default to Easy Mode', desc: 'Hides model names and technical labels initially.' },
                  ] as Array<{ key: keyof AppFeatures; bn: string; en: string; desc: string }>).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-medium">{lang === 'bn' ? item.bn : item.en}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.features[item.key]}
                        onChange={(e) => updateFeature(item.key, e.target.checked)}
                        className="w-4 h-4 accent-[#0b6b4f] cursor-pointer shrink-0"
                      />
                    </label>
                  ))}

                  <label className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
                    <div>
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                        {lang === 'bn' ? 'মেইনটেন্যান্স মোড (চ্যাট সাময়িক বন্ধ)' : 'Maintenance Mode'}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Only admins can send messages while enabled.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.maintenanceMode}
                      onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 cursor-pointer shrink-0"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Notice Banner (Bangla)
                    </label>
                    <input
                      type="text"
                      value={settings.noticeBannerBn}
                      onChange={(e) => setSettings({ ...settings, noticeBannerBn: e.target.value })}
                      placeholder="ঐচ্ছিক ঘোষণা (ফাঁকা রাখলে দেখাবে না)"
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      Notice Banner (English)
                    </label>
                    <input
                      type="text"
                      value={settings.noticeBannerEn}
                      onChange={(e) => setSettings({ ...settings, noticeBannerEn: e.target.value })}
                      placeholder="Optional site notice"
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className={`px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-60 ${accent.solid}`}
                  >
                    {savingSettings
                      ? lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'
                      : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Feature Settings'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
