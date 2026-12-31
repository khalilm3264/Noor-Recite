import type { LibraryDua } from './duaLibrary';
type Rows = typeof import('./masnun.json');

const revision = 'a82dea1dcc97b1822168853df7cbda6937dbc978';
const repository = 'islamicapi/masnun-dua';
const notes: Record<number, string> = {
  390: 'A longer sermon including Qur’an 3:102, 4:1 and 33:70–71. The opening alone is also available.',
  394: 'A blessing attributed to Ibn Mas‘ud for the beginning of married life.',
  929: 'This greeting addresses one person.',
};

export const buildSupplement = (rows: Rows): LibraryDua[] => rows.map(({ number, topic, ...text }) => {
  const audio = number === 390 || number === 394;
  const quran = /^Sura/i.test(text.reference);
  return {
    ...text, topic, id: `masnun-${number}`, badge: topic,
    category: quran ? 'quranic' : ['Mosque & prayer', 'After salah', 'Knowledge & remembrance'].includes(topic) ? 'adhkar' : 'daily',
    subtitle: '', note: notes[number] ?? '',
    sourceUrl: `https://github.com/${repository}/blob/${revision}/translation/en/dua_${number}.json`,
    readingOnly: !audio,
    ...(audio ? { audioUrl: `https://raw.githubusercontent.com/${repository}/${revision}/audio/${number}.mp3` } : {}),
  };
});
