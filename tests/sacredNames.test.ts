import assert from 'node:assert/strict';
import test from 'node:test';
import { ALLAH_NAMES, PROPHET_NAMES, NAMES_COLLECTIONS, searchNames } from '../src/data/sacredNames.ts';

test('both names collections contain 99 numbered, distinct and complete entries', () => {
  for (const names of [ALLAH_NAMES, PROPHET_NAMES]) {
    assert.equal(names.length, 99);
    assert.equal(new Set(names.map(n => n.id)).size, 99);
    assert.equal(new Set(names.map(n => n.arabic.normalize('NFKD').replace(/\p{M}/gu, ''))).size, 99);
    names.forEach((name, i) => {
      assert.equal(name.number, i + 1);
      assert.match(name.arabic, /\p{Script=Arabic}/u);
      assert.match(name.transliteration, /[a-z]/i);
      assert.ok(name.meaning.length > 2);
    });
  }
  assert.equal(ALLAH_NAMES[0].transliteration, 'Ar-Raḥmān');
  assert.equal(ALLAH_NAMES[98].transliteration, 'Aṣ-Ṣabūr');
  assert.equal(PROPHET_NAMES[0].transliteration, 'Muḥammad');
});

test('names search handles Arabic, transliteration variants, meanings and numbers', () => {
  for (const spelling of ['Ar-Rahman', 'ar rahmaan', 'الرحمن', 'الرَّحْمَٰن', 'boundlessly merciful', '١']) {
    assert.equal(searchNames(ALLAH_NAMES, spelling)[0]?.id, 'allah-1', spelling);
  }
  for (const spelling of ['MUHAMMAD', 'Muhammad', 'مُحَمَّد', 'محمد', 'much-praised']) {
    assert.equal(searchNames(PROPHET_NAMES, spelling)[0]?.id, 'prophet-1', spelling);
  }
  assert.equal(searchNames(ALLAH_NAMES, 'الرحيم')[0]?.id, 'allah-2');
  assert.equal(searchNames(PROPHET_NAMES, 'zzzz').length, 0);
  assert.equal(searchNames(ALLAH_NAMES, '').length, 99);
});

test('prophetic traditional titles are distinguished from revealed-text references', () => {
  assert.equal(PROPHET_NAMES.filter(n => n.reference).length, 26);
  assert.ok(PROPHET_NAMES.slice(0, 26).every(n => n.reference));
  assert.ok(PROPHET_NAMES.slice(26).every(n => !n.reference));
  assert.ok(NAMES_COLLECTIONS.prophet.description.includes('No authentic hadith establishes a fixed list'));
  assert.ok(NAMES_COLLECTIONS.allah.description.includes('differ'));
});
