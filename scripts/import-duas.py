"""Rebuild the selected Masnun texts from the pinned upstream archive, without network access.

Usage: python3 scripts/import-duas.py /path/to/masnun-dua-<commit>.zip
The selection is explicit. New upstream records never go live automatically.
"""
import json
import re
import sys
import unicodedata
import zipfile
from pathlib import Path

REVISION = 'a82dea1dcc97b1822168853df7cbda6937dbc978'
# IDs belong to IslamicAPI, not to a hadith collection. Titles are editorial.
SELECTION = """
[Faith & character]
703 Guidance, piety, chastity and contentment
17 A good outcome in every affair
18 Faith, this life and the next
19 Keeping the blessings we have
236 Asking for every good, known and unknown
279 Help in remembering Allah and giving thanks
699 Purity of the soul and a humble heart
720 Guarding the senses, speech and heart
722 Refuge from harmful actions and desires
724 Love of Allah and love of good deeds
725 Protection while standing, sitting and lying down
730 Trusting the Ever-Living
743 Seeking refuge from associating partners with Allah
751 Love for Allah and those who bring us closer to Him
755 Asking for wisdom in decisions
764 Unwavering faith and lasting joy
765 Sound judgment and protection from the self
769 A wholesome life and a peaceful return
773 A beautiful character
774 Steadiness and guidance for another person
777 Steadfastness and determination
863 Protection from turning back
864 Well-being in this world and the next
865 Guidance in every affair
867 A firm will and protection from the self
922 Remaining steadfast in faith
925 A clean heart and chastity
[Ramadan & Eid]
37 Pardon on Laylat al-Qadr
926 Takbir for Eid
927 Takbir for Eid with praise
928 Praising Allah on Eid
929 Greeting someone on Eid
[Morning & night]
79 Evening remembrance and refuge
124 Gratitude for shelter at bedtime
131 Forgiveness before sleep
135 Entrusting the night to Allah
189 Praise at the start of night prayer
767 Forgiveness and provision in the night prayer
1001 Giving thanks in the evening
[Home & hospitality]
150 A blessing for someone wearing new clothes
155 Seeking protection when leaving home
158 Greeting a household
460 Returning a blessing
472 Mercy and forgiveness when someone sneezes
496 A prayer at the end of a gathering
506 Thanks for food and drink
738 Protection from a harmful neighbor
740 A good home and good company
898 A prayer for someone who smiles
905 Gratitude after a meal
906 Thanks for food, drink and shelter
[Mosque & prayer]
54 Praise on rising from bowing
56 Asking Allah by His names
173 Asking for light
177 Mercy on entering the mosque
181 Protection on leaving the mosque
183 Forgiveness on leaving the mosque
196 Praise while bowing
200 Forgiveness during bowing
208 Praise that fills the heavens and the earth
209 Abundant and blessed praise
214 Praise in prostration
223 Asking for well-being between prostrations
355 Seeking refuge before recitation
868 Tashahhud narrated by Ibn Abbas
873 Praise and oneness in bowing
874 Praise on standing upright
[After salah]
264 Turning to Allah in repentance
265 Forgiveness and good conduct
266 Blessing in home and provision
[Loss & funerals]
287 At burial, following the Sunnah
288 At burial, on the faith of the Messenger
290 Greeting the inhabitants of the graves
292 Remembering those who have gone before us
293 Peace on visiting a cemetery
295 Forgiveness and mercy for the deceased
296 A funeral supplication for a man
300 A funeral supplication for a woman
306 At the funeral of a child
308 Words of comfort for the bereaved
913 Entrusting life and death to Allah
[Travel & pilgrimage]
312 At the sight of a new crescent
334 Companionship and protection on a journey
335 Righteousness and ease while traveling
349 Acceptance of a sacrifice
350 Remembering Allah at the sacrifice
879 Ease for someone setting out
880 Asking for an accepted Hajj
881 Sincerity in Hajj
884 Mercy and forgiveness during Sa’i
887 Beginning Hajj
888 Beginning Umrah
889 Peace when seeing the Kaaba
[Weddings]
390 Nikah sermon with the Qur’anic passages
394 Blessings for a new household
[Family & children]
408 Zakariyya asks for an heir
632 Zakariyya calls on Allah in old age
660 Gratitude for a good child
789 For the guidance of Abu Hurayrah’s mother
790 Love between believers and a family
[Provision & debt]
418 Relief from debt and oppression
732 Provision in old age
734 Asking for favor and mercy
736 Refuge from hunger and betrayal
737 Refuge from poverty and humiliation
761 Contentment with one’s provision
771 Mercy, well-being and provision
792 Blessing someone’s trade
892 Forgiveness and lawful provision
899 Thanking someone who repays a debt
[Health & healing]
443 Preserving hearing and sight
534 Asking the Lord of people for healing
535 A supplication reported during illness
540 Asking for a complete recovery
555 Ruqyah for someone who is unwell
768 Thankfulness for sight and hearing
916 Seeking protection from pain
[Weather & nature]
519 Seeking refuge when clouds gather
523 Safety during a thunderstorm
525 Asking for rain where it is needed
907 Asking for rain in drought
908 Protection from a storm
909 Asking for the good in the wind
910 Asking for rain that brings benefit
[Qur’anic prayers]
594 Seeking a way out of oppression
620 A sound heart on the Day of Resurrection
631 Mercy in this world and the next
634 Musa pledges to avoid supporting wrongdoing
646 Turning away the punishment of the Fire
655 Seeking refuge from ignorance
656 Ibrahim asks for safety and provision
658 Musa asks for a separation from wrongdoing
661 Gratitude at sea
663 Yusuf seeks refuge in Allah
669 Keeping away from wrongdoing
670 Nuh asks for a just decision and safety
673 Seeking refuge from arrogance
674 Entrusting one’s affairs to Allah
919 Recognizing Allah’s blessings
[Forgiveness]
11 Accepting repentance
453 Asking forgiveness for another
728 Forgiveness for mistakes and excess
752 Purification from sins
756 Forgiveness in private and in public
921 Pardon for unintentional mistakes
923 Forgiveness for the Muhajirun and Ansar
924 Forgiveness for ignorance and excess
[Protection & relief]
416 Refuge from trials and debt
697 Protection from weakness and miserliness
735 Protection from sudden harm
753 Refuge from cowardice and greed
802 Refuge from severe trials
813 Protection from weakness and hardship
875 Refuge from laziness
893 Turning to Allah in adversity
894 When something is lost
901 Asking for help in danger
[Knowledge & remembrance]
739 Knowledge that benefits
744 Putting learning to use
815 Asking for growth in knowledge
839 Praise as vast as creation
"""

