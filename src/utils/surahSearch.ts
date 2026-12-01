import { Ayah, Surah, SurahDirectoryEntry, TranslationLanguage } from '../types/quran';
import { getAyahTranslationText } from './translationConfig';

export interface JuzMeta {
  id: number;
  nameSimple: string;
  nameArabic: string;
  startSurahId: number;
  startAyah: number;
}

export interface ParsedQuranJump {
  surah: SurahDirectoryEntry;
  ayah: number;
  label?: string;
}

export interface AyahSearchMatch {
  surahId: number;
  surahName: string;
  surahNameArabic: string;
  ayahNumber: number;
  verseKey: string;
  juz: number;
  arabic: string;
  snippet: string;
}

// Canonical 30 Juz names (opening Arabic phrase), transliterations, and start markers.
export const JUZ_DIRECTORY: readonly JuzMeta[] = [
  { id: 1, nameSimple: 'Alif Lām Mīm', nameArabic: 'الم', startSurahId: 1, startAyah: 1 },
  { id: 2, nameSimple: 'Sayaqūl', nameArabic: 'سَيَقُولُ', startSurahId: 2, startAyah: 142 },
  { id: 3, nameSimple: 'Tilka r-Rusul', nameArabic: 'تِلْكَ الرُّسُلُ', startSurahId: 2, startAyah: 253 },
  { id: 4, nameSimple: 'Lan Tanālū', nameArabic: 'لَنْ تَنَالُوا', startSurahId: 3, startAyah: 93 },
  { id: 5, nameSimple: 'Wa l-Muḥṣanāt', nameArabic: 'وَالْمُحْصَنَاتُ', startSurahId: 4, startAyah: 24 },
  { id: 6, nameSimple: 'Lā Yuḥibbu llāh', nameArabic: 'لَا يُحِبُّ اللَّهُ', startSurahId: 4, startAyah: 148 },
  { id: 7, nameSimple: 'Wa Idhā Sami‘ū', nameArabic: 'وَإِذَا سَمِعُوا', startSurahId: 5, startAyah: 82 },
  { id: 8, nameSimple: 'Wa Law Annanā', nameArabic: 'وَلَوْ أَنَّنَا', startSurahId: 6, startAyah: 111 },
  { id: 9, nameSimple: 'Qāla l-Mala’', nameArabic: 'قَالَ الْمَلَأُ', startSurahId: 7, startAyah: 88 },
  { id: 10, nameSimple: 'Wa‘lamū', nameArabic: 'وَاعْلَمُوا', startSurahId: 8, startAyah: 41 },
  { id: 11, nameSimple: 'Ya‘tadhirūn', nameArabic: 'يَعْتَذِرُونَ', startSurahId: 9, startAyah: 93 },
  { id: 12, nameSimple: 'Wa Mā min Dābbah', nameArabic: 'وَمَا مِنْ دَابَّةٍ', startSurahId: 11, startAyah: 6 },
  { id: 13, nameSimple: 'Wa Mā Ubarri’u', nameArabic: 'وَمَا أُبَرِّئُ', startSurahId: 12, startAyah: 53 },
  { id: 14, nameSimple: 'Rubamā', nameArabic: 'رُبَمَا', startSurahId: 15, startAyah: 1 },
  { id: 15, nameSimple: 'Subḥāna lladhī', nameArabic: 'سُبْحَانَ الَّذِي', startSurahId: 17, startAyah: 1 },
  { id: 16, nameSimple: 'Qāla Alam', nameArabic: 'قَالَ أَلَمْ', startSurahId: 18, startAyah: 75 },
  { id: 17, nameSimple: 'Iqtaraba', nameArabic: 'اقْتَرَبَ', startSurahId: 21, startAyah: 1 },
  { id: 18, nameSimple: 'Qad Aflaḥa', nameArabic: 'قَدْ أَفْلَحَ', startSurahId: 23, startAyah: 1 },
  { id: 19, nameSimple: 'Wa Qāla lladhīna', nameArabic: 'وَقَالَ الَّذِينَ', startSurahId: 25, startAyah: 21 },
  { id: 20, nameSimple: 'Amman Khalaq', nameArabic: 'أَمَّنْ خَلَقَ', startSurahId: 27, startAyah: 56 },
  { id: 21, nameSimple: 'Utlu Mā Ūḥiya', nameArabic: 'اتْلُ مَا أُوحِيَ', startSurahId: 29, startAyah: 46 },
  { id: 22, nameSimple: 'Wa Man Yaqnut', nameArabic: 'وَمَنْ يَقْنُتْ', startSurahId: 33, startAyah: 31 },
  { id: 23, nameSimple: 'Wa Mā Liya', nameArabic: 'وَمَا لِيَ', startSurahId: 36, startAyah: 28 },
  { id: 24, nameSimple: 'Fa-man Aẓlam', nameArabic: 'فَمَنْ أَظْلَمُ', startSurahId: 39, startAyah: 32 },
  { id: 25, nameSimple: 'Ilayhi Yuradd', nameArabic: 'إِلَيْهِ يُرَدُّ', startSurahId: 41, startAyah: 47 },
  { id: 26, nameSimple: 'Ḥā Mīm', nameArabic: 'حم', startSurahId: 46, startAyah: 1 },
  { id: 27, nameSimple: 'Qāla Fa-mā Khaṭbukum', nameArabic: 'قَالَ فَمَا خَطْبُكُمْ', startSurahId: 51, startAyah: 31 },
  { id: 28, nameSimple: 'Qad Sami‘a llāh', nameArabic: 'قَدْ سَمِعَ اللَّهُ', startSurahId: 58, startAyah: 1 },
  { id: 29, nameSimple: 'Tabārak', nameArabic: 'تَبَارَكَ', startSurahId: 67, startAyah: 1 },
  { id: 30, nameSimple: '‘Amma', nameArabic: 'عَمَّ', startSurahId: 78, startAyah: 1 },
];

