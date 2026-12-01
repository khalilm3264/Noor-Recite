import assert from 'node:assert/strict';
import test from 'node:test';
import { FEATURED_SURAHS, SURAH_DIRECTORY } from '../src/data/quranData.ts';
import {
  JUZ_DIRECTORY,
  filterSurahDirectory,
  formatJuzLabel,
  getAyahPageForNumber,
  getAyahPageSlice,
  getJuzMeta,
  normalizeSurahSearchText,
  parseJuzQuery,
  parseQuranJumpQuery,
  searchAyahsInSurahs,
} from '../src/utils/surahSearch.ts';

test('normalizeSurahSearchText normalizes hyphens, apostrophes, and case', () => {
  assert.equal(normalizeSurahSearchText('Ya-Sin'), 'yasin');
  assert.equal(normalizeSurahSearchText("Al-Waqi'ah"), 'alwaqiah');
  assert.equal(normalizeSurahSearchText("Ali 'Imran"), 'aliimran');
});

test('filterSurahDirectory finds Surahs across aliases, Arabic, and numbers', () => {
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'yasin')[0]?.id, 36);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'yaseen')[0]?.id, 36);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'kahf')[0]?.id, 18);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'kahaf')[0]?.id, 18);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'waqiah')[0]?.id, 56);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'waqia')[0]?.id, 56);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'baqarah')[0]?.id, 2);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'baqara')[0]?.id, 2);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, '36')[0]?.id, 36);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'cow')[0]?.id, 2);
  assert.equal(filterSurahDirectory(SURAH_DIRECTORY, 'الكهف')[0]?.id, 18);
});

test('JUZ_DIRECTORY provides all 30 canonical Juz names including 30 Amma', () => {
  assert.equal(JUZ_DIRECTORY.length, 30);
  assert.equal(getJuzMeta(30).nameSimple, '‘Amma');
  assert.equal(getJuzMeta(29).nameSimple, 'Tabārak');
  assert.equal(formatJuzLabel(30), 'Juz 30 · ‘Amma');
});

test('parseJuzQuery and Juz filtering cover numeric and named Juz 1-30 accurately', () => {
  assert.equal(parseJuzQuery('juz 30'), 30);
  assert.equal(parseJuzQuery('j30'), 30);
  assert.equal(parseJuzQuery('amma'), 30);
  assert.equal(parseJuzQuery('juz amma'), 30);
  assert.equal(parseJuzQuery('para amma'), 30);
  assert.equal(parseJuzQuery('tabarak'), 29);
  assert.equal(parseJuzQuery('alif lam mim'), 1);
  assert.equal(parseJuzQuery('عم'), 30);
  assert.equal(parseJuzQuery('juz 31'), null);

  const juz30 = filterSurahDirectory(SURAH_DIRECTORY, 'amma');
  assert.equal(juz30[0]?.id, 78);
  assert.equal(juz30[juz30.length - 1]?.id, 114);

  const juz2 = filterSurahDirectory(SURAH_DIRECTORY, 'juz 2');
  assert.ok(juz2.some((s) => s.id === 2));
});

test('parseQuranJumpQuery parses Surah:Ayah, aliases, and famous Ayah shortcuts', () => {
  const ayatKursi = parseQuranJumpQuery('2:255', SURAH_DIRECTORY);
  assert.equal(ayatKursi?.surah.id, 2);
  assert.equal(ayatKursi?.ayah, 255);

  const kursiShortcut = parseQuranJumpQuery('ayatul kursi', SURAH_DIRECTORY);
  assert.equal(kursiShortcut?.surah.id, 2);
  assert.equal(kursiShortcut?.ayah, 255);

  const yaseen58 = parseQuranJumpQuery('yaseen 58', SURAH_DIRECTORY);
  assert.equal(yaseen58?.surah.id, 36);
  assert.equal(yaseen58?.ayah, 58);

  const clamped = parseQuranJumpQuery('1:99', SURAH_DIRECTORY);
  assert.equal(clamped?.surah.id, 1);
  assert.equal(clamped?.ayah, 7);

  assert.equal(parseQuranJumpQuery('juz 30', SURAH_DIRECTORY), null);
});

test('searchAyahsInSurahs finds translation, transliteration, and Arabic matches', () => {
  const enHits = searchAyahsInSurahs(FEATURED_SURAHS, 'Master of the Day', 'en');
  assert.ok(enHits.some((h) => h.verseKey === '1:4'));

  const trHits = searchAyahsInSurahs(FEATURED_SURAHS, 'maliki yawmi', 'en');
  assert.ok(trHits.some((h) => h.verseKey === '1:4'));

  const arHits = searchAyahsInSurahs(FEATURED_SURAHS, 'الصراط المستقيم', 'en');
  assert.ok(arHits.some((h) => h.verseKey === '1:6'));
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
