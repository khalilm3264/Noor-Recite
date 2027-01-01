import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Search, Pause, Play, Square, Volume2 } from 'lucide-react';
import { NAMES_COLLECTIONS, searchNames, type NamesCollection, type SacredName } from '../data/sacredNames';
import { createNamePlayer, type NamePlayback } from '../utils/nameAudio';
import { copyTextToClipboard } from '../utils/clipboard';
import type { ReaderSettings } from '../types/quran';
import { WorshipSubNav, type WorshipSection } from './WorshipSubNav';

interface SacredNamesViewProps {
  settings: ReaderSettings;
  onPauseReaderAudio: () => void;
  onSelectWorshipView: (section: WorshipSection) => void;
}

const button = 'min-h-10 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] transition-colors';
const selected = 'border-transparent bg-[#064E3B] text-white dark:bg-emerald-400 dark:text-emerald-950';
const normal = 'border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50 dark:text-emerald-100 dark:bg-[#0A2921] dark:border-emerald-300/20 dark:hover:bg-emerald-900';

function Reference({ reference }: { reference: string }) {
  return <>{reference.split('; ').map((ref, index) => {
    const quran = /^Qur’an (\d+):(\d+)$/.exec(ref);
    const hadith = /^(Bukhari|Muslim) (\d+)$/.exec(ref);
    const url = quran ? `https://quran.com/${quran[1]}/${quran[2]}`
      : hadith ? `https://sunnah.com/${hadith[1].toLowerCase()}:${hadith[2]}` : undefined;
    return <React.Fragment key={ref}>{index > 0 && ' · '}{url
      ? <a className="underline underline-offset-2" href={url} target="_blank" rel="noopener noreferrer">{ref}</a> : ref}</React.Fragment>;
  })}</>;
}

function formatName(name: SacredName, collection: NamesCollection): string {
  const ref = name.reference ?? (collection === 'prophet' ? 'Traditional · Dala’il al-Khayrat' : '');
  return [name.arabic, name.transliteration, name.meaning, ref].filter(Boolean).join(' — ');
}

