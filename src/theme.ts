import type { AccentKey } from './types';

export interface AccentTheme {
  id: AccentKey;
  label: string;
  swatch: string;
  solid: string;
  text: string;
  soft: string;
  border: string;
  ring: string;
  hoverBorder: string;
}

export const ACCENTS: Record<AccentKey, AccentTheme> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatch: 'bg-[#0b6b4f]',
    solid: 'bg-[#0b6b4f] hover:bg-[#095740] text-white dark:bg-[#49b990] dark:hover:bg-[#3da680] dark:text-[#0b1310]',
    text: 'text-[#0b6b4f] dark:text-[#5fd0a8]',
    soft: 'bg-[#0b6b4f]/10 dark:bg-[#5fd0a8]/15',
    border: 'border-[#0b6b4f] dark:border-[#5fd0a8]',
    ring: 'focus-within:ring-2 focus-within:ring-[#0b6b4f]/40 dark:focus-within:ring-[#5fd0a8]/40',
    hoverBorder: 'hover:border-[#0b6b4f]/60 dark:hover:border-[#5fd0a8]/60',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    swatch: 'bg-indigo-600',
    solid: 'bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-indigo-400 dark:hover:bg-indigo-300 dark:text-slate-950',
    text: 'text-indigo-600 dark:text-indigo-400',
    soft: 'bg-indigo-600/10 dark:bg-indigo-400/15',
    border: 'border-indigo-600 dark:border-indigo-400',
    ring: 'focus-within:ring-2 focus-within:ring-indigo-500/40 dark:focus-within:ring-indigo-400/40',
    hoverBorder: 'hover:border-indigo-500/60 dark:hover:border-indigo-400/60',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    swatch: 'bg-amber-600',
    solid: 'bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-stone-950',
    text: 'text-amber-700 dark:text-amber-400',
    soft: 'bg-amber-600/10 dark:bg-amber-400/15',
    border: 'border-amber-600 dark:border-amber-400',
    ring: 'focus-within:ring-2 focus-within:ring-amber-500/40 dark:focus-within:ring-amber-400/40',
    hoverBorder: 'hover:border-amber-500/60 dark:hover:border-amber-400/60',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    swatch: 'bg-rose-600',
    solid: 'bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-400 dark:hover:bg-rose-300 dark:text-neutral-950',
    text: 'text-rose-600 dark:text-rose-400',
    soft: 'bg-rose-600/10 dark:bg-rose-400/15',
    border: 'border-rose-600 dark:border-rose-400',
    ring: 'focus-within:ring-2 focus-within:ring-rose-500/40 dark:focus-within:ring-rose-400/40',
    hoverBorder: 'hover:border-rose-500/60 dark:hover:border-rose-400/60',
  },
};
