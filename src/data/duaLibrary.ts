import type { DuaOrKalimaItem } from '../types/quran';
import { DUAS_AND_KALIMAS } from './duasAndKalimas';
import { FAMILY_DUAS } from './duasFamily';
import { PRAYER_DUAS } from './duasPrayer';
import { getDuaThemeId } from './duaThemes';

export type LibraryDua = DuaOrKalimaItem & {
  readingOnly?: boolean;
  sourceUrl?: string;
  topic?: string;
  /** The part to read and share when the audio also contains surrounding narration. */
  excerpt?: string;
};

// Split unrelated occasions only after the original recording timings have been hydrated.
const separate: Record<string, [string, string, string?]> = {
  'hisn-190': ['Weddings', 'Congratulating someone on their nikah'],
  'hisn-191': ['Weddings', 'Asking for goodness at the start of a marriage'],
  'hisn-192': ['Weddings', 'A prayer for spouses'],
  'after-eating-host-182': ['Home & hospitality', 'For a host, including at a walima', 'A general prayer for the people who shared their meal.'],
  'protecting-children-146': ['Family & children', 'Seeking protection for children'],
  'hisn-52': ['Mosque & prayer', 'Recited while sitting in prayer'],
  'hisn-26': ['Adhan', 'The interval before the prayer begins'],
  'adhan-contentment-23': ['Adhan', 'When the caller bears witness'],
  'adhan-hayya-ala-22': ['Adhan', 'Responding to the call to prayer'],
  'post-salah-salam-66': ['After salah', 'Seeking forgiveness and peace', 'Say Astaghfirullāh three times, then the prayer for peace once.'],
  'post-salah-la-mania-67': ['After salah', 'After an obligatory prayer'],
  'post-salah-mukhlisina-68': ['After salah', 'Declaring the oneness of Allah'],
  'post-salah-fajr-rizq-73': ['After salah', 'Beneficial knowledge, good provision and accepted deeds'],
  'hisn-71': ['After salah', 'Al-Baqarah 2:255'],
  'hisn-72': ['After salah', 'Remembrance at dawn and sunset'],
};

const excerpts: Record<string, string> = {
  'hisn-191': 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا جَبَلْتَهَا عَلَيْهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا جَبَلْتَهَا عَلَيْهِ',
};

const original: LibraryDua[] = DUAS_AND_KALIMAS.flatMap((base) => {
  const cards: LibraryDua[] = [];
  const alternates = base.alternates?.filter((alt) => {
    const info = separate[alt.id];
    if (!info) return true;
    const [topic, subtitle, note] = info;
    cards.push({
      ...alt, title: alt.label, category: base.category, topic, subtitle, excerpt: excerpts[alt.id],
      badge: alt.badge ?? topic, note: note ?? alt.note ?? '',
    });
    return false;
  });
  const item: LibraryDua = { ...base, alternates };
  if (base.id === 'hisn-adhan-and-tashahhud') {
    item.title = 'Blessings after answering the adhan';
    item.subtitle = 'A reminder to send salawat';
    item.note = 'This narration describes the practice. See the salawat in this collection for wording.';
  }
  if (base.id === 'hisn-after-salah-complete') {
    item.title = 'The three Quls after salah';
    item.subtitle = 'Al-Ikhlas, Al-Falaq and An-Nas';
    item.note = 'The recording contains all three surahs.';
  }
  return [item, ...cards];
});

export const CORE_DUAS: LibraryDua[] = [
  ...original,
  ...[...FAMILY_DUAS, ...PRAYER_DUAS].map((item) => ({ ...item, readingOnly: true })),
];

// Order within an occasion is intentional. General prayers are labeled with their own contexts.
const wedding = [
  'hisn-190', 'family-wedding-short', 'family-bless-couple', 'family-nikah-opening',
  'masnun-390', 'after-eating-host-182', 'hisn-191', 'masnun-394', 'hisn-192',
  'dua-family', 'family-reconciliation', 'dua-istikhara',
];
const adhan = ['dua-after-adhan', 'adhan-hayya-ala-22', 'adhan-contentment-23',
  'hisn-adhan-and-tashahhud', 'prayer-adhan-salawat', 'hisn-26', 'prayer-imams-muezzins'];
