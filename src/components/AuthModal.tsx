import React, { useState } from 'react';
import { X, LogIn, ShieldCheck, MessageSquare, History } from 'lucide-react';
import type { Lang } from '../types';
import type { AccentTheme } from '../theme';

interface AuthModalProps {
  open: boolean;
  reason: 'limit' | 'manual';
  guestLimit: number;
  userLimit: number;
  lang: Lang;
  accent: AccentTheme;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
}

export function AuthModal({
  open,
  reason,
  guestLimit,
  userLimit,
  lang,
  accent,
  onClose,
  onGoogleLogin,
}: AuthModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      await onGoogleLogin();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError(lang === 'bn' ? 'লগইন উইন্ডো বন্ধ করা হয়েছে।' : 'Sign-in window was closed.');
      } else if (msg.includes('popup-blocked')) {
        setError(
          lang === 'bn'
            ? 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
            : 'Browser blocked the sign-in popup. Allow popups and try again.'
        );
      } else {
        setError(
          lang === 'bn'
            ? 'Google লগইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।'
            : 'Could not complete Google Sign-In. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 shadow-xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              {reason === 'limit'
                ? lang === 'bn'
                  ? 'আজকের ফ্রি মেসেজ শেষ'
                  : 'Free messages used for today'
                : lang === 'bn'
                  ? 'Tariq AI-তে লগইন করুন'
                  : 'Sign in to Tariq AI'}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {reason === 'limit'
                ? lang === 'bn'
                  ? `লগইন ছাড়া দিনে ${guestLimit}টি ফ্রি মেসেজ দেওয়া যায়। চালিয়ে যেতে Google অ্যাকাউন্ট দিয়ে লগইন করুন।`
                  : `Guests can send ${guestLimit} free messages per day. Sign in with Google to continue.`
                : lang === 'bn'
                  ? 'নিজের আলাদা আইডি, চ্যাট হিস্ট্রি ও বেশি দৈনিক মেসেজের জন্য Google দিয়ে লগইন করুন।'
                  : 'Get your own user ID, private chat history, and a higher daily limit.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2.5 text-sm text-neutral-700 dark:text-neutral-300 border-y border-neutral-200 dark:border-neutral-800 py-4">
          <div className="flex items-center gap-3">
            <MessageSquare size={16} className={accent.text} />
            <span>
              {lang === 'bn'
                ? `প্রতিদিন ${userLimit}টি ফ্রি মেসেজ`
                : `${userLimit} free messages every day`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <History size={16} className={accent.text} />
            <span>
              {lang === 'bn'
                ? 'শুধু আপনার জন্য আলাদা চ্যাট হিস্ট্রি'
                : 'Private chat history tied to your User ID'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck size={16} className={accent.text} />
            <span>
              {lang === 'bn'
                ? 'পাসওয়ার্ড ছাড়াই নিরাপদ Google লগইন'
                : 'Secure Google sign-in without a separate password'}
            </span>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}

        <button
          onClick={handleLogin}
          disabled={busy}
          className={`w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-60 ${accent.solid}`}
        >
          <LogIn size={16} />
          <span>
            {busy
              ? lang === 'bn'
                ? 'লগইন হচ্ছে...'
                : 'Signing in...'
              : lang === 'bn'
                ? 'Google দিয়ে এগিয়ে যান'
                : 'Continue with Google'}
          </span>
        </button>

        <p className="text-xs text-center text-neutral-500 dark:text-neutral-400">
          {lang === 'bn'
            ? 'লগইন করলে প্রত্যেক ব্যবহারকারীর জন্য একটি ইউনিক ID তৈরি হয়।'
            : 'Each account receives a unique User ID linked to Google.'}
        </p>
      </div>
    </div>
  );
}