export const SacredNamesView: React.FC<SacredNamesViewProps> = ({ settings, onPauseReaderAudio, onSelectWorshipView }) => {
  const [collection, setCollection] = useState<NamesCollection>('allah');
  const [query, setQuery] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [playing, setPlaying] = useState<NamePlayback | null>(null);
  const [failed, setFailed] = useState<SacredName | null>(null);
  const player = useRef<ReturnType<typeof createNamePlayer> | null>(null);
  useEffect(() => () => player.current?.dispose(), []);
  useEffect(() => { player.current?.setSpeed(settings.playbackSpeed); }, [settings.playbackSpeed]);

  function listen(names: readonly SacredName[]) {
    if (!names.length) return;
    onPauseReaderAudio();
    setFailed(null);
    player.current ??= createNamePlayer(new Audio(), setPlaying, setFailed);
    player.current.setSpeed(settings.playbackSpeed);
    player.current.play(names);
  }

  function stopAudio() {
    player.current?.stop();
    setFailed(null);
  }

  const activeId = playing?.name.id;
  const inSequence = (playing?.count ?? 0) > 1;
  useEffect(() => {
    if (!inSequence || !activeId) return;
    const card = document.getElementById('name-' + activeId);
    const viewport = card?.closest('main')?.getBoundingClientRect();
    if (!card || !viewport) return;
    const bounds = card.getBoundingClientRect();
    if (bounds.top < viewport.top + 80 || bounds.bottom > viewport.bottom) {
      card.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [activeId, inSequence]);
  const info = NAMES_COLLECTIONS[collection];
  const results = useMemo(() => searchNames(info.names, query), [info, query]);
  const arabicFont = settings.arabicFont === 'scheherazade' ? 'font-quran-scheherazade' : 'font-quran-amiri';
  const copy = async (name?: SacredName) => {
    const content = name
      ? formatName(name, collection)
      : [info.title, info.description, ...results.map((entry) => entry.number + '. ' + formatName(entry, collection))].join('\n');
    setCopyStatus(await copyTextToClipboard(content) ? (name ? name.transliteration + ' copied' : 'List copied') : 'Could not copy. You can select and copy the text.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8 pb-24 space-y-5 text-[#022C22] dark:text-emerald-50">
      <WorshipSubNav active="names" onSelect={onSelectWorshipView} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Names collections">
        {(['allah', 'prophet'] as const).map((value) => (
          <button key={value} type="button" aria-pressed={value === collection}
            className={button + ' ' + (value === collection ? selected : normal)}
            onClick={() => { stopAudio(); setCollection(value); setQuery(''); setCopyStatus(''); }}>
            {value === 'allah' ? 'Names of Allah' : 'Names of Muhammad ﷺ'}
          </button>
        ))}
      </div>

      <header className="space-y-1">
        <p dir="rtl" lang="ar" className={arabicFont + ' text-3xl leading-relaxed text-center sm:text-right text-emerald-800 dark:text-emerald-200'}>{info.arabic}</p>
        <h1 className="text-2xl sm:text-3xl font-bold">{info.title}</h1>
        <p className="text-sm leading-relaxed text-emerald-900/80 dark:text-emerald-100/80">{info.description}</p>
        <details className="text-xs text-emerald-800 dark:text-emerald-200">
          <summary className="cursor-pointer py-1">Sources and English meanings</summary>
          <p className="py-1">Short English glosses are provided for study. {collection === 'prophet' ? 'Traditional titles are labeled separately. They are devotional descriptions, and their inclusion does not assign divine attributes to the Prophet ﷺ.' : 'The order follows the common list beginning with Ar-Raḥmān; other scholarly lists exist.'}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {info.sources.map((source) => <a className="underline underline-offset-2 py-1" key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>)}
          </div>
        </details>
      </header>

      <section aria-label="Search names" className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-700 dark:text-emerald-300" />
          <input type="search" value={query} onChange={(event) => { stopAudio(); setQuery(event.target.value); setCopyStatus(''); }}
            dir="auto" aria-label="Search the names" placeholder={collection === 'allah' ? 'Search Rahman, mercy, or الرحمن' : 'Search Ahmad, mercy, or أحمد'}
            className="w-full min-h-11 pl-10 pr-3 rounded-xl border border-emerald-900/20 dark:border-emerald-300/20 bg-white dark:bg-[#0A2921] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]" />
        </div>
        <div className="flex flex-wrap justify-between items-center gap-2">
          <p className="text-sm text-emerald-800 dark:text-emerald-200" role="status">{results.length} of 99 {collection === 'allah' ? 'names' : 'names and titles'}</p>
          <button type="button" disabled={!results.length} onClick={() => void copy()} className={button + ' ' + normal + ' disabled:opacity-40'}>
            <Copy className="w-4 h-4 inline-block mr-1" />{query.trim() ? 'Copy results' : 'Copy list'}
          </button>
        </div>
        <p className="sr-only" role="status">{copyStatus}</p>
        {copyStatus && <p aria-hidden="true" className="text-xs text-emerald-800 dark:text-emerald-200">{copyStatus}</p>}
      </section>

      {results.length > 0 && (
        <div role="group" aria-label="Arabic pronunciation" className="sticky top-0 z-10 flex items-center gap-2 rounded-xl border border-emerald-900/10 bg-white p-2 shadow-sm dark:bg-[#0A2921] dark:border-emerald-300/20">
          {failed ? (
            <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-2 text-sm">
              Couldn’t play {failed.transliteration}.
              <button type="button" className={button + ' ' + normal} onClick={() => listen([failed])}>Retry</button>
            </div>
          ) : inSequence && playing ? (
            <>
              <button type="button" aria-label={playing.paused ? 'Resume names' : 'Pause names'} className={button + ' ' + selected}
                onClick={() => player.current?.togglePause()}>
                {playing.paused ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-xs tabular-nums">{playing.paused ? 'Paused' : 'Playing'} · {playing.position} of {playing.count}</p>
                <p className="truncate text-sm font-semibold">{playing.name.transliteration}</p>
              </div>
              <button type="button" className={button + ' ' + normal} onClick={stopAudio}>
                <Square size={14} className="inline-block mr-1" />Stop
              </button>
            </>
          ) : (
            <>
              <button type="button" className={button + ' ' + selected + ' shrink-0'} onClick={() => listen(results)}>
                <Play size={15} className="inline-block mr-1" />{query.trim() ? 'Play results' : 'Play all'}
              </button>
              <span className="text-xs text-emerald-800 dark:text-emerald-200">Arabic pronunciation · Synthetic voice</span>
            </>
          )}
        </div>
      )}
      {results.length ? (
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" aria-label={info.title}>
          {results.map((name) => (
            <li key={name.id} value={name.number} id={'name-' + name.id} aria-current={activeId === name.id ? 'true' : undefined}
              className="aria-current:ring-2 aria-current:ring-emerald-500 list-none min-w-0 rounded-xl border border-emerald-900/10 dark:border-emerald-300/15 bg-white dark:bg-[#0A2921] px-4 py-3 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="mr-auto font-medium text-emerald-700 dark:text-emerald-300" aria-label={'Name ' + name.number}>{name.number}</span>
                <button type="button" aria-label={(activeId === name.id ? 'Stop ' : 'Listen to ') + name.transliteration}
                  onClick={() => activeId === name.id ? stopAudio() : listen([name])}
                  className={'flex min-h-10 items-center gap-1.5 rounded-xl px-3 font-semibold focus-visible:ring-2 focus-visible:ring-[#D97706] ' +
                    (activeId === name.id ? selected : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-100')}>
                  {activeId === name.id ? <><Square size={15} />Stop</> : <><Volume2 size={16} />Listen</>}
                </button>
                <button type="button" onClick={() => void copy(name)} title={'Copy ' + name.transliteration} aria-label={'Copy ' + name.transliteration}
                  className="rounded-lg p-2 -mr-2 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900 focus-visible:ring-2 focus-visible:ring-[#D97706]">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <p dir="rtl" lang="ar" className={arabicFont + ' leading-[1.65] text-right break-words'} style={{fontSize: Math.max(26, Math.min(38, settings.arabicFontSize))}}>{name.arabic}</p>
              <h2 className="font-semibold text-sm sm:text-base break-words">{name.transliteration}{collection === 'prophet' ? ' ﷺ' : ''}</h2>
              <p className="text-sm text-emerald-900/85 dark:text-emerald-100/90 leading-relaxed">{name.meaning}</p>
              {collection === 'prophet' && <p className="mt-auto pt-1 text-xs text-emerald-700 dark:text-emerald-300">{name.reference ? <Reference reference={name.reference} /> : 'Traditional · Dala’il al-Khayrat'}</p>}
            </li>
          ))}
        </ol>
      ) : <p className="rounded-xl border border-emerald-800/15 px-4 py-6 text-sm text-center">No matching names. Try another spelling or search by meaning.</p>}
    </div>
  );
};