REFERENCES = {
    390: 'Jami‘ at-Tirmidhi 1105 · Qur’an 3:102, 4:1, 33:70–71',
    394: 'Ibn Mas‘ud · Adab al-Zifaf, p. 24',
    453: 'Sahih Muslim 2346',
    460: 'Ibn al-Sunni 278',
    724: 'Jami‘ at-Tirmidhi 3235',
    919: 'Surah Al-Kahf 18:39',
    928: 'Irwa’ al-Ghalil 3/126',
}

def arabic_key(text):
    text = unicodedata.normalize('NFKD', text).replace('ٱ', 'ا')
    return re.sub('[^ء-غف-ي]', '', text)

def generate(archive):
    if archive.comment.decode() != REVISION:
        raise ValueError('Expected the pinned IslamicAPI archive')
    root = archive.namelist()[0].split('/')[0]
    seen = set()
    for line in SELECTION.strip().splitlines():
        if line.startswith('['):
            topic = line[1:-1]
            continue
        number, title = line.split(' ', 1)
        n = int(number)
        editions = [json.loads(archive.read(f'{root}/translation/{lang}/dua_{n}.json'))
                    for lang in ('en', 'hi', 'ur')]
        en = editions[0]
        key = arabic_key(en['arabic'])
        if not key or key in seen or any(
            item['dua_id'] != n or arabic_key(item['arabic']) != key for item in editions
        ):
            raise ValueError(f'Duplicate or mismatched Arabic at {n}')
        seen.add(key)
        # The files sometimes append a separate narration to the meaning.
        meanings = [x['translation'].split('\n\n')[0].strip() for x in editions]
        if n == 390:
            # Remove trailing editorial instructions and footnote markers.
            meanings = [re.sub(r'\[\d+\]', '', re.split(r'\[3\]|\[३\]|\[۳\]', m)[0]).strip()
                        for m in meanings]
            meanings[0] = meanings[0].replace('astray,and', 'astray, and')
        if n == 926:
            meanings[0] = meanings[0].replace('no worthy', 'none worthy')
        ref = REFERENCES.get(n, en['reference'].strip())
        ref = re.sub(r'^(?:Sahih|Hasan|Hassan)(?: \([^)]+\))?\. ', '', ref)
        yield dict(number=n, topic=topic, title=title, arabic=en['arabic'].strip(),
                   transliteration=en['transliteration'].strip().removesuffix(' [1]'), reference=ref,
                   translationEn=meanings[0].replace('helper?"', 'helper.').removesuffix('"'),
                   translationHi=meanings[1], translationUr=meanings[2])

if __name__ == '__main__':
    with zipfile.ZipFile(sys.argv[1]) as source:
        items = list(generate(source))
    output = Path(__file__).resolve().parents[1] / 'src/data/masnun.json'
    output.write_text(json.dumps(items, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
