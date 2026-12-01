import assert from 'node:assert/strict';
import test from 'node:test';
import { SURAH_DIRECTORY } from '../src/data/quranData.ts';
import {
  filterSurahDirectory,
  getAyahPageForNumber,
  getAyahPageSlice,
  normalizeSurahSearchText,
  parseJuzQuery,
  parseQuranJumpQuery,
} from '../src/utils/surahSearch.ts';

test('normalizeSurahSearchText normalizes hyphens, apostrophes, and case', () => {
  assert.equal(normalizeSurahSearchText('Ya-Sin'), 'yasin');
  assert.equal(normalizeSurahSearchText("Al-Waqi'ah"), 'alwaqiah');
  assert.equal(normalizeSurahSearchText("Ali 'Imran"), 'aliimran');
});

test('filterSurahDirectory finds Surahs without hyphens or prefixes', () => {
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'yasin')[0]?.id, 36);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'kahf')[0]?.id, 18);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'waqiah')[0]?.id, 56);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'baqarah')[0]?.id, 2);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, '36')[0]?.id, 36);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'cow')[0]?.id, 2);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'الكهف')[0]?.id, 18);
});

test('parseJuzQuery and Juz filtering cover Juz 1-30 accurately', () => {
  assert.equal(parseJuzQuery('juz 30'), 30);
  assert.equal(parseJuzQuery('j30'), 30);
  assert.equal(parseJuzQuery('juz 31'), null);

  const juz30 = filterSurahDirectory(SURAH_DIRECTORY, 'juz 30');
  assert.equal(juz30[0]?.id, 78);
  assert.equal(juz30[juz30.length - 1]?.id, 114);

  const juz2 = filterSurahDirectory(SURAH_DIRECTORY, 'juz 2');
  assert.ok(juz2.some((s) => s.id === 2));
});

test('parseQuranJumpQuery parses Surah:Ayah and SurahName Ayah references', () => {
  const ayatKursi = parseQuranJumpQuery('2:255', SURAH_DIRECTORY);
  assert.equal(ayatKursi?.surah.id, 2);
  assert.equal(ayatKursi?.ayah, 255);

  const yasin58 = parseQuranJumpQuery('yasin 58', SURAH_DIRECTORY);
  assert.equal(yasin58?.surah.id, 36);
  assert.equal(yasin58?.ayah, 58);

  const clamped = parseQuranJumpQuery('1:99', SURAH_DIRECTORY);
  assert.equal(clamped?.surah.id, 1);
  assert.equal(clamped?.ayah, 7);

  assert.equal(parseQuranJumpQuery('juz 30', SURAH_DIRECTORY), null);
});

test('getAyahPageForNumber and getAyahPageSlice paginate large Surahs cleanly', () => {
  const mockBaqarah = Array.from({ length: 286 }, (_, i) => ({ number: i + 1 }));
  assert.equal(getAyahPageForNumber(1, 286), 0);
  assert.equal(getAyahPageForNumber(255, 286), 10);

  const page11 = getAyahPageSlice(mockBaqarah, 10, false);
  assert.equal(page11.isPaginated, true);
  assert.equal(page11.totalPages, 12);
  assert.equal(page11.startAyah, 251);
  assert.equal(page11.endAyah, 275);
  assert.equal(page11.visibleAyahs.length, 25);

  const allShown = getAyahPageSlice(mockBaqarah, 10, true);
  assert.equal(allShown.visibleAyahs.length, 286);

  const smallSurah = Array.from({ length: 30 }, (_, i) => ({ number: i + 1 }));
  const smallSlice = getAyahPageSlice(smallSurah, 0, false);
  assert.equal(smallSlice.isPaginated, false);
  assert.equal(smallSlice.visibleAyahs.length, 30);
});
