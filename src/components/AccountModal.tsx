import React, { useState } from 'react';
import { X, Copy, Check, Download, LogOut, Sun, Moon, Shield } from 'lucide-react';
import type { AccentKey, Lang, QuotaStatus, UserProfile } from '../types';
import { ACCENTS, type AccentTheme } from '../theme';

interface AccountModalProps {
  open: boolean;
  user: UserProfile | null;
  quota: QuotaStatus;
  lang: Lang;
  isDark: boolean;
  accentColor: AccentKey;
  accent: AccentTheme;
  onClose: () => void;
  onToggleTheme: (dark: boolean) => void;
  onChangeAccent: (color: AccentKey) => void;
  onChangeLang: (lang: Lang) => void;
  onExportChats: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenLogin: () => void;
  onOpenAdmin?: () => void;
}

export function AccountModal({
  open,
  user,
  quota,
  lang,
  isDark,
  accentColor,
  accent,
  onClose,
  onToggleTheme,
  onChangeAccent,
  onChangeLang,
  onExportChats,
  onSignOut,
  onOpenLogin,
  onOpenAdmin,
}: AccountModalProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!open) return null;

  const copyUid = () => {
    if (!user) return;
    navigator.clipboard.writeText(user.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportChats();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 shadow-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {lang === 'bn' ? 'অ্যাকাউন্ট ও পছন্দসমূহ' : 'Account & Preferences'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {user ? (
          <div className="space-y-3 border-b border-neutral-200 dark:border-neutral-800 pb-5">
            <div className="flex items-center gap-3.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-neutral-200 dark:border-neutral-700"
                />
              ) : (
                <div className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base ${accent.soft} ${accent.text}`}>
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">{user.name}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {user.email} · {user.role === 'admin' ? 'Owner / Admin' : lang === 'bn' ? 'সাধারণ ব্যবহারকারী' : 'Member'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2">
              <div className="min-w-0">
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {lang === 'bn' ? 'ইউজার আইডি (Unique ID)' : 'Unique User ID'}
                </p>
                <p className="text-xs font-data truncate">{user.uid}</p>
              </div>
              <button
                onClick={copyUid}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              >
                {copied ? <Check size={14} className={accent.text} /> : <Copy size={14} />}
                <span>{copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : (lang === 'bn' ? 'কপি' : 'Copy')}</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 pt-1 tabular-nums">
              <span>
                {lang === 'bn' ? 'আজ ব্যবহৃত' : 'Used today'}: {quota.used} / {quota.limit}
              </span>
              <span>
                {lang === 'bn' ? 'মোট মেসেজ' : 'Total messages'}: {user.totalMessages}
              </span>
            </div>
          </div>
        ) : (
          <div className="border-b border-neutral-200 dark:border-neutral-800 pb-5 space-y-3">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {lang === 'bn'
                ? `আপনি গেস্ট হিসেবে আছেন। আজ আরও ${quota.remaining}টি ফ্রি মেসেজ বাকি আছে।`
                : `You are browsing as a guest with ${quota.remaining} free messages left today.`}
            </p>
            <button
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium cursor-pointer ${accent.solid}`}
            >
              {lang === 'bn' ? 'Google দিয়ে লগইন করুন' : 'Sign in with Google'}
            </button>
          </div>
        )}

        {/* Language */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {lang === 'bn' ? 'ভাষা' : 'Language'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onChangeLang('bn')}
              className={`py-2 px-3 rounded-lg text-sm border cursor-pointer transition ${
                lang === 'bn'
                  ? `${accent.border} ${accent.soft} font-medium`
                  : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              বাংলা
            </button>
            <button
              onClick={() => onChangeLang('en')}
              className={`py-2 px-3 rounded-lg text-sm border cursor-pointer transition ${
                lang === 'en'
                  ? `${accent.border} ${accent.soft} font-medium`
                  : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Theme Mode */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {lang === 'bn' ? 'থিম' : 'Appearance'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleTheme(false)}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm border cursor-pointer transition ${
                !isDark
                  ? `${accent.border} ${accent.soft} font-medium`
                  : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              <Sun size={15} />
              <span>{lang === 'bn' ? 'হালকা' : 'Light'}</span>
            </button>
            <button
              onClick={() => onToggleTheme(true)}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm border cursor-pointer transition ${
                isDark
                  ? `${accent.border} ${accent.soft} font-medium`
                  : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
              }`}
            >
              <Moon size={15} />
              <span>{lang === 'bn' ? 'ডার্ক' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Accent Color */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {lang === 'bn' ? 'অ্যাকসেন্ট রঙ' : 'Accent Color'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(ACCENTS) as AccentKey[]).map((key) => {
              const t = ACCENTS[key];
              const active = accentColor === key;
              return (
                <button
                  key={key}
                  onClick={() => onChangeAccent(key)}
                  className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg text-xs border cursor-pointer transition ${
                    active
                      ? `${t.border} ${t.soft} font-medium`
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${t.swatch}`} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User Actions */}
        {user && (
          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap gap-2">
            {user.role === 'admin' && onOpenAdmin && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <Shield size={14} className={accent.text} />
                <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}</span>
              </button>
            )}
            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-60"
            >
              <Download size={14} />
              <span>{lang === 'bn' ? 'চ্যাট ডাউনলোড' : 'Export Chats'}</span>
            </button>
            <button
              onClick={async () => {
                await onSignOut();
                onClose();
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer ml-auto"
            >
              <LogOut size={14} />
              <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
