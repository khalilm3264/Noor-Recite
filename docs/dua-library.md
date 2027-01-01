# Finding and checking a dua

On a phone, open **Salah · Duas** and choose **Duas & Kalimas**. On desktop, open **Duas**. The library has 298 cards containing 536 entries when alternate wordings and the six kalimas are included. The same prayer can be useful on several occasions.

| Try | What you’ll find |
| --- | --- |
| Weddings | The newlywed blessing, short prayers for the couple, the opening and longer form of the nikah sermon, a prayer for the host at a walima, and prayers for married life. |
| Adhan and After salah | Responses to the call to prayer and remembrance after prayer. |
| Family & children | Prayers for parents, offspring, newborns and children. |
| Ramadan & Eid | Breaking the fast, Laylat al-Qadr, the new moon and Eid. |
| More topics | Other occasions and collections, including illness, travel, debt, loss and funerals, and a filter for recordings. |

Search includes Arabic, transliteration, meanings, titles and references. Try **nikah**, **شادی**, **शादी**, **بارك الله لك**, **walima** or **Tirmidhi 3513**. A search can open the matching wording on a card with several narrations. Use **Clear** to reset both the search and the topic.

Use the heart to save a card in this browser. Copy includes the selected wording, reference, Arabic, transliteration and meaning. For the groom’s prayer the reading and copied text show the supplication alone. Playback shows the longer narration to match the existing recording.

**Play audio** skips cards marked **Text only**. Playback settings let you include all narrations. The original library stays available if the additional text download fails after opening the Duas screen. Try again when connected.

## Names of Allah and the Prophet ﷺ

Open **99 Names** next to Salah and Duas. The two searchable collections show each name in Arabic, with transliteration, a brief English gloss, and the option to copy a name or the list. The Names screen loads separately from the Qur’an and dua views.

The 99 names of Allah use the common Ar-Raḥmān to Aṣ-Ṣabūr order. The hadith in [Bukhari 2736](https://sunnah.com/bukhari:2736) establishes the significance of 99 names; lists of the names differ. See the [Tirmidhi enumeration](https://sunnah.com/tirmidhi:3507) and the [widely used list](https://islamic-relief.ie/islamic-resources/99-names-of-allah-al-asma-ul-husna/).

The Prophet’s names and titles include 26 with individual Qur’an or hadith references, followed by 73 selected traditional epithets from al-Jazuli’s [Dala’il al-Khayrat](https://www.ihyaussunnah.co.uk/dalail-al-khayrat/names-of-the-prophet). This selection of 99 is an editorial arrangement rather than an authenticated enumeration. Traditional titles have their own label; Ṭā Hā and Yā Sīn are identified as Qur’anic opening letters traditionally used as names. The English glosses are educational approximations and are open to qualified review.

## Sources and scope

- The existing [Hisn al-Muslim](https://www.hisnmuslim.com/) collection retains all 267 recording links. Several entries formerly grouped with unrelated prayers now have their own cards. Examples include the [newlywed blessing](https://sunnah.com/abudawud:2130) and [the groom’s prayer](https://sunnah.com/abudawud:2160).
- The [family](../src/data/duasFamily.ts) and [prayer](../src/data/duasPrayer.ts) files add 25 texts with references and English, Hindi and Urdu meanings. Examples include the [short congratulation](https://sunnah.com/bukhari:5155), [sermon opening](https://sunnah.com/abudawud:2118) and [blessings after the adhan](https://sunnah.com/muslim:384). The post-prayer count with a closing declaration follows [Sahih Muslim 597a](https://sunnah.com/muslim:597a).
- The additional 161 texts come from the [IslamicAPI Masnun Dua collection](https://github.com/islamicapi/masnun-dua/tree/a82dea1dcc97b1822168853df7cbda6937dbc978). Its README permits reuse. Each imported card links to the matching source record. Numbers in source filenames identify dataset rows. Use the reference on the card for the underlying work. Two added recordings, 390 and 394, come from the same revision. Other additions are text only.
- [MAWAQIT’s public description of mosque displays](https://help.mawaqit.net/en/articles/11961936-how-to-add-duas-and-hadiths-with-mawaqit) informed the Adhan and After salah shortcuts. This library is independent of MAWAQIT. It does not mirror individual mosques’ selections.

Topic groupings are browsing aids. General prayers such as thanking a host apply on other occasions too. A reference identifies the source of a text. It does not establish a uniform authenticity grade. Please have a qualified reviewer check religious wording, translations and attribution before release.

## Rebuilding the selection

The app requests a small, versioned JSON asset when the Duas screen opens. Normal builds use the checked-in file. No separate download is needed to develop or run the app.

To reproduce the imported rows, download the [pinned upstream ZIP](https://github.com/islamicapi/masnun-dua/archive/a82dea1dcc97b1822168853df7cbda6937dbc978.zip) outside this repository and leave it zipped. From the project root, run the following with Python 3.10 or newer.

```sh
python3 scripts/import-duas.py /path/to/masnun-dua-a82dea1dcc97b1822168853df7cbda6937dbc978.zip
git diff -- src/data/masnun.json
npm test
npm run lint
npm run build
```

The [importer](../scripts/import-duas.py) checks the archive revision, uses an explicit selection of IDs, verifies matching Arabic across editions, separates commentary and applies listed corrections. Rebuilding the same selection should produce no diff. Review new rows individually and keep IDs stable for saved favorites. Verify any proposed recording against the entire Arabic text before enabling playback. Automated tests check structure, reference presence, duplicate Arabic, search and preservation of the original recording data. They cannot establish religious accuracy.

### Arabic pronunciation audio

Each entry has its own short MP3 in [public/audio/names](../public/audio/names), keyed by collection and number. Keep the name and clip together when changing the list. Listen plays one clip. Play all follows the current search results at the reader's playback speed. Changing the search, switching collections or leaving the view stops playback. The browser requests each clip when played and needs no speech service or installed Arabic voice.

These are synthetic study aids. They use [oddadmix, tiny-voca-arabic (2026)](https://huggingface.co/oddadmix/tiny-voca-arabic), a Modern Standard Arabic speech model based on Muhammed Nazeem’s tiny-voca architecture. The clips were rendered offline from phonetic inputs and encoded as mono MP3. No model or synthesis software is shipped with the app. The text uses simplified transliteration, so linked pronunciation across words can differ from the Latin spelling. Have a qualified Arabic speaker review the pronunciation before relying on these examples for instruction.
