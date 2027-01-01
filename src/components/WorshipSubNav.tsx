import React from 'react';
import { HeartHandshake, MoonStar, BookOpen } from 'lucide-react';

export type WorshipSection = 'salah' | 'duas' | 'names';

interface WorshipSubNavProps {
  active: WorshipSection;
  onSelect: (section: WorshipSection) => void;
}

export const WorshipSubNav: React.FC<WorshipSubNavProps> = ({
  active,
  onSelect,
}) => {
  return (
    <div
      role="navigation"
      aria-label="Salah, Duas and Names switcher"
      className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#064E3B]/[0.06] dark:bg-[#0A2921] border border-[#064E3B]/10 dark:border-emerald-300/15 w-full sm:w-auto"
    >
      <button
        type="button"
        onClick={() => onSelect('salah')}
        aria-label="Salah & Prayers"
        aria-current={active === 'salah' ? 'page' : undefined}
        className={`flex-1 sm:flex-initial min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
          active === 'salah'
            ? 'bg-[#064E3B] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22] shadow-xs'
            : 'text-[#404944] hover:text-[#022C22] dark:text-emerald-200/80 dark:hover:text-white'
        }`}
      >
        <MoonStar className="w-4 h-4 shrink-0" />
        <span>Salah<span className="hidden sm:inline"> &amp; Prayers</span></span>
      </button>

      <button
        type="button"
        onClick={() => onSelect('duas')}
        aria-label="Duas & Kalimas"
        aria-current={active === 'duas' ? 'page' : undefined}
        className={`flex-1 sm:flex-initial min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
          active === 'duas'
            ? 'bg-[#064E3B] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22] shadow-xs'
            : 'text-[#404944] hover:text-[#022C22] dark:text-emerald-200/80 dark:hover:text-white'
        }`}
      >
        <HeartHandshake className="w-4 h-4 shrink-0" />
        <span>Duas<span className="hidden sm:inline"> &amp; Kalimas</span></span>
      </button>
      <button
        type="button"
        onClick={() => onSelect('names')}
        aria-current={active === 'names' ? 'page' : undefined}
        className={`flex-1 sm:flex-initial min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
          active === 'names'
            ? 'bg-[#064E3B] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22] shadow-xs'
            : 'text-[#404944] hover:text-[#022C22] dark:text-emerald-200/80 dark:hover:text-white'
        }`}
      >
        <BookOpen className="w-4 h-4 shrink-0" />
        <span>99 Names</span>
      </button>
    </div>
  );
};
