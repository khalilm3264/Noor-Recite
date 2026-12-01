import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { FEATURED_SURAHS, fetchSurahFromApi, isCompleteSurah, SURAH_DIRECTORY } from '../src/data/quranData';

const entry = SURAH_DIRECTORY.find(({ id }) => id === 12)!;
const key = 'https://noor-recite.local/surah/v3/12';
const numbers = Array.from({length: 111}, (_, i) => i + 1);
const missingPage = numbers.filter(n => n <= 50 || n > 100);
const rows = (ns: number[]) => ns.map(numberInSurah => ({numberInSurah, text: 'آية', juz: 12}));

function mockChapterSources(t: TestContext, backup: number[], failedPage: boolean, stale = false, duplicate = false) {
  const stored = new Map<string, Response>();
  if (stale) {
    stored.set(key, Response.json({id: 12, totalAyahs: 111, ayahs: missingPage.map(number =>
      ({number, verseKey: `12:${number}`, arabic: 'آية'}))}));
  }
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { caches: {
    open: async () => ({
      match: async (url: string) => stored.get(url)?.clone(),
      put: async (url: string, value: Response) => { stored.set(url, value); },
    }),
  } } });
  t.after(() => {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  });
  const fetch = t.mock.method(globalThis, 'fetch', async (request: string) => {
    const url = new URL(request);
    if (url.hostname === 'api.quran.com') {
      const page = Number(url.searchParams.get('page'));
      if (failedPage && page === 2) return new Response(null, {status: 503});
      const verses = numbers.slice((page - 1) * 50, page * 50).map(n => {
        const verse_number = duplicate && n === 51 ? 50 : n;
        return {verse_number, verse_key: `12:${verse_number}`, words: [{char_type_name: 'word', text: 'آية'}]};
      });
      return Response.json({verses, pagination: { total_pages: 3 }});
    }
    assert.equal(url.hostname, 'api.alquran.cloud');
    return Response.json({code: 200, data: [
      {ayahs: rows(backup)},
      {ayahs: backup.filter(n => n !== 2).map(numberInSurah => ({numberInSurah, text: `verse ${numberInSurah}`}))},
      {ayahs: []},
    ]});
  });
  return { stored, fetch };
}

test('Yusuf rejects a partial cache and substitutes the full fallback if page 2 fails', async t => {
  const {stored, fetch} = mockChapterSources(t, numbers, true, true);
  const chapter = await fetchSurahFromApi(entry);
  assert.deepEqual(chapter.ayahs.map(a => a.number), numbers);
  assert.equal(chapter.ayahs[2].translation, 'verse 3');
  assert.equal(chapter.ayahs[1].translation, '');
  assert.equal((await stored.get(key)!.clone().json()).ayahs.length, 111);
  const calls = fetch.mock.callCount();
  assert.deepEqual(await fetchSurahFromApi(entry), chapter);
  assert.equal(fetch.mock.callCount(), calls);
});

test('Yusuf rejects both incomplete providers and does not cache a partial result', async t => {
  const {stored} = mockChapterSources(t, missingPage, true);
  await assert.rejects(fetchSurahFromApi(entry), /did not return a complete surah/);
  assert.equal(stored.size, 0);
});

test('Yusuf detects repeated verses even if the provider returns the expected count', async t => {
  mockChapterSources(t, numbers, false, false, true);
  const chapter = await fetchSurahFromApi(entry);
  assert.deepEqual(chapter.ayahs.map(a => a.number), numbers);
  assert.equal(chapter.ayahs[50].translation, 'verse 51');
});

test('the offline completeness gate accepts bundled surahs and rejects missing verses', () => {
  for (const surah of FEATURED_SURAHS) {
    const directory = SURAH_DIRECTORY.find(({id}) => id === surah.id)!;
    assert.equal(isCompleteSurah(surah, directory), true, surah.nameSimple);
    assert.equal(isCompleteSurah({...surah, ayahs: surah.ayahs.slice(1)}, directory), false);
  }
});
