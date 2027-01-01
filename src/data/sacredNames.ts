export type NamesCollection = 'allah' | 'prophet';

export interface SacredName {
  id: string;
  number: number;
  arabic: string;
  transliteration: string;
  meaning: string;
  reference?: string;
}

// Widely taught order beginning with Ar-Rahman. The historical enumerations differ.
// The brief English glosses are editorial translations, not quotations.
const divineRows = [
  ['الرَّحْمَٰن', 'Ar-Raḥmān', 'The boundlessly merciful'],
  ['الرَّحِيم', 'Ar-Raḥīm', 'The continually merciful'],
  ['الْمَلِك', 'Al-Malik', 'The sovereign king'],
  ['الْقُدُّوس', 'Al-Quddūs', 'The perfectly holy'],
  ['السَّلَام', 'As-Salām', 'The source of peace and safety'],
  ['الْمُؤْمِن', 'Al-Muʾmin', 'The giver of security'],
  ['الْمُهَيْمِن', 'Al-Muhaymin', 'The ever-watchful guardian'],
  ['الْعَزِيز', 'Al-ʿAzīz', 'The invincibly mighty'],
  ['الْجَبَّار', 'Al-Jabbār', 'The irresistible, who restores and sets right'],
  ['الْمُتَكَبِّر', 'Al-Mutakabbir', 'The possessor of supreme greatness'],
  ['الْخَالِق', 'Al-Khāliq', 'The creator of all things'],
  ['الْبَارِئ', 'Al-Bāriʾ', 'The bringer of creation into being'],
  ['الْمُصَوِّر', 'Al-Muṣawwir', 'The giver of form'],
  ['الْغَفَّار', 'Al-Ghaffār', 'The one who forgives again and again'],
  ['الْقَهَّار', 'Al-Qahhār', 'The one who subdues all'],
  ['الْوَهَّاب', 'Al-Wahhāb', 'The giver of abundant gifts'],
  ['الرَّزَّاق', 'Ar-Razzāq', 'The provider of sustenance'],
  ['الْفَتَّاح', 'Al-Fattāḥ', 'The opener of ways and giver of judgment'],
  ['الْعَلِيم', 'Al-ʿAlīm', 'The one who knows everything'],
  ['الْقَابِض', 'Al-Qābiḍ', 'The one who withholds'],
  ['الْبَاسِط', 'Al-Bāsiṭ', 'The one who expands and grants abundance'],
  ['الْخَافِض', 'Al-Khāfiḍ', 'The one who brings down'],
  ['الرَّافِع', 'Ar-Rāfiʿ', 'The one who raises up'],
  ['الْمُعِزّ', 'Al-Muʿizz', 'The giver of honor'],
  ['الْمُذِلّ', 'Al-Mudhill', 'The one who brings humiliation'],
  ['السَّمِيع', 'As-Samīʿ', 'The one who hears everything'],
  ['الْبَصِير', 'Al-Baṣīr', 'The one who sees everything'],
  ['الْحَكَم', 'Al-Ḥakam', 'The decisive judge'],
  ['الْعَدْل', 'Al-ʿAdl', 'The perfectly just'],
  ['اللَّطِيف', 'Al-Laṭīf', 'The subtle and gentle'],
  ['الْخَبِير', 'Al-Khabīr', 'The one fully aware of every detail'],
  ['الْحَلِيم', 'Al-Ḥalīm', 'The forbearing'],
  ['الْعَظِيم', 'Al-ʿAẓīm', 'The immeasurably great'],
  ['الْغَفُور', 'Al-Ghafūr', 'The abundant forgiver'],
  ['الشَّكُور', 'Ash-Shakūr', 'The one who richly rewards goodness'],
  ['الْعَلِيّ', 'Al-ʿAliyy', 'The highest above all'],
  ['الْكَبِير', 'Al-Kabīr', 'The infinitely great'],
  ['الْحَفِيظ', 'Al-Ḥafīẓ', 'The one who preserves and protects'],
  ['الْمُقِيت', 'Al-Muqīt', 'The giver of nourishment and strength'],
  ['الْحَسِيب', 'Al-Ḥasīb', 'The one sufficient for all, who takes account'],
  ['الْجَلِيل', 'Al-Jalīl', 'The possessor of grandeur'],
  ['الْكَرِيم', 'Al-Karīm', 'The infinitely generous'],
  ['الرَّقِيب', 'Ar-Raqīb', 'The constant watcher'],
  ['الْمُجِيب', 'Al-Mujīb', 'The one who answers prayers'],
  ['الْوَاسِع', 'Al-Wāsiʿ', 'The one whose bounty encompasses all'],
  ['الْحَكِيم', 'Al-Ḥakīm', 'The perfectly wise'],
  ['الْوَدُود', 'Al-Wadūd', 'The one of abundant love'],
  ['الْمَجِيد', 'Al-Majīd', 'The infinitely glorious'],
  ['الْبَاعِث', 'Al-Bāʿith', 'The one who raises the dead'],
  ['الشَّهِيد', 'Ash-Shahīd', 'The witness to all things'],
  ['الْحَقّ', 'Al-Ḥaqq', 'The ultimate reality and truth'],
  ['الْوَكِيل', 'Al-Wakīl', 'The one entrusted with every affair'],
  ['الْقَوِيّ', 'Al-Qawiyy', 'The one of perfect strength'],
  ['الْمَتِين', 'Al-Matīn', 'The one of unshakable strength'],
  ['الْوَلِيّ', 'Al-Waliyy', 'The protecting friend and patron'],
  ['الْحَمِيد', 'Al-Ḥamīd', 'The one deserving every praise'],
  ['الْمُحْصِي', 'Al-Muḥṣī', 'The one who accounts for everything'],
  ['الْمُبْدِئ', 'Al-Mubdiʾ', 'The initiator of creation'],
  ['الْمُعِيد', 'Al-Muʿīd', 'The one who brings creation back'],
  ['الْمُحْيِي', 'Al-Muḥyī', 'The one who gives life'],
  ['الْمُمِيت', 'Al-Mumīt', 'The one who brings death'],
  ['الْحَيّ', 'Al-Ḥayy', 'The eternally living'],
  ['الْقَيُّوم', 'Al-Qayyūm', 'The self-subsisting sustainer of all'],
  ['الْوَاجِد', 'Al-Wājid', 'The one who lacks nothing'],
  ['الْمَاجِد', 'Al-Mājid', 'The possessor of immense honor'],
  ['الْوَاحِد', 'Al-Wāḥid', 'The one without partner'],
  ['الْأَحَد', 'Al-Aḥad', 'The absolutely unique'],
  ['الصَّمَد', 'Aṣ-Ṣamad', 'The one upon whom all depend'],
  ['الْقَادِر', 'Al-Qādir', 'The one able to do all things'],
  ['الْمُقْتَدِر', 'Al-Muqtadir', 'The possessor of complete power'],
  ['الْمُقَدِّم', 'Al-Muqaddim', 'The one who brings forward'],
  ['الْمُؤَخِّر', 'Al-Muʾakhkhir', 'The one who sets back or delays'],
  ['الْأَوَّل', 'Al-Awwal', 'The first, preceding all creation'],
  ['الْآخِر', 'Al-Ākhir', 'The last, remaining after all creation'],
  ['الظَّاهِر', 'Aẓ-Ẓāhir', 'The manifest, above all things'],
  ['الْبَاطِن', 'Al-Bāṭin', 'The hidden, beyond perception'],
  ['الْوَالِي', 'Al-Wālī', 'The governor of all affairs'],
  ['الْمُتَعَالِي', 'Al-Mutaʿālī', 'The supremely exalted'],
  ['الْبَرّ', 'Al-Barr', 'The one of abundant goodness'],
  ['التَّوَّاب', 'At-Tawwāb', 'The one who repeatedly accepts repentance'],
  ['الْمُنْتَقِم', 'Al-Muntaqim', 'The one who exacts just retribution'],
  ['الْعَفُوّ', 'Al-ʿAfuww', 'The one who erases sins'],
  ['الرَّؤُوف', 'Ar-Raʾūf', 'The one of profound tenderness'],
  ['مَالِكُ الْمُلْك', 'Mālik al-Mulk', 'The owner of all sovereignty'],
  ['ذُو الْجَلَالِ وَالْإِكْرَام', 'Dhū al-Jalāl wa-l-Ikrām', 'The possessor of majesty and generosity'],
  ['الْمُقْسِط', 'Al-Muqsiṭ', 'The one who establishes equity'],
  ['الْجَامِع', 'Al-Jāmiʿ', 'The one who gathers all'],
  ['الْغَنِيّ', 'Al-Ghaniyy', 'The independent, free of every need'],
  ['الْمُغْنِي', 'Al-Mughnī', 'The one who grants sufficiency'],
  ['الْمَانِع', 'Al-Māniʿ', 'The one who prevents and restrains'],
  ['الضَّارّ', 'Aḍ-Ḍārr', 'The one who decrees adversity'],
  ['النَّافِع', 'An-Nāfiʿ', 'The one who grants benefit'],
  ['النُّور', 'An-Nūr', 'The light of the heavens and earth'],
  ['الْهَادِي', 'Al-Hādī', 'The one who guides'],
  ['الْبَدِيع', 'Al-Badīʿ', 'The originator without precedent'],
  ['الْبَاقِي', 'Al-Bāqī', 'The one who remains forever'],
  ['الْوَارِث', 'Al-Wārith', 'The one to whom all returns'],
  ['الرَّشِيد', 'Ar-Rashīd', 'The one who directs toward what is right'],
  ['الصَّبُور', 'Aṣ-Ṣabūr', 'The one of perfect patience'],
] satisfies string[][];

