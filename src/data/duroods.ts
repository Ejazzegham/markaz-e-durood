import asmaHusna from './asmaHusna.json'
import asmaNabi from './asmaNabi.json'
import tunjina from './duroodTunjinaLines.json'
import akbar from './duroodAkbarRows.json'
import taj from './duroodTajLines.json'
// Full text for each Durood shown on the Durood Shareef page.
// Arabic is reproduced exactly as supplied (each already opens with
// Bismillah). Urdu and English translations are flowing renderings of
// the same meaning, not a word-for-word gloss.
export interface DuroodItem {
  id: string;
  name: string;
  subtitle: string;
  arabic: string;
  translationUr: string;
  translationEn: string;
  names?: string[][]; // [name, honorific, Urdu meaning]
}

export const DUROODS: DuroodItem[] = [
  {
    id: 'ibrahim',
    name: 'Durood Ibrahim',
    subtitle: `The most comprehensive Durood, recited in every Salah`,
    arabic: `بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ❁ اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَّجِيدٌ ❁ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَّجِيدٌ`,
    translationUr: `اللہ کے نام سے شروع کرتا ہوں جو بہت مہربان، ہمیشہ رحم فرمانے والا ہے۔ اے اللہ! درود نازل فرما ہمارے آقا حضرت محمد ﷺ پر اور ہمارے آقا حضرت محمد ﷺ کی آل پر، جس طرح تو نے درود بھیجا حضرت ابراہیم علیہ السلام پر اور حضرت ابراہیم علیہ السلام کی آل پر، بیشک تو خوبیوں سراہا اور بزرگ و برتر ہے۔ اے اللہ! برکت نازل فرما ہمارے آقا حضرت محمد ﷺ پر اور آپ ﷺ کی آل پر، جس طرح تو نے برکت نازل فرمائی حضرت ابراہیم علیہ السلام پر اور ان کی آل پر بھی، بیشک تو خوبیوں سراہا اور بزرگ و برتر ہے۔`,
    translationEn: `In the name of Allah, the Most Gracious, the Most Merciful. O Allah, send blessings upon Muhammad and upon the family of Muhammad, as You sent blessings upon Ibrahim and upon the family of Ibrahim — indeed, You are Praiseworthy, Glorious. O Allah, send Your blessing upon Muhammad and upon the family of Muhammad, as You blessed Ibrahim and upon the family of Ibrahim — indeed, You are Praiseworthy, Glorious.`,
  },
  {
    id: 'hazara',
    name: 'Durood-e-Hazara',
    subtitle: `Blessings multiplied a hundred thousand thousand times`,
    arabic: `بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ❁ اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ بِعَدَدِ كُلِّ ذَرَّةٍ مِائَةَ الْفِ أَلْفِ مَرَّةٍ وَبَارِكْ وَسَلِّم`,
    translationUr: `اللہ کے نام سے شروع کرتا ہوں جو بہت مہربان، ہمیشہ رحم فرمانے والا ہے۔ اے اللہ! درود بھیج حضرت محمد صلی اللہ علیہ وسلم پر اور آلِ محمد صلی اللہ علیہ وسلم پر، ہر ایک ذرے کے بدلے دس کروڑ بار، اور برکت نازل فرما اور سلام بھیج۔`,
    translationEn: `In the name of Allah, the Most Gracious, the Most Merciful. O Allah, send blessings upon Muhammad and upon the family of Muhammad, as many times as the number of every atom, a hundred thousand thousand times — and grant blessing and peace.`,
  },
  {
    id: 'tunjina',
    name: 'Durood Tunjina',
    subtitle: `Durood for seeking deliverance and relief`,
    arabic: tunjina.map(([a]) => a).join(' ❁ '),
    translationUr: tunjina.map(([, u]) => u).join(' '),
    translationEn: `In the name of Allah, the Most Gracious, the Most Merciful. O Allah, send blessings upon our master Muhammad and upon the family of our master Muhammad — a blessing through which You save us from every terror and calamity, fulfil for us every need, purify us of every sin, raise us in Your presence to the highest ranks, and carry us to the furthest limit of every good, in this life and after death. Indeed, You are the Answerer of prayers and the Raiser of ranks. O Fulfiller of needs, O Sufficer of important matters, O Repeller of afflictions, O Solver of difficulties — help me, help me, help me, O my God, indeed You have power over all things. O Allah, send blessings upon our master Muhammad, the unlettered Prophet, and upon his family, and grant blessing and peace. I seek forgiveness from Allah, besides whom there is no god, the Ever-Living, the Self-Subsisting, and I turn to Him in repentance.`,
  },
  {
    id: 'taj',
    name: 'Durood-e-Taj',
    subtitle: `In praise of the Prophet’s ﷺ crown, honour and majesty`,
    arabic: taj.map(([a]) => a).join(' ❁ '),
    translationUr: taj.map(([, u]) => u).join(' '),
    translationEn: `In the name of Allah, the Most Gracious, the Most Merciful. O Allah, send blessings upon our master and patron Muhammad, the bearer of the crown, the Ascension, the Buraq and the banner; the repeller of trials, epidemics, famine, sickness and pain; whose name is inscribed, raised, granted intercession and engraved upon the Tablet and the Pen; whose being is praised, lauded, loved, beloved, veiled in modesty, honoured, favoured, accepted and remembered; known, recognised, named, created and sent with grace and greatness; the master of Arabs and non-Arabs alike; whose sacred body is pure, fragrant, cleansed and radiant in the Sacred House and the Sanctuary. He is the sun of forenoon, the full moon of darkest night, foremost among the exalted, the light of guidance, the refuge of creation, the lamp amid darkness, of beautiful character, the intercessor of nations, the possessor of generosity and grace. Allah is his Protector, Jibril is his servant, the Buraq is his mount, the Ascension is his journey, the Lote Tree of the Utmost Boundary is his station, and the distance of two bow-lengths is what he sought — and what he sought is what he was granted, and what he was granted is realised. He is the master of the pure, the Seal of the Prophets, the most excellent in insight, perfect in guidance, for whom my soul is a ransom. He is the master of the Messengers, the Seal of the Prophets, the intercessor of sinners, the companion of the estranged, a mercy to all the worlds, the comfort of lovers, the goal of the yearning, the sun of the gnostics, the lamp of the wayfarers, the light of those brought near, and the lover of the poor, the destitute and the needy. He is the master of mankind and jinn, the adornment of the two Sanctuaries, the Imam of the two Qiblahs, our means in both worlds, the possessor of two bow-lengths, the second of the two, beloved of the Lord of the two easts and two wests, the pride of both worlds, grandfather of Hasan and Husayn, our master and the master of mankind and jinn, Abu'l-Qasim Muhammad son of Abdullah, a light from the Light of Allah. O you who yearn for the light of his beauty — send blessings and peace upon him, his family and his Companions.`,
  },
  {
    id: 'akbar',
    name: 'Durood Akbar',
    subtitle: `The greatest salutation, praising the Prophet ﷺ by his noblest names`,
    arabic: akbar.map(([a, stop]) => `${a} ${stop}`).join(' ❁ '),
    translationUr: akbar.map(([, , u]) => u).join('۔ '),
    translationEn: `In the name of Allah, the Most Compassionate, the Most Merciful.
Peace and blessings be upon you, O Messenger of Allah! O Prophet of Allah! O Beloved of Allah! O Friend of Allah! O Chosen One of Allah! O best of Allah's creation! O Makkan, Qurayshi and Madinan Prophet! O one whom Allah chose and exalted! O Vicegerent of Allah, O Presence of Allah, O Elite of Allah, O Proof of Allah, O Mercy of Allah, O Light of Allah! Peace and blessings be upon you, O Muhammad, Messenger of Allah! O bearer of the crown and the Ascension, O possessor of the Basin and Kawthar, O possessor of intercession and blessing, O seal of Prophethood and Messengerhood, O Prophet of Madinah, the Sacred Precinct, Arabia, the Hijaz, Tihamah, Banu Hashim, Quraysh — pure and unlettered!

O Allah, send blessings upon Muhammad, master of all the Messengers, the Prophets, the believers, the God-conscious, the righteous and the reformers; master of the truthful and those who affirm truth, the patient, the witnesses and those witnessed to. Send blessings upon him, master of the vigilant guardians of faith, those who bring deliverance, the successful, those whose prayers are answered, the ascetics, the repentant, the fearful and the compassionate; master of those who weep, those who stand, bow and prostrate in worship, those who pray, recite and sit in remembrance. He is master of the foremost in asceticism, those of certainty, the supplicants, the contented, the preservers, the hungry, the grateful, the guides and the perceptive; master of those who bless, the monotheists, the eloquent, the victorious, the helpers and the triumphant. He is master of the inheritors, the conquerors, the richly provided, the yearning, the tender-hearted, the spiritual travellers, the oft-repentant, the beloved, those who turn back to Allah, the worshippers, the needy, those in harmony and companionship, the successful and the righteous doers; master of those who seek refuge, the saved, the pure and the manifest. He is master of the followers, the virtuous, the thankful, the self-purifying, the obedient, those shown mercy, the forgiven, the seekers and the sought, the purified, those devoted in fasting and prayer, the oft-turning and those who arrive, the lovers and the beloved. He is master of the accepted, the longing, the ardent lovers, the adored, the gnostics, the preachers, the remembered, the blessed, the revered, the conveyers of the message, the callers, the teachers of good conduct, the interpreters and the teachers; master of the wise, the generous givers, the most bountiful, the devoted worshippers, the attentive listeners and those brought near to Allah. He is master of the exhorters, the joy-bringers, those who draw near, those who stand face to face, those glorifying Allah, those proclaiming His holiness, the measured reciters, those in whom hope is placed, those who have realised the truth, the discerning, the callers upon Allah, those who fast, the doers of excellence, the pure, the perfect in virtue, the foremost and those who follow; master of the impeccable, the protected, the intercessors and those whose intercession is accepted. He is master of those of great honour, those who reconcile hearts, the most manifest, the charitable, those granted success, the forgiving, those wholly devoted to Allah, the sorrowful and the joyful, those who bring blessings down, the devout abstainers, the secure, the humble, the contemplative, the honoured and glorified, and the enduring. He is master of the insightful, the distributors, the residents, the travellers, the emigrants, those who make truth manifest, the forgivers, the demonstrators of proof, those who glorify Allah in all things, and the master of all the worlds; master of the devoutly obedient, the generous spenders, the content, the kind-hearted, the night-worshippers, the seekers of forgiveness, the chaste, those who bear burdens, and the intercessor of the sinners. He is master of the devout, those who please Allah, the praisers, the most exalted, the bearers of glad tidings, the warners, the contemplative, the originators, the sincere, the rememberers of Allah, the humbly submissive and reverent, the hopeful and those hoped for, the most scrupulous, the purely sincere, the most pure, the most noble and honoured, the most distinguished, the bravest, the most excellent, the most radiant, the recognised, the wayfarers on Allah's path, the covenant-keepers, the guides and the rightly guided, the illuminated, the empowering, and the exceptional and victorious.

O Allah, send blessings upon Muhammad when the earth is transformed, when what lies within hearts is brought forth, when good deeds are made manifest and misdeeds are effaced, when trials descend and needs are fulfilled, when Paradise is drawn near, and when souls are paired.
O Allah, send blessings upon Muhammad, the trustee of Your revelation, with prayers beyond measure and without end. O Allah, send blessings upon Muhammad and his Family as numerous as everything known to You, and grant them blessing and peace. O Allah, send blessings upon Muhammad many times over — beyond the count of every prayer ever sent upon him by those who came before and those who came after, multiplied a thousand thousand thousand times — and likewise upon all the Prophets and Messengers, the angels brought near to You, and all who obey You. O Allah, send blessings upon Muhammad and his Family equal to everything in this world and the next; may the blessings of Allah, His angels, His Prophets, His Messengers and all His creation be upon Muhammad, master of the Messengers, leader of the God-conscious, Seal of the Prophets, leader of the radiant ones on the Day of Judgement, intercessor of the sinners and Messenger of the Lord of all worlds — and upon his Family, his Companions, his descendants and his household, all together. O Allah, send blessings upon Jibril, Mika'il, Israfil, Izra'il, Munkar and Nakir, the angels brought near to You, the bearers of the Throne, and the noble recording angels. O Allah, send blessings, grace and peace upon our master Muhammad and his Family — a blessing through which You save us from every terror and calamity, fulfil all our needs, purify us of every sin, raise us to the highest ranks in Your presence, and carry us to the furthest limit of every good, in this life and after death. O Allah, send blessings, grace and peace upon Muhammad and his Family, and upon all the Prophets and Messengers and Your righteous servants, and grant abundant, abundant peace.
O Allah, I ask You, by the right of this blessing, to honour me with a vision of Muhammad, the Seal of the Prophets, in my sleep; to forgive me, my parents, my teacher, and all believing and Muslim men and women, living and deceased; to shelter me from Your punishment; to grant me Your good pleasure; and to grant me abundant, abundant peace through Your mercy, O Most Merciful of the merciful.`,
  },
  {
    id: 'asma-ul-husna',
    name: 'Asma ul Husna',
    subtitle: 'The beautiful names of Allah',
    names: asmaHusna,
    arabic: ['بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ', ...asmaHusna.map(([a, h]) => `${a} ${h}`)].join(' ❁ '),
    translationUr: asmaHusna.map(([a, , u]) => `${a}: ${u}`).join('\n'),
    translationEn: '',
  },
  {
    id: 'asma-un-nabi',
    name: 'Asma un Nabi ﷺ',
    subtitle: 'The blessed names of the Prophet ﷺ',
    names: asmaNabi,
    arabic: ['بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ', ...asmaNabi.map(([a, h]) => `${a} ${h}`)].join(' ❁ '),
    translationUr: asmaNabi.map(([a, , u]) => `${a}: ${u}`).join('\n'),
    translationEn: '',
  },
];