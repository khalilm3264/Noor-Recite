import { SurahDirectoryEntry } from '../types/quran';

export interface ParsedQuranJump {
  surah: SurahDirectoryEntry;
  ayah: number;
}

export function normalizeSurahSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`ʻ\-–—\s.]/g, '')
    .trim();
}

function normalizeArabicSurahName(raw: string): string {
  return raw
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0640/g, '')
    .replace(/^سورة\s*/, '')
    .replace(/\s+/g, '')
    .trim();
}

// Exact Juz start markers [surahId, startAyah] for Juz 1..30.
// When Juz J starts at ayah > 1 of Surah S, Surah S spans into Juz J.
// When Juz J starts at ayah === 1 of Surah S, the previous Surah ended at Juz J - 1.
const JUZ_START_SURAH_AYAH: ReadonlyArray<readonly [number, number]> = [
  [1, 1],   // Juz 1: 1:1
  [2, 142], // Juz 2: 2:142
  [2, 253], // Juz 3: 2:253
  [3, 93],  // Juz 4: 3:93
  [4, 24],  // Juz 5: 4:24
  [4, 148], // Juz 6: 4:148
  [5, 82],  // Juz 7: 5:82
  [6, 111], // Juz 8: 6:111
  [7, 88],  // Juz 9: 7:88
  [8, 41],  // Juz 10: 8:41
  [9, 93],  // Juz 11: 9:93
  [11, 6],  // Juz 12: 11:6
  [12, 53], // Juz 13: 12:53
  [15, 1],  // Juz 14: 15:1
  [17, 1],  // Juz 15: 17:1
  [18, 75], // Juz 16: 18:75
  [21, 1],  // Juz 17: 21:1
  [23, 1],  // Juz 18: 23:1
  [25, 21], // Juz 19: 25:21
  [27, 56], // Juz 20: 27:56
  [29, 46], // Juz 21: 29:46
  [33, 31], // Juz 22: 33:31
  [36, 28], // Juz 23: 36:28
  [39, 32], // Juz 24: 39:32
  [41, 47], // Juz 25: 41:47
  [46, 1],  // Juz 26: 46:1
  [51, 31], // Juz 27: 51:31
  [58, 1],  // Juz 28: 58:1
  [67, 1],  // Juz 29: 67:1
  [78, 1],  // Juz 30: 78:1
];

export function getSurahJuzRange(
  _directory: SurahDirectoryEntry[],
  surahId: number
): { startJuz: number; endJuz: number } {
  let startJuz = 1;
  let endJuz = 1;
  for (let i = 0; i < JUZ_START_SURAH_AYAH.length; i++) {
    const juzNum = i + 1;
    const [jSurah, jAyah] = JUZ_START_SURAH_AYAH[i];
    if (jSurah < surahId || (jSurah === surahId && jAyah === 1)) {
      startJuz = juzNum;
    }
    if (jSurah <= surahId) {
      endJuz = juzNum;
    }
  }
  return { startJuz, endJuz: Math.max(startJuz, endJuz) };
}

export function surahTouchesJuz(
  directory: SurahDirectoryEntry[],
  entry: SurahDirectoryEntry,
  juzNumber: number
): boolean {
  const { startJuz, endJuz } = getSurahJuzRange(directory, entry.id);
  return juzNumber >= startJuz && juzNumber <= endJuz;
}

export function parseJuzQuery(rawQuery: string): number | null {
  const trimmed = rawQuery.trim().toLowerCase();
  const match =
    trimmed.match(/^(?:juz|j|para|p)\s*(\d{1,2})$/) ??
    trimmed.match(/^(\d{1,2})\s*(?:juz|para)$/);
  if (!match) return null;
  const juz = Number(match[1]);
  return Number.isInteger(juz) && juz >= 1 && juz <= 30 ? juz : null;
}

export function filterSurahDirectory(
  directory: SurahDirectoryEntry[],
  rawQuery: string
): SurahDirectoryEntry[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return directory;

  const juzQuery = parseJuzQuery(trimmed);
  if (juzQuery !== null) {
    return directory.filter((entry) => surahTouchesJuz(directory, entry, juzQuery));
  }

  const numericRef = trimmed.match(/^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/);
  if (numericRef) {
    const surahId = Number(numericRef[1]);
    return directory.filter((entry) => entry.id === surahId);
  }

  const lower = trimmed.toLowerCase();
  const normQuery = normalizeSurahSearchText(trimmed);
  const arabicQuery = normalizeArabicSurahName(trimmed);
  const isPureNumber = /^\d{1,3}$/.test(trimmed);

  // Also support "name 255" (e.g. "baqarah 255" -> match baqarah)
  const nameWithAyah = trimmed.match(/^(.+?)\s+(\d{1,3})$/);
  const nameOnlyNorm = nameWithAyah ? normalizeSurahSearchText(nameWithAyah[1]) : '';

  const scored = directory
    .map((entry) => {
      let score = 0;
      const normName = normalizeSurahSearchText(entry.nameSimple);
      const normMeaning = normalizeSurahSearchText(entry.nameMeaning);
      const normArabic = normalizeArabicSurahName(entry.nameArabic);
      const idStr = String(entry.id);

      if (isPureNumber) {
        if (idStr === trimmed) score = 1000;
        else if (idStr.startsWith(trimmed)) score = 700 - entry.id;
        else if (idStr.includes(trimmed)) score = 400 - entry.id;
      } else {
        if (normQuery && normName === normQuery) score = 1000;
        else if (normQuery && normName.startsWith(normQuery)) score = 850;
        else if (normQuery && normName.replace(/^(al|ar|as|ash|at|az|ad|an)/, '').startsWith(normQuery)) {
          score = 820;
        } else if (normQuery && normName.includes(normQuery)) score = 700;
        else if (normQuery && normMeaning.includes(normQuery)) score = 600;
        else if (entry.nameMeaning.toLowerCase().includes(lower)) score = 580;
        else if (arabicQuery && normArabic.includes(arabicQuery)) score = 750;
        else if (nameOnlyNorm && normName.includes(nameOnlyNorm)) score = 650;
        else if (idStr === trimmed) score = 950;
      }

      return { entry, score };
    })
    .filter((item) => item.score > 0);

  scored.sort((a, b) => b.score - a.score || a.entry.id - b.entry.id);
  return scored.map((item) => item.entry);
}

export function parseQuranJumpQuery(
  rawQuery: string,
  directory: SurahDirectoryEntry[]
): ParsedQuranJump | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  // Pattern 1: "2:255", "36:58", "2.255", "2 255"
  const numericRef = trimmed.match(/^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/);
  if (numericRef) {
    const surahId = Number(numericRef[1]);
    const rawAyah = Number(numericRef[2]);
    const surah = directory.find((entry) => entry.id === surahId);
    if (!surah || rawAyah < 1) return null;
    return {
      surah,
      ayah: Math.min(surah.totalAyahs, rawAyah),
    };
  }

  // Pattern 2: "baqarah 255", "yasin 58", "kahf:10"
  const textRef = trimmed.match(/^([a-zA-Z'\-\s]+?)[\s:]+(\d{1,3})$/);
  if (textRef) {
    const namePart = textRef[1].trim();
    const rawAyah = Number(textRef[2]);
    if (namePart && !/^(juz|j|para|p)$/i.test(namePart) && rawAyah >= 1) {
      const matches = filterSurahDirectory(directory, namePart);
      if (matches.length > 0) {
        const surah = matches[0];
        return {
          surah,
          ayah: Math.min(surah.totalAyahs, rawAyah),
        };
      }
    }
  }

  return null;
}

export const AYAHS_PER_PAGE = 25;
export const AYAH_PAGINATION_THRESHOLD = 30;

export function getAyahPageForNumber(
  ayahNumber: number,
  totalAyahs: number,
  pageSize = AYAHS_PER_PAGE
): number {
  const safeTotal = Math.max(1, totalAyahs);
  const clampedAyah = Math.min(safeTotal, Math.max(1, Math.floor(ayahNumber) || 1));
  return Math.floor((clampedAyah - 1) / pageSize);
}

export function getAyahPageSlice<T extends { number: number }>(
  ayahs: readonly T[],
  pageIndex: number,
  showAll: boolean,
  pageSize = AYAHS_PER_PAGE,
  threshold = AYAH_PAGINATION_THRESHOLD
): {
  visibleAyahs: T[];
  isPaginated: boolean;
  totalPages: number;
  safePageIndex: number;
  startAyah: number;
  endAyah: number;
} {
  if (showAll || ayahs.length <= threshold) {
    return {
      visibleAyahs: [...ayahs],
      isPaginated: ayahs.length > threshold,
      totalPages: ayahs.length > threshold ? Math.ceil(ayahs.length / pageSize) : 1,
      safePageIndex: 0,
      startAyah: ayahs[0]?.number ?? 1,
      endAyah: ayahs[ayahs.length - 1]?.number ?? ayahs.length,
    };
  }

  const totalPages = Math.max(1, Math.ceil(ayahs.length / pageSize));
  const safePageIndex = Math.min(totalPages - 1, Math.max(0, pageIndex));
  const startIdx = safePageIndex * pageSize;
  const visibleAyahs = ayahs.slice(startIdx, startIdx + pageSize);

  return {
    visibleAyahs,
    isPaginated: true,
    totalPages,
    safePageIndex,
    startAyah: visibleAyahs[0]?.number ?? startIdx + 1,
    endAyah: visibleAyahs[visibleAyahs.length - 1]?.number ?? startIdx + visibleAyahs.length,
  };
}

