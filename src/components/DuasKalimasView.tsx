import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat1,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import {
  DuaOrKalimaItem,
  QariVoiceProfile,
  ReaderSettings,
  Reciter,
  TranslationLanguage,
} from '../types/quran';
import { CORE_DUAS, MORE_TOPICS, SHORTCUTS, type LibraryDua } from '../data/duaLibrary';
import { buildSupplement } from '../data/duaSupplement';
import { duaMeaning, indexDuas, searchDuas } from '../utils/duaSearch';
import { copyTextToClipboard } from '../utils/clipboard';
import { resolveEffectiveDuaItem } from '../utils/duaPlaybackQueue';
import { getEveryAyahUrl } from '../data/quranData';
import { alignPausedNarrationQueue } from '../utils/narrationQueue';
import { ensureAudioCached, getCachedAudioSrc } from '../utils/audioCache';
import {
  QARI_TTS_STYLES,
  clearAudioUnlockFlag,
  getAiTtsAudioUrl,
  getCachedAiTtsUrl,
  isUnlockingAudioEvent,
  unlockAudioElement,
} from '../utils/aiTts';
import { SpeechBounds, analyzeSpeechBounds } from '../utils/speechBounds';
import { getArabicVerseWeightRanges } from '../utils/arabicWordSync';
import {
  applyVoiceTimbreProfile,
  scrollActiveWordIntoView,
  scrollTargetIntoCenter,
  selectRegionalArabicVoice,
  startBackgroundAudioKeepalive,
  stopBackgroundAudioKeepalive,
  updateBackgroundMediaSession,
  useSmoothAudioProgress,
} from '../utils/useSmoothReadingPlayback';
import { HighlightedArabicText } from './HighlightedArabicText';
import { HighlightedSyncText } from './HighlightedSyncText';
import { RubElHizbBadge } from './RubElHizbIcon';
import { VoiceProfilePillSelector } from './VoiceProfilePillSelector';
import { getTranslationTextClass, isRtlTranslationLang } from '../utils/translationConfig';
import { WorshipSection, WorshipSubNav } from './WorshipSubNav';

interface DuasKalimasViewProps {
  settings: ReaderSettings;
  reciter: Reciter;
  onSelectLanguage: (lang: TranslationLanguage) => void;
  onSelectVoiceProfile?: (profile: QariVoiceProfile) => void;
  onToggleAutoplayQueue?: () => void;
  onPracticeInReader: (surahId: number, ayahNumber: number) => void;
  onPauseReaderAudio?: () => void;
  onSelectWorshipView?: (section: WorshipSection) => void;
}

const PAGE_SIZE = 10;
const coreIndex = indexDuas(CORE_DUAS);
let extendedIndex: typeof coreIndex | null = null;
let loading: Promise<typeof coreIndex> | undefined;

function loadAdditionalDuas() {
  // A failed dynamic import can stay cached until reload. Fetch the versioned data
  // separately so a lost connection can be retried while keeping the current filters.
  return loading ??= fetch(new URL('../data/masnun.json', import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error('Could not load additional duas');
      return response.json();
    })
    .then((rows) => {
      extendedIndex = [...coreIndex, ...indexDuas(buildSupplement(rows))];
      return extendedIndex;
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    });
}

const quickTopics = ['All', 'Favorites', ...SHORTCUTS];
const buttonStyle = 'min-h-10 rounded-full px-3 text-xs font-semibold border transition-colors focus-visible:outline-2 focus-visible:outline-amber-600';
const neutralStyle = 'border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50 dark:text-emerald-100 dark:bg-[#0A2921] dark:border-emerald-300/20 dark:hover:bg-emerald-900';
const chosenStyle = 'border-transparent bg-[#064E3B] text-white dark:bg-emerald-400 dark:text-emerald-950';

type Narration = { item: DuaOrKalimaItem; variantId: string };

const FAVORITES_KEY = 'noor_dua_favorites_v1';
function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function normalizeArabicForSpeech(text: string): string {
  return text
    .replace(/\u0671/g, '\u0627') // Alef Wasla -> Alef
    .replace(/[\u06D6-\u06ED]/g, '') // Remove Quranic pause/annotation marks
    .replace(/[\u06DF\u06E0]/g, '')
    .trim();
}