export function getJuzMeta(juzNumber: number): JuzMeta {
  const idx = Math.min(29, Math.max(0, Math.floor(juzNumber || 1) - 1));
  return JUZ_DIRECTORY[idx];
}

export function formatJuzLabel(juzNumber: number): string {
  const meta = getJuzMeta(juzNumber);
  return `Juz ${meta.id} · ${meta.nameSimple}`;
}

export function normalizeSurahSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`ʻ\-–—\s.]/g, '')
    .trim();
}

export function normalizeArabicSearchText(raw: string): string {
  return raw
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0640/g, '')
    .replace(/^سورة\s*/, '')
    .replace(/\s+/g, '')
    .trim();
}

const JUZ_ALIASES: ReadonlyArray<readonly [number, readonly string[]]> = [
  [1, ['aliflaammim', 'aliflammim', 'alm']],
  [2, ['sayaqul', 'sayaqool']],
  [3, ['tilkarrusul', 'tilkarusul', 'tilkalrusul']],
  [4, ['lantanalu', 'lantanaloo']],
  [5, ['walmuhsanat', 'muhsanat']],
  [6, ['layuhibbullah', 'layuhibbu']],
  [7, ['waidhasamiu', 'idhasamiu']],
  [8, ['walawannana', 'lawannana']],
  [9, ['qalalmala', 'qalalmalau']],
  [10, ['walamu', 'alamoo']],
  [11, ['yatadhirun', 'yatadhiroon']],
  [12, ['wamamindabbah', 'mamindabbah']],
  [13, ['wamaubarriu', 'ubarriu']],
  [14, ['rubama', 'rubamaa']],
  [15, ['subhanalladhi', 'subhanallazi']],
  [16, ['qalaalam', 'qalalam']],
  [17, ['iqtaraba']],
  [18, ['qadaflaha']],
  [19, ['waqalalladhina', 'waqalallazina']],
  [20, ['ammankhalaq', 'ammankhalaqa']],
  [21, ['utlumauhiya']],
  [22, ['wamanyaqnut', 'manyaqnut']],
  [23, ['wamaliya']],
  [24, ['famanazlam', 'famanazlamu']],
  [25, ['ilayhiyuradd', 'ilayhiyuraddu']],
  [26, ['hamim', 'haameem']],
  [27, ['qalafamakhatbukum']],
  [28, ['qadsamiallah', 'qadsami', 'qadsamia']],
  [29, ['tabarak', 'tabaraka', 'tabarakalladhi']],
  [30, ['amma', 'ammayatasaalun', 'ammayatasaaaloon']],
];

const SURAH_SEARCH_ALIASES: Record<number, readonly string[]> = {
  1: ['fatiha', 'fatihah', 'fathiha', 'hamd', 'ummulkitab'],
  2: ['baqara', 'baqarah', 'bakara', 'bakarah'],
  3: ['imran', 'aleimran', 'aalimran'],
  4: ['nisa', 'nisaa'],
  5: ['maida', 'maidah'],
  6: ['anaam', 'anam'],
  7: ['araf', 'aaraf'],
  9: ['taubah', 'tawbah', 'tawba', 'baraa'],
  12: ['yusuf', 'yousuf', 'yusof'],
  14: ['ibrahim', 'ibraheem'],
  15: ['hijr'],
  17: ['isra', 'baniisrail'],
  18: ['kahaf', 'kahf', 'kahef'],
  19: ['maryam', 'mariam'],
  20: ['taha', 'toha'],
  21: ['anbiya', 'ambiya'],
  24: ['nur', 'noor'],
  25: ['furqan', 'furqaan'],
  31: ['luqman', 'lukman'],
  32: ['sajda', 'sajdah'],
  33: ['ahzab'],
  36: ['yaseen', 'yasin', 'yaaseen'],
  39: ['zumar'],
  40: ['ghafir', 'mumin'],
  41: ['fussilat', 'hamimsajdah'],
  42: ['shura', 'shoora'],
  44: ['dukhan', 'dukhaan'],
  48: ['fath', 'fatah'],
  49: ['hujurat'],
  50: ['qaf', 'qaaf'],
  54: ['qamar'],
  55: ['rehman', 'rahman'],
  56: ['waqia', 'waqiah', 'waqiyah'],
  59: ['hashr'],
  62: ['juma', 'jumah', 'jumuah'],
  67: ['mulk'],
  71: ['nuh', 'nooh'],
  72: ['jinn', 'jin'],
  73: ['muzammil', 'muzzammil'],
  74: ['mudathir', 'muddathir'],
  75: ['qiyamah', 'qiyama'],
  76: ['insan', 'dahr'],
  78: ['naba'],
  81: ['takwir', 'takweer'],
  87: ['ala', 'aala'],
  88: ['ghashiya', 'ghashiyah'],
  89: ['fajr'],
  93: ['duha', 'doha', 'zuha'],
  94: ['sharh', 'inshirah', 'alamnashrah'],
  95: ['tin', 'teen'],
  96: ['alaq', 'iqra'],
  97: ['qadr', 'qadar'],
  99: ['zalzalah', 'zilzal'],
  103: ['asr', 'asar'],
  105: ['fil', 'feel'],
  106: ['quraish', 'quraysh'],
  107: ['maoon', 'maun'],
  108: ['kauthar', 'kawthar', 'kausar'],
  109: ['kafiroon', 'kafirun'],
  110: ['nasr'],
  111: ['masad', 'lahab'],
  112: ['ikhlaas', 'ikhlas', 'qulhuwallah'],
  113: ['falaq', 'falak'],
  114: ['naas', 'nas'],
};

const FAMOUS_AYAH_SHORTCUTS: ReadonlyArray<{
  phrases: readonly string[];
  surahId: number;
  ayah: number;
  label: string;
}> = [
  {
    phrases: ['ayatul kursi', 'ayat al kursi', 'kursi', 'throne verse', 'throne ayah'],
    surahId: 2,
    ayah: 255,
    label: 'Āyat al-Kursī',
  },
  {
    phrases: ['amanar rasul', 'amana rasul', 'last 2 baqarah', 'last two baqarah'],
    surahId: 2,
    ayah: 285,
    label: 'Āmana r-Rasūl',
  },
  {
    phrases: ['la ikraha', 'no compulsion'],
    surahId: 2,
    ayah: 256,
    label: 'Lā ikrāha fī d-dīn',
  },
  {
    phrases: ['rabbana atina', 'rabbana aatina'],
    surahId: 2,
    ayah: 201,
    label: 'Rabbanā ātinā fī d-dunyā',
  },
  {
    phrases: ['rabbi shrah', 'rabbi ishrah', 'expand my chest', 'expand for me my breast'],
    surahId: 20,
    ayah: 25,
    label: 'Rabbi shraḥ lī ṣadrī',
  },
  {
    phrases: ['ayat nur', 'ayat al nur', 'light verse', 'light ayah'],
    surahId: 24,
    ayah: 35,
    label: 'Āyat an-Nūr',
  },
  {
    phrases: ['with hardship comes ease', 'maal usri yusra'],
    surahId: 94,
    ayah: 5,
    label: 'With hardship comes ease',
  },
];

export function getSurahJuzRange(
  _directory: SurahDirectoryEntry[],
  surahId: number
): { startJuz: number; endJuz: number } {
  let startJuz = 1;
  let endJuz = 1;
  for (let i = 0; i < JUZ_DIRECTORY.length; i++) {
    const meta = JUZ_DIRECTORY[i];
    if (meta.startSurahId < surahId || (meta.startSurahId === surahId && meta.startAyah === 1)) {
      startJuz = meta.id;
    }
    if (meta.startSurahId <= surahId) {
      endJuz = meta.id;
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
  if (!trimmed) return null;

  const numericMatch =
    trimmed.match(/^(?:juz['’]?|j|para|p)\s*(\d{1,2})$/) ??
    trimmed.match(/^(\d{1,2})\s*(?:juz['’]?|para)$/);
  if (numericMatch) {
    const juz = Number(numericMatch[1]);
    return Number.isInteger(juz) && juz >= 1 && juz <= 30 ? juz : null;
  }

  // Strip optional "juz" / "para" prefix when user searches a Juz by name (e.g. "juz amma", "amma", "tabarak")
  const hasJuzPrefix = /^(?:juz['’]?|para)\s+/.test(trimmed);
  const stripped = trimmed.replace(/^(?:juz['’]?|para)\s+/, '').trim();
  const norm = normalizeSurahSearchText(stripped);
  const arabicNorm = normalizeArabicSearchText(trimmed.replace(/^(?:ال)?جزء\s*/, ''));

  if (!norm && !arabicNorm) return null;

  // Pass 1: Exact Arabic match first (e.g. "عم" -> Juz 30)
  if (arabicNorm) {
    for (const meta of JUZ_DIRECTORY) {
      if (normalizeArabicSearchText(meta.nameArabic) === arabicNorm) {
        return meta.id;
      }
    }
  }

  // Pass 2: Exact Latin name or alias match across all 30 Juz (e.g. "juz amma" -> 30, not 20 "Amman Khalaq")
  if (norm) {
    for (const meta of JUZ_DIRECTORY) {
      if (normalizeSurahSearchText(meta.nameSimple) === norm) {
        return meta.id;
      }
    }
    for (const [juzId, aliases] of JUZ_ALIASES) {
      if (aliases.some((alias) => alias === norm)) {
        return juzId;
      }
    }
  }

  // Pass 3: Prefix / partial matches when explicitly prefixed ("juz tab...") or multi-char Arabic
  if (arabicNorm && arabicNorm.length >= 2) {
    for (const meta of JUZ_DIRECTORY) {
      if (normalizeArabicSearchText(meta.nameArabic).includes(arabicNorm)) {
        return meta.id;
      }
    }
  }

  if (norm && hasJuzPrefix && norm.length >= 3) {
    for (const meta of JUZ_DIRECTORY) {
      if (normalizeSurahSearchText(meta.nameSimple).startsWith(norm)) {
        return meta.id;
      }
    }
    for (const [juzId, aliases] of JUZ_ALIASES) {
      if (aliases.some((alias) => alias.startsWith(norm))) {
        return juzId;
      }
    }
  }

  return null;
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
  const arabicQuery = normalizeArabicSearchText(trimmed);
  const isPureNumber = /^\d{1,3}$/.test(trimmed);

  // Also support "name 255" (e.g. "baqarah 255" or "yaseen 58")
  const nameWithAyah = trimmed.match(/^(.+?)\s+(\d{1,3})$/);
  const nameOnlyNorm = nameWithAyah ? normalizeSurahSearchText(nameWithAyah[1]) : '';

  const scored = directory
    .map((entry) => {
      let score = 0;
      const normName = normalizeSurahSearchText(entry.nameSimple);
      const normMeaning = normalizeSurahSearchText(entry.nameMeaning);
      const normArabic = normalizeArabicSearchText(entry.nameArabic);
      const idStr = String(entry.id);
      const aliases = SURAH_SEARCH_ALIASES[entry.id] ?? [];

      if (isPureNumber) {
        if (idStr === trimmed) score = 1000;
        else if (idStr.startsWith(trimmed)) score = 700 - entry.id;
        else if (idStr.includes(trimmed)) score = 400 - entry.id;
      } else {
        if (normQuery && normName === normQuery) score = 1000;
        else if (normQuery && aliases.some((a) => a === normQuery)) score = 960;
        else if (normQuery && aliases.some((a) => a.startsWith(normQuery))) score = 880;
        else if (normQuery && normName.startsWith(normQuery)) score = 850;
        else if (normQuery && normName.replace(/^(al|ar|as|ash|at|az|ad|an)/, '').startsWith(normQuery)) {
          score = 820;
        } else if (normQuery && normName.includes(normQuery)) score = 700;
        else if (normQuery && aliases.some((a) => a.includes(normQuery))) score = 680;
        else if (normQuery && normMeaning.includes(normQuery)) score = 600;
        else if (entry.nameMeaning.toLowerCase().includes(lower)) score = 580;
        else if (arabicQuery && normArabic.includes(arabicQuery)) score = 750;
        else if (
          nameOnlyNorm &&
          (normName.includes(nameOnlyNorm) ||
            aliases.some((a) => a === nameOnlyNorm || a.startsWith(nameOnlyNorm)))
        ) {
          score = 650;
        } else if (idStr === trimmed) score = 950;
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

  // Pattern 0: Famous Ayah shortcuts (e.g. "ayatul kursi", "rabbi shrah li sadri", "amanar rasul")
  const norm = normalizeSurahSearchText(trimmed);
  if (norm.length >= 4) {
    for (const shortcut of FAMOUS_AYAH_SHORTCUTS) {
      if (
        shortcut.phrases.some((p) => {
          const pn = normalizeSurahSearchText(p);
          return norm === pn || (norm.length >= 5 && pn.includes(norm));
        })
      ) {
        const surah = directory.find((entry) => entry.id === shortcut.surahId);
        if (surah) {
          return {
            surah,
            ayah: Math.min(surah.totalAyahs, shortcut.ayah),
            label: shortcut.label,
          };
        }
      }
    }
  }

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

  // Pattern 2: "baqarah 255", "yaseen 58", "kahf:10"
  const textRef = trimmed.match(/^([a-zA-Z'’\-\s]+?)[\s:]+(\d{1,3})$/);
  if (textRef) {
    const namePart = textRef[1].trim();
    const rawAyah = Number(textRef[2]);
    if (namePart && !/^(juz['’]?|j|para|p)$/i.test(namePart) && rawAyah >= 1) {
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

function buildSnippet(text: string, query: string): string {
  const clean = text.trim();
  if (clean.length <= 120) return clean;
  const idx = clean.toLowerCase().indexOf(query.toLowerCase());
  if (idx <= 30) {
    return `${clean.slice(0, 117)}…`;
  }
  const start = Math.max(0, idx - 32);
  const slice = clean.slice(start, start + 112).trim();
  return `${start > 0 ? '…' : ''}${slice}${start + 112 < clean.length ? '…' : ''}`;
}

function foldTranslitVowels(norm: string): string {
  return norm
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/ii/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/uu/g, 'u');
}

export function searchAyahsInSurahs(
  surahs: readonly Surah[],
  rawQuery: string,
  lang: TranslationLanguage = 'en',
  limit = 8
): AyahSearchMatch[] {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return [];
  if (/^\d{1,3}$/.test(trimmed) || parseJuzQuery(trimmed) !== null) return [];

  const lower = trimmed.toLowerCase();
  const normQuery = foldTranslitVowels(normalizeSurahSearchText(trimmed));
  const arabicQuery = normalizeArabicSearchText(trimmed);
  const results: Array<{ match: AyahSearchMatch; score: number }> = [];
  const seenKeys = new Set<string>();

  for (const surah of surahs) {
    for (const ayah of surah.ayahs as Ayah[]) {
      if (seenKeys.has(ayah.verseKey)) continue;
      const localized = getAyahTranslationText(ayah, lang).text;
      const enText = ayah.translation || '';
      const translit = ayah.transliteration || '';
      const normTranslit = foldTranslitVowels(normalizeSurahSearchText(translit));
      const normArabicStripped = normalizeArabicSearchText(ayah.arabic);
      const normArabicExpanded = normalizeArabicSearchText(ayah.arabic.replace(/\u0670/g, '\u0627'));

      let score = 0;
      let snippetSource = localized || enText;

      if (ayah.verseKey === trimmed) {
        score = 1000;
      } else if (localized && localized.toLowerCase().includes(lower)) {
        score = 800;
        snippetSource = localized;
      } else if (enText && enText.toLowerCase().includes(lower)) {
        score = 760;
        snippetSource = enText;
      } else if (normQuery.length >= 3 && normTranslit.includes(normQuery)) {
        score = 720;
        snippetSource = localized || translit;
      } else if (
        arabicQuery.length >= 2 &&
        (normArabicStripped.includes(arabicQuery) || normArabicExpanded.includes(arabicQuery))
      ) {
        score = 780;
        snippetSource = localized || enText;
      }

      if (score > 0) {
        seenKeys.add(ayah.verseKey);
        results.push({
          score,
          match: {
            surahId: surah.id,
            surahName: surah.nameSimple,
            surahNameArabic: surah.nameArabic,
            ayahNumber: ayah.number,
            verseKey: ayah.verseKey,
            juz: ayah.juz,
            arabic: ayah.arabic,
            snippet: buildSnippet(snippetSource, trimmed),
          },
        });
      }
    }
  }

  results.sort(
    (a, b) =>
      b.score - a.score ||
      a.match.surahId - b.match.surahId ||
      a.match.ayahNumber - b.match.ayahNumber
  );

  return results.slice(0, limit).map((r) => r.match);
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
