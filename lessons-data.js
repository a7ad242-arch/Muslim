// Learning content. Quiz: the FIRST option is the correct one (options are shuffled in the app).
const o = (ar, en) => ({ ar, en });

export const LETTERS = [
  ['ا', 'ألف', 'Alif'], ['ب', 'باء', 'Ba'], ['ت', 'تاء', 'Ta'], ['ث', 'ثاء', 'Tha'], ['ج', 'جيم', 'Jim'], ['ح', 'حاء', 'Ha'], ['خ', 'خاء', 'Kha'],
  ['د', 'دال', 'Dal'], ['ذ', 'ذال', 'Dhal'], ['ر', 'راء', 'Ra'], ['ز', 'زاي', 'Zay'], ['س', 'سين', 'Sin'], ['ش', 'شين', 'Shin'], ['ص', 'صاد', 'Sad'],
  ['ض', 'ضاد', 'Dad'], ['ط', 'طاء', 'Ta (heavy)'], ['ظ', 'ظاء', 'Dha (heavy)'], ['ع', 'عين', "'Ayn"], ['غ', 'غين', 'Ghayn'], ['ف', 'فاء', 'Fa'], ['ق', 'قاف', 'Qaf'],
  ['ك', 'كاف', 'Kaf'], ['ل', 'لام', 'Lam'], ['م', 'ميم', 'Mim'], ['ن', 'نون', 'Nun'], ['ه', 'هاء', 'Ha (light)'], ['و', 'واو', 'Waw'], ['ي', 'ياء', 'Ya']
];