export const DuasKalimasView: React.FC<DuasKalimasViewProps> = ({
  settings,
  reciter,
  onSelectLanguage,
  onSelectVoiceProfile,
  onToggleAutoplayQueue,
  onPracticeInReader,
  onPauseReaderAudio,
  onSelectWorshipView,
}) => {
  const [activeCategory, setActiveCategory] = useState('All');
  const [page, setPage] = useState(0);
  const [index, setIndex] = useState(() => extendedIndex ?? coreIndex);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let canceled = false;
    loadAdditionalDuas().then((complete) => {
      if (!canceled) setIndex(complete);
    }).catch(() => { if (!canceled) setLoadFailed(true); });
    return () => { canceled = true; };
  }, [attempt]);
  const library = useMemo(() => new Map(index.map(({ item }) => [item.id, item])), [index]);
  const [includeVariations, setIncludeVariations] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]');
      return Array.isArray(saved)
        ? [...new Set(saved.filter((id): id is string => typeof id === 'string'))]
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Favorites remain available for this session if storage is unavailable.
    }
  }, [favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites((saved) => saved.includes(id)
      ? saved.filter((favorite) => favorite !== id)
      : [...saved, id]);
  };
  const [query, setQuery] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isAiVoice, setIsAiVoice] = useState(false);
  const [isFallbackAudioSource, setIsFallbackAudioSource] = useState(false);
  const [isSpeechFallback, setIsSpeechFallback] = useState(false);
  const [isQueuePlaying, setIsQueuePlaying] = useState(false);
  const [loopActiveItem, setLoopActiveItem] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeVerseIndex, setActiveVerseIndex] = useState(0);
  const [speechCharIndex, setSpeechCharIndex] = useState<number | null>(null);
  const [activeSpeechBounds, setActiveSpeechBounds] = useState<SpeechBounds | null>(null);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const [audioErrorId, setAudioErrorId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);
  const activeVerseIndexRef = useRef(0);
  const rangeDurationsRef = useRef<Record<number, number>>({});
  const pendingSeekSecRef = useRef<number | null>(null);
  const fallbackAttemptedRef = useRef<Set<string>>(new Set());
  const externalAttemptedRef = useRef<Set<string>>(new Set());
  const aiAttemptedRef = useRef<Set<string>>(new Set());
  const activeItemRef = useRef<DuaOrKalimaItem | null>(null);
  const queueFlagRef = useRef(false);
  const narrationQueueRef = useRef<{ tracks: Narration[]; index: number } | null>(null);
  const loopFlagRef = useRef(false);
  const filteredRef = useRef<DuaOrKalimaItem[]>([]);
  const playbackSessionRef = useRef(0);
  const abortCtrlRef = useRef<AbortController | null>(null);
  const keepaliveHeldRef = useRef(false);

  loopFlagRef.current = loopActiveItem;

  const activeLang: TranslationLanguage = settings.translationLanguage ?? 'en';
  const fontClass =
    settings.arabicFont === 'scheherazade'
      ? 'font-quran-scheherazade'
      : 'font-quran-amiri';

  // Explicit audioUrl (Kalimas, Duas, and exact-excerpt Qari clips) takes priority; full-verse Qur'anic duas stream from active reciter
  const getPrimaryAudioUrl = useCallback(
    (item: DuaOrKalimaItem, verseOffset = 0): string | null => {
      if (item.audioUrl) {
        return item.audioUrl;
      }
      if (item.quranRange) {
        const ayahNum = Math.min(
          item.quranRange.endAyah,
          item.quranRange.startAyah + Math.max(0, verseOffset)
        );
        return getEveryAyahUrl(
          reciter.everyAyahFolder,
          item.quranRange.surahId,
          ayahNum
        );
      }
      if (item.quranRef) {
        return getEveryAyahUrl(
          reciter.everyAyahFolder,
          item.quranRef.surahId,
          item.quranRef.ayahNumber
        );
      }
      return null;
    },
    [reciter.everyAyahFolder]
  );

  const matches = useMemo(
    () => searchDuas(index, activeCategory, query, favorites),
    [index, activeCategory, query, favorites]
  );
  const getActiveVariantId = useCallback(
    (item: DuaOrKalimaItem) => selectedVariants[item.id] ?? matches.variants.get(item.id) ?? 'primary',
    [selectedVariants, matches]
  );
  // Audio navigation skips texts without a matched recording, across page boundaries.
  const filteredItems = useMemo(() => matches.items.filter((item) => !item.readingOnly), [matches]);
  const narrationCount = useMemo(() => filteredItems.reduce(
    (total, item) => total + 1 + (item.alternates?.length ?? 0), 0
  ), [filteredItems]);
  const lastPage = Math.max(0, Math.ceil(matches.items.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, lastPage);
  const start = currentPage * PAGE_SIZE;
  const visible = matches.items.slice(start, start + PAGE_SIZE);
  const changePage = (next: number) => {
    setPage(next);
    requestAnimationFrame(() => {
      resultsRef.current?.focus({ preventScroll: true });
      resultsRef.current?.scrollIntoView({ block: 'start' });
    });
  };
  filteredRef.current = filteredItems;
  const getActiveVariantIdRef = useRef(getActiveVariantId);
  getActiveVariantIdRef.current = getActiveVariantId;

  const stopSpeech = useCallback(() => {
    playbackSessionRef.current += 1;
    abortCtrlRef.current?.abort();
    abortCtrlRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const updateFilters = (topic: string, search: string) => {
    if (activeId || narrationQueueRef.current) {
      stopSpeech();
      audioRef.current?.pause();
      audioRef.current?.removeAttribute('src');
      audioRef.current?.load();
      setActiveId(null);
      activeItemRef.current = null;
      narrationQueueRef.current = null;
      queueFlagRef.current = false;
      setIsPlaying(false);
      setIsQueuePlaying(false);
      setIsBuffering(false);
      setAudioErrorId(null);
    }
    setPage(0);
    setSelectedVariants({});
    setActiveCategory(topic);
    setQuery(search);
  };

  useEffect(() => {
    if (!activeId || !isPlaying || !autoScrollEnabled) return;
    const position = matches.items.findIndex((item) => item.id === activeId);
    if (position >= 0) setPage(Math.floor(position / PAGE_SIZE));
  }, [activeId, isPlaying, autoScrollEnabled, matches]);

  // Smooth auto-scroll active item into clear safe view during playback
  useEffect(() => {
    if (!activeId || !isPlaying || !autoScrollEnabled) return;
    const runScroll = () => scrollTargetIntoCenter(`dua-card-${activeId}`);
    const raf = window.requestAnimationFrame(runScroll);
    const timer = window.setTimeout(runScroll, 120);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [activeId, isPlaying, autoScrollEnabled]);

  // Keep OS audio pipeline alive across sequential Dua/Kalima transitions
  useEffect(() => {
    if (isPlaying && !keepaliveHeldRef.current) {
      keepaliveHeldRef.current = true;
      startBackgroundAudioKeepalive();
    } else if (!isPlaying && keepaliveHeldRef.current) {
      keepaliveHeldRef.current = false;
      stopBackgroundAudioKeepalive();
    }
  }, [isPlaying]);

  // Keep playbackRate synced with ReaderSettings
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings.playbackSpeed]);

  // Keep Web Audio Voice Tone DSP synced with ReaderSettings
  useEffect(() => {
    if (audioRef.current) {
      applyVoiceTimbreProfile(
        audioRef.current,
        settings.qariVoiceProfile ?? 'recorded'
      );
    }
  }, [settings.qariVoiceProfile]);

  // Clean up audio & speech synthesis on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
      if (keepaliveHeldRef.current) {
        keepaliveHeldRef.current = false;
        stopBackgroundAudioKeepalive();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, [stopSpeech]);

  const playNarration = useCallback((track: Narration) => {
    setSelectedVariants((previous) => ({ ...previous, [track.item.id]: track.variantId }));
    startPlaybackRef.current(resolveEffectiveDuaItem(track.item, track.variantId), true);
  }, []);

  const advanceQueue = useCallback((item: DuaOrKalimaItem): boolean => {
    if (!queueFlagRef.current) return false;
    const narrations = narrationQueueRef.current;
    if (narrations) {
      const next = narrations.tracks[narrations.index + 1];
      if (next) {
        narrations.index += 1;
        playNarration(next);
        return true;
      }
      narrationQueueRef.current = null;
    } else {
      const list = filteredRef.current;
      const index = list.findIndex((candidate) => candidate.id === item.id);
      const next = index >= 0 ? list[index + 1] : undefined;
      if (next) {
        startPlaybackRef.current(resolveEffectiveDuaItem(next, getActiveVariantIdRef.current(next)), true);
        return true;
      }
    }
    queueFlagRef.current = false;
    setIsQueuePlaying(false);
    return false;
  }, [playNarration]);

  const tryArabicSpeechFallback = useCallback(
    (item: DuaOrKalimaItem): boolean => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return false;
      }
      try {
        window.speechSynthesis.cancel();
        const voices = window.speechSynthesis.getVoices().filter((voice) =>
          voice.localService === true && /^ar(?:[-_]|$)/i.test(voice.lang));
        if (!voices.length) return false;
        const { voice: arabicVoice, pitch } = selectRegionalArabicVoice(
          voices,
          settings.qariVoiceProfile ?? 'recorded'
        );

        const session = playbackSessionRef.current;
        const utterance = new SpeechSynthesisUtterance(
          normalizeArabicForSpeech(item.arabic)
        );
        if (!arabicVoice) return false;
        utterance.lang = arabicVoice.lang;
        utterance.voice = arabicVoice;
        utterance.pitch = pitch;
        utterance.rate = Math.max(0.65, Math.min(1.3, settings.playbackSpeed * 0.9));
        setSpeechCharIndex(null);
        utterance.onboundary = (ev) => {
          if (session === playbackSessionRef.current && typeof ev.charIndex === 'number') {
            setSpeechCharIndex(ev.charIndex);
          }
        };

        utterance.onend = () => {
          if (session !== playbackSessionRef.current) return;
          setIsSpeechFallback(false);
          setSpeechCharIndex(null);
          if (advanceQueue(item)) return;
          setIsQueuePlaying(false);
          setIsPlaying(false);
        };
        utterance.onerror = () => {
          if (session !== playbackSessionRef.current) return;
          setIsPlaying(false);
          setIsSpeechFallback(false);
          setSpeechCharIndex(null);
          setIsQueuePlaying(false);
          setAudioErrorId(item.id);
        };

        setIsSpeechFallback(true);
        setIsBuffering(false);
        setIsPlaying(true);
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
    [advanceQueue, settings.playbackSpeed, settings.qariVoiceProfile]
  );

  const attachUrlAndAnalyze = useCallback(
    (audio: HTMLAudioElement, url: string, verseIndexForRange?: number) => {
      activeAudioUrlRef.current = url;
      clearAudioUnlockFlag(audio);
      audio.muted = false;
      void analyzeSpeechBounds(url).then((bounds) => {
        if (bounds && typeof verseIndexForRange === 'number' && bounds.durationSec > 0) {
          rangeDurationsRef.current[verseIndexForRange] = bounds.durationSec;
        }
        if (activeAudioUrlRef.current === url) {
          setActiveSpeechBounds(bounds);
        }
      });
    },
    []
  );

  const tryExternalOrSpeechFallback = useCallback(
    (item: DuaOrKalimaItem) => {
      const audio = audioRef.current;
      if (audio && item.audioUrl && !externalAttemptedRef.current.has(item.id)) {
        externalAttemptedRef.current.add(item.id);
        const extSrc = getCachedAudioSrc(item.audioUrl);
        attachUrlAndAnalyze(audio, extSrc);
        audio.src = extSrc;
        audio.load();
        applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
        audio.playbackRate = settings.playbackSpeed;
        setIsAiVoice(false);
        setIsFallbackAudioSource(false);
        setIsBuffering(true);
        setIsPlaying(true);
        audio.play().catch((err) => {
          if (err?.name === 'AbortError' || audio.error) return;
          setIsBuffering(false);
          if (!tryArabicSpeechFallback(item)) {
            setIsPlaying(false);
            setIsQueuePlaying(false);
            setAudioErrorId(item.id);
          }
        });
        return;
      }

      if (!tryArabicSpeechFallback(item)) {
        setIsPlaying(false);
        setIsQueuePlaying(false);
        setAudioErrorId(item.id);
      }
    },
    [attachUrlAndAnalyze, settings.playbackSpeed, settings.qariVoiceProfile, tryArabicSpeechFallback]
  );

  const synthesizeAndPlayAiVoice = useCallback(
    async (item: DuaOrKalimaItem, session: number, asFallback = false) => {
      const audio = audioRef.current;
      aiAttemptedRef.current.add(item.id);

      const ctrl = new AbortController();
      abortCtrlRef.current = ctrl;

      const cachedUrl = getCachedAiTtsUrl(item.arabic, {
        voiceName: 'Charon',
        style: QARI_TTS_STYLES.dua,
      });
      if (audio && cachedUrl) {
        attachUrlAndAnalyze(audio, cachedUrl);
        if (audio.src !== cachedUrl) {
          audio.src = cachedUrl;
          audio.load();
        } else {
          audio.currentTime = 0;
        }
        applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
        audio.playbackRate = settings.playbackSpeed;
        setIsAiVoice(true);
        setIsFallbackAudioSource(asFallback);
        setIsBuffering(false);
        setIsPlaying(true);
        audio.play().catch((err) => {
          if (err?.name === 'AbortError' || audio.error) return;
          setIsAiVoice(false);
          tryExternalOrSpeechFallback(item);
        });
        return;
      }

      unlockAudioElement(audio);
      setIsAiVoice(true);
      setIsFallbackAudioSource(asFallback);
      setIsBuffering(true);
      setIsPlaying(true);

      try {
        const blobUrl = await getAiTtsAudioUrl(item.arabic, {
          voiceName: 'Charon',
          style: QARI_TTS_STYLES.dua,
          signal: ctrl.signal,
        });

        if (playbackSessionRef.current !== session || ctrl.signal.aborted) return;
        if (!audio) throw new Error('Audio element missing');

        attachUrlAndAnalyze(audio, blobUrl);
        audio.src = blobUrl;
        audio.load();
        applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
        audio.playbackRate = settings.playbackSpeed;
        setIsBuffering(false);
        await audio.play();
      } catch (err) {
        if (ctrl.signal.aborted || playbackSessionRef.current !== session) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsBuffering(false);
        setIsAiVoice(false);
        tryExternalOrSpeechFallback(item);
      }
    },
    [attachUrlAndAnalyze, settings.playbackSpeed, settings.qariVoiceProfile, tryExternalOrSpeechFallback]
  );

  const playQuranRangeVerseAt = useCallback(
    (item: DuaOrKalimaItem, verseOffset: number, seekSec = 0) => {
      const audio = audioRef.current;
      const quranUrl = getPrimaryAudioUrl(item, verseOffset);
      if (!audio || !quranUrl) return;

      activeVerseIndexRef.current = verseOffset;
      setActiveVerseIndex(verseOffset);
      setActiveSpeechBounds(null);
      setIsFallbackAudioSource(false);
      pendingSeekSecRef.current = seekSec > 0 ? seekSec : null;
      setCurrentTime(seekSec);
      setDuration(rangeDurationsRef.current[verseOffset] ?? 0);

      const playableSrc = getCachedAudioSrc(quranUrl);
      attachUrlAndAnalyze(
        audio,
        playableSrc,
        item.quranRange && !item.audioUrl ? verseOffset : undefined
      );
      if (audio.src !== playableSrc) {
        audio.src = playableSrc;
        audio.load();
      } else {
        audio.currentTime = seekSec;
        pendingSeekSecRef.current = null;
      }
      applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
      audio.playbackRate = settings.playbackSpeed;
      setIsBuffering(true);
      setIsPlaying(true);

      if (item.quranRange && !item.audioUrl) {
        const total = item.quranRange.endAyah - item.quranRange.startAyah + 1;
        for (let look = 1; look <= 2; look++) {
          if (verseOffset + look < total) {
            const nextUrl = getPrimaryAudioUrl(item, verseOffset + look);
            if (nextUrl) {
              void ensureAudioCached(nextUrl).then((cached) => {
                if (cached) void analyzeSpeechBounds(nextUrl);
              });
            }
          }
        }
      }

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          if (err?.name === 'AbortError' || audio.error) return;
          setIsBuffering(false);
          if (item.fallbackAudioUrl && !fallbackAttemptedRef.current.has(item.id)) {
            fallbackAttemptedRef.current.add(item.id);
            setIsFallbackAudioSource(true);
            const fbSrc = getCachedAudioSrc(item.fallbackAudioUrl);
            attachUrlAndAnalyze(audio, fbSrc);
            audio.src = fbSrc;
            audio.load();
            applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
            audio.playbackRate = settings.playbackSpeed;
            audio.play().catch((fbErr) => {
              if (fbErr?.name === 'AbortError' || audio.error) return;
              if (!aiAttemptedRef.current.has(item.id)) {
                void synthesizeAndPlayAiVoice(item, playbackSessionRef.current, true);
              } else {
                tryExternalOrSpeechFallback(item);
              }
            });
            return;
          }
          if (!aiAttemptedRef.current.has(item.id)) {
            void synthesizeAndPlayAiVoice(item, playbackSessionRef.current, true);
          } else {
            tryExternalOrSpeechFallback(item);
          }
        });
      }
    },
    [
      attachUrlAndAnalyze,
      getPrimaryAudioUrl,
      settings.playbackSpeed,
      settings.qariVoiceProfile,
      synthesizeAndPlayAiVoice,
      tryExternalOrSpeechFallback,
    ]
  );

  const startPlaybackForItem = useCallback(
    (item: DuaOrKalimaItem, preserveQueue = false) => {
      const audio = audioRef.current;
      stopSpeech();
      const session = playbackSessionRef.current;
      onPauseReaderAudio?.();
      setAudioErrorId(null);
      setIsSpeechFallback(false);
      setSpeechCharIndex(null);
      setIsAiVoice(false);
      setIsFallbackAudioSource(false);
      setActiveSpeechBounds(null);
      activeAudioUrlRef.current = null;
      activeVerseIndexRef.current = 0;
      setActiveVerseIndex(0);
      rangeDurationsRef.current = {};
      pendingSeekSecRef.current = null;
      queueFlagRef.current = preserveQueue;
      setIsQueuePlaying(preserveQueue);

      activeItemRef.current = item;
      setActiveId(item.id);
      fallbackAttemptedRef.current.delete(item.id);
      externalAttemptedRef.current.delete(item.id);
      aiAttemptedRef.current.delete(item.id);
      setCurrentTime(0);
      setDuration(0);

      const primaryUrl = getPrimaryAudioUrl(item, 0);
      if (!audio || !primaryUrl) {
        void synthesizeAndPlayAiVoice(item, session, false);
        return;
      }

      if (primaryUrl === item.audioUrl) {
        externalAttemptedRef.current.add(item.id);
      }

      playQuranRangeVerseAt(item, 0, 0);
    },
    [
      getPrimaryAudioUrl,
      onPauseReaderAudio,
      playQuranRangeVerseAt,
      stopSpeech,
      synthesizeAndPlayAiVoice,
    ]
  );

  const startPlaybackRef = useRef(startPlaybackForItem);
  startPlaybackRef.current = startPlaybackForItem;

  const handleToggleRecite = (item: DuaOrKalimaItem, keepNarrations = false) => {
    const audio = audioRef.current;
    const shouldAutoplay = keepNarrations || settings.autoplayQueue !== false;
    if (!keepNarrations) narrationQueueRef.current = null;

    if (activeId === item.id && isPlaying) {
      stopSpeech();
      if (audio && !audio.paused) {
        audio.pause();
      }
      queueFlagRef.current = false;
      setIsPlaying(false);
      setIsBuffering(false);
      setIsSpeechFallback(false);
      setIsQueuePlaying(keepNarrations);
      return;
    }

    // Resume paused item smoothly if same audio source is still loaded mid-recitation
    if (
      activeId === item.id &&
      !isPlaying &&
      !isSpeechFallback &&
      audio &&
      audio.src &&
      !audio.ended &&
      audio.readyState >= 1
    ) {
      onPauseReaderAudio?.();
      setAudioErrorId(null);
      queueFlagRef.current = shouldAutoplay;
      setIsQueuePlaying(shouldAutoplay);
      applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
      audio.playbackRate = settings.playbackSpeed;
      setIsPlaying(true);
      audio.play().catch(() => {
        startPlaybackForItem(item, shouldAutoplay);
      });
      return;
    }

    startPlaybackForItem(item, shouldAutoplay);
  };

  const handleTogglePlayAll = () => {
    if (narrationQueueRef.current && isQueuePlaying && activeItemRef.current) {
      handleToggleRecite(activeItemRef.current, true);
      return;
    }
    if (isQueuePlaying && isPlaying) {
      narrationQueueRef.current = null;
      stopSpeech();
      audioRef.current?.pause();
      queueFlagRef.current = false;
      setIsPlaying(false);
      setIsBuffering(false);
      setIsQueuePlaying(false);
      return;
    }
    if (!filteredItems.length) return;
    setLoopActiveItem(false);
    loopFlagRef.current = false;
    setAutoScrollEnabled(true);
    if (includeVariations) {
      const tracks = filteredItems.flatMap((item) =>
        ['primary', ...(item.alternates?.map((alternate) => alternate.id) ?? [])]
          .map((variantId) => ({ item, variantId }))
      );
      narrationQueueRef.current = { tracks, index: 0 };
      playNarration(tracks[0]);
      return;
    }
    narrationQueueRef.current = null;
    queueFlagRef.current = true;
    setIsQueuePlaying(true);
    const rawStart =
      (activeId && filteredItems.find((d) => d.id === activeId)) ||
      filteredItems[0];
    const resolvedStart = resolveEffectiveDuaItem(rawStart, getActiveVariantId(rawStart));
    startPlaybackForItem(resolvedStart, true);
  };

  const handleStepQueue = useCallback(
    (dir: -1 | 1) => {
      const narrations = narrationQueueRef.current;
      if (narrations && isQueuePlaying) {
        const nextIndex = narrations.index + dir;
        const target = narrations.tracks[nextIndex];
        if (target) {
          narrations.index = nextIndex;
          playNarration(target);
        }
        return;
      }
      if (!filteredItems.length) return;
      const idx = activeId
        ? filteredItems.findIndex((d) => d.id === activeId)
        : 0;
      const nextIdx =
        idx < 0
          ? 0
          : Math.min(filteredItems.length - 1, Math.max(0, idx + dir));
      const target = filteredItems[nextIdx];
      if (target) {
        const resolved = resolveEffectiveDuaItem(target, getActiveVariantId(target));
        startPlaybackForItem(resolved, isQueuePlaying || isPlaying);
      }
    },
    [filteredItems, activeId, startPlaybackForItem, isQueuePlaying, isPlaying, getActiveVariantId, playNarration]
  );

  const handleSelectVariant = useCallback(
    (baseItem: DuaOrKalimaItem, variantId: string) => {
      setSelectedVariants((prev) => ({ ...prev, [baseItem.id]: variantId }));
      const pausedQueue = !isPlaying ? narrationQueueRef.current : null;
      if (activeId === baseItem.id || (pausedQueue && activeItemRef.current?.id === baseItem.id)) {
        const nextResolved = resolveEffectiveDuaItem(baseItem, variantId);
        if (isPlaying) {
          narrationQueueRef.current = null;
          startPlaybackForItem(nextResolved, queueFlagRef.current);
        } else {
          if (pausedQueue) {
            const alignedQueue = alignPausedNarrationQueue(pausedQueue, baseItem.id, variantId);
            narrationQueueRef.current = alignedQueue;
            if (!alignedQueue) {
              queueFlagRef.current = false;
              setIsQueuePlaying(false);
            }
          }
          stopSpeech();
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.removeAttribute('src');
            audioRef.current.load();
          }
          activeItemRef.current = nextResolved;
          setActiveId(null);
          setCurrentTime(0);
          setDuration(0);
          setActiveSpeechBounds(null);
          setAudioErrorId(null);
        }
      }
    },
    [activeId, isPlaying, startPlaybackForItem, stopSpeech]
  );

  const activeDuaItem = useMemo(() => {
    if (!activeId) return null;
    const base = library.get(activeId);
    if (!base) return null;
    return resolveEffectiveDuaItem(base, getActiveVariantId(base));
  }, [activeId, getActiveVariantId, library]);

  const arabicVerseRanges = useMemo(
    () => (activeDuaItem ? getArabicVerseWeightRanges(activeDuaItem.arabic) : []),
    [activeDuaItem]
  );

  const activeRangeBounds = useMemo(() => {
    if (
      !activeDuaItem?.quranRange ||
      activeDuaItem.audioUrl ||
      arabicVerseRanges.length <= 1 ||
      isAiVoice ||
      isSpeechFallback
    ) {
      return { startRatio: 0, endRatio: 1 };
    }
    const found = arabicVerseRanges[activeVerseIndex];
    return found
      ? { startRatio: found.startRatio, endRatio: found.endRatio }
      : { startRatio: 0, endRatio: 1 };
  }, [activeDuaItem, arabicVerseRanges, activeVerseIndex, isAiVoice, isSpeechFallback]);

  const isEveryAyahMultiVerse = Boolean(
    activeDuaItem?.quranRange && !activeDuaItem.audioUrl && !isAiVoice && !isSpeechFallback
  );
  const canUseWordTimings = Boolean(
    activeDuaItem?.wordTimings?.length &&
      !isSpeechFallback &&
      !isFallbackAudioSource &&
      !isEveryAyahMultiVerse
  );

  const smoothProgress = useSmoothAudioProgress({
    audioRef,
    isPlaying,
    isBuffering,
    isSpeechFallback,
    fallbackTextLength: activeDuaItem?.arabic.length ?? 50,
    playbackSpeed: settings.playbackSpeed,
    currentTime,
    duration,
    speechBounds: activeSpeechBounds,
    wordTimings: canUseWordTimings ? activeDuaItem?.wordTimings ?? null : null,
    arabicText: activeDuaItem?.arabic ?? '',
    rangeStart: activeRangeBounds.startRatio,
    rangeEnd: activeRangeBounds.endRatio,
  });

  // Follow active highlighted Arabic word inside tall Dua cards
  useEffect(() => {
    if (!activeId || !isPlaying || isBuffering || !autoScrollEnabled) return;
    scrollActiveWordIntoView(`dua-card-${activeId}`);
  }, [activeId, isPlaying, isBuffering, autoScrollEnabled, smoothProgress]);

  useEffect(() => {
    if (!activeDuaItem) return;
    updateBackgroundMediaSession({
      title: activeDuaItem.title,
      artist: activeDuaItem.reference,
      album: 'Noor Recite · Duas & Adhkar Reading Mode',
      isPlaying,
      onPlay: () => {
        if (!isPlaying) startPlaybackRef.current(activeDuaItem, queueFlagRef.current);
      },
      onPause: () => {
        if (isPlaying) {
          stopSpeech();
          audioRef.current?.pause();
          setIsPlaying(false);
        }
      },
      onNext: () => handleStepQueue(1),
      onPrev: () => handleStepQueue(-1),
    });
  }, [activeDuaItem, isPlaying, handleStepQueue, stopSpeech]);

  const getMultiVerseTotalAndOffset = useCallback(() => {
    if (!activeDuaItem?.quranRange || activeDuaItem.audioUrl) {
      return {
        totalVerses: 1,
        aggregateTime: currentTime,
        aggregateDuration: duration,
      };
    }
    const totalVerses =
      activeDuaItem.quranRange.endAyah - activeDuaItem.quranRange.startAyah + 1;
    const weights =
      arabicVerseRanges.length === totalVerses
        ? arabicVerseRanges.map((r) => Math.max(1, r.totalWeight))
        : Array.from({ length: totalVerses }, () => 1);
    const activeW = weights[activeVerseIndex] ?? 1;
    const activeDur =
      duration > 0 ? duration : rangeDurationsRef.current[activeVerseIndex] ?? 4.5;
    const secPerWeight = activeDur / Math.max(1, activeW);

    let aggregateDuration = 0;
    let aggregateTime = 0;
    for (let i = 0; i < totalVerses; i++) {
      const est = rangeDurationsRef.current[i] ?? Math.max(1.8, weights[i] * secPerWeight);
      aggregateDuration += est;
      if (i < activeVerseIndex) {
        aggregateTime += est;
      } else if (i === activeVerseIndex) {
        aggregateTime += Math.min(currentTime, est);
      }
    }
    return { totalVerses, aggregateTime, aggregateDuration, weights, secPerWeight };
  }, [activeDuaItem, arabicVerseRanges, activeVerseIndex, currentTime, duration]);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || isSpeechFallback) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width))
    );

    if (activeDuaItem?.quranRange && !activeDuaItem.audioUrl && !isAiVoice) {
      const info = getMultiVerseTotalAndOffset();
      const targetSec = ratio * info.aggregateDuration;
      let acc = 0;
      for (let i = 0; i < info.totalVerses; i++) {
        const est =
          rangeDurationsRef.current[i] ??
          Math.max(1.8, (info.weights?.[i] ?? 1) * (info.secPerWeight ?? 1));
        if (targetSec <= acc + est || i === info.totalVerses - 1) {
          const localSec = Math.max(0, Math.min(est - 0.1, targetSec - acc));
          if (i === activeVerseIndexRef.current && audio.readyState >= 1) {
            audio.currentTime = localSec;
            setCurrentTime(localSec);
          } else {
            playQuranRangeVerseAt(activeDuaItem, i, localSec);
          }
          return;
        }
        acc += est;
      }
      return;
    }

    if (!duration) return;
    const nextSec = ratio * duration;
    audio.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  const handleTrackEnded = () => {
    setIsBuffering(false);
    const currentItem = activeItemRef.current;
    if (!currentItem) {
      setIsPlaying(false);
      return;
    }

    // Advance sequentially through all verses when streaming a multi-verse quranRange
    if (currentItem.quranRange && !currentItem.audioUrl && !isAiVoice && !isSpeechFallback) {
      const totalVerses =
        currentItem.quranRange.endAyah - currentItem.quranRange.startAyah + 1;
      const d = audioRef.current?.duration;
      if (d && Number.isFinite(d) && d > 0) {
        rangeDurationsRef.current[activeVerseIndexRef.current] = d;
      }
      const nextVerseIdx = activeVerseIndexRef.current + 1;
      if (nextVerseIdx < totalVerses) {
        playQuranRangeVerseAt(currentItem, nextVerseIdx, 0);
        return;
      }
    }

    // Auto-increment dhikr counter cleanly when full recitation finishes
    if (currentItem.recommendedCount) {
      setCounts((prev) => ({
        ...prev,
        [currentItem.id]: (prev[currentItem.id] ?? 0) + 1,
      }));
    }

    if (loopFlagRef.current) {
      if (currentItem.quranRange && !currentItem.audioUrl && !isAiVoice) {
        playQuranRangeVerseAt(currentItem, 0, 0);
        return;
      }
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        applyVoiceTimbreProfile(
          audioRef.current,
          settings.qariVoiceProfile ?? 'recorded'
        );
        audioRef.current.playbackRate = settings.playbackSpeed;
        audioRef.current.play().catch(() => {
          setIsPlaying(false);
        });
        return;
      }
    }

    if (advanceQueue(currentItem)) return;

    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleTrackError = () => {
    const audio = audioRef.current;
    const item = activeItemRef.current;
    if (!item || !audio) {
      setIsPlaying(false);
      setIsBuffering(false);
      return;
    }

    if (item.audioUrl && !externalAttemptedRef.current.has(item.id)) {
      externalAttemptedRef.current.add(item.id);
      const extSrc = getCachedAudioSrc(item.audioUrl);
      attachUrlAndAnalyze(audio, extSrc);
      audio.src = extSrc;
      audio.load();
      applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
      audio.playbackRate = settings.playbackSpeed;
      audio.play().catch((err) => {
        if (err?.name === 'AbortError' || audio.error) return;
        setIsBuffering(false);
        if (!tryArabicSpeechFallback(item)) {
          setIsPlaying(false);
          setIsQueuePlaying(false);
          setAudioErrorId(item.id);
        }
      });
      return;
    }

    if (item.fallbackAudioUrl && !fallbackAttemptedRef.current.has(item.id)) {
      fallbackAttemptedRef.current.add(item.id);
      setIsFallbackAudioSource(true);
      const fbSrc = getCachedAudioSrc(item.fallbackAudioUrl);
      attachUrlAndAnalyze(audio, fbSrc);
      audio.src = fbSrc;
      audio.load();
      applyVoiceTimbreProfile(audio, settings.qariVoiceProfile ?? 'recorded');
      audio.playbackRate = settings.playbackSpeed;
      audio.play().catch((err) => {
        if (err?.name === 'AbortError' || audio.error) return;
        setIsBuffering(false);
        if (!aiAttemptedRef.current.has(item.id)) {
          void synthesizeAndPlayAiVoice(item, playbackSessionRef.current, true);
        } else if (!tryArabicSpeechFallback(item)) {
          setIsPlaying(false);
          setIsQueuePlaying(false);
          setAudioErrorId(item.id);
        }
      });
      return;
    }

    if (!aiAttemptedRef.current.has(item.id)) {
      void synthesizeAndPlayAiVoice(item, playbackSessionRef.current, true);
      return;
    }

    setIsBuffering(false);
    setIsAiVoice(false);
    if (!tryArabicSpeechFallback(item)) {
      setAudioErrorId(item.id);
      setIsPlaying(false);
      setIsQueuePlaying(false);
    }
  };

  const handleCopy = async (item: LibraryDua) => {
    const tr = duaMeaning(item, activeLang).text;
    const text = `${item.title} (${item.reference})\n${item.excerpt ?? item.arabic}\n${item.transliteration}\n${tr}`;
    const copied = await copyTextToClipboard(text);
    const state = copied ? item.id : `failed-${item.id}`;
    setCopiedId(state);
    window.setTimeout(() => setCopiedId((prev) => prev === state ? null : prev), 2000);
  };

  const incrementCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const resetCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8 pb-28 space-y-3 sm:space-y-6">
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="auto"
        onLoadedMetadata={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            if (activeItemRef.current?.quranRange && !activeItemRef.current.audioUrl) {
              rangeDurationsRef.current[activeVerseIndexRef.current] = d;
            }
          }
          if (pendingSeekSecRef.current !== null) {
            e.currentTarget.currentTime = pendingSeekSecRef.current;
            pendingSeekSecRef.current = null;
          }
        }}
        onPlaying={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          applyVoiceTimbreProfile(
            e.currentTarget,
            settings.qariVoiceProfile ?? 'recorded'
          );
          setIsBuffering(false);
        }}
        onWaiting={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          setIsBuffering(true);
        }}
        onTimeUpdate={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          setCurrentTime(e.currentTarget.currentTime);
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            if (activeItemRef.current?.quranRange && !activeItemRef.current.audioUrl) {
              rangeDurationsRef.current[activeVerseIndexRef.current] = d;
            }
          }
        }}
        onEnded={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          handleTrackEnded();
        }}
        onError={(e) => {
          if (isUnlockingAudioEvent(e.currentTarget)) return;
          handleTrackError();
        }}
      />

      {onSelectWorshipView && (
        <WorshipSubNav active="duas" onSelect={onSelectWorshipView} />
      )}

      {/* Header + Inline Language & Voice Switchers */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#022C22] dark:text-[#E6FFF4]">
            Duas &amp; Six Kalimas
          </h1>
          <p className="hidden sm:block text-sm text-[#404944] dark:text-emerald-200/80 max-w-2xl">
            Browse by occasion or search the Arabic, transliteration, meaning or reference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {onSelectVoiceProfile && (
            <VoiceProfilePillSelector
              activeProfile={settings.qariVoiceProfile ?? 'recorded'}
              onSelectProfile={onSelectVoiceProfile}
              align="left"
            />
          )}
          <select
            aria-label="Dua translation language"
            value={activeLang === 'ur' || activeLang === 'hi' ? activeLang : 'en'}
            onChange={(e) => onSelectLanguage(e.target.value as TranslationLanguage)}
            className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${neutralStyle}`}
          >
            <option value="en">English</option>
            <option value="ur" lang="ur">اردو</option>
            <option value="hi" lang="hi">हिन्दी</option>
          </select>
        </div>
      </div>

      <section aria-label="Find a dua" className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[195px]">
            <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search" value={query} dir="auto"
              onChange={(e) => updateFilters(activeCategory, e.target.value)}
              placeholder="Try nikah, after salah, or بارك الله"
              aria-label="Search duas and kalimas"
              className="w-full min-h-11 pl-10 pr-3 rounded-xl border border-emerald-900/20 dark:border-emerald-300/20 bg-white dark:bg-[#0A2921] text-base sm:text-sm text-emerald-950 dark:text-emerald-50 placeholder:text-slate-500 dark:placeholder:text-emerald-100/60 focus:outline-none focus:ring-2 focus:ring-[#D97706]"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Popular topics">
          {quickTopics.map((topic) => (
            <button key={topic} type="button" aria-pressed={activeCategory === topic}
              onClick={() => updateFilters(topic, query)}
              className={`${buttonStyle} ${activeCategory === topic ? chosenStyle : neutralStyle}`}>
              {topic === 'Favorites' && <Heart className="inline w-3.5 h-3.5 mr-1" />}
              {topic}
            </button>
          ))}
          <select
            value={MORE_TOPICS.includes(activeCategory) ? activeCategory : ''}
            onChange={(e) => updateFilters(e.target.value || 'All', query)}
            aria-label="More topics"
            style={{ width: MORE_TOPICS.includes(activeCategory) ? 'auto' : '116px' }}
            className={`min-h-10 max-w-full w-auto min-w-0 rounded-full px-2.5 text-xs font-semibold border ${neutralStyle}`}
          >
            <option value="">More topics</option>
            {MORE_TOPICS.map((topic) => <option key={topic}>{topic}</option>)}
          </select>
        </div>
        {index === coreIndex && (loadFailed ? (
          <p role="alert" className="text-sm">Additional texts could not load.{' '}
            <button type="button" className="underline" onClick={() => { setLoadFailed(false); setAttempt((n) => n + 1); }}>
              Try again
            </button>
          </p>
        ) : <p className="text-sm" role="status">Loading additional texts…</p>)}
        <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-emerald-900/10 dark:border-emerald-200/15">
          <div className="flex gap-2 items-center text-xs text-emerald-900 dark:text-emerald-200">
            <span role="status" aria-live="polite" className={lastPage ? 'sr-only' : ''}>
              {matches.items.length ? `${start + 1}–${start + visible.length} of ${matches.items.length}` : '0 results'}
            </span>
            {lastPage > 0 && (
              <select aria-label="Jump to results" className="min-h-10 max-w-[118px] bg-transparent font-medium"
                value={currentPage} onChange={(e) => changePage(Number(e.target.value))}>
                {Array.from({ length: lastPage + 1 }, (_, n) => (
                  <option className="bg-white text-emerald-950" key={n} value={n}>
                    {n * PAGE_SIZE + 1}–{Math.min((n + 1) * PAGE_SIZE, matches.items.length)} of {matches.items.length}
                  </option>
                ))}
              </select>
            )}
            {(query || activeCategory !== 'All') && <button type="button" className="min-h-10 underline underline-offset-4" onClick={() => updateFilters('All', '')}>Clear<span className="hidden sm:inline"> filters</span></button>}
          </div>
          {filteredItems.length > 0 && <div className="relative ml-auto flex flex-wrap items-center gap-1">
            <details>
              <summary className={`flex min-h-10 min-w-10 cursor-pointer list-none items-center justify-center gap-2 rounded-full border text-xs font-semibold sm:px-3 ${neutralStyle}`}
                aria-label="Playback settings" title="Playback settings">
                <SlidersHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">Playback</span>
              </summary>
              <div className="absolute z-30 top-full mt-1 right-0 w-56 rounded-xl p-3 shadow-lg bg-white dark:bg-[#0A2921] border border-emerald-800/20 dark:border-emerald-200/20 text-xs text-emerald-950 dark:text-emerald-100">
                {onToggleAutoplayQueue && (
                  <label className="flex min-h-10 items-center gap-2">
                    <input type="checkbox" checked={settings.autoplayQueue !== false}
                      onChange={onToggleAutoplayQueue} className="accent-emerald-800" />
                    Autoplay next recording
                  </label>
                )}
                <label className="flex min-h-10 items-center gap-2">
                  <input type="checkbox" checked={includeVariations}
                    onChange={(event) => setIncludeVariations(event.target.checked)} className="accent-emerald-800" />
                  Include all narrations
                </label>
              </div>
            </details>
            <button
              type="button"
              onClick={handleTogglePlayAll}
              className={`min-h-10 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                isQueuePlaying && isPlaying
                  ? 'bg-[#D97706] text-white dark:bg-amber-400 dark:text-[#022C22]'
                  : 'bg-[#064E3B] text-[#FEF3C7] hover:bg-[#003527] dark:bg-emerald-500 dark:text-[#022C22]'
              }`}
            >
              {isQueuePlaying && isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause audio</span>
                </>
              ) : (
                <>
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>{narrationQueueRef.current && isQueuePlaying
                    ? 'Resume audio'
                    : `Play audio (${includeVariations ? narrationCount : filteredItems.length})`}</span>
                </>
              )}
            </button>
          </div>}
        </div>
      </section>

      {/* Active Reading Mode Control Strip */}
      {(isQueuePlaying || (isPlaying && activeDuaItem)) && activeDuaItem && (
        <div
          data-reading-strip="true"
          className="sticky top-2 z-20 rounded-2xl border border-[#D97706]/35 dark:border-amber-400/35 bg-[#FFFFFF]/95 dark:bg-[#041D17]/95 backdrop-blur-md px-4 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ScrollText className="w-4 h-4 text-[#D97706] dark:text-amber-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#022C22] dark:text-[#E6FFF4] truncate">
                Reading Mode · {activeDuaItem.title}
              </p>
              <p className="text-[11px] text-[#0F766E] dark:text-emerald-300/85 truncate">
                {activeDuaItem.reference}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoScrollEnabled((v) => !v)}
              aria-pressed={autoScrollEnabled}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold transition-colors ${
                autoScrollEnabled
                  ? 'bg-[#064E3B]/10 text-[#064E3B] dark:bg-emerald-400/15 dark:text-emerald-200'
                  : 'text-[#404944] hover:bg-[#064E3B]/6 dark:text-emerald-200/70'
              }`}
            >
              {autoScrollEnabled ? 'Auto-Scroll On' : 'Auto-Scroll Off'}
            </button>
            <button
              type="button"
              onClick={() => handleStepQueue(-1)}
              aria-label="Previous Dua or Kalima"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#022C22] hover:bg-[#064E3B]/8 dark:text-[#E6FFF4]"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlayAll}
              aria-label={isPlaying ? 'Pause Reading Mode' : 'Resume Reading Mode'}
              className="w-8 h-8 rounded-full bg-[#D97706] text-white dark:bg-amber-400 dark:text-[#022C22] flex items-center justify-center"
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStepQueue(1)}
              aria-label="Next Dua or Kalima"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#022C22] hover:bg-[#064E3B]/8 dark:text-[#E6FFF4]"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Cards Grid */}
      <div ref={resultsRef} tabIndex={-1} className="scroll-mt-28 outline-none" aria-label="Dua results">
      {matches.items.length === 0 ? (
        <div className="rounded-2xl border border-[#064E3B]/10 dark:border-emerald-300/15 bg-white dark:bg-[#0A2921] p-10 text-center space-y-2 ayah-card-resting">
          <p className="text-base font-bold text-[#022C22] dark:text-[#E6FFF4]">
            {activeCategory === 'Favorites' && !query ? 'No favorites yet' : 'No Matching Duas or Kalimas'}
          </p>
          <p className="text-xs text-[#404944] dark:text-emerald-200/75">
            {activeCategory === 'Favorites' && !query
              ? 'Tap the heart on a dua or kalima to save it here.'
              : 'Try a different spelling or clear the filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((baseItem, idx) => {
            const activeVariantId = getActiveVariantId(baseItem);
            const isFavorite = favorites.includes(baseItem.id);
            const item = resolveEffectiveDuaItem(baseItem, activeVariantId);
            const count = counts[baseItem.id] ?? 0;
            const target = baseItem.recommendedCount;
            const isSelectedItem = activeId === baseItem.id;
            const isPlayingThis = isSelectedItem && isPlaying;
            const isBufferingThis = isSelectedItem && isBuffering && isPlaying;
            const multiInfo =
              isSelectedItem && item.quranRange && !item.audioUrl && !isAiVoice
                ? getMultiVerseTotalAndOffset()
                : null;
            const displayTime = multiInfo ? multiInfo.aggregateTime : currentTime;
            const displayDuration = multiInfo ? multiInfo.aggregateDuration : duration;
            const progressRatio =
              isSelectedItem && displayDuration > 0
                ? Math.min(1, Math.max(0, displayTime / displayDuration))
                : 0;
            const meaning = duaMeaning(item, activeLang);
            const localizedTranslation = meaning.text;

            return (
              <article
                id={`dua-card-${baseItem.id}`}
                key={baseItem.id} lang="en"
                className={`rounded-2xl border p-5 sm:p-7 transition-all duration-200 space-y-4 ${
                  isPlayingThis
                    ? 'ayah-card-active border-[1.5px] border-[#D97706]/45 dark:border-amber-400/50 bg-gradient-to-b from-[#064E3B]/[0.025] to-[#D97706]/[0.045] dark:from-emerald-950/70 dark:to-amber-950/25'
                    : 'ayah-card-resting border-[#064E3B]/10 dark:border-emerald-300/15 bg-white dark:bg-[#0A2921]/95'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#064E3B]/8 dark:border-emerald-300/10">
                  <div className="flex items-start gap-3 min-w-0">
                    <RubElHizbBadge
                      className="w-9 h-9 shrink-0 mt-0.5"
                      label={start + idx + 1}
                      active={isPlayingThis || !activeId}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                        <span className="font-bold text-[#0F766E] dark:text-emerald-300">
                          {item.badge}
                        </span>
                        <span aria-hidden="true" className="text-[#064E3B]/25 dark:text-emerald-300/25">
                          ·
                        </span>
                        <span className="text-[#404944] dark:text-emerald-200/75">
                          {item.reference}
                        </span>
                        {baseItem.sourceUrl && (
                          <a className="underline underline-offset-2" href={baseItem.sourceUrl} target="_blank" rel="noopener noreferrer">Source text</a>
                        )}
                      </div>
                      <h2 className="mt-1 text-base sm:text-lg font-bold text-[#022C22] dark:text-[#E6FFF4]">
                        {baseItem.title}
                      </h2>
                      {baseItem.subtitle && <p className="text-xs text-[#0F766E] dark:text-emerald-300/85">
                        {baseItem.subtitle}
                      </p>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(baseItem.id)}
                      aria-label={isFavorite ? `Remove ${baseItem.title} from favorites` : `Favorite ${baseItem.title}`}
                      aria-pressed={isFavorite}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#064E3B] hover:bg-[#064E3B]/8 dark:text-emerald-200 dark:hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                    >
                      <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    {baseItem.readingOnly ? (
                      <span className="px-2 text-xs text-emerald-800 dark:text-emerald-200">Text only</span>
                    ) : <button
                      type="button"
                      onClick={() => handleToggleRecite(item)}
                      aria-label={
                        isPlayingThis
                          ? `Pause ${item.title}`
                          : `Recite ${item.title}`
                      }
                      className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                        isPlayingThis
                          ? 'bg-[#D97706] text-white dark:bg-amber-400 dark:text-[#022C22]'
                          : 'bg-[#064E3B]/8 text-[#064E3B] hover:bg-[#064E3B] hover:text-[#FEF3C7] dark:bg-emerald-400/12 dark:text-emerald-200 dark:hover:bg-emerald-500 dark:hover:text-[#022C22]'
                      }`}
                    >
                      {isBufferingThis ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Loading</span>
                        </>
                      ) : isPlayingThis ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Recite</span>
                        </>
                      )}
                    </button>}

                    {item.quranRef && (
                      <button
                        type="button"
                        onClick={() =>
                          item.quranRef &&
                          onPracticeInReader(item.quranRef.surahId, item.quranRef.ayahNumber)
                        }
                        className="min-h-[36px] px-3 rounded-lg border border-[#064E3B]/15 dark:border-emerald-300/20 text-xs font-semibold text-[#0F766E] hover:bg-[#064E3B]/5 dark:text-emerald-200 dark:hover:bg-emerald-400/10 flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                      >
                        <span>In Reader</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCopy(item)}
                      aria-label={`Copy ${item.title}`}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#064E3B]/12 dark:border-emerald-300/18 text-xs font-medium text-[#404944] hover:text-[#064E3B] hover:bg-[#064E3B]/5 dark:text-emerald-200/80 dark:hover:bg-emerald-400/10 flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                    >
                      {copiedId === `failed-${item.id}` ? <span role="alert">Copy failed</span> : copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Alternate Authentic Narrations Switcher */}
                {baseItem.alternates && baseItem.alternates.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-emerald-300/85 mr-1">
                      Narrations ({baseItem.alternates.length + 1}):
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectVariant(baseItem, 'primary')}
                      aria-pressed={activeVariantId === 'primary'}
                      className={`min-h-[30px] px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                        activeVariantId === 'primary'
                          ? 'bg-[#064E3B] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22]'
                          : 'bg-[#064E3B]/6 text-[#404944] hover:text-[#022C22] dark:bg-emerald-400/10 dark:text-emerald-200/80 dark:hover:text-white'
                      }`}
                    >
                      {baseItem.primaryVariantLabel ?? 'Standard Narration'}
                    </button>
                    {baseItem.alternates.map((alt) => {
                      const isVarActive = activeVariantId === alt.id;
                      return (
                        <button
                          key={alt.id}
                          type="button"
                          onClick={() => handleSelectVariant(baseItem, alt.id)}
                          aria-pressed={isVarActive}
                          className={`min-h-[30px] px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                            isVarActive
                              ? 'bg-[#064E3B] text-[#FEF3C7] dark:bg-emerald-500 dark:text-[#022C22]'
                              : 'bg-[#064E3B]/6 text-[#404944] hover:text-[#022C22] dark:bg-emerald-400/10 dark:text-emerald-200/80 dark:hover:text-white'
                          }`}
                        >
                          {alt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Inline Audio Scrubber for Actively Selected Dua / Kalima */}
                {isSelectedItem && (
                  <div className="rounded-xl bg-[#064E3B]/[0.04] dark:bg-emerald-400/10 px-3.5 py-2.5 flex items-center gap-2.5 sm:gap-3">
                    <Volume2 className="w-4 h-4 text-[#0F766E] dark:text-emerald-300 shrink-0" />
                    {isAiVoice && (
                      <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#064E3B]/10 text-[#064E3B] dark:bg-emerald-400/20 dark:text-emerald-200 shrink-0">
                        Qari Voice
                      </span>
                    )}
                    {isSpeechFallback ? (
                      <div className="flex-1 text-xs font-medium text-[#0F766E] dark:text-emerald-200">
                        Device speech in Arabic ({settings.playbackSpeed}x)...
                      </div>
                    ) : isBufferingThis && isAiVoice ? (
                      <div className="flex-1 text-xs font-medium text-[#0F766E] dark:text-emerald-200">
                        Preparing Qari Voice recitation...
                      </div>
                    ) : (
                      <>
                        {multiInfo && (
                          <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider text-[#064E3B] dark:text-emerald-200 tabular-nums shrink-0">
                            Ayah {activeVerseIndex + 1}/{multiInfo.totalVerses}
                          </span>
                        )}
                        <div
                          onClick={handleSeek}
                          role="slider"
                          aria-label={`Seek ${item.title} recitation`}
                          aria-valuemin={0}
                          aria-valuemax={Math.round(displayDuration || 1)}
                          aria-valuenow={Math.round(displayTime)}
                          tabIndex={0}
                          className="relative flex-1 h-2 rounded-full bg-[#064E3B]/15 dark:bg-emerald-300/20 cursor-pointer overflow-hidden"
                        >
                          <span
                            className="block h-full rounded-full bg-[#D97706] dark:bg-amber-400 transition-[width] duration-75"
                            style={{ width: `${progressRatio * 100}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold tabular-nums text-[#404944] dark:text-emerald-200/85 shrink-0">
                          {formatDuration(displayTime)} / {formatDuration(displayDuration)}
                        </span>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setLoopActiveItem((prev) => !prev)}
                      aria-label={loopActiveItem ? 'Disable repeat' : 'Repeat this recitation'}
                      title={loopActiveItem ? 'Looping enabled' : 'Loop this recitation'}
                      className={`px-2 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 ${
                        loopActiveItem
                          ? 'bg-[#D97706] text-white dark:bg-amber-400 dark:text-[#022C22]'
                          : 'text-[#404944] hover:bg-[#064E3B]/10 dark:text-emerald-200/80 dark:hover:bg-emerald-400/15'
                      }`}
                    >
                      <Repeat1 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Loop</span>
                    </button>
                  </div>
                )}

                {/* Arabic Script with Word-by-Word Highlighting */}
                {isSelectedItem ? <HighlightedArabicText
                  text={item.arabic}
                  isActive={isPlayingThis && !isBufferingThis}
                  progressRatio={isSelectedItem ? smoothProgress : 0}
                  highlightStyle={settings.highlightStyle}
                  speechCharIndex={
                    isSelectedItem && isSpeechFallback ? speechCharIndex : null
                  }
                  fontClass={fontClass}
                  fontSize={Math.max(24, Math.min(36, settings.arabicFontSize))}
                  lineHeight={2.1}
                  className="pt-1"
                /> : (
                  <p dir="rtl" lang="ar" className={`pt-1 text-right break-words ${fontClass}`}
                    style={{ fontSize: Math.max(24, Math.min(36, settings.arabicFontSize)), lineHeight: 2.1 }}>
                    {baseItem.excerpt ?? item.arabic}
                  </p>
                )}

                {/* Synchronized Transliteration & Translation */}
                {(settings.showTransliteration || settings.showTranslation) && (
                  <div className="space-y-2.5 min-w-0 break-words">
                    {settings.showTransliteration && !isSelectedItem && (
                      <p dir="ltr" className="text-[14px] font-medium italic leading-relaxed text-[#0F766E] dark:text-emerald-300/90">{item.transliteration}</p>
                    )}
                    {settings.showTransliteration && isSelectedItem && (
                      <HighlightedSyncText
                        text={item.transliteration}
                        arabicText={item.arabic}
                        isActive={isPlayingThis && !isBufferingThis}
                        progressRatio={isSelectedItem ? smoothProgress : 0}
                        speechCharIndex={
                          isSelectedItem && isSpeechFallback ? speechCharIndex : null
                        }
                        variant="transliteration"
                        className="text-[14px] font-medium italic leading-relaxed text-[#0F766E] dark:text-emerald-300/90 break-words"
                      />
                    )}

                    {settings.showTranslation && meaning.fallback && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-200">English meaning</p>}
                    {settings.showTranslation && !isSelectedItem && (
                      <p lang={meaning.lang} dir={isRtlTranslationLang(meaning.lang) ? 'rtl' : 'ltr'}
                        className={`text-[#022C22]/90 dark:text-[#D0FAEA]/95 ${getTranslationTextClass(meaning.lang, 'card')}`}>{localizedTranslation}</p>
                    )}
                    {settings.showTranslation && isSelectedItem && (
                      <HighlightedSyncText
                        text={localizedTranslation}
                        arabicText={item.arabic}
                        isActive={isPlayingThis && !isBufferingThis}
                        progressRatio={isSelectedItem ? smoothProgress : 0}
                        speechCharIndex={
                          isSelectedItem && isSpeechFallback ? speechCharIndex : null
                        }
                        variant="translation"
                        lang={meaning.lang}
                        dir={isRtlTranslationLang(meaning.lang) ? 'rtl' : 'ltr'}
                        className={`text-[#022C22]/90 dark:text-[#D0FAEA]/95 break-words ${getTranslationTextClass(
                          meaning.lang,
                          'card'
                        )}`}
                      />
                    )}
                  </div>
                )}

                {audioErrorId === item.id && (
                  <p className="text-xs text-[#BA1A1A] dark:text-rose-300">
                    Audio stream unavailable right now. Please check your connection and try again.
                  </p>
                )}

                {/* Footer: Context Note + Dhikr Tap Counter */}
                <div className="pt-3 border-t border-[#064E3B]/8 dark:border-emerald-300/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {item.note && <p className="text-xs leading-relaxed text-[#404944] dark:text-emerald-200/80">
                    {item.note}
                  </p>}

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto ml-auto">
                    <button
                      type="button"
                      onClick={() => incrementCount(item.id)}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
                        target && count >= target
                          ? 'bg-[#D97706] text-white dark:bg-amber-400 dark:text-[#022C22]'
                          : 'bg-[#064E3B]/8 hover:bg-[#064E3B]/15 text-[#064E3B] dark:bg-emerald-400/12 dark:hover:bg-emerald-400/20 dark:text-emerald-200'
                      }`}
                    >
                      {target ? `Recited ${count}/${target}` : `Count: ${count}`}
                    </button>
                    {count > 0 && (
                      <button
                        type="button"
                        onClick={() => resetCount(item.id)}
                        aria-label={`Reset counter for ${item.title}`}
                        title="Reset count"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#404944] hover:text-[#064E3B] hover:bg-[#064E3B]/6 dark:text-emerald-200/75 dark:hover:bg-emerald-400/10 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {lastPage > 0 && (
            <nav aria-label="Dua result pages" className="flex items-center justify-center gap-4 py-4 text-sm">
              <button type="button" className={`${buttonStyle} ${neutralStyle} disabled:opacity-40`} disabled={!currentPage}
                onClick={() => changePage(currentPage - 1)}>Previous</button>
              <span>{currentPage + 1} / {lastPage + 1}</span>
              <button type="button" className={`${buttonStyle} ${neutralStyle} disabled:opacity-40`} disabled={currentPage >= lastPage}
                onClick={() => changePage(currentPage + 1)}>Next</button>
            </nav>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