const after = ['post-salah-salam-66', 'post-salah-la-mania-67', 'post-salah-mukhlisina-68',
  'dhikr-tasbih-fatimah', 'hisn-after-salah-complete', 'hisn-71', 'hisn-72', 'post-salah-fajr-rizq-73'];
const family = ['hisn-marriage-and-family', 'protecting-children-146', 'dua-family',
  'dua-parents', 'dua-zakariyya-offspring', 'dua-nuh-forgiveness', 'dua-establish-salah'];

export const SHORTCUTS = ['Weddings', 'Family & children', 'Adhan', 'After salah', 'Ramadan & Eid'];
export const MORE_TOPICS = [
  'Morning & night', 'Mosque & prayer', 'Qur’anic prayers', 'Health & healing',
  'Protection & relief', 'Forgiveness', 'Provision & debt', 'Faith & character',
  'Home & hospitality', 'Travel & pilgrimage', 'Weather & nature', 'Loss & funerals',
  'Knowledge & remembrance', '6 Kalimas', 'Daily duas', 'Adhkar & salawat', 'Nature', 'With audio',
];
const topicsByTheme = {
  'morning-evening': 'Morning & night', 'during-salah': 'Mosque & prayer',
  'for-forgiveness': 'Forgiveness', 'guidance-family': 'Faith & character',
  'protection-relief': 'Protection & relief', 'daily-etiquette': 'Home & hospitality',
  'travel-hajj-nature': 'Travel & pilgrimage', 'dhikr-salawat': 'Knowledge & remembrance',
  kalimas: '6 Kalimas',
};
const categories = { kalimas: '6 Kalimas', daily: 'Daily duas', quranic: 'Qur’anic prayers',
  adhkar: 'Adhkar & salawat', rare: 'Nature' };
const occasions: Record<string, string[]> = {
  Weddings: wedding, 'Family & children': family, Adhan: adhan, 'After salah': after,
  'Ramadan & Eid': ['masnun-37', 'dua-breaking-fast', 'hisn-fasting-and-hospitality', 'dua-taraweeh', 'dua-moon-sighting', 'dua-qunoot-witr'],
  'Health & healing': ['dua-ayyub-healing', 'dua-pain-evil-eye', 'dua-sick-tragedy', 'hisn-visiting-sick-and-terminal'],
  'Loss & funerals': ['dua-janazah-prayer', 'hisn-funeral-and-bereavement', 'hisn-grave-and-burial', 'family-bereavement-husband'],
  'Provision & debt': ['dua-difficulty-debt', 'dua-musa-good', 'family-daily-sustenance', 'post-salah-fajr-rizq-73'],
  'Weather & nature': ['dua-rain', 'dua-wind', 'dua-thunder', 'dua-seeking-rain', 'dua-moon-sighting', 'dua-animal-sounds'],
  'Knowledge & remembrance': ['dua-knowledge', 'dua-musa-shrah-sadri', 'family-child-wisdom', 'family-child-understanding'],
};

export function topicsFor(item: LibraryDua): string[] {
  const result = new Set([categories[item.category]]);
  if (!item.readingOnly) result.add('With audio');
  if (item.topic) result.add(item.topic);
  else if (item.id.startsWith('family-')) result.add('Family & children');
  else if (item.id.startsWith('prayer-')) {
    result.add(item.id.startsWith('prayer-after-salah-') ? 'After salah' :
      item.category === 'daily' ? 'Faith & character' : 'Mosque & prayer');
  } else result.add(topicsByTheme[getDuaThemeId(item)]);
  for (const [topic, ids] of Object.entries(occasions)) {
    if (ids.includes(item.id)) result.add(topic);
  }
  return [...result];
}

export function occasionOrder(id: string, topic: string) {
  const position = occasions[topic]?.indexOf(id) ?? -1;
  return position === -1 ? Infinity : position;
}