// Explicit names and descriptions in revealed texts are distinguished from later
// devotional epithets. This is a selected collection, not a purported hadith of 99.
const propheticRows: [string, string, string, string?][] = [
  ['مُحَمَّد', 'Muḥammad', 'The much-praised', 'Qur’an 47:2; Bukhari 3532'],
  ['أَحْمَد', 'Aḥmad', 'The more praiseworthy', 'Qur’an 61:6; Bukhari 3532'],
  ['الْمَاحِي', 'Al-Māḥī', 'Through whom Allah effaces disbelief', 'Bukhari 3532'],
  ['الْحَاشِر', 'Al-Ḥāshir', 'The one after whom people are gathered', 'Bukhari 3532'],
  ['الْعَاقِب', 'Al-ʿĀqib', 'The last in prophetic succession', 'Bukhari 3532'],
  ['الْمُقَفِّي', 'Al-Muqaffī', 'The one who follows the earlier prophets', 'Muslim 2355'],
  ['نَبِيُّ التَّوْبَة', 'Nabiyy at-Tawbah', 'The prophet of repentance', 'Muslim 2355'],
  ['نَبِيُّ الرَّحْمَة', 'Nabiyy ar-Raḥmah', 'The prophet of mercy', 'Muslim 2355'],
  ['رَسُولُ اللَّه', 'Rasūl Allāh', 'The messenger of Allah', 'Qur’an 33:40'],
  ['خَاتَمُ النَّبِيِّين', 'Khātam an-Nabiyyīn', 'The seal of the prophets', 'Qur’an 33:40'],
  ['النَّبِيُّ الْأُمِّيّ', 'An-Nabiyy al-Ummiyy', 'The unlettered prophet', 'Qur’an 7:157'],
  ['عَبْدُ اللَّه', 'ʿAbd Allāh', 'The servant of Allah', 'Qur’an 72:19'],
  ['الْمُزَّمِّل', 'Al-Muzzammil', 'The one wrapped in a garment', 'Qur’an 73:1'],
  ['الْمُدَّثِّر', 'Al-Muddaththir', 'The one covered in a cloak', 'Qur’an 74:1'],
  ['شَاهِد', 'Shāhid', 'A witness', 'Qur’an 33:45'],
  ['مُبَشِّر', 'Mubashshir', 'A bearer of good news', 'Qur’an 33:45'],
  ['نَذِير', 'Nadhīr', 'A warner', 'Qur’an 33:45'],
  ['دَاعٍ إِلَى اللَّه', 'Dāʿin ilā Allāh', 'A caller to Allah', 'Qur’an 33:46'],
  ['سِرَاجٌ مُنِير', 'Sirāj Munīr', 'A lamp that gives light', 'Qur’an 33:46'],
  ['رَحْمَةٌ لِلْعَالَمِين', 'Raḥmah lil-ʿĀlamīn', 'A mercy to the worlds', 'Qur’an 21:107'],
  ['رَؤُوف', 'Raʾūf', 'Tenderly compassionate toward believers', 'Qur’an 9:128'],
  ['رَحِيم', 'Raḥīm', 'Merciful toward believers', 'Qur’an 9:128'],
  ['حَرِيصٌ عَلَيْكُمْ', 'Ḥarīṣ ʿAlaykum', 'Deeply concerned for your welfare', 'Qur’an 9:128'],
  ['مُذَكِّر', 'Mudhakkir', 'A giver of reminders', 'Qur’an 88:21'],
  ['الْمُتَوَكِّل', 'Al-Mutawakkil', 'The one who relies on Allah', 'Bukhari 4838'],
  ['أَبُو الْقَاسِم', 'Abū al-Qāsim', 'Father of al-Qasim', 'Bukhari 6188'],
  // Traditional epithets found in al-Jazuli’s Dala’il al-Khayrat.
  ['حَامِد', 'Ḥāmid', 'One who gives praise'],
  ['مَحْمُود', 'Maḥmūd', 'One who is praised'],
  ['طَاهِر', 'Ṭāhir', 'Pure'],
  ['مُطَهَّر', 'Muṭahhar', 'One purified'],
  ['طَيِّب', 'Ṭayyib', 'Wholesome and good'],
  ['سَيِّد', 'Sayyid', 'An honored leader'],
  ['رَسُولُ الرَّحْمَة', 'Rasūl ar-Raḥmah', 'Messenger of mercy'],
  ['طه', 'Ṭā Hā', 'Opening letters of surah 20; traditionally used as a name, though not established as one'],
  ['جَامِع', 'Jāmiʿ', 'One who brings people together'],
  ['كَامِل', 'Kāmil', 'Of complete character'],
  ['حَبِيبُ اللَّه', 'Ḥabīb Allāh', 'Beloved of Allah'],
  ['صَفِيُّ اللَّه', 'Ṣafiyy Allāh', 'Chosen by Allah'],
  ['خَاتِمُ الرُّسُل', 'Khātim ar-Rusul', 'The last of the messengers'],
  ['نَاصِر', 'Nāṣir', 'A supporter'],
  ['مَنْصُور', 'Manṣūr', 'One granted support'],
  ['شَهِير', 'Shahīr', 'Widely renowned'],
  ['بَشِير', 'Bashīr', 'Bringer of glad tidings'],
  ['نُور', 'Nūr', 'Light'],
  ['مِصْبَاح', 'Miṣbāḥ', 'A source of illumination'],
  ['هُدًى', 'Hudā', 'Guidance'],
  ['مَهْدِيّ', 'Mahdiyy', 'Rightly guided'],
  ['مُنِير', 'Munīr', 'Radiant'],
  ['مُجَاب', 'Mujāb', 'One whose prayer is answered'],
  ['يس', 'Yā Sīn', 'Opening letters of surah 36; traditionally used as a name, though not established as one'],
  ['عَفُوّ', 'ʿAfuww', 'One who readily pardons others'],
  ['أَمِين', 'Amīn', 'Trustworthy'],
  ['مَأْمُون', 'Maʾmūn', 'One in whom trust is placed'],
  ['كَرِيم', 'Karīm', 'Noble and generous'],
  ['مُكَرَّم', 'Mukarram', 'Honored'],
  ['مَكِين', 'Makīn', 'Of established standing'],
  ['مُبِين', 'Mubīn', 'One who makes matters clear'],
  ['ذُو حُرْمَة', 'Dhū Ḥurmah', 'Possessor of respected dignity'],
  ['ذُو مَكَانَة', 'Dhū Makānah', 'One of eminent standing'],
  ['ذُو عِزّ', 'Dhū ʿIzz', 'One of honor'],
  ['ذُو فَضْل', 'Dhū Faḍl', 'One of excellence'],
  ['مُطَاع', 'Muṭāʿ', 'One who is obeyed'],
  ['مُطِيع', 'Muṭīʿ', 'Obedient to Allah'],
  ['رَحْمَة', 'Raḥmah', 'Mercy'],
  ['بُشْرَى', 'Bushrā', 'Glad news'],
  ['مُصْطَفَى', 'Muṣṭafā', 'The chosen one'],
  ['مُجْتَبَى', 'Mujtabā', 'One selected'],
  ['مُنْتَقَى', 'Muntaqā', 'One singled out'],
  ['مُخْتَار', 'Mukhtār', 'One chosen'],
  ['أَبُو إِبْرَاهِيم', 'Abū Ibrāhīm', 'Father of Ibrahim'],
  ['مُشَفَّع', 'Mushaffaʿ', 'One whose intercession is accepted'],
  ['شَفِيع', 'Shafīʿ', 'An intercessor by Allah’s permission'],
  ['صَالِح', 'Ṣāliḥ', 'Righteous'],
  ['مُصْلِح', 'Muṣliḥ', 'One who sets things right'],
  ['صَادِق', 'Ṣādiq', 'Truthful'],
  ['مُصَدَّق', 'Muṣaddaq', 'One believed to be truthful'],
  ['سَيِّدُ الْمُرْسَلِين', 'Sayyid al-Mursalīn', 'Leader of the messengers'],
  ['إِمَامُ الْمُتَّقِين', 'Imām al-Muttaqīn', 'Leader of the God-conscious'],
  ['وَجِيه', 'Wajīh', 'Distinguished and esteemed'],
  ['نَصِيح', 'Naṣīḥ', 'Sincere in counsel'],
  ['نَاصِح', 'Nāṣiḥ', 'A faithful adviser'],
  ['شَفِيق', 'Shafīq', 'Tenderhearted'],
  ['مُقِيمُ السُّنَّة', 'Muqīm as-Sunnah', 'One who upholds the Sunnah'],
  ['مُبَلِّغ', 'Muballigh', 'One who conveys the message'],
  ['هَادٍ', 'Hādī', 'One who shows the way'],
  ['فَاضِل', 'Fāḍil', 'Of noble virtue'],
  ['مُفَضَّل', 'Mufaḍḍal', 'One granted distinction'],
  ['دَلِيلُ الْخَيْرَات', 'Dalīl al-Khayrāt', 'Guide to good deeds'],
  ['صَاحِبُ الشَّفَاعَة', 'Ṣāḥib ash-Shafāʿah', 'One granted intercession'],
  ['صَاحِبُ الْوَسِيلَة', 'Ṣāḥib al-Wasīlah', 'One associated with al-Wasilah'],
  ['صَاحِبُ الْفَضِيلَة', 'Ṣāḥib al-Faḍīlah', 'Possessor of excellence'],
  ['صَاحِبُ الْحُجَّة', 'Ṣāḥib al-Ḥujjah', 'Bearer of the proof'],
  ['صَاحِبُ الْمِعْرَاج', 'Ṣāḥib al-Miʿrāj', 'The one of the Ascension'],
  ['صَاحِبُ الْبُرَاق', 'Ṣāḥib al-Burāq', 'The one who rode al-Buraq'],
  ['صَاحِبُ الْبُرْهَان', 'Ṣāḥib al-Burhān', 'Bearer of clear proof'],
  ['صَاحِبُ الْبَيَان', 'Ṣāḥib al-Bayān', 'One of clear expression'],
  ['فَصِيحُ اللِّسَان', 'Faṣīḥ al-Lisān', 'Eloquent in speech'],
  ['مُطَهَّرُ الْجَنَان', 'Muṭahhar al-Janān', 'One of purified heart'],
  ['عَلَمُ الْهُدَى', 'ʿAlam al-Hudā', 'A signpost of guidance'],
];