export const COURSES = [
  {
    id: 'letters', icon: 'text', color: '#0f7a5a', kind: 'letters', level: 'kids',
    title: o('الحروف العربية', 'Arabic Letters'), desc: o('تعلّم الحروف الثمانية والعشرين وأشكالها', 'Learn the 28 letters and their shapes')
  },
  {
    id: 'harakat', icon: 'sparkle', color: '#a06a12', kind: 'cards', level: 'kids',
    title: o('الحركات', 'Harakat (vowel marks)'), desc: o('الفتحة والكسرة والضمة والسكون والشدة والتنوين', 'Fatha, kasra, damma, sukun, shadda, tanween'),
    cards: [
      { big: 'بَ', t: o('الفتحة: خط صغير فوق الحرف، تُنطق «ـَ» مثل: بَ = ba', 'Fatha: a small line ABOVE the letter — sounds "a": بَ = ba') },
      { big: 'بِ', t: o('الكسرة: خط صغير تحت الحرف، تُنطق «ـِ» مثل: بِ = bi', 'Kasra: a small line BELOW the letter — sounds "i": بِ = bi') },
      { big: 'بُ', t: o('الضمة: واو صغيرة فوق الحرف، تُنطق «ـُ» مثل: بُ = bu', 'Damma: a small waw ABOVE the letter — sounds "u": بُ = bu') },
      { big: 'بْ', t: o('السكون: دائرة صغيرة فوق الحرف، الحرف ساكن بلا حركة', 'Sukun: a small circle above — the letter has no vowel') },
      { big: 'بّ', t: o('الشدة: الحرف مكرر مرتين، الأول ساكن والثاني متحرك', 'Shadda: the letter is doubled (stressed)') },
      { big: 'بً بٍ بٌ', t: o('التنوين: حركتان، تُنطق نوناً ساكنة في آخر الكلمة: بًا بٍ بٌ = ban, bin, bun', 'Tanween: double marks, add an "n" sound: ban, bin, bun') }
    ],
    quiz: [
      { q: o('ما اسم الحركة في «بَ»؟', 'What is the mark on «بَ»?'), a: [o('فتحة', 'Fatha'), o('كسرة', 'Kasra'), o('ضمة', 'Damma'), o('سكون', 'Sukun')] },
      { q: o('كيف تُنطق «بِ»؟', 'How do you read «بِ»?'), a: [o('بِ (bi)', 'bi'), o('بَ (ba)', 'ba'), o('بُ (bu)', 'bu'), o('ب ساكنة', 'b (silent)')] },
      { q: o('الدائرة الصغيرة فوق الحرف هي:', 'The small circle above a letter is:'), a: [o('السكون', 'Sukun'), o('الشدة', 'Shadda'), o('التنوين', 'Tanween'), o('الضمة', 'Damma')] },
      { q: o('الشدة تعني أن الحرف:', 'Shadda means the letter is:'), a: [o('مكرر مرتين', 'Doubled'), o('ساكن', 'Silent'), o('محذوف', 'Removed'), o('ممدود', 'Stretched')] },
      { q: o('التنوين في آخر الكلمة يُنطق:', 'Tanween at the end of a word sounds like:'), a: [o('نوناً ساكنة', 'An "n"'), o('ميماً', 'An "m"'), o('ألفاً', 'An "a"'), o('لا يُنطق', 'Nothing')] }
    ]
  },
  {
    id: 'pillars', icon: 'mosque', color: '#155e9c', kind: 'cards', level: 'all',
    title: o('أركان الإسلام', 'Pillars of Islam'), desc: o('الأركان الخمسة التي بُني عليها الإسلام', 'The five pillars Islam is built upon'),
    cards: [
      { big: '١', t: o('الشهادتان: أشهد أن لا إله إلا الله وأشهد أن محمداً رسول الله', 'Shahadah: testifying there is no god but Allah and Muhammad is His Messenger') },
      { big: '٢', t: o('إقامة الصلاة: خمس صلوات في اليوم والليلة', 'Salah: the five daily prayers') },
      { big: '٣', t: o('إيتاء الزكاة: جزء من المال يُعطى للفقراء والمستحقين', 'Zakah: giving part of one\'s wealth to those in need') },
      { big: '٤', t: o('صوم رمضان', 'Sawm: fasting the month of Ramadan') },
      { big: '٥', t: o('حج البيت لمن استطاع إليه سبيلاً', 'Hajj: pilgrimage to Makkah for those who are able') }
    ],
    quiz: [
      { q: o('كم عدد أركان الإسلام؟', 'How many pillars of Islam are there?'), a: [o('خمسة', 'Five'), o('ستة', 'Six'), o('ثلاثة', 'Three'), o('سبعة', 'Seven')] },
      { q: o('ما الركن الأول من أركان الإسلام؟', 'What is the first pillar of Islam?'), a: [o('الشهادتان', 'Shahadah'), o('الصلاة', 'Salah'), o('الحج', 'Hajj'), o('الصوم', 'Fasting')] },
      { q: o('في أي شهر يصوم المسلمون؟', 'Which month do Muslims fast?'), a: [o('رمضان', 'Ramadan'), o('شعبان', "Sha'ban"), o('محرم', 'Muharram'), o('شوال', 'Shawwal')] },
      { q: o('كم صلاة مفروضة في اليوم؟', 'How many obligatory prayers are there each day?'), a: [o('خمس', 'Five'), o('ثلاث', 'Three'), o('أربع', 'Four'), o('سبع', 'Seven')] },
      { q: o('الحج يكون إلى:', 'Hajj is a pilgrimage to:'), a: [o('مكة المكرمة', 'Makkah'), o('المدينة المنورة', 'Madinah'), o('القدس', 'Jerusalem'), o('الطائف', 'Taif')] }
    ]
  },
  {
    id: 'iman', icon: 'star', color: '#6a3fb0', kind: 'cards', level: 'all',
    title: o('أركان الإيمان', 'Pillars of Faith (Iman)'), desc: o('الأركان الستة للإيمان', 'The six pillars of faith'),
    cards: [
      { big: '١', t: o('الإيمان بالله', 'Belief in Allah') },
      { big: '٢', t: o('الإيمان بالملائكة', 'Belief in the angels') },
      { big: '٣', t: o('الإيمان بالكتب', 'Belief in the revealed books') },
      { big: '٤', t: o('الإيمان بالرسل', 'Belief in the messengers') },
      { big: '٥', t: o('الإيمان باليوم الآخر', 'Belief in the Last Day') },
      { big: '٦', t: o('الإيمان بالقدر خيره وشره', 'Belief in divine decree (Qadar), its good and bad') }
    ],
    quiz: [
      { q: o('كم عدد أركان الإيمان؟', 'How many pillars of Iman are there?'), a: [o('ستة', 'Six'), o('خمسة', 'Five'), o('أربعة', 'Four'), o('عشرة', 'Ten')] },
      { q: o('أيٌّ مما يلي من أركان الإيمان؟', 'Which of these is a pillar of Iman?'), a: [o('الإيمان بالملائكة', 'Belief in the angels'), o('الزكاة', 'Zakah'), o('الحج', 'Hajj'), o('الصوم', 'Fasting')] },
      { q: o('ما الكتاب الذي أُنزل على محمد ﷺ؟', 'Which book was revealed to Muhammad ﷺ?'), a: [o('القرآن', 'The Quran'), o('التوراة', 'The Torah'), o('الإنجيل', 'The Injil (Gospel)'), o('الزبور', 'The Zabur (Psalms)')] },
      { q: o('آخر أركان الإيمان هو:', 'The last pillar of Iman is:'), a: [o('الإيمان بالقدر', 'Belief in Qadar'), o('الإيمان بالرسل', 'Belief in the messengers'), o('الإيمان بالكتب', 'Belief in the books'), o('الإيمان بالله', 'Belief in Allah')] }
    ]
  },
  {
    id: 'wudu', icon: 'hands', color: '#0f7a9a', kind: 'cards', level: 'all',
    title: o('الوضوء خطوة بخطوة', 'Wudu step by step'), desc: o('صفة الوضوء كما علّمنا النبي ﷺ', 'How to make wudu (ablution)'),
    cards: [
      { big: '١', t: o('النية بالقلب، ثم قول: بسم الله', 'Make the intention in your heart, then say: Bismillah') },
      { big: '٢', t: o('غسل الكفين ثلاث مرات', 'Wash both hands 3 times') },
      { big: '٣', t: o('المضمضة ثلاث مرات', 'Rinse the mouth 3 times') },
      { big: '٤', t: o('الاستنشاق والاستنثار ثلاث مرات', 'Rinse the nose (sniff in water and blow it out) 3 times') },
      { big: '٥', t: o('غسل الوجه ثلاث مرات', 'Wash the face 3 times') },
      { big: '٦', t: o('غسل اليدين إلى المرفقين ثلاثاً، اليمنى ثم اليسرى', 'Wash the arms up to the elbows 3 times, right then left') },
      { big: '٧', t: o('مسح الرأس مرة واحدة، ثم مسح الأذنين', 'Wipe over the head once, then wipe the ears') },
      { big: '٨', t: o('غسل الرجلين إلى الكعبين ثلاثاً، اليمنى ثم اليسرى', 'Wash the feet up to the ankles 3 times, right then left') },
      { big: '٩', t: o('الدعاء بعد الوضوء: أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمداً عبده ورسوله', 'After wudu say: Ash-hadu an la ilaha illallah wahdahu la sharika lah, wa ash-hadu anna Muhammadan \'abduhu wa rasuluh') }
    ],
    quiz: [
      { q: o('ماذا نقول عند بداية الوضوء؟', 'What do we say when starting wudu?'), a: [o('بسم الله', 'Bismillah'), o('الله أكبر', 'Allahu Akbar'), o('آمين', 'Ameen'), o('السلام عليكم', 'Assalamu alaikum')] },
      { q: o('إلى أين نغسل اليدين؟', 'Up to where do we wash the arms?'), a: [o('إلى المرفقين', 'Up to the elbows'), o('إلى الرسغ فقط', 'The wrists only'), o('إلى الكتفين', 'Up to the shoulders'), o('الأصابع فقط', 'Fingers only')] },
      { q: o('كم مرة نمسح الرأس؟', 'How many times do we wipe the head?'), a: [o('مرة واحدة', 'Once'), o('ثلاث مرات', 'Three times'), o('مرتين', 'Twice'), o('سبع مرات', 'Seven times')] },
      { q: o('بأي رِجل نبدأ؟', 'Which foot do we start with?'), a: [o('اليمنى', 'The right'), o('اليسرى', 'The left'), o('أيهما', 'Either'), o('معاً', 'Both together')] }
    ]
  },
  {
    id: 'salah', icon: 'mosque', color: '#0b5a43', kind: 'cards', level: 'all',
    title: o('كيف أصلي', 'How to Pray'), desc: o('صفة الصلاة خطوة بخطوة', 'Salah step by step'),
    cards: [
      { big: '🕋', t: o('توضأ، واستقبل القبلة، وانوِ الصلاة في قلبك', 'Make wudu, face the Qibla and make the intention in your heart') },
      { big: '١', t: o('تكبيرة الإحرام: ارفع يديك وقل «الله أكبر»', 'Takbir: raise your hands and say "Allahu Akbar"') },
      { big: '٢', t: o('اقرأ سورة الفاتحة ثم ما تيسر من القرآن (في الركعتين الأوليين)', 'Recite Al-Fatihah, then some Quran (in the first two rak\'ahs)') },
      { big: '٣', t: o('الركوع: قل «الله أكبر» واركع وقل: سبحان ربي العظيم (٣ مرات)', 'Ruku\': say "Allahu Akbar", bow and say: Subhana Rabbiyal-\'Azim (3 times)') },
      { big: '٤', t: o('الرفع من الركوع: سمع الله لمن حمده، ربنا ولك الحمد', 'Rise: Sami\'Allahu liman hamidah, Rabbana wa lakal-hamd') },
      { big: '٥', t: o('السجود: قل «الله أكبر» واسجد وقل: سبحان ربي الأعلى (٣ مرات)', 'Sujud: say "Allahu Akbar", prostrate and say: Subhana Rabbiyal-A\'la (3 times)') },
      { big: '٦', t: o('الجلوس بين السجدتين: رب اغفر لي، ثم السجدة الثانية', 'Sit between the two prostrations: Rabbighfir li — then the second prostration') },
      { big: '٧', t: o('التشهد في الجلوس الأخير، ثم الصلاة الإبراهيمية', 'Tashahhud in the final sitting, then the Salat Ibrahimiyyah') },
      { big: '٨', t: o('التسليم: السلام عليكم ورحمة الله، يميناً ثم يساراً', 'Taslim: "Assalamu alaikum wa rahmatullah" to the right, then to the left') },
      { big: '🔢', t: o('عدد الركعات: الفجر ٢، الظهر ٤، العصر ٤، المغرب ٣، العشاء ٤', 'Rak\'ahs: Fajr 2, Dhuhr 4, Asr 4, Maghrib 3, Isha 4') }
    ],
    quiz: [
      { q: o('كم ركعة في صلاة المغرب؟', 'How many rak\'ahs is Maghrib?'), a: [o('ثلاث', 'Three'), o('اثنتان', 'Two'), o('أربع', 'Four'), o('خمس', 'Five')] },
      { q: o('كم ركعة في صلاة الفجر؟', 'How many rak\'ahs is Fajr?'), a: [o('اثنتان', 'Two'), o('ثلاث', 'Three'), o('أربع', 'Four'), o('واحدة', 'One')] },
      { q: o('ماذا نقول في الركوع؟', 'What do we say in ruku\'?'), a: [o('سبحان ربي العظيم', "Subhana Rabbiyal-'Azim"), o('سبحان ربي الأعلى', "Subhana Rabbiyal-A'la"), o('رب اغفر لي', 'Rabbighfir li'), o('آمين', 'Ameen')] },
      { q: o('ماذا نقول في السجود؟', 'What do we say in sujud?'), a: [o('سبحان ربي الأعلى', "Subhana Rabbiyal-A'la"), o('سبحان ربي العظيم', "Subhana Rabbiyal-'Azim"), o('الله أكبر فقط', 'Only Allahu Akbar'), o('السلام عليكم', 'Assalamu alaikum')] },
      { q: o('بماذا تبدأ الصلاة؟', 'How does the prayer begin?'), a: [o('الله أكبر', 'Allahu Akbar'), o('السلام عليكم', 'Assalamu alaikum'), o('بسم الله', 'Bismillah'), o('آمين', 'Ameen')] },
      { q: o('أي سورة نقرأ في كل ركعة؟', 'Which surah do we recite in every rak\'ah?'), a: [o('الفاتحة', 'Al-Fatihah'), o('الإخلاص', 'Al-Ikhlas'), o('الناس', 'An-Nas'), o('الكوثر', 'Al-Kawthar')] }
    ]
  },
  {
    id: 'tajweed', icon: 'book', color: '#8a3c2a', kind: 'cards', level: 'adults',
    title: o('مبادئ التجويد', 'Tajweed Basics'), desc: o('أحكام النون الساكنة والتنوين والقلقلة والمد', 'Noon sakinah, qalqalah and madd'),
    cards: [
      { big: 'نْ', t: o('للنون الساكنة والتنوين أربعة أحكام: الإظهار، الإدغام، الإقلاب، الإخفاء', 'Noon sakinah and tanween have 4 rules: Izhar, Idgham, Iqlab, Ikhfa') },
      { big: 'ء ه ع ح غ خ', t: o('الإظهار: إذا جاء بعدها أحد حروف الحلق الستة تُنطق النون واضحة', 'Izhar: before the 6 throat letters, the noon is pronounced clearly') },
      { big: 'يرملون', t: o('الإدغام: حروفه ستة مجموعة في «يرملون»؛ بغنة في (ينمو) وبغير غنة في (ل ر)', 'Idgham: 6 letters «يرملون» — with nasal sound in ي ن م و, without in ل ر') },
      { big: 'ب', t: o('الإقلاب: إذا جاء بعدها الباء تُقلب النون ميماً مع الغنة', 'Iqlab: before ب the noon turns into a meem sound with ghunnah') },
      { big: '١٥', t: o('الإخفاء: مع باقي الحروف الخمسة عشر تُنطق النون بين الإظهار والإدغام مع الغنة', 'Ikhfa: with the remaining 15 letters the noon is hidden with ghunnah') },
      { big: 'قطب جد', t: o('القلقلة: حروفها «قطب جد»، وتكون عند سكون الحرف', 'Qalqalah: letters «قطب جد» echo when they have sukun') },
      { big: 'ا و ي', t: o('المد الطبيعي: حروفه الألف والواو والياء، ويُمد بمقدار حركتين', 'Natural madd: ا و ي — stretched for 2 counts') }
    ],
    quiz: [
      { q: o('كم حكماً للنون الساكنة والتنوين؟', 'How many rules for noon sakinah & tanween?'), a: [o('أربعة', 'Four'), o('ثلاثة', 'Three'), o('ستة', 'Six'), o('اثنان', 'Two')] },
      { q: o('حروف القلقلة هي:', 'The qalqalah letters are:'), a: [o('قطب جد', 'ق ط ب ج د'), o('يرملون', 'ي ر م ل و ن'), o('ء ه ع ح غ خ', 'ء ه ع ح غ خ'), o('ا و ي', 'ا و ي')] },
      { q: o('إذا جاء بعد النون الساكنة حرف الباء فالحكم:', 'Noon sakinah followed by ب is:'), a: [o('إقلاب', 'Iqlab'), o('إظهار', 'Izhar'), o('إدغام', 'Idgham'), o('إخفاء', 'Ikhfa')] },
      { q: o('المد الطبيعي يُمد بمقدار:', 'Natural madd is stretched for:'), a: [o('حركتين', '2 counts'), o('٤ حركات', '4 counts'), o('٦ حركات', '6 counts'), o('لا يُمد', 'Not stretched')] },
      { q: o('حروف الإظهار عددها:', 'How many Izhar letters?'), a: [o('ستة', 'Six'), o('أربعة', 'Four'), o('خمسة عشر', 'Fifteen'), o('حرف واحد', 'One')] }
    ]
  },
  {
    id: 'prophets', icon: 'name', color: '#2b6f3a', kind: 'cards', level: 'kids',
    title: o('الأنبياء في القرآن', 'Prophets in the Quran'), desc: o('٢٥ نبياً ذُكروا في القرآن الكريم', 'The 25 prophets named in the Quran'),
    cards: [
      { big: 'آدم', t: o('آدم عليه السلام: أول البشر وأول الأنبياء', 'Adam: the first human and the first prophet') },
      { big: 'نوح', t: o('نوح عليه السلام: صنع السفينة بأمر الله', 'Nuh (Noah): built the Ark by Allah\'s command') },
      { big: 'إبراهيم', t: o('إبراهيم عليه السلام: خليل الله، بنى الكعبة مع ابنه إسماعيل', 'Ibrahim: the friend of Allah; built the Kaaba with his son Isma\'il') },
      { big: 'يوسف', t: o('يوسف عليه السلام: ألقاه إخوته في البئر، ثم صار عزيز مصر', 'Yusuf: thrown into a well by his brothers, later a minister of Egypt') },
      { big: 'موسى', t: o('موسى عليه السلام: كلّمه الله، وانقلبت عصاه حية، وشق الله له البحر', 'Musa: Allah spoke to him; his staff became a snake and the sea was parted') },
      { big: 'سليمان', t: o('سليمان عليه السلام: آتاه الله ملكاً عظيماً وكان يفهم كلام النمل والطير', 'Sulayman: given a great kingdom; understood the ants and birds') },
      { big: 'يونس', t: o('يونس عليه السلام: التقمه الحوت فدعا: لا إله إلا أنت سبحانك إني كنت من الظالمين', 'Yunus: swallowed by the whale; he prayed La ilaha illa anta subhanaka…') },
      { big: 'أيوب', t: o('أيوب عليه السلام: مثال الصبر على المرض والبلاء', 'Ayyub: the example of patience through illness') },
      { big: 'عيسى', t: o('عيسى عليه السلام: وُلد من مريم بلا أب، وأُنزل عليه الإنجيل', 'Isa (Jesus): born to Maryam without a father; given the Injil') },
      { big: 'محمد ﷺ', t: o('محمد ﷺ: خاتم الأنبياء والمرسلين، أُنزل عليه القرآن', 'Muhammad ﷺ: the final prophet; the Quran was revealed to him') },
      { big: '٢٥', t: o('آدم، إدريس، نوح، هود، صالح، إبراهيم، لوط، إسماعيل، إسحاق، يعقوب، يوسف، أيوب، شعيب، موسى، هارون، ذو الكفل، داود، سليمان، إلياس، اليسع، يونس، زكريا، يحيى، عيسى، محمد ﷺ', 'Adam, Idris, Nuh, Hud, Salih, Ibrahim, Lut, Isma\'il, Ishaq, Ya\'qub, Yusuf, Ayyub, Shu\'ayb, Musa, Harun, Dhul-Kifl, Dawud, Sulayman, Ilyas, Al-Yasa\', Yunus, Zakariyya, Yahya, Isa, Muhammad ﷺ') }
    ],
    quiz: [
      { q: o('من النبي الذي التقمه الحوت؟', 'Which prophet was swallowed by the whale?'), a: [o('يونس', 'Yunus'), o('موسى', 'Musa'), o('نوح', 'Nuh'), o('يوسف', 'Yusuf')] },
      { q: o('من صنع السفينة؟', 'Who built the Ark?'), a: [o('نوح', 'Nuh'), o('إبراهيم', 'Ibrahim'), o('سليمان', 'Sulayman'), o('هود', 'Hud')] },
      { q: o('من بنى الكعبة مع ابنه إسماعيل؟', 'Who built the Kaaba with his son Isma\'il?'), a: [o('إبراهيم', 'Ibrahim'), o('آدم', 'Adam'), o('داود', 'Dawud'), o('موسى', 'Musa')] },
      { q: o('من ألقاه إخوته في البئر؟', 'Who was thrown into a well by his brothers?'), a: [o('يوسف', 'Yusuf'), o('يعقوب', "Ya'qub"), o('يحيى', 'Yahya'), o('لوط', 'Lut')] },
      { q: o('من كان يفهم كلام النمل؟', 'Who understood the speech of the ants?'), a: [o('سليمان', 'Sulayman'), o('عيسى', 'Isa'), o('صالح', 'Salih'), o('شعيب', "Shu'ayb")] },
      { q: o('من خاتم الأنبياء؟', 'Who is the final prophet?'), a: [o('محمد ﷺ', 'Muhammad ﷺ'), o('عيسى', 'Isa'), o('موسى', 'Musa'), o('إبراهيم', 'Ibrahim')] },
      { q: o('كم نبياً ذُكر اسمه في القرآن؟', 'How many prophets are named in the Quran?'), a: [o('٢٥', '25'), o('١٢', '12'), o('٤٠', '40'), o('١٠', '10')] }
    ]
  },
  {
    id: 'seerah', icon: 'moon', color: '#7a5a12', kind: 'cards', level: 'all',
    title: o('السيرة النبوية', 'The Prophet\'s Life ﷺ'), desc: o('محطات من حياة النبي ﷺ', 'Key moments of the Prophet\'s life'),
    cards: [
      { big: '🏜️', t: o('وُلد النبي ﷺ في مكة المكرمة في عام الفيل', 'The Prophet ﷺ was born in Makkah in the Year of the Elephant') },
      { big: '👨‍👩‍👦', t: o('أبوه عبد الله وأمه آمنة بنت وهب، وكفله جده عبد المطلب ثم عمه أبو طالب', 'His father was Abdullah and his mother Aminah; he was raised by his grandfather Abdul-Muttalib, then his uncle Abu Talib') },
      { big: '⛰️', t: o('نزل عليه الوحي في غار حراء وهو في الأربعين، وأول ما نزل: «اقرأ»', 'Revelation began in the Cave of Hira when he was 40; the first word was «Iqra» (Read)') },
      { big: '🐪', t: o('هاجر من مكة إلى المدينة، ومن الهجرة بدأ التاريخ الهجري', 'He migrated from Makkah to Madinah (the Hijrah) — the start of the Hijri calendar') },
      { big: '🕌', t: o('بنى المسجد النبوي في المدينة وآخى بين المهاجرين والأنصار', 'He built his mosque in Madinah and made brothers of the Muhajirun and Ansar') },
      { big: '🌙', t: o('توفي ﷺ في المدينة المنورة وعمره ٦٣ سنة', 'He ﷺ passed away in Madinah at the age of 63') }
    ],
    quiz: [
      { q: o('أين وُلد النبي ﷺ؟', 'Where was the Prophet ﷺ born?'), a: [o('مكة المكرمة', 'Makkah'), o('المدينة', 'Madinah'), o('الطائف', 'Taif'), o('القدس', 'Jerusalem')] },
      { q: o('ما أول كلمة نزلت من القرآن؟', 'What was the first word revealed?'), a: [o('اقرأ', 'Iqra (Read)'), o('الحمد', 'Al-Hamd'), o('قل', 'Qul (Say)'), o('بسم', 'Bismi')] },
      { q: o('أين نزل الوحي أول مرة؟', 'Where did the first revelation come?'), a: [o('غار حراء', 'Cave of Hira'), o('غار ثور', 'Cave of Thawr'), o('المسجد الحرام', 'The Sacred Mosque'), o('جبل أحد', 'Mount Uhud')] },
      { q: o('بماذا يبدأ التاريخ الهجري؟', 'The Hijri calendar starts from:'), a: [o('الهجرة إلى المدينة', 'The migration to Madinah'), o('مولد النبي ﷺ', 'The Prophet\'s birth'), o('فتح مكة', 'The conquest of Makkah'), o('غزوة بدر', 'The battle of Badr')] },
      { q: o('اسم أم النبي ﷺ:', 'The name of the Prophet\'s mother:'), a: [o('آمنة', 'Aminah'), o('خديجة', 'Khadijah'), o('فاطمة', 'Fatimah'), o('حليمة', 'Halimah')] }
    ]
  },
  {
    id: 'adab', icon: 'sparkle', color: '#b0476a', kind: 'cards', level: 'kids',
    title: o('آداب المسلم', 'Muslim Manners'), desc: o('أخلاق وآداب يومية', 'Everyday good manners'),
    cards: [
      { big: '👋', t: o('ابدأ بالسلام: «السلام عليكم»، والرد: «وعليكم السلام»', 'Greet with "Assalamu alaikum"; the reply is "Wa alaikum assalam"') },
      { big: '🍽️', t: o('قل «بسم الله» قبل الأكل، وكُل بيدك اليمنى ومما يليك', 'Say "Bismillah" before eating and eat with your right hand') },
      { big: '🤲', t: o('قل «الحمد لله» بعد الأكل', 'Say "Alhamdulillah" after eating') },
      { big: '❤️', t: o('برّ الوالدين وطاعتهما في المعروف من أعظم الأعمال', 'Being good to your parents is among the greatest deeds') },
      { big: '😊', t: o('تبسمك في وجه أخيك صدقة', 'Your smile to your brother is charity') },
      { big: '🗣️', t: o('قل خيراً أو اصمت، ولا تكذب', 'Speak good or stay silent, and never lie') },
      { big: '🚪', t: o('استأذن قبل الدخول، وقل «بسم الله» عند الخروج من البيت', 'Ask permission before entering; say "Bismillah" when leaving home') }
    ],
    quiz: [
      { q: o('بماذا نرد على «السلام عليكم»؟', 'How do we reply to "Assalamu alaikum"?'), a: [o('وعليكم السلام', 'Wa alaikum assalam'), o('صباح الخير', 'Good morning'), o('شكراً', 'Thank you'), o('آمين', 'Ameen')] },
      { q: o('بأي يد نأكل؟', 'Which hand do we eat with?'), a: [o('اليمنى', 'The right'), o('اليسرى', 'The left'), o('أي يد', 'Any hand'), o('بالملعقة فقط', 'Only a spoon')] },
      { q: o('ماذا نقول قبل الأكل؟', 'What do we say before eating?'), a: [o('بسم الله', 'Bismillah'), o('الحمد لله', 'Alhamdulillah'), o('الله أكبر', 'Allahu Akbar'), o('سبحان الله', 'SubhanAllah')] },
      { q: o('التبسم في وجه أخيك:', 'Smiling at your brother is:'), a: [o('صدقة', 'Charity'), o('غير مهم', 'Unimportant'), o('مكروه', 'Disliked'), o('للكبار فقط', 'Only for adults')] }
    ]
  }
];

// Quran memorisation path: Al-Fatihah, then Juz 'Amma from the end (114 → 78), then Juz Tabarak (77 → 67)
export const HIFZ_PATH = [1, ...Array.from({ length: 37 }, (_, i) => 114 - i), ...Array.from({ length: 11 }, (_, i) => 77 - i)];

// Reading plan to finish the whole Quran: 30 Juz × 4 lessons (≈5 pages each)
export const JUZ_PAGES = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
export const READ_LESSONS = (() => {
  const out = [];
  for (let j = 0; j < 30; j++) {
    const start = JUZ_PAGES[j], end = (JUZ_PAGES[j + 1] || 605) - 1;
    const total = end - start + 1;
    for (let q = 0; q < 4; q++) {
      const a = start + Math.round(q * total / 4), b = start + Math.round((q + 1) * total / 4) - 1;
      out.push({ juz: j + 1, part: q + 1, from: a, to: b });
    }
  }
  return out;
})();
