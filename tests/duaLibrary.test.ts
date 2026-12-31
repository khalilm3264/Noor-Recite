import assert from 'node:assert/strict';
import test from 'node:test';
import { DUAS_AND_KALIMAS } from '../src/data/duasAndKalimas.ts';
import { CORE_DUAS, MORE_TOPICS, SHORTCUTS } from '../src/data/duaLibrary.ts';
import { buildSupplement } from '../src/data/duaSupplement.ts';
import rows from '../src/data/masnun.json' with { type: 'json' };
import { duaMeaning, indexDuas, normalizeDuaSearch, searchDuas } from '../src/utils/duaSearch.ts';
import { resolveEffectiveDuaItem } from '../src/utils/duaPlaybackQueue.ts';

const library = [...CORE_DUAS, ...buildSupplement(rows)];
const index = indexDuas(library);
const search = (query: string, topic = 'All') => searchDuas(index, topic, query, []);
const originals = DUAS_AND_KALIMAS.flatMap((x) => [x, ...(x.alternates ?? [])]);

test('all original texts and associated audio timings survive splitting occasion cards', () => {
  const actual = CORE_DUAS.filter((x) => !x.readingOnly).flatMap((x) => [x, ...(x.alternates ?? [])]);
  assert.equal(actual.length, originals.length);
  for (const v of originals) {
    const card = actual.find((x) => x.id === v.id);
    assert.equal(card?.arabic, v.arabic, v.id);
    assert.equal(card?.audioUrl, v.audioUrl, v.id);
    assert.equal(card?.wordTimings, v.wordTimings, v.id);
  }
});

test('new material is sourced, complete, distinct, and has an explicit audio status', () => {
  const key = (text: string) => normalizeDuaSearch(text).replace(/ /g, '');
  const seen = new Set(originals.map((v) => key(v.arabic)));
  const ids = new Set(originals.map((v) => v.id));
  for (const item of library) {
    if (originals.some((v) => v.id === item.id)) continue;
    for (const v of [item, ...(item.alternates ?? [])]) {
      assert.ok(!ids.has(v.id), v.id);
      ids.add(v.id);
      assert.ok(!seen.has(key(v.arabic)), v.id);
      seen.add(key(v.arabic));
      assert.match(v.arabic, /\p{Script=Arabic}/u);
      assert.match(v.transliteration, /[a-z]/i);
      assert.match(v.translationEn, /[a-z]/i);
      assert.match(v.translationHi, /\p{Script=Devanagari}/u);
      assert.match(v.translationUr, /\p{Script=Arabic}/u);
      assert.match(v.reference, /\d/, v.id);
      assert.equal(!item.readingOnly, Boolean(v.audioUrl), v.id);
    }
  }
  assert.equal(library.length, new Set(library.map((v) => v.id)).size);
});

test('occasion shortcuts surface the intended text, including spelling and script variants', () => {
  for (const q of ['wedding dua', 'nikkah', 'nikāḥ', 'shaadi', 'شادی', 'शादी', 'بارك الله لك', 'بَارَكَ اللَّهُ لَكَ']) {
    assert.equal(search(q).items[0]?.id, 'hisn-190', q);
  }
  for (const q of ['azan', 'athan', 'after adhan']) assert.equal(search(q).items[0]?.id, 'dua-after-adhan', q);
  assert.equal(search('after namaz').items[0].id, 'post-salah-salam-66');
  assert.equal(search('laylatul qadr').items[0].id, 'masnun-37');
  assert.equal(search('tirmidhi ٣٥١٣').items[0].id, 'masnun-37');
  for (const q of ['walima', 'waleema', 'walima host', 'ولیمہ', 'وليمة', 'वलीमा']) {
    assert.equal(search(q, 'Weddings').items[0]?.id, 'after-eating-host-182', q);
  }
  const groom = search('wedding night').items[0];
  assert.equal(groom.id, 'hisn-191');
  assert.ok(groom.excerpt && groom.arabic.includes(groom.excerpt));
  assert.ok(groom.excerpt.startsWith('اللَّهُمَّ') && groom.excerpt.endsWith('عَلَيْهِ'));
  assert.ok(search('مواقيت').items.some((v) => v.id === 'dua-after-adhan'));
  assert.equal(search('newborn').items[0].id, 'hisn-marriage-and-family');
  assert.ok(search('mawaqit').items.some((v) => v.id === 'post-salah-salam-66'));
  for (const topic of [...SHORTCUTS, ...MORE_TOPICS]) assert.ok(search('', topic).items.length, topic);
});

test('a search can select an alternate and another search can return to the primary', () => {
  const result = search('28:16');
  const item = result.items.find((v) => v.id === 'dua-musa-shrah-sadri')!;
  assert.ok(item);
  assert.equal(resolveEffectiveDuaItem(item, result.variants.get(item.id)).quranRef?.ayahNumber, 16);
  assert.equal(search('shrah').variants.get(item.id), 'primary');
  assert.equal(searchDuas(index, 'Favorites', 'nikah', ['hisn-190']).items.length, 1);
  assert.equal(search('nikah', '6 Kalimas').items.length, 0);
});

test('English fallbacks keep their reading direction and are identified in translated views', () => {
  const item = library.find((v) => v.id === 'hisn-190')!;
  assert.equal(duaMeaning(item, 'ur').lang, 'ur');
  assert.equal(duaMeaning(item, 'hi').lang, 'hi');
  assert.deepEqual(duaMeaning({ ...item, translationUr: item.translationEn }, 'ur'),
    { lang: 'en', text: item.translationEn, fallback: true });
  assert.equal(duaMeaning(item, 'fr').fallback, true);
});