export const ALLAH_NAMES: SacredName[] = divineRows.map(([arabic, transliteration, meaning], index) => ({
  id: 'allah-' + (index + 1), number: index + 1, arabic, transliteration, meaning,
}));
export const PROPHET_NAMES: SacredName[] = propheticRows.map(([arabic, transliteration, meaning, reference], index) => ({
  id: 'prophet-' + (index + 1), number: index + 1, arabic, transliteration, meaning, reference,
}));

export const NAMES_COLLECTIONS = {
  allah: {
    names: ALLAH_NAMES,
    title: '99 Names of Allah',
    arabic: 'أَسْمَاءُ اللَّهِ الْحُسْنَى',
    description: 'A widely taught enumeration of Allah’s beautiful names. The hadith about 99 names is authentic; scholars differ on the exact enumeration.',
    sources: [
      { label: 'Qur’an 7:180', url: 'https://quran.com/7/180' },
      { label: 'Bukhari 2736', url: 'https://sunnah.com/bukhari:2736' },
      { label: 'Tirmidhi 3507', url: 'https://sunnah.com/tirmidhi:3507' },
      { label: 'Common enumeration', url: 'https://islamic-relief.ie/islamic-resources/99-names-of-allah-al-asma-ul-husna/' },
    ],
  },
  prophet: {
    names: PROPHET_NAMES,
    title: '99 Names and Titles of Muhammad ﷺ',
    arabic: 'أَسْمَاءُ النَّبِيِّ ﷺ',
    description: 'A selection of names and descriptions from the Qur’an and hadith, followed by traditional devotional titles from Dala’il al-Khayrat. No authentic hadith establishes a fixed list of exactly 99 names for the Prophet ﷺ.',
    sources: [
      { label: 'Bukhari 3532', url: 'https://sunnah.com/bukhari:3532' },
      { label: 'Muslim 2355', url: 'https://sunnah.com/muslim:2355' },
      { label: 'Scholars on the names', url: 'https://islamqa.info/en/answers/139531' },
      { label: 'Dala’il al-Khayrat', url: 'https://www.ihyaussunnah.co.uk/dalail-al-khayrat/names-of-the-prophet' },
    ],
  },
} as const;

function searchKey(value: string): string {
  return value.normalize('NFKD').toLowerCase()
    .replace(/[\p{M}ʿʾ‘’']/gu, '').replace(/[ٱأإآ]/g, 'ا')
    .replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك')
    .replace(/[٠-٩۰-۹]/g, (n) => String(n.charCodeAt(0) & 15))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function compactKey(value: string): string {
  // Common informal spellings: Rahmaan/Rahman, Raheem/Rahim, Qayyoom/Qayyum.
  return searchKey(value).replace(/\s+/g, '').replace(/aa/g, 'a')
    .replace(/ee/g, 'i').replace(/oo/g, 'u');
}

export function searchNames(names: readonly SacredName[], query: string): SacredName[] {
  const key = searchKey(query);
  if (!key) return [...names];
  const compact = compactKey(query);
  return names.filter(name => String(name.number) === key
    || compactKey(name.arabic).includes(compact)
    || compactKey(name.transliteration).includes(compact)
    || (key.startsWith('al ') && compactKey(name.transliteration).includes(compactKey(key.slice(3))))
    || key.split(' ').every(word => searchKey(name.meaning + ' ' + (name.reference ?? '')).includes(word)));
}
