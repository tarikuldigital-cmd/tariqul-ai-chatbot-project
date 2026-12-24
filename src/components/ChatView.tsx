import React, { useRef, useEffect, useState } from 'react';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import type { ChatMessage, Lang, QuotaStatus, RouteMode } from '../types';
import type { AccentTheme } from '../theme';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface ChatViewProps {
  messages: ChatMessage[];
  input: string;
  isStreaming: boolean;
  isProMode: boolean;
  proModeAllowed: boolean;
  voiceAllowed: boolean;
  selectedMode: RouteMode;
  quota: QuotaStatus;
  isLoggedIn: boolean;
  lang: Lang;
  accent: AccentTheme;
  onInputChange: (val: string) => void;
  onModeChange: (mode: RouteMode) => void;
  onToggleProMode: () => void;
  onSend: (text?: string) => void;
  onStop: () => void;
  onRegenerate: () => void;
  onFeedback: (msgId: string, feedback: 'up' | 'down') => void;
  onOpenLogin: () => void;
  onOpenEcommerce: () => void;
}

export function ChatView({
  messages,
  input,
  isStreaming,
  isProMode,
  proModeAllowed,
  voiceAllowed,
  selectedMode,
  quota,
  isLoggedIn,
  lang,
  accent,
  onInputChange,
  onModeChange,
  onToggleProMode,
  onSend,
  onStop,
  onRegenerate,
  onFeedback,
  onOpenLogin,
  onOpenEcommerce,
}: ChatViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice(
        lang === 'bn'
          ? 'এই ব্রাউজারে ভয়েস টাইপিং চালু নেই। Chrome বা Edge ব্যবহার করে দেখুন।'
          : 'Voice typing is not supported in this browser. Try Chrome or Edge.'
      );
      setTimeout(() => setVoiceNotice(null), 3500);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          onInputChange(input ? `${input} ${transcript}` : transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNotice(
          lang === 'bn'
            ? 'মাইক্রোফোন ব্যবহার করা যায়নি। অনুমতি দিয়ে আবার চেষ্টা করুন।'
            : 'Could not access microphone. Check browser permission.'
        );
        setTimeout(() => setVoiceNotice(null), 3500);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const starterPrompts = lang === 'bn'
    ? [
        { title: 'ফেসবুক পোস্ট লিখে দাও', desc: 'পণ্যের জন্য ৩টি বিক্রয়যোগ্য ক্যাপশন' },
        { title: 'ইংরেজি থেকে বাংলায় সহজ অনুবাদ', desc: 'যেকোনো লেখা পরিষ্কার বাংলায়' },
        { title: 'অফিসের ছুটির আবেদনপত্র', desc: 'ভদ্র ও সংক্ষিপ্ত ইমেইল খসড়া' },
        { title: 'একটি সহজ HTML ও CSS পেজ বানাও', desc: 'শুরু করার জন্য পরিষ্কার কোড' },
      ]
    : [
        { title: 'Write 3 Facebook product captions', desc: 'Engaging posts ready to share' },
        { title: 'Translate text into natural Bangla', desc: 'Simple, accurate translation' },
        { title: 'Draft a polite leave request email', desc: 'Ready to send at work' },
        { title: 'Build a simple HTML and CSS card', desc: 'Clean starter code with explanation' },
      ];

  const isGuestOut = quota.isGuest && quota.remaining <= 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {messages.length === 0 ? (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-8 flex items-center">
          <div className="w-full max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                {lang === 'bn'
                  ? 'যেকোনো প্রশ্ন করুন, সহজ বাংলায়।'
                  : 'Ask anything, get clear answers.'}
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto">
                {lang === 'bn'
                  ? 'লেখালেখি, অনুবাদ, পড়াশোনা, কোড এবং ব্যবসার কাজে একটাই সহজ চ্যাটবক্স।'
                  : 'One simple workspace for writing, translation, learning, coding, and business.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starterPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => onSend(p.title)}
                  className={`p-4 rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 ${accent.hoverBorder} text-left transition cursor-pointer group space-y-1`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{p.title}</span>
                    <ArrowRight size={15} className="text-neutral-400 group-hover:translate-x-0.5 transition shrink-0" />
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{p.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {lang === 'bn' ? 'অনলাইন শপ চালান?' : 'Running an online shop?'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {lang === 'bn'
                    ? 'পণ্যের নাম ও দাম দিন, ক্যাপশন, বিজ্ঞাপনের লেখা ও লাভের হিসাব এক জায়গায় পান।'
                    : 'Enter product details to generate ad copy and calculate your net profit.'}
                </p>
              </div>
              <button
                onClick={onOpenEcommerce}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                {lang === 'bn' ? 'ই-কমার্স হাব খুলুন' : 'Open E-Commerce Hub'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
          {messages.map((msg, idx) => {
            const isLastAssistant =
              msg.role === 'assistant' && idx === messages.length - 1;
            return (
              <div
                key={msg.id}
                className={`max-w-3xl mx-auto flex gap-3 sm:gap-4 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={
                    msg.role === 'user'
                      ? `max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm px-4 py-3 text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${accent.solid}`
                      : 'w-full space-y-2'
                  }
                >
                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        Tariq AI
                      </span>
                      {isProMode && msg.model && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-data">{msg.model}</span>
                        </>
                      )}
                    </div>
                  )}

                  <div className={msg.role === 'assistant' ? 'text-sm sm:text-[15px] leading-7 whitespace-pre-wrap text-[#17211d] dark:text-[#edf2f0]' : ''}>
                    {msg.text || (isLastAssistant && isStreaming ? (lang === 'bn' ? 'উত্তর লেখা হচ্ছে...' : 'Writing response...') : '')}
                  </div>

                  {msg.role === 'assistant' && msg.text && !(isLastAssistant && isStreaming) && (
                    <div className="flex items-center gap-1 pt-1 text-neutral-500 dark:text-neutral-400">
                      <button
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="flex items-center gap-1 px-2 py-1 rounded-md text-xs hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
                        title={lang === 'bn' ? 'কপি' : 'Copy'}
                      >
                        {copiedId === msg.id ? <Check size={14} className={accent.text} /> : <Copy size={14} />}
                        <span>{copiedId === msg.id ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : (lang === 'bn' ? 'কপি' : 'Copy')}</span>
                      </button>

                      {isLastAssistant && (
                        <button
                          onClick={onRegenerate}
                          className="flex items-center gap-1 px-2 py-1 rounded-md text-xs hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
                          title={lang === 'bn' ? 'আবার লিখুন' : 'Regenerate'}
                        >
                          <RotateCcw size={13} />
                          <span>{lang === 'bn' ? 'আবার লিখুন' : 'Regenerate'}</span>
                        </button>
                      )}

                      {isLoggedIn && (
                        <>
                          <button
                            onClick={() => onFeedback(msg.id, 'up')}
                            className={`p-1.5 rounded-md hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer ${
                              msg.feedback === 'up' ? accent.text : ''
                            }`}
                            aria-label="Helpful"
                          >
                            <ThumbsUp size={14} />
                          </button>
                          <button
                            onClick={() => onFeedback(msg.id, 'down')}
                            className={`p-1.5 rounded-md hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer ${
                              msg.feedback === 'down' ? 'text-red-600 dark:text-red-400' : ''
                            }`}
                            aria-label="Not helpful"
                          >
                            <ThumbsDown size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      )}

      {/* Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0 border-t border-neutral-200/70 dark:border-neutral-800/70 bg-[#f7f7f5] dark:bg-[#0f1312]">
        <div className="max-w-3xl mx-auto space-y-2">
          {isGuestOut && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs sm:text-sm">
              <span className="text-amber-900 dark:text-amber-200">
                {lang === 'bn'
                  ? `আজকের ${quota.limit}টি ফ্রি মেসেজ শেষ। চালিয়ে যেতে Google দিয়ে লগইন করুন।`
                  : `You've used all ${quota.limit} guest messages today. Sign in with Google to continue.`}
              </span>
              <button
                onClick={onOpenLogin}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer shrink-0 ${accent.solid}`}
              >
                <LogIn size={13} />
                <span>{lang === 'bn' ? 'Google লগইন' : 'Sign In'}</span>
              </button>
            </div>
          )}

          {voiceNotice && (
            <p className="text-xs text-amber-800 dark:text-amber-300 px-1">{voiceNotice}</p>
          )}

          <div
            className={`rounded-2xl bg-white dark:bg-[#161c1a] border border-neutral-300 dark:border-neutral-700/80 transition ${accent.ring}`}
          >
            <textarea
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!isStreaming) onSend();
                }
              }}
              placeholder={
                isGuestOut
                  ? lang === 'bn'
                    ? 'আরও মেসেজ করতে Google দিয়ে লগইন করুন...'
                    : 'Sign in with Google to send more messages...'
                  : lang === 'bn'
                    ? 'এখানে আপনার প্রশ্ন লিখুন...'
                    : 'Ask anything...'
              }
              rows={2}
              className="w-full bg-transparent px-4 pt-3.5 pb-2 text-sm sm:text-[15px] outline-none resize-none placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            />

            <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                {proModeAllowed && (
                  <button
                    onClick={onToggleProMode}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition border ${
                      isProMode
                        ? `${accent.border} ${accent.soft} ${accent.text}`
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {isProMode
                      ? lang === 'bn' ? 'প্রো মোড' : 'Pro'
                      : lang === 'bn' ? 'সহজ মোড' : 'Easy'}
                  </button>
                )}

                {isProMode && proModeAllowed && (
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800/80 text-xs">
                    {([
                      { id: 'auto', bn: 'অটো', en: 'Auto' },
                      { id: 'fast', bn: 'দ্রুত', en: 'Fast' },
                      { id: 'deep', bn: 'গভীর', en: 'Deep' },
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        onClick={() => onModeChange(m.id)}
                        className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer whitespace-nowrap ${
                          selectedMode === m.id
                            ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                        }`}
                      >
                        {lang === 'bn' ? m.bn : m.en}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {voiceAllowed && (
                  <button
                    onClick={toggleVoice}
                    className={`p-2 rounded-lg transition cursor-pointer ${
                      listening
                        ? 'bg-red-600 text-white'
                        : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                    aria-label="Voice typing"
                    title={lang === 'bn' ? 'বলে লিখুন' : 'Voice typing'}
                  >
                    {listening ? <MicOff size={17} /> : <Mic size={17} />}
                  </button>
                )}

                {isStreaming ? (
                  <button
                    onClick={onStop}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium cursor-pointer"
                  >
                    <Square size={13} />
                    <span>{lang === 'bn' ? 'থামান' : 'Stop'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onSend()}
                    disabled={!input.trim()}
                    className={`p-2 rounded-lg transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${accent.solid}`}
                    aria-label="Send message"
                  >
                    <Send size={17} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 px-1">
            <span>
              {lang === 'bn'
                ? 'এআই ভুল করতে পারে — গুরুত্বপূর্ণ তথ্য যাচাই করুন।'
                : 'AI can make mistakes. Verify important details.'}
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {lang === 'bn'
                ? `আজ বাকি: ${quota.remaining} / ${quota.limit}`
                : `${quota.remaining} / ${quota.limit} left today`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
