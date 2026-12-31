import { occasionOrder, topicsFor, type LibraryDua } from '../data/duaLibrary';
import type { TranslationLanguage } from '../types/quran';

const synonyms: Record<string, string> = {
  Weddings: 'wedding weddings marriage nikah nikkah nikaah nikāḥ shaadi shadi walima waleema newlywed bride groom زوج زواج عقد القران نکاح شادی निकाह शादी',
  'Family & children': 'family parenting parents children kids اولاد والدین बच्चे',
  Adhan: 'adhan athan azaan azan call to prayer iqama iqamah mawaqit مواقيت اذان الاذان',
  'After salah': 'after salah after salat prayer namaz post salah mawaqit مواقيت azkar adhkar بعد الصلاة نماز',
  'Ramadan & Eid': 'ramadan ramazan ramadhan eid fitr adha رمضان عيد عید',
  'Loss & funerals': 'bereavement death deceased loss janazah janaza funeral grief جنازة',
  'Health & healing': 'healing health illness sickness sick pain shifa ruqyah شفاء',
  'Provision & debt': 'rizq sustenance income finance debt رزق',
  'Morning & night': 'morning evening night sleep bedtime',
  'Mosque & prayer': 'mosque masjid salah salat namaz',
  'Qur’anic prayers': 'quran quranic koran',
  'Travel & pilgrimage': 'travel journey safar',
  'Protection & relief': 'protection relief',
  'Knowledge & remembrance': 'knowledge learning study dhikr zikr',
};
const specific: Record<string, string> = {
  'hisn-190': 'barakallahu laka barakallah wedding blessing newlyweds congratulations mubarak',
  'hisn-191': 'wedding night first night groom bride shadi ki raat',
  'masnun-394': 'wedding night first night newlyweds',
  'hisn-192': 'wedding night intimacy',
  'hisn-marriage-and-family': 'baby newborn birth congratulations aqiqah new parents',
  'after-eating-host-182': 'walima waleema wedding feast reception host meal ولیمہ وليمة वलीमा',
  'dua-istikhara': 'istikharah istikhara decision proposal',
  'masnun-37': 'laylatul qadr laylat al qadr shab e qadr night of power',
  'dua-worry-grief': 'anxiety stress depression worry',
};

export function normalizeDuaSearch(value: string) {
  return value.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed’‘'ʿʾ‛`]/g, '')
    .replace(/ٱ/g, 'ا').replace(/[یى]/g, 'ي').replace(/ک/g, 'ك')
    .replace(/[٠-٩۰-۹]/g, (n) => String(n.charCodeAt(0) & 15))
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
}

export function indexDuas(items: LibraryDua[]) {
  return items.map((item) => {
    const topics = topicsFor(item);
    const aliases = normalizeDuaSearch([specific[item.id], ...topics.map((t) => synonyms[t])].join(' '));
    const variants = [item, ...(item.alternates ?? [])].map((v) => {
      const title = normalizeDuaSearch('label' in v ? v.label : [v.title, v.subtitle, v.primaryVariantLabel].join(' '));
      const text = normalizeDuaSearch([v.arabic, v.transliteration, v.reference, v.translationEn,
        v.translationHi, v.translationUr, v.badge, v.note].join(' '));
      return { id: 'label' in v ? v.id : 'primary', title, text };
    });
    return { item, topics, aliases, variants };
  });
}

export function searchDuas(index: ReturnType<typeof indexDuas>, topic: string, query: string, favorites: string[]) {
  const normalized = normalizeDuaSearch(query);
  const tokens = normalized.split(' ').filter((t) => t && !['dua','duas','for','the','a','of','to','and','دعاء'].includes(t));
  const words = tokens.length ? tokens : normalized ? [normalized] : [];
  const matches: {item: LibraryDua; variant: string; score: number}[] = [];
  for (const { item, topics, aliases, variants } of index) {
    if (topic === 'Favorites' ? !favorites.includes(item.id) : topic !== 'All' && !topics.includes(topic)) continue;
    if (!words.length) {
      matches.push({ item, variant: 'primary', score: 0 });
      continue;
    }
    let score = -1;
    let variant = 'primary';
    for (const v of variants) {
      let total = 0;
      for (const word of words) {
        if (v.title.includes(word)) total += 4;
        else if (v.text.includes(word)) total += 2;
        else if (aliases.includes(word)) total += 1;
        else { total = -1; break; }
      }
      if (total < 0) continue;
      if (v.title.includes(normalized)) total += 5;
      if (v.text.includes(normalized)) total += 3;
      if (total > score) { score = total; variant = v.id; }
    }
    if (score !== -1) matches.push({ item, variant, score });
  }
  const key = tokens.join(' ');
  const order = /^(nikah|nikaah|nikkah|weddings?|wedding night|first night|marriage|shaadi|shadi|نكاح|شادي|زواج|शादी|निकाह|بارك الله لك|barakallahu( laka)?)$/.test(key)
    ? 'Weddings' : /^(adhan|athan|azaan|azan|اذان|after adhan)$/.test(key)
    ? 'Adhan' : /^(after (salah|salat|namaz|prayer)|post salah)$/.test(key)
    ? 'After salah' : key ? '' : topic;
  const forHost = /^(walima|waleema|وليمہ|وليمة|वलीमा)( host)?$/.test(key);
  matches.sort((a, b) => {
    if (forHost) {
      const host = 'after-eating-host-182';
      if (a.item.id === host || b.item.id === host) return a.item.id === host ? -1 : 1;
    }
    const delta = occasionOrder(a.item.id, order) - occasionOrder(b.item.id, order);
    if (delta && (order === 'Weddings' || order === 'Adhan' || order === 'After salah')) return delta;
    return b.score - a.score || delta || 0;
  });
  return {
    items: matches.map((m) => m.item),
    variants: new Map(matches.map((m) => [m.item.id, m.variant])),
  };
}

export function duaMeaning(item: LibraryDua, language: TranslationLanguage) {
  const text = language === 'ur' ? item.translationUr : language === 'hi' ? item.translationHi : item.translationEn;
  const lang = text && text !== item.translationEn ? language : 'en';
  return { text: text || item.translationEn, lang, fallback: lang !== language };
}
