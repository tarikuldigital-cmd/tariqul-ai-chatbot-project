import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Lang, Skill } from '../types';
import type { AccentTheme } from '../theme';

interface SkillsViewProps {
  skills: Skill[];
  lang: Lang;
  accent: AccentTheme;
  onSelectSkill: (skill: Skill) => void;
}

const CATEGORY_LABELS: Record<Skill['category'], { bn: string; en: string }> = {
  marketing: { bn: 'মার্কেটিং', en: 'Marketing' },
  writing: { bn: 'লেখালেখি', en: 'Writing' },
  learning: { bn: 'পড়াশোনা', en: 'Learning' },
  code: { bn: 'কোড', en: 'Code' },
  business: { bn: 'ব্যবসা', en: 'Business' },
};

export function SkillsView({ skills, lang, accent, onSelectSkill }: SkillsViewProps) {
  const [filter, setFilter] = useState<'all' | Skill['category']>('all');

  const filtered = filter === 'all' ? skills : skills.filter((s) => s.category === filter);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight">
              {lang === 'bn' ? 'তৈরি স্কিলসমূহ' : 'Ready Skills'}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {lang === 'bn'
                ? 'লম্বা নির্দেশনা লিখতে হবে না — যেকোনো স্কিলে ক্লিক করেই কাজ শুরু করুন।'
                : 'Pick a preset workflow to start immediately without writing long instructions.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80 text-xs overflow-x-auto max-w-full">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1.5 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {lang === 'bn' ? 'সবগুলো' : 'All'}
            </button>
            {(Object.keys(CATEGORY_LABELS) as Skill['category'][]).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-2.5 py-1.5 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  filter === cat
                    ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {lang === 'bn' ? CATEGORY_LABELS[cat].bn : CATEGORY_LABELS[cat].en}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
            {lang === 'bn' ? 'এই বিভাগে কোনো স্কিল চালু নেই।' : 'No active skills in this category.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((skill) => (
              <button
                key={skill.id}
                onClick={() => onSelectSkill(skill)}
                className={`p-5 rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 ${accent.hoverBorder} text-left transition cursor-pointer group flex flex-col justify-between gap-4`}
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {lang === 'bn' ? CATEGORY_LABELS[skill.category].bn : CATEGORY_LABELS[skill.category].en}
                  </p>
                  <h3 className="text-base font-semibold">
                    {lang === 'bn' ? skill.titleBn : skill.titleEn || skill.titleBn}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {lang === 'bn' ? skill.descBn : skill.descEn || skill.descBn}
                  </p>
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${accent.text}`}>
                  <span>{lang === 'bn' ? 'চ্যাটে শুরু করুন' : 'Open in chat'}</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
