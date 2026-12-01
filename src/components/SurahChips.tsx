import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  CornerDownLeft,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { Surah, SurahDirectoryEntry, TranslationLanguage } from '../types/quran';
import {
  filterSurahDirectory,
  formatJuzLabel,
  getJuzMeta,
  parseJuzQuery,
  parseQuranJumpQuery,
  searchAyahsInSurahs,
} from '../utils/surahSearch';

interface SurahChipsProps {
  directory: SurahDirectoryEntry[];
  activeSurahId: number;
  activeAyahNumber?: number;
  totalAyahs?: number;
  loadingSurahId: number | null;
  cachedSurahs?: Surah[];
  translationLanguage?: TranslationLanguage;
  onSelectSurah: (entry: SurahDirectoryEntry, ayahNumber?: number) => void;
  onSelectAyah?: (ayahNumber: number) => void;
  onOpenAllSurahs?: () => void;
}

const COMMON_QUICK_SURAH_IDS = [1, 2, 18, 36, 55, 56, 67, 78, 87, 112, 113, 114];

export const SurahChips: React.FC<SurahChipsProps> = ({
  directory,
  activeSurahId,
  activeAyahNumber = 1,
  totalAyahs,
  loadingSurahId,
  cachedSurahs = [],
  translationLanguage = 'en',
  onSelectSurah,
  onSelectAyah,
  onOpenAllSurahs,
}) => {
  const [query, setQuery] = useState('');
  const [ayahInput, setAyahInput] = useState(String(activeAyahNumber));
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const ayahInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAyahInput(String(activeAyahNumber));
  }, [activeAyahNumber, activeSurahId]);

  const activeEntry = useMemo(
    () => directory.find((entry) => entry.id === activeSurahId) ?? directory[0],
    [directory, activeSurahId]
  );

  const effectiveTotalAyahs = totalAyahs ?? activeEntry?.totalAyahs ?? 1;

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  const parsedJump = useMemo(
    () => (isSearching ? parseQuranJumpQuery(trimmedQuery, directory) : null),
    [directory, isSearching, trimmedQuery]
  );

  const matchedJuz = useMemo(
    () => (isSearching ? parseJuzQuery(trimmedQuery) : null),
    [isSearching, trimmedQuery]
  );

  const matchedJuzMeta = useMemo(
    () => (matchedJuz !== null ? getJuzMeta(matchedJuz) : null),
    [matchedJuz]
  );

  const searchResults = useMemo(
    () => (isSearching ? filterSurahDirectory(directory, trimmedQuery) : []),
    [directory, isSearching, trimmedQuery]
  );

  const ayahHits = useMemo(
    () =>
      isSearching && cachedSurahs.length > 0
        ? searchAyahsInSurahs(cachedSurahs, trimmedQuery, translationLanguage, 8)
        : [],
    [cachedSurahs, isSearching, translationLanguage, trimmedQuery]
  );

  const quickEntries = useMemo(() => {
    const idSet = new Set<number>(COMMON_QUICK_SURAH_IDS);
    idSet.add(activeSurahId);
    return directory.filter((entry) => idSet.has(entry.id));
  }, [directory, activeSurahId]);

  const handleSelectEntry = (entry: SurahDirectoryEntry, ayahNum = 1) => {
    setQuery('');
    onSelectSurah(entry, ayahNum);
  };

  const handleSelectSurahId = (surahId: number, ayahNum = 1) => {
    const entry = directory.find((e) => e.id === surahId);
    if (entry) {
      handleSelectEntry(entry, ayahNum);
    }
  };

  const handleStepSurah = (delta: -1 | 1) => {
    const idx = directory.findIndex((entry) => entry.id === activeSurahId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + directory.length) % directory.length;
    const nextEntry = directory[nextIdx];
    if (nextEntry) {
      onSelectSurah(nextEntry, 1);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      searchInputRef.current?.blur();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (parsedJump) {
        handleSelectEntry(parsedJump.surah, parsedJump.ayah);
      } else if (searchResults.length > 0) {
        handleSelectEntry(searchResults[0], 1);
      } else if (ayahHits.length > 0) {
        handleSelectSurahId(ayahHits[0].surahId, ayahHits[0].ayahNumber);
      }
    }
  };

  const handleSubmitAyahJump = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSelectAyah) return;
    const parsed = Number.parseInt(ayahInput.trim(), 10);
    if (!Number.isFinite(parsed)) {
      setAyahInput(String(activeAyahNumber));
      return;
    }
    const clamped = Math.min(effectiveTotalAyahs, Math.max(1, parsed));
    setAyahInput(String(clamped));
    onSelectAyah(clamped);
    ayahInputRef.current?.blur();
  };

  return (
    <section
      aria-label="Surah and Ayah quick navigation"
      className="rounded-2xl border border-[#064E3B]/12 dark:border-emerald-300/18 bg-white/95 dark:bg-[#0A2921]/95 p-3 sm:p-3.5 space-y-2.5 shadow-xs"
    >
      {/* Row 1: Search Box + Direct Surah Dropdown + Compact Ayah Jump Input + All 114 */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#0F766E] dark:text-emerald-300/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search Surah (Yaseen, Kahf, 36), Juz (‘Amma, 30), Ayah (2:255, Kursi), or phrase..."
            aria-label="Search Surah, Juz, or jump to Ayah"
            className="w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#FBFBFA] dark:bg-[#041D17] text-sm text-[#022C22] dark:text-[#E6FFF4] placeholder:text-[#707974] dark:placeholder:text-emerald-200/45 focus:outline-none focus:ring-2 focus:ring-[#D97706]"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear Qur'an search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#404944] hover:text-[#022C22] hover:bg-[#064E3B]/8 dark:text-emerald-200/80 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Direct Surah Picker + Prev/Next + Numeric Ayah Jump + Browse 114 */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 flex-1 sm:flex-initial min-w-0">
            <button
              type="button"
              onClick={() => handleStepSurah(-1)}
              disabled={loadingSurahId !== null}
              aria-label="Previous Surah"
              title="Previous Surah"
              className="min-h-[42px] w-9 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#FBFBFA] dark:bg-[#041D17] text-[#064E3B] dark:text-emerald-200 hover:bg-[#064E3B]/8 dark:hover:bg-emerald-400/12 flex items-center justify-center shrink-0 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              aria-label="Select Surah"
              value={activeSurahId}
              disabled={loadingSurahId !== null}
              onChange={(e) => {
                const picked = directory.find(
                  (entry) => entry.id === Number(e.target.value)
                );
                if (picked) {
                  handleSelectEntry(picked, 1);
                }
              }}
              className="min-h-[42px] flex-1 sm:w-44 min-w-0 px-2.5 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#FBFBFA] dark:bg-[#041D17] text-xs sm:text-sm font-semibold text-[#022C22] dark:text-[#E6FFF4] focus:outline-none focus:ring-2 focus:ring-[#D97706] cursor-pointer"
            >
              {directory.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.id}. {entry.nameSimple}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleStepSurah(1)}
              disabled={loadingSurahId !== null}
              aria-label="Next Surah"
              title="Next Surah"
              className="min-h-[42px] w-9 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#FBFBFA] dark:bg-[#041D17] text-[#064E3B] dark:text-emerald-200 hover:bg-[#064E3B]/8 dark:hover:bg-emerald-400/12 flex items-center justify-center shrink-0 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {onSelectAyah && (
            <form
              onSubmit={handleSubmitAyahJump}
              className="min-h-[42px] px-2 rounded-xl border border-[#064E3B]/15 dark:border-emerald-300/20 bg-[#FBFBFA] dark:bg-[#041D17] inline-flex items-center gap-1.5 shrink-0"
            >
              <label
                htmlFor="ayah-jump-input"
                className="text-[11px] font-semibold text-[#404944] dark:text-emerald-200/75"
              >
                Ayah
              </label>
              <input
                id="ayah-jump-input"
                ref={ayahInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={ayahInput}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setAyahInput(e.target.value.replace(/[^0-9]/g, ''))}
                onBlur={() => {
                  if (!ayahInput.trim()) setAyahInput(String(activeAyahNumber));
                }}
                aria-label={`Jump to Ayah (1 to ${effectiveTotalAyahs})`}
                className="w-11 px-1.5 py-1 rounded-lg border border-[#064E3B]/15 dark:border-emerald-300/20 bg-white dark:bg-[#0A2921] text-center text-xs font-bold tabular-nums text-[#022C22] dark:text-[#E6FFF4] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
              />
              <span className="text-[11px] font-medium text-[#707974] dark:text-emerald-200/65 tabular-nums">
                /{effectiveTotalAyahs}
              </span>
              <button
                type="submit"
                className="px-2 py-1 rounded-lg bg-[#064E3B]/10 hover:bg-[#064E3B] text-[#064E3B] hover:text-white dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-500 dark:hover:text-[#022C22] text-[11px] font-bold transition-colors"
              >
                Go
              </button>
            </form>
          )}

          {onOpenAllSurahs && (
            <button
              type="button"
              onClick={onOpenAllSurahs}
              className="min-h-[42px] px-3 rounded-xl bg-[#064E3B] hover:bg-[#003527] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#022C22] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>All 114</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Search Results Panel (vertical grid — zero horizontal scrolling!) */}
      {isSearching ? (
        <div className="pt-2 border-t border-[#064E3B]/10 dark:border-emerald-300/12 space-y-2.5">
          {parsedJump && (
            <button
              type="button"
              onClick={() => handleSelectEntry(parsedJump.surah, parsedJump.ayah)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D97706]/14 hover:bg-[#D97706]/22 dark:bg-amber-400/18 dark:hover:bg-amber-400/25 border border-[#D97706]/40 dark:border-amber-400/40 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#904D00] dark:text-amber-200 truncate">
                  Jump directly to {parsedJump.surah.id}. {parsedJump.surah.nameSimple} · Ayah{' '}
                  {parsedJump.ayah}
                  {parsedJump.label ? ` (${parsedJump.label})` : ''}
                </p>
                <p className="text-[11px] text-[#404944] dark:text-emerald-200/80">
                  {parsedJump.surah.nameMeaning} · {parsedJump.surah.totalAyahs} Ayahs
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#904D00] dark:text-amber-200 shrink-0">
                <CornerDownLeft className="w-3.5 h-3.5" />
                <span>Go</span>
              </span>
            </button>
          )}

          {matchedJuzMeta && (
            <button
              type="button"
              onClick={() =>
                handleSelectSurahId(matchedJuzMeta.startSurahId, matchedJuzMeta.startAyah)
              }
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#064E3B]/[0.07] hover:bg-[#064E3B]/12 dark:bg-emerald-400/12 dark:hover:bg-emerald-400/18 border border-[#064E3B]/20 dark:border-emerald-300/25 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#064E3B] dark:text-emerald-200 truncate">
                  Juz {matchedJuzMeta.id} · {matchedJuzMeta.nameSimple}{' '}
                  <span dir="rtl" className="font-quran-amiri text-base font-normal ml-1">
                    ({matchedJuzMeta.nameArabic})
                  </span>
                </p>
                <p className="text-[11px] text-[#404944] dark:text-emerald-200/75">
                  Starts at Surah {matchedJuzMeta.startSurahId}, Ayah {matchedJuzMeta.startAyah} ·{' '}
                  {searchResults.length} Surah{searchResults.length === 1 ? '' : 's'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#064E3B] dark:text-emerald-200 shrink-0">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Start</span>
              </span>
            </button>
          )}

          <div className="flex items-center justify-between text-[11px] font-semibold text-[#404944] dark:text-emerald-200/75 px-0.5">
            <span>
              {matchedJuzMeta
                ? `Juz ${matchedJuzMeta.id} (${matchedJuzMeta.nameSimple}) · ${searchResults.length} Surah${searchResults.length === 1 ? '' : 's'}`
                : `${searchResults.length} matching Surah${searchResults.length === 1 ? '' : 's'}${
                    ayahHits.length > 0 ? ` · ${ayahHits.length} Ayah text match${ayahHits.length === 1 ? '' : 'es'}` : ''
                  }`}
            </span>
            {(searchResults.length > 0 || ayahHits.length > 0) && (
              <span className="hidden sm:inline text-[#0F766E] dark:text-emerald-300">
                Press Enter to open top match
              </span>
            )}
          </div>

          {searchResults.length === 0 && ayahHits.length === 0 ? (
            <p className="text-xs text-[#404944] dark:text-emerald-200/75 py-2 px-1">
              No Surah or Ayah matched &ldquo;{trimmedQuery}&rdquo;. Try a Surah name (e.g. Yaseen, Kahf), number (1–114), Juz (e.g. Juz 30, &lsquo;Amma), or Ayah (e.g. 2:255, Kursi).
            </p>
          ) : (
            <>
              {searchResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[280px] overflow-y-auto pr-0.5">
                  {searchResults.map((entry) => {
                    const isSelected = entry.id === activeSurahId;
                    const isLoading = entry.id === loadingSurahId;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          handleSelectEntry(
                            entry,
                            parsedJump?.surah.id === entry.id ? parsedJump.ayah : 1
                          )
                        }
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-[#064E3B] text-white border-[#064E3B] dark:bg-emerald-500 dark:text-[#022C22] dark:border-emerald-500'
                            : 'bg-[#FBFBFA] hover:bg-[#E6FFF4]/60 text-[#022C22] border-[#064E3B]/12 dark:bg-[#041D17] dark:text-[#E6FFF4] dark:border-emerald-300/15 dark:hover:border-emerald-300/35'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">
                            {entry.id}. {entry.nameSimple}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isSelected
                                ? 'text-white/80 dark:text-[#022C22]/80'
                                : 'text-[#404944] dark:text-emerald-200/75'
                            }`}
                          >
                            {entry.nameMeaning} · {formatJuzLabel(entry.juz)} · {entry.totalAyahs} Ayahs
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            dir="rtl"
                            className={`font-quran-amiri text-base leading-none ${
                              isSelected
                                ? 'text-[#FFDCC3] dark:text-[#022C22]'
                                : 'text-[#0F766E] dark:text-emerald-300'
                            }`}
                          >
                            {entry.nameArabic}
                          </span>
                          {isLoading && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97706]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {ayahHits.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold text-[#0F766E] dark:text-emerald-300 px-0.5">
                    Matching Ayahs ({ayahHits.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-0.5">
                    {ayahHits.map((hit) => (
                      <button
                        key={hit.verseKey}
                        type="button"
                        onClick={() => handleSelectSurahId(hit.surahId, hit.ayahNumber)}
                        className="px-3 py-2 rounded-xl border border-[#064E3B]/12 dark:border-emerald-300/18 bg-[#FBFBFA] hover:bg-[#E6FFF4]/60 dark:bg-[#041D17] dark:hover:border-emerald-300/35 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#064E3B] dark:text-emerald-200 tabular-nums">
                            {hit.surahName} · Ayah {hit.verseKey}
                          </span>
                          <span className="text-[10.5px] text-[#404944] dark:text-emerald-200/70">
                            {formatJuzLabel(hit.juz)}
                          </span>
                        </div>
                        <p className="text-xs text-[#022C22]/85 dark:text-[#D0FAEA]/85 line-clamp-2">
                          {hit.snippet}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* Row 2: Compact Quick-Jump Strip (Popular Chapters + Active Surah, no endless 114-pill scroll) */
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          <span className="text-[11px] font-semibold text-[#404944] dark:text-emerald-200/70 whitespace-nowrap shrink-0 pr-1">
            Quick:
          </span>
          {quickEntries.map((entry) => {
            const isSelected = entry.id === activeSurahId;
            const isLoading = entry.id === loadingSurahId;
            return (
              <button
                key={entry.id}
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectEntry(entry, 1)}
                className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                  isSelected
                    ? 'bg-[#064E3B] text-white border-[#064E3B] dark:bg-emerald-500 dark:text-[#022C22] dark:border-emerald-500 font-semibold'
                    : 'bg-[#FBFBFA] text-[#022C22] border-[#064E3B]/12 hover:border-[#064E3B]/35 hover:bg-[#E6FFF4]/50 dark:bg-[#041D17] dark:text-[#E6FFF4] dark:border-emerald-300/15 dark:hover:border-emerald-300/35'
                }`}
              >
                {isLoading && (
                  <Loader2 className="w-3 h-3 animate-spin text-[#D97706] shrink-0" />
                )}
                <span>
                  {entry.id}. {entry.nameSimple}
                </span>
              </button>
            );
          })}
          {onOpenAllSurahs && (
            <button
              type="button"
              onClick={onOpenAllSurahs}
              className="min-h-[34px] px-3 py-1 rounded-full border border-dashed border-[#064E3B]/25 dark:border-emerald-300/30 text-xs font-semibold text-[#0F766E] hover:text-[#064E3B] hover:border-[#064E3B]/50 dark:text-emerald-300 whitespace-nowrap shrink-0"
            >
              Browse All 114 →
            </button>
          )}
        </div>
      )}
    </section>
  );
};
