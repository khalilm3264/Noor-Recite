import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Bookmark,
  Sparkles,
  Clock,
  Compass,
  Calendar,
  Heart,
  CornerDownLeft,
  BookOpen,
} from 'lucide-react';
import {
  AppScreen,
  BookmarkItem,
  HifzWeakWord,
  Surah,
  SurahDirectoryEntry,
  TranslationLanguage,
} from '../types/quran';
import { RecitationHistoryEntry } from '../utils/recitationHistory';
import {
  JUZ_DIRECTORY,
  filterSurahDirectory,
  formatJuzLabel,
  getJuzMeta,
  parseJuzQuery,
  parseQuranJumpQuery,
  searchAyahsInSurahs,
  surahTouchesJuz,
} from '../utils/surahSearch';
import { RubElHizbBadge } from './RubElHizbIcon';

interface SurahIndexViewProps {
  directory: SurahDirectoryEntry[];
  activeSurahId: number;
  loadingSurahId: number | null;
  loadError: string | null;
  bookmarks?: BookmarkItem[];
  weakWords?: HifzWeakWord[];
  recitationHistory?: RecitationHistoryEntry[];
  cachedSurahs?: Surah[];
  translationLanguage?: TranslationLanguage;
  onOpenSurah: (entry: SurahDirectoryEntry, ayahNumber?: number) => void;
  onBackToReader?: () => void;
  onNavigateHub?: (screen: AppScreen) => void;
}

type IndexFilter = 'all' | 'juz' | 'saved' | 'recent' | 'featured' | 'Meccan' | 'Medinan';

