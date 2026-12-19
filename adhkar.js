// Adhkar collections (Hisn al-Muslim selections). Items with `q` are rendered from the Quran text: q = 'surah:from-to'
// { ar, en, count, src, q, title }
export const ATHKAR = {
  morning: {
    icon: 'sunrise', ar: 'أذكار الصباح', en: 'Morning Adhkar', descAr: 'بعد صلاة الفجر حتى طلوع الشمس', descEn: 'After Fajr until sunrise',
    items: [
      { q: '2:255', title: { ar: 'آية الكرسي', en: 'Ayat al-Kursi' }, count: 1, en: 'Whoever recites it in the morning is protected until evening.', src: 'الحاكم' },
      { q: '112:1-4', title: { ar: 'سورة الإخلاص', en: 'Surah Al-Ikhlas' }, count: 3, src: 'أبو داود والترمذي' },
      { q: '113:1-5', title: { ar: 'سورة الفلق', en: 'Surah Al-Falaq' }, count: 3, src: 'أبو داود والترمذي' },
      { q: '114:1-6', title: { ar: 'سورة الناس', en: 'Surah An-Nas' }, count: 3, src: 'أبو داود والترمذي' },
      { ar: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ', en: 'We have entered the morning and the dominion belongs to Allah. Praise be to Allah. None has the right to be worshipped but Allah alone… My Lord, I ask You for the good of this day and the good after it, and I seek refuge in You from the evil of this day and the evil after it. My Lord, I seek refuge in You from laziness and the misery of old age; from punishment in the Fire and punishment in the grave.', count: 1, src: 'مسلم' },
      { ar: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', en: 'O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.', count: 1, src: 'الترمذي' },
      { ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', title: { ar: 'سيّد الاستغفار', en: 'The Master of Seeking Forgiveness' }, en: 'O Allah, You are my Lord, none has the right to be worshipped but You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.', count: 1, src: 'البخاري' },
      { ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي', en: 'O Allah, I ask You for pardon and well-being in this world and the next. O Allah, I ask You for pardon and well-being in my religion, my worldly affairs, my family and my wealth. O Allah, conceal my faults and calm my fears. O Allah, guard me from in front of me and behind me, from my right and my left, and from above me, and I seek refuge in Your greatness from being struck down from beneath me.', count: 1, src: 'أبو داود وابن ماجه' },
      { ar: 'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ', en: 'O Allah, Knower of the unseen and the seen, Creator of the heavens and the earth, Lord and Sovereign of all things, I bear witness that none has the right to be worshipped but You. I seek refuge in You from the evil of my soul and from the evil of Shaytan and his call to shirk.', count: 1, src: 'الترمذي وأبو داود' },
      { ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', en: 'In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.', count: 3, src: 'أبو داود والترمذي' },
      { ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا', en: 'I am pleased with Allah as my Lord, with Islam as my religion and with Muhammad ﷺ as my Prophet.', count: 3, src: 'أبو داود والترمذي' },
      { ar: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ', en: 'O Ever-Living, O Sustainer, by Your mercy I seek help. Rectify all my affairs and do not leave me to myself even for the blink of an eye.', count: 1, src: 'الحاكم' },
      { ar: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ', en: 'O Allah, grant me well-being in my body, in my hearing and in my sight. None has the right to be worshipped but You.', count: 3, src: 'أبو داود' },
      { ar: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', en: 'Allah is sufficient for me; none has the right to be worshipped but Him. In Him I put my trust, and He is Lord of the Mighty Throne.', count: 7, src: 'أبو داود' },
      { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', en: 'Glory and praise be to Allah, as many as His creation, as much as pleases Him, the weight of His Throne and the ink of His words.', count: 3, src: 'مسلم' },
      { ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', en: 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is over all things capable.', count: 10, src: 'النسائي وأحمد' },
      { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', en: 'Glory be to Allah and praise be to Him.', count: 100, src: 'مسلم' },
      { ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', en: 'I seek Allah\'s forgiveness and turn to Him in repentance.', count: 100, src: 'البخاري ومسلم' },
      { ar: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', en: 'O Allah, send prayers and peace upon our Prophet Muhammad.', count: 10, src: 'الطبراني' }
    ]
  },
  evening: {
    icon: 'sunset', ar: 'أذكار المساء', en: 'Evening Adhkar', descAr: 'بعد صلاة العصر حتى الليل', descEn: 'After Asr until night',
    items: [
      { q: '2:255', title: { ar: 'آية الكرسي', en: 'Ayat al-Kursi' }, count: 1, en: 'Whoever recites it in the evening is protected until morning.', src: 'الحاكم' },
      { q: '2:285-286', title: { ar: 'خواتيم سورة البقرة', en: 'Last two ayahs of Al-Baqarah' }, count: 1, en: 'Whoever recites them at night, they will suffice him.', src: 'البخاري ومسلم' },
      { q: '112:1-4', title: { ar: 'سورة الإخلاص', en: 'Surah Al-Ikhlas' }, count: 3, src: 'أبو داود والترمذي' },
      { q: '113:1-5', title: { ar: 'سورة الفلق', en: 'Surah Al-Falaq' }, count: 3, src: 'أبو داود والترمذي' },
      { q: '114:1-6', title: { ar: 'سورة الناس', en: 'Surah An-Nas' }, count: 3, src: 'أبو داود والترمذي' },
      { ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ', en: 'We have entered the evening and the dominion belongs to Allah… My Lord, I ask You for the good of this night and the good after it, and I seek refuge in You from the evil of this night and the evil after it…', count: 1, src: 'مسلم' },
      { ar: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ', en: 'O Allah, by You we enter the evening and by You we enter the morning, by You we live and by You we die, and to You is the final return.', count: 1, src: 'الترمذي' },
      { ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', title: { ar: 'سيّد الاستغفار', en: 'The Master of Seeking Forgiveness' }, en: 'O Allah, You are my Lord… forgive me, for none forgives sins but You.', count: 1, src: 'البخاري' },
      { ar: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', en: 'I seek refuge in the perfect words of Allah from the evil of what He has created.', count: 3, src: 'مسلم' },
      { ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', en: 'In the name of Allah, with whose name nothing on earth or in the heavens can cause harm…', count: 3, src: 'أبو داود والترمذي' },
      { ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا', en: 'I am pleased with Allah as my Lord, with Islam as my religion and with Muhammad ﷺ as my Prophet.', count: 3, src: 'أبو داود والترمذي' },
      { ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي', en: 'O Allah, I ask You for pardon and well-being in this world and the next…', count: 1, src: 'أبو داود وابن ماجه' },
      { ar: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ', en: 'O Ever-Living, O Sustainer, by Your mercy I seek help…', count: 1, src: 'الحاكم' },
      { ar: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', en: 'Allah is sufficient for me; none has the right to be worshipped but Him…', count: 7, src: 'أبو داود' },
      { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', en: 'Glory be to Allah and praise be to Him.', count: 100, src: 'مسلم' },
      { ar: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', en: 'O Allah, send prayers and peace upon our Prophet Muhammad.', count: 10, src: 'الطبراني' }
    ]
  },
  afterPrayer: {
    icon: 'mosque', ar: 'أذكار بعد الصلاة', en: 'After Prayer', descAr: 'بعد السلام من الصلاة المفروضة', descEn: 'After the obligatory prayer',
    items: [
      { ar: 'أَسْتَغْفِرُ اللَّهَ', en: 'I seek Allah\'s forgiveness.', count: 3, src: 'مسلم' },
      { ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', en: 'O Allah, You are Peace and from You is peace. Blessed are You, O Possessor of majesty and honour.', count: 1, src: 'مسلم' },
      { ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ', en: 'None has the right to be worshipped but Allah alone… O Allah, none can withhold what You give, and none can give what You withhold, and the wealth of the wealthy cannot avail him against You.', count: 1, src: 'البخاري ومسلم' },
      { ar: 'سُبْحَانَ اللَّهِ', en: 'Glory be to Allah.', count: 33, src: 'مسلم' },
      { ar: 'الْحَمْدُ لِلَّهِ', en: 'Praise be to Allah.', count: 33, src: 'مسلم' },
      { ar: 'اللَّهُ أَكْبَرُ', en: 'Allah is the Greatest.', count: 33, src: 'مسلم' },
      { ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', en: 'To complete one hundred.', count: 1, src: 'مسلم' },
      { q: '2:255', title: { ar: 'آية الكرسي', en: 'Ayat al-Kursi' }, count: 1, en: 'Nothing prevents the one who recites it after every prayer from entering Paradise except death.', src: 'النسائي' },
      { q: '112:1-4', title: { ar: 'سورة الإخلاص', en: 'Surah Al-Ikhlas' }, count: 1, src: 'أبو داود' },
      { q: '113:1-5', title: { ar: 'سورة الفلق', en: 'Surah Al-Falaq' }, count: 1, src: 'أبو داود' },
      { q: '114:1-6', title: { ar: 'سورة الناس', en: 'Surah An-Nas' }, count: 1, src: 'أبو داود' },
      { ar: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', en: 'O Allah, help me to remember You, to thank You and to worship You well.', count: 1, src: 'أبو داود والنسائي' }
    ]
  },
  sleep: {
    icon: 'moon', ar: 'أذكار النوم', en: 'Before Sleep', descAr: 'عند الخلود إلى النوم', descEn: 'When going to bed',
    items: [
      { ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', en: 'In Your name, O Allah, I die and I live.', count: 1, src: 'البخاري' },
      { q: '2:255', title: { ar: 'آية الكرسي', en: 'Ayat al-Kursi' }, count: 1, src: 'البخاري' },
      { q: '2:285-286', title: { ar: 'خواتيم سورة البقرة', en: 'Last two ayahs of Al-Baqarah' }, count: 1, src: 'البخاري ومسلم' },
      { q: '112:1-4', title: { ar: 'سورة الإخلاص', en: 'Surah Al-Ikhlas' }, count: 3, src: 'البخاري' },
      { q: '113:1-5', title: { ar: 'سورة الفلق', en: 'Surah Al-Falaq' }, count: 3, src: 'البخاري' },
      { q: '114:1-6', title: { ar: 'سورة الناس', en: 'Surah An-Nas' }, count: 3, src: 'البخاري' },
      { q: '67:1-30', title: { ar: 'سورة الملك', en: 'Surah Al-Mulk' }, count: 1, src: 'الترمذي' },
      { ar: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ', en: 'O Allah, protect me from Your punishment on the Day You resurrect Your servants.', count: 3, src: 'أبو داود' },
      { ar: 'سُبْحَانَ اللَّهِ', en: 'Glory be to Allah.', count: 33, src: 'البخاري ومسلم' },
      { ar: 'الْحَمْدُ لِلَّهِ', en: 'Praise be to Allah.', count: 33, src: 'البخاري ومسلم' },
      { ar: 'اللَّهُ أَكْبَرُ', en: 'Allah is the Greatest.', count: 34, src: 'البخاري ومسلم' }
    ]
  },
  waking: {
    icon: 'sun', ar: 'أذكار الاستيقاظ', en: 'Upon Waking', descAr: 'عند الاستيقاظ من النوم', descEn: 'When waking up',
    items: [
      { ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', en: 'Praise be to Allah who gave us life after He caused us to die, and to Him is the resurrection.', count: 1, src: 'البخاري' }
    ]
  },
  adhan: {
    icon: 'volume', ar: 'الأذان والمسجد', en: 'Adhan & Mosque', descAr: 'عند سماع الأذان ودخول المسجد', descEn: 'Adhan, wudu and the mosque',
    items: [
      { title: { ar: 'الدعاء بعد الأذان', en: 'Dua after the Adhan' }, ar: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', en: 'O Allah, Lord of this perfect call and the prayer to be established, grant Muhammad the intercession and favour, and raise him to the praised station You have promised him.', count: 1, src: 'البخاري' },
      { title: { ar: 'بعد الوضوء', en: 'After wudu' }, ar: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ', en: 'I bear witness that none has the right to be worshipped but Allah alone, without partner, and I bear witness that Muhammad is His servant and Messenger.', count: 1, src: 'مسلم' },
      { title: { ar: 'دخول المسجد', en: 'Entering the mosque' }, ar: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', en: 'O Allah, open for me the doors of Your mercy.', count: 1, src: 'مسلم' },
      { title: { ar: 'الخروج من المسجد', en: 'Leaving the mosque' }, ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', en: 'O Allah, I ask You from Your bounty.', count: 1, src: 'مسلم' }
    ]
  },
  daily: {
    icon: 'hands', ar: 'أدعية يومية', en: 'Daily Duas', descAr: 'الطعام والسفر والبيت وغيرها', descEn: 'Food, travel, home and more',
    items: [
      { title: { ar: 'قبل الطعام', en: 'Before eating' }, ar: 'بِسْمِ اللَّهِ', en: 'In the name of Allah.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'إن نسي في أوله', en: 'If one forgot at the beginning' }, ar: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ', en: 'In the name of Allah, at its beginning and its end.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'بعد الطعام', en: 'After eating' }, ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', en: 'Praise be to Allah who fed me this and provided it for me without any power or might from myself.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'عند الإفطار', en: 'Breaking the fast' }, ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', en: 'The thirst has gone, the veins are moistened and the reward is confirmed, if Allah wills.', count: 1, src: 'أبو داود' },
      { title: { ar: 'دعاء السفر', en: 'Travelling' }, q: '43:13-14', count: 1, src: 'مسلم' },
      { title: { ar: 'الخروج من المنزل', en: 'Leaving home' }, ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', en: 'In the name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'دخول الخلاء', en: 'Entering the toilet' }, ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', en: 'O Allah, I seek refuge in You from the male and female devils.', count: 1, src: 'البخاري ومسلم' },
      { title: { ar: 'الخروج من الخلاء', en: 'Leaving the toilet' }, ar: 'غُفْرَانَكَ', en: 'I seek Your forgiveness.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'لبس الثوب', en: 'Getting dressed' }, ar: 'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', en: 'Praise be to Allah who clothed me with this and provided it for me without any power or might from myself.', count: 1, src: 'أبو داود والترمذي' },
      { title: { ar: 'عند الكرب', en: 'In distress' }, ar: 'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ', en: 'None has the right to be worshipped but Allah, the Mighty, the Forbearing… Lord of the heavens, Lord of the earth and Lord of the Noble Throne.', count: 1, src: 'البخاري ومسلم' },
      { title: { ar: 'دعوة ذي النون', en: 'The supplication of Yunus' }, q: '21:87', count: 1, src: 'الترمذي' },
      { title: { ar: 'عند العطاس', en: 'When sneezing' }, ar: 'الْحَمْدُ لِلَّهِ', en: 'Praise be to Allah. (The listener says: يَرْحَمُكَ اللَّهُ, and the sneezer replies: يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ)', count: 1, src: 'البخاري' }
    ]
  },
  tasbeeh: {
    icon: 'beads', ar: 'تسابيح وفضائل', en: 'Glorifications', descAr: 'أذكار عظيمة الأجر', descEn: 'Remembrance with great reward',
    items: [
      { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', en: 'Glory be to Allah and praise Him; glory be to Allah the Magnificent. (Two words light on the tongue, heavy on the Scale, beloved to the Most Merciful.)', count: 100, src: 'البخاري ومسلم' },
      { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', en: 'There is no might nor power except with Allah. (A treasure from the treasures of Paradise.)', count: 100, src: 'البخاري ومسلم' },
      { ar: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ', en: 'Glory be to Allah, praise be to Allah, none has the right to be worshipped but Allah, and Allah is the Greatest. (The most beloved words to Allah.)', count: 100, src: 'مسلم' },
      { ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', en: 'I seek Allah\'s forgiveness and turn to Him.', count: 100, src: 'البخاري ومسلم' },
      { ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ', title: { ar: 'الصلاة الإبراهيمية', en: 'As-Salat al-Ibrahimiyyah' }, en: 'O Allah, send prayers upon Muhammad and the family of Muhammad as You sent prayers upon Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious. O Allah, bless Muhammad… as You blessed Ibrahim… You are Praiseworthy, Glorious.', count: 10, src: 'البخاري' }
    ]
  }
};
export const ATHKAR_ORDER = ['morning', 'evening', 'afterPrayer', 'sleep', 'waking', 'adhan', 'daily', 'tasbeeh'];