export const SurahIndexView: React.FC<SurahIndexViewProps> = ({
  directory,
  activeSurahId,
  loadingSurahId,
  loadError,
  bookmarks = [],
  weakWords = [],
  recitationHistory = [],
  cachedSurahs = [],
  translationLanguage = 'en',
  onOpenSurah,
  onBackToReader,
  onNavigateHub,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<IndexFilter>('all');
  const [selectedJuz, setSelectedJuz] = useState<number>(0);

  const savedSurahIds = useMemo(() => {
    const ids = new Set<number>();
    bookmarks.forEach((b) => ids.add(b.surahId));
    weakWords.forEach((w) => ids.add(w.surahId));
    return ids;
  }, [bookmarks, weakWords]);

  const recentSurahOrder = useMemo(() => {
    const map = new Map<number, number>();
    recitationHistory.forEach((entry) => {
      const prev = map.get(entry.surahId) ?? 0;
      if (entry.timestamp > prev) map.set(entry.surahId, entry.timestamp);
    });
    return map;
  }, [recitationHistory]);

  const parsedJump = useMemo(
    () => (query.trim() ? parseQuranJumpQuery(query, directory) : null),
    [directory, query]
  );

  const queryJuz = useMemo(
    () => (query.trim() ? parseJuzQuery(query) : null),
    [query]
  );

  const activeJuzMeta = useMemo(() => {
    const effectiveJuz = selectedJuz > 0 ? selectedJuz : queryJuz;
    return effectiveJuz ? getJuzMeta(effectiveJuz) : null;
  }, [queryJuz, selectedJuz]);

  const ayahHits = useMemo(
    () =>
      query.trim() && cachedSurahs.length > 0
        ? searchAyahsInSurahs(cachedSurahs, query, translationLanguage, 8)
        : [],
    [cachedSurahs, query, translationLanguage]
  );

  const filtered = useMemo(() => {
    const baseList = query.trim()
      ? filterSurahDirectory(directory, query)
      : directory;

    const list = baseList.filter((item) => {
      if (selectedJuz > 0 && !surahTouchesJuz(directory, item, selectedJuz)) {
        return false;
      }
      if (filter === 'featured' && !item.featured) return false;
      if (filter === 'Meccan' && item.revelationPlace !== 'Meccan') return false;
      if (filter === 'Medinan' && item.revelationPlace !== 'Medinan') return false;
      if (filter === 'saved' && !savedSurahIds.has(item.id)) return false;
      if (filter === 'recent' && !recentSurahOrder.has(item.id)) return false;
      return true;
    });

    if (filter === 'recent') {
      return [...list].sort(
        (a, b) => (recentSurahOrder.get(b.id) ?? 0) - (recentSurahOrder.get(a.id) ?? 0)
      );
    }
    if (filter === 'juz') {
      return [...list].sort((a, b) => a.juz - b.juz || a.id - b.id);
    }
    return list;
  }, [directory, filter, query, selectedJuz, savedSurahIds, recentSurahOrder]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {onBackToReader && (
          <button
            type="button"
            onClick={onBackToReader}
            className="min-h-[38px] px-3.5 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-white dark:bg-[#0A2921] text-xs font-bold text-[#064E3B] dark:text-emerald-200 hover:bg-[#064E3B]/6 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Reader</span>
          </button>
        )}

        {onNavigateHub && (
          <div
            role="navigation"
            aria-label="Qur'an Discovery Hub"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#064E3B]/[0.06] dark:bg-[#0A2921] border border-[#064E3B]/10 dark:border-emerald-300/15"
          >
            <button
              type="button"
              className="min-h-[36px] px-3.5 rounded-xl bg-[#064E3B] text-white dark:bg-emerald-500 dark:text-[#022C22] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>114 Surahs &amp; Juz</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHub('khatmah')}
              className="min-h-[36px] px-3.5 rounded-xl text-[#404944] hover:text-[#022C22] dark:text-emerald-200/80 dark:hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Daily Khatmah Planner</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHub('topics')}
              className="min-h-[36px] px-3.5 rounded-xl text-[#404944] hover:text-[#022C22] dark:text-emerald-200/80 dark:hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Thematic Topics &amp; Heart</span>
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#022C22] dark:text-[#E6FFF4]">
            Surah &amp; Juz Directory
          </h1>
          <span className="text-xs font-medium text-[#0F766E] dark:text-emerald-300/85 tabular-nums">
            Showing {filtered.length} of {directory.length} Chapters
          </span>
        </div>
        <p className="text-sm text-[#404944] dark:text-emerald-200/80 max-w-2xl">
          Browse all 114 chapters of the Noble Qur&apos;an across all 30 named Juz with synchronized word-by-word recitation, transliteration, and Ayah contemplation.
        </p>
      </div>

      {/* Search + Juz Picker + Segmented Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#707974] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (parsedJump) {
                    onOpenSurah(parsedJump.surah, parsedJump.ayah);
                  } else if (filtered.length > 0) {
                    onOpenSurah(filtered[0], 1);
                  } else if (ayahHits.length > 0) {
                    const hitEntry = directory.find((d) => d.id === ayahHits[0].surahId);
                    if (hitEntry) onOpenSurah(hitEntry, ayahHits[0].ayahNumber);
                  }
                }
              }}
              placeholder="Search Surah (Yaseen, Kahf, 1–114), Juz (‘Amma, Tabarak, 30), Ayah (2:255, Kursi), or phrase..."
              aria-label="Search Surahs, Juz, or Ayahs"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#064E3B]/12 dark:border-emerald-300/18 bg-white dark:bg-[#0A2921] text-sm text-[#022C22] dark:text-[#E6FFF4] placeholder:text-[#707974] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
            />
          </div>

          <select
            aria-label="Filter by Juz"
            value={selectedJuz}
            onChange={(e) => setSelectedJuz(Number(e.target.value))}
            className="min-h-[44px] px-3 rounded-xl border border-[#064E3B]/12 dark:border-emerald-300/18 bg-white dark:bg-[#0A2921] text-xs sm:text-sm font-semibold text-[#022C22] dark:text-[#E6FFF4] focus:outline-none focus:ring-2 focus:ring-[#D97706] cursor-pointer"
          >
            <option value={0}>All 30 Juz</option>
            {JUZ_DIRECTORY.map((juz) => (
              <option key={juz.id} value={juz.id}>
                Juz {juz.id} · {juz.nameSimple} ({juz.nameArabic})
              </option>
            ))}
          </select>
        </div>

        {parsedJump && (
          <button
            type="button"
            onClick={() => onOpenSurah(parsedJump.surah, parsedJump.ayah)}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D97706]/14 hover:bg-[#D97706]/22 dark:bg-amber-400/18 dark:hover:bg-amber-400/25 border border-[#D97706]/40 dark:border-amber-400/40 text-left flex items-center justify-between gap-3 transition-colors"
          >
            <span className="text-xs sm:text-sm font-bold text-[#904D00] dark:text-amber-200">
              Jump directly to {parsedJump.surah.id}. {parsedJump.surah.nameSimple} · Ayah{' '}
              {parsedJump.ayah}
              {parsedJump.label ? ` (${parsedJump.label})` : ''}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#904D00] dark:text-amber-200 shrink-0">
              <CornerDownLeft className="w-3.5 h-3.5" />
              <span>Open</span>
            </span>
          </button>
        )}

        {activeJuzMeta && (
          <div className="rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#064E3B]/[0.05] dark:bg-emerald-400/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#064E3B] dark:text-emerald-200">
                Juz {activeJuzMeta.id} · {activeJuzMeta.nameSimple}{' '}
                <span dir="rtl" className="font-quran-amiri text-base font-normal ml-1">
                  ({activeJuzMeta.nameArabic})
                </span>
              </p>
              <p className="text-[11px] text-[#404944] dark:text-emerald-200/75">
                Begins at Surah {activeJuzMeta.startSurahId}, Ayah {activeJuzMeta.startAyah} · {filtered.length} Surah{filtered.length === 1 ? '' : 's'} shown
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const startEntry = directory.find((d) => d.id === activeJuzMeta.startSurahId);
                if (startEntry) onOpenSurah(startEntry, activeJuzMeta.startAyah);
              }}
              className="min-h-[34px] px-3 rounded-lg bg-[#064E3B] hover:bg-[#003527] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Read from {activeJuzMeta.startSurahId}:{activeJuzMeta.startAyah}</span>
            </button>
          </div>
        )}

        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-[#064E3B]/[0.06] dark:bg-[#0A2921] border border-[#064E3B]/8 dark:border-emerald-300/12 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Filter Surahs"
        >
          {(
            [
              { id: 'all', label: `Surahs (${directory.length})` },
              { id: 'juz', label: 'Juz Order' },
              { id: 'saved', label: `Saved & Hifz (${savedSurahIds.size})` },
              { id: 'recent', label: `Recent (${recentSurahOrder.size})` },
              { id: 'featured', label: 'Full Tajweed' },
              { id: 'Meccan', label: 'Meccan' },
              { id: 'Medinan', label: 'Medinan' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#064E3B] shadow-xs dark:bg-emerald-500 dark:text-[#022C22]'
                    : 'text-[#404944] hover:text-[#022C22] dark:text-emerald-200/75 dark:hover:text-[#E6FFF4]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/50 dark:bg-rose-950/50 dark:border-rose-400/30 px-4 py-3 text-xs font-medium text-[#93000A] dark:text-rose-200"
        >
          {loadError}
        </div>
      )}

      {/* Ayah text hits across cached Surahs when searching phrases */}
      {ayahHits.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-emerald-300">
            Matching Ayahs ({ayahHits.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ayahHits.map((hit) => {
              const entry = directory.find((d) => d.id === hit.surahId);
              return (
                <button
                  key={hit.verseKey}
                  type="button"
                  onClick={() => entry && onOpenSurah(entry, hit.ayahNumber)}
                  className="text-left rounded-2xl border border-[#064E3B]/12 dark:border-emerald-300/18 bg-white dark:bg-[#0A2921] p-4 space-y-1.5 hover:border-[#D97706] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#064E3B] dark:text-emerald-200 tabular-nums">
                      {hit.surahName} · Ayah {hit.verseKey}
                    </span>
                    <span className="text-[11px] text-[#404944] dark:text-emerald-200/75">
                      {formatJuzLabel(hit.juz)}
                    </span>
                  </div>
                  <p className="text-xs text-[#022C22]/85 dark:text-[#D0FAEA]/85 line-clamp-2">
                    {hit.snippet}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Surah Grid */}
      {filtered.length === 0 && ayahHits.length === 0 ? (
        <div className="rounded-2xl border border-[#064E3B]/10 dark:border-emerald-300/15 bg-white dark:bg-[#0A2921] p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#022C22] dark:text-[#E6FFF4]">
            {query.trim()
              ? `No chapters match “${query}”`
              : filter === 'recent'
              ? 'No recently recited chapters yet'
              : filter === 'saved'
              ? 'No saved chapters or weak Hifz words yet'
              : 'No matching chapters found'}
          </p>
          <p className="text-sm text-[#404944] dark:text-emerald-200/75">
            {query.trim()
              ? 'Try searching by Surah number (1–114), Juz name (e.g. ‘Amma), or Ayah reference (e.g. 2:255).'
              : filter === 'recent'
              ? 'Play any Surah in the Reader to see your recent recitation history here.'
              : filter === 'saved'
              ? 'Bookmark Ayahs or flag words in the Hifz Quiz to review them here.'
              : 'Select All Surahs to browse all 114 chapters.'}
          </p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((entry) => {
            const isCurrent = entry.id === activeSurahId;
            const isLoading = entry.id === loadingSurahId;
            const hasBookmark = bookmarks.some((b) => b.surahId === entry.id);
            const weakCount = weakWords.filter((w) => w.surahId === entry.id).length;
            const isRecent = recentSurahOrder.has(entry.id);

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onOpenSurah(entry)}
                disabled={isLoading}
                className={`text-left rounded-2xl p-5 border transition-all flex items-center justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                  isCurrent
                    ? 'border-[#D97706]/50 bg-gradient-to-b from-[#064E3B]/[0.03] to-[#D97706]/[0.05] dark:border-amber-400/50 dark:from-emerald-950/60 dark:to-amber-950/25 ayah-card-active'
                    : 'border-[#064E3B]/10 dark:border-emerald-300/12 bg-white dark:bg-[#0A2921]/90 hover:border-[#064E3B]/30 dark:hover:border-emerald-300/30 ayah-card-resting'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <RubElHizbBadge className="w-10 h-10" label={entry.id} active={isCurrent} />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-base font-bold text-[#022C22] dark:text-[#E6FFF4] truncate">
                        {entry.nameSimple}
                      </h2>
                      {hasBookmark && (
                        <Bookmark className="w-3.5 h-3.5 text-[#D97706] dark:text-amber-300 fill-current shrink-0" />
                      )}
                      {weakCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#B45309] dark:text-amber-300 shrink-0">
                          <Sparkles className="w-3 h-3" />
                          {weakCount}
                        </span>
                      )}
                      {filter === 'recent' && isRecent && !hasBookmark && weakCount === 0 && (
                        <Clock className="w-3.5 h-3.5 text-[#0F766E] dark:text-emerald-300 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#404944] dark:text-emerald-200/80 truncate">
                      {entry.nameMeaning}
                    </p>
                    <p className="text-[11px] font-medium text-[#0F766E] dark:text-emerald-300/80 tabular-nums truncate">
                      {formatJuzLabel(entry.juz)} · {entry.revelationPlace} · {entry.totalAyahs} Ayahs
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    dir="rtl"
                    className="font-quran-amiri text-xl font-bold text-[#003527] dark:text-amber-200"
                  >
                    {entry.nameArabic}
                  </span>
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#D97706]" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-[#064E3B]/45 group-hover:text-[#D97706] group-hover:translate-x-0.5 transition-all dark:text-emerald-300/50 dark:group-hover:text-amber-300" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
