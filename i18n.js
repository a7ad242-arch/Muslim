// Translations (Arabic / English full; 13 more languages in i18n-extra.js)
import { settings } from './util.js';
import { EN2, AR2 } from './i18n-new.js';
import { EN3, AR3, EN4, AR4 } from './i18n-map.js';
import { EN_OWNER, AR_OWNER } from './i18n-owner.js';
import { EN_MOSQ, AR_MOSQ } from './i18n-mosq.js';
import { EN_FIX, AR_FIX } from './i18n-fix.js';
import { EN_UI, AR_UI } from './i18n-ui.js';
import { EN_FEAT, AR_FEAT } from './i18n-feat.js';

const en = {
  appName: 'Muslim', tagline: 'Quran · Prayer · Qibla',
  tabHome: 'Home', tabQuran: 'Quran', tabQibla: 'Qibla', tabAthkar: 'Athkar', tabMore: 'More',
  offlineMode: 'Offline mode — everything you downloaded still works',
  p_fajr: 'Fajr', p_sunrise: 'Sunrise', p_dhuhr: 'Dhuhr', p_asr: 'Asr', p_maghrib: 'Maghrib', p_isha: 'Isha', p_jumuah: "Jumu'ah",
  prayer: 'Prayer', adhan: 'Adhan', iqama: 'Iqama', nextPrayer: 'Next prayer', untilAdhan: 'until {p} Adhan',
  iqamaIn: 'Iqama of {p} in', imsak: 'Imsak', midnight: 'Midnight', lastThird: 'Last third',
  ramadanKareem: 'Ramadan Kareem', suhoorEnds: 'Suhoor ends', iftar: 'Iftar', suhoorLeft: 'Suhoor ends in', iftarLeft: 'Iftar in', fastComplete: 'May Allah accept your fast',
  qibla: 'Qibla', quran: 'Quran', continueReading: 'Continue reading', morningAthkar: 'Morning Athkar', eveningAthkar: 'Evening Athkar',
  tasbih: 'Tasbih', listen: 'Listen', calendar: 'Hijri Calendar', duas: 'Duas', names99: '99 Names', ayahOfDay: 'Ayah of the day',
  settings: 'Settings', notifications: 'Alerts', alertOn: '{p} alert on', alertOff: '{p} alert off',
  asrHanafi: 'Asr: Hanafi', asrStandard: 'Asr: Standard (Shafi\'i, Maliki, Hanbali)',
  needLocation: 'Set your location', needLocationBody: 'Prayer times and Qibla direction are calculated from your location. It never leaves your device.',
  enableLocation: 'Enable location', chooseCity: 'Choose a city', setLocation: 'Set location',
  welcomeTitle: 'Assalamu Alaikum', welcomeBody: 'Welcome to Muslim — Quran, accurate prayer times with Adhan & Iqama, Qibla compass and Athkar. Works offline.',
  locationPrivacy: 'Your location is only used on this device to calculate prayer times and the Qibla.',
  notifTitle: 'Adhan alerts', notifBody: 'Allow notifications so you get the Adhan and Iqama alerts. Keep the app open in your browser for the Adhan sound.',
  allowNotifications: 'Allow notifications', later: 'Later', allow: 'Allow',
  locating: 'Getting your location…', locationSet: 'Location set: {n}', locationDenied: 'Location permission was denied. Enable it in your browser settings or choose a city.', locationFailed: 'Could not get your location. Try again or choose a city.',
  searchCity: 'Search city or country', useMyLocation: 'Use my current location (GPS)', manualCoords: 'Enter coordinates manually', latitude: 'Latitude', longitude: 'Longitude', placeName: 'Place name (optional)', save: 'Save', invalidCoords: 'Please enter valid coordinates', noResults: 'No results',
  back: 'Back', general: 'General', language: 'Language', theme: 'Theme', theme_auto: 'Auto', theme_light: 'Light', theme_dark: 'Dark',
  time24: '24-hour time', keepAwake: 'Keep screen on', keepAwakeHint: 'Useful to hear the Adhan on time while the app is open',
  location: 'Location', notSet: 'Not set', src_gps: 'GPS', src_city: 'City', src_manual: 'Manual', updateGps: 'Update by GPS',
  prayerCalc: 'Prayer calculation', calcMethod: 'Calculation method', autoMethod: 'Automatic', fajrAngle: 'Fajr angle', ishaAngle: 'Isha angle', asrMethod: 'Asr juristic method',
  highLat: 'High latitude rule', hl_angle: 'Angle-based (recommended)', hl_middle: 'Middle of the night', hl_seventh: 'One-seventh of the night', hl_none: 'None',
  ramadanIsha: 'Isha 120 min after Maghrib in Ramadan', adjustMinutes: 'Fine-tune (minutes)', adjustHint: 'Match your local mosque', iqamaAfter: 'Iqama after Adhan (minutes)', minutes: 'min', hijriAdj: 'Hijri date adjustment (days)',
  alertsSounds: 'Adhan, alerts & sounds', adhanVoice: 'Adhan voice', fajrVoice: 'Fajr Adhan voice', customSound: 'Custom sound file', customSaved: 'Custom sound saved', fileTooBig: 'File is too large (max 25 MB)', volume: 'Adhan volume',
  preReminder: 'Reminder before Adhan', minBefore: '{m} minutes before', off: 'Off', iqamaAlert: 'Iqama alert', athkarReminder: 'Morning & evening Athkar reminder', kahfReminder: 'Friday: Surah Al-Kahf reminder',
  testAlert: 'Test Adhan & notification', testBody: 'This is how your Adhan alert will look.', alertsNote: 'Web apps can alert you while the app is open (even in the background). Install it to your home screen for the best experience. On iPhone, Safari pauses sounds when it is in the background.',
  notifUnsupported: 'This browser does not support notifications.', notifGranted: 'Notifications allowed', notifDenied: 'Notifications blocked — enable them in browser settings', notifDefault: 'Notifications not allowed yet',
  quranSettings: 'Quran', showTranslation: 'Show translation', translation: 'Translation', quranFont: 'Quran font', systemFont: 'System font', fontSize: 'Font size', ayahReciter: 'Reciter for ayah-by-ayah', downloadsManager: 'Offline downloads',
  compassOffset: 'Compass correction', compassOffsetHint: 'Only if your compass is consistently off',
  backup: 'Backup', exportData: 'Export', importData: 'Import', imported: 'Data imported', importError: 'Invalid backup file', resetApp: 'Reset app', resetConfirm: 'This deletes all settings, bookmarks and downloads on this device.', reset: 'Reset', cancel: 'Cancel',
  aboutText: 'Prayer times are calculated on your device. Quran text: Tanzil (Uthmani) via AlQuran.cloud. Recitations: mp3quran.net & Islamic Network. May Allah accept from us and you.',
  quranText: 'Quran text', quranArabic: 'Quran — Arabic (Uthmani)', tafsirMuyassar: 'Tafsir Al-Muyassar', availableOffline: 'Available offline', notDownloaded: 'Not downloaded', delete: 'Delete', download: 'Download', downloading: 'Downloading…',
  deleteConfirm: 'Delete this download from your device?', downloadDone: 'Download complete', downloadFailed: 'Download failed — check your connection', needInternet: 'An internet connection is needed for this',
  audioDownloads: 'Downloaded recitations', noAudioDownloads: 'No recitations downloaded yet.', downloadRecitations: 'Download recitations', storageUsed: 'Storage used', adhanSound: 'Adhan',
  surahs: 'Surahs', juz: 'Juz', search: 'Search', bookmarks: 'Bookmarks', filterSurah: 'Find a surah by name or number', ayahs: 'ayahs', ayah: 'Ayah', page: 'Page',
  mushafMode: 'Mushaf (pages)', khatma: 'Khatma plan', quranOfflineReady: 'The whole Quran is saved on this device — works offline', downloadQuranTitle: 'Save the Quran for offline use', downloadQuranBody: 'Downloads the complete Arabic text (about 5 MB) so you can read without internet.', quranReadyOffline: 'Quran saved — available offline',
  searchQuran: 'Search the Quran', searchPlaceholder: 'Arabic word or translation text', searchHint: 'Type at least 2 letters. Arabic search ignores diacritics.', searchNeedsDownload: 'Search works on the downloaded Quran. Download it first.', resultsCount: '{n} results',
  noBookmarks: 'No bookmarks yet. Tap any ayah to bookmark it.', bookmarkAdded: 'Bookmark added', bookmarkRemoved: 'Bookmark removed',
  playFromHere: 'Play from here', playThisAyah: 'Repeat this ayah', bookmark: 'Bookmark', removeBookmark: 'Remove bookmark', tafsir: 'Tafsir', copy: 'Copy', share: 'Share', markLastRead: 'Mark as last read', openInMushaf: 'Open in Mushaf', copied: 'Copied', savedLastRead: 'Saved as last read',
  tafsirOffline: 'Tafsir is not downloaded. Connect to the internet or download it in Offline downloads.', loadError: 'Something went wrong while loading.', surahOffline: 'This surah is not saved yet and you are offline. Open it once online, or download the Quran.', retry: 'Retry', translationOffline: 'Translation not available offline',
  sajda: 'Prostration (Sajdah)', play: 'Play', options: 'Options', listenTo: 'Listen to', ayahByAyahHighlight: 'Ayah by ayah (follow along)', fullSurahReciter: 'Full surah recitation', readingOptions: 'Reading options',
  goToPage: 'Go to page', go: 'Go', nextPage: 'Next', prevPage: 'Previous', pageOffline: 'This page is not available offline yet. Download the Quran to read in Mushaf mode offline.',
  reciter: 'Reciter', chooseSurah: 'Choose a surah', downloadAll: 'Download all', downloadedCount: '{n} surahs offline', offline: 'offline', notAvailable: 'N/A', deleted: 'Deleted', allDownloaded: 'All surahs are already downloaded',
  downloadAllWarn: 'This will download {n} surahs (several hundred MB). Use Wi-Fi.', start: 'Start', chooseReciter: 'Choose reciter', searchReciter: 'Search reciter', surahsCount: 'surahs',
  repeat: 'Repeat', repeat_none: 'Repeat off', repeat_all: 'Repeat surah', repeat_one: 'Repeat ayah / track', sleepTimer: 'Sleep timer', minutesN: '{m} min', autoNext: 'Continue to next surah', sleepSet: 'Stops in {m} minutes', sleepIn: 'Sleep in {m} min', sleepDone: 'Sleep timer: playback stopped',
  surahPrefix: 'Surah', surahNotAvailable: 'This reciter does not have this surah', audioError: 'Could not play audio', audioOffline: 'You are offline — download this recitation to listen offline', tapToPlay: 'Tap play to start audio', ayahByAyah: 'Ayah by ayah', loading: 'Loading…',
  qiblaDirection: 'Qibla Direction', compassTapStart: 'Tap “Start compass” and allow motion access', startCompass: 'Start compass', facingQibla: 'You are facing the Qibla', qiblaAngle: 'Qibla', yourHeading: 'Heading', turn: 'Turn', right: 'right', left: 'left',
  kmToMakkah: 'km to Makkah', compassTips: 'How to get an accurate Qibla', tip1: 'Hold your phone flat (screen facing up), away from metal objects, magnets, cars and electronics.', tip2: 'If the reading jumps, calibrate: move the phone in a figure-8 motion several times.', tip3: 'Turn until the Kaaba icon is at the top pointer — the ring turns green and the phone vibrates.', tip4: 'Cross-check with the sun: the app tells you the angle between the sun and the Qibla.',
  calibrate: 'Calibrate: move your phone in a figure-8', holdFlat: 'Hold your phone flat', rotateToKaaba: 'Turn until the Kaaba is at the top', compassNoData: 'Waiting for compass…', compassStarting: 'Starting compass…',
  compassDenied: 'Motion access was denied. Allow it in Settings › Safari › Motion & Orientation, then reload.', noCompass: 'No compass sensor detected on this device. Use the Qibla angle from true north, or the sun guide below.', compassRelativeOnly: 'This browser does not provide a true compass heading. Try Chrome (Android) or Safari (iPhone), or use the sun guide below.',
  sunCheck: 'The Qibla is {a}° to the {side} of the sun right now.', rightOfSun: 'right', leftOfSun: 'left', sunBelow: 'The sun is below the horizon — the sun guide is available during daytime.',
  athkar: 'Athkar', quranDuas: 'Duas from the Quran', narratedBy: 'Source:', quranTextNeeded: 'Open once online or download the Quran to show this text', athkarComplete: 'Masha Allah! All athkar completed',
  more: 'More', listenDesc: 'Recitations by famous reciters', tasbihDesc: 'Digital tasbih counter', namesDesc: 'Al-Asma al-Husna with meanings', duasDesc: 'Supplications from the Quran', calendarDesc: 'Hijri dates & Islamic occasions',
  timetable: 'Monthly timetable', timetableDesc: 'Prayer times for the whole month', khatmaDesc: 'Finish the Quran on schedule', zakat: 'Zakat calculator', zakatDesc: 'Calculate your Zakat', dateConverter: 'Date converter', converterDesc: 'Hijri ⇄ Gregorian',
  bookmarksDesc: 'Your saved ayahs', searchDesc: 'Search words in the Quran', downloadsDesc: 'Manage offline content', settingsDesc: 'Prayer, alerts, language', nearbyMosques: 'Nearby mosques', nearbyDesc: 'Open the map (online)',
  installHint: 'Tip: add Muslim to your home screen from the browser menu to use it like an app, fully offline.',
  count: 'Count', custom: 'Custom', customDhikr: 'Your dhikr', enterDhikr: 'Write your dhikr', rounds: 'Rounds', today: 'Today', allTime: 'All time', sound: 'Sound', vibration: 'Vibration', tasbihHint: 'Tip: on a computer press Space to count.', roundDone: 'Round complete',
  occasion: 'Occasion', whiteDays: 'White days (13–15)', todayHijri: 'Today', todayShort: 'Today', daysLeft: 'days', upcomingEvents: 'Upcoming occasions', hijriNote: 'Hijri dates follow the Umm al-Qura calendar and may differ by a day based on moon sighting in your country. Adjust in Settings.',
  ev_newYear: 'Islamic New Year', ev_tasua: "Tasu'a (9 Muharram)", ev_ashura: 'Day of Ashura', ev_mawlid: "12 Rabi' al-Awwal (Mawlid)", ev_isra: "Isra' & Mi'raj (27 Rajab)", ev_midShaban: "Mid-Sha'ban", ev_ramadan: 'First day of Ramadan', ev_lastTen: 'Last ten nights of Ramadan', ev_qadr: 'Night 27 of Ramadan', ev_eidFitr: 'Eid al-Fitr', ev_dhulHijjah: 'First 10 days of Dhul-Hijjah', ev_tarwiyah: 'Day of Tarwiyah', ev_arafah: 'Day of Arafah', ev_eidAdha: 'Eid al-Adha', ev_tashreeq: 'Days of Tashreeq',
  day: 'Day', print: 'Print', khatmaStart: 'Start a Khatma', khatmaBody: 'Choose how many days you want to complete the whole Quran in. We will split the 604 pages for you.', khatmaPagesNote: 'Based on the Madani Mushaf (604 pages).', daysWord: 'days',
  dayN: 'Day {n} of {t}', todaysPortion: "Today's portion", pagesRange: 'pages {a}–{b}', behindDays: '{n} day(s) behind — you can catch up!', startReading: 'Read', markDone: 'Mark done', doneToday: 'Done ✓', khatmaComplete: 'Khatma completed!', resetKhatma: 'Delete this Khatma plan?',
  currency: 'Currency', zCash: 'Cash & bank balances', zGoldG: 'Gold', zGoldPrice: 'Gold price / gram', zSilverG: 'Silver', zSilverPrice: 'Silver price / gram', zInvest: 'Investments & trade goods', zReceivable: 'Money owed to you', zDebts: 'Debts due now',
  grams24: '(grams, 24k)', grams: '(grams)', nisabBasis: 'Nisab basis', gold85: 'Gold 85 g', silver595: 'Silver 595 g', enterPrice: 'Enter the gold/silver price per gram to know the nisab.', totalAssets: 'Total assets', netWealth: 'Net zakatable wealth', nisab: 'Nisab', zakatDue: 'Zakat due (2.5%)', belowNisab: 'Below nisab — no Zakat due',
  zakatNote: 'Zakat is due on wealth that reaches the nisab and is held for one lunar year. For complex cases please consult a scholar.',
  gregToHijri: 'Gregorian → Hijri', hijriToGreg: 'Hijri → Gregorian', invalidDate: 'Invalid date',
  adhanNowTitle: 'It is time for {p}', adhanNowBody: 'Hayya ‘ala as-Salah — time for {p} prayer', iqamaNowTitle: 'Iqama — {p}', iqamaNowBody: 'The prayer is about to start', preTitle: '{p} in {m} minutes', preBody: 'Prepare for the prayer — make wudu', stopAdhan: 'Stop Adhan', ok: 'OK', duaAfterAdhan: 'Dua after the Adhan',
  sunriseTitle: 'Sunrise', sunriseBody: 'The time for Fajr has ended', athkarMorningTitle: 'Morning Athkar', athkarEveningTitle: 'Evening Athkar', athkarRemBody: 'A moment of remembrance — open your athkar', kahfTitle: 'Friday — Surah Al-Kahf', kahfBody: 'Read Surah Al-Kahf and send blessings upon the Prophet ﷺ',
  updateReady: 'Muslim was updated to the latest version', openInQuran: 'Open in Quran'
};

const ar = {
  appName: 'مسلم', tagline: 'قرآن · صلاة · قبلة',
  tabHome: 'الرئيسية', tabQuran: 'القرآن', tabQibla: 'القبلة', tabAthkar: 'الأذكار', tabMore: 'المزيد',
  offlineMode: 'وضع عدم الاتصال — كل ما حمّلته يعمل',
  p_fajr: 'الفجر', p_sunrise: 'الشروق', p_dhuhr: 'الظهر', p_asr: 'العصر', p_maghrib: 'المغرب', p_isha: 'العشاء', p_jumuah: 'الجمعة',
  prayer: 'الصلاة', adhan: 'الأذان', iqama: 'الإقامة', nextPrayer: 'الصلاة القادمة', untilAdhan: 'على أذان {p}',
  iqamaIn: 'إقامة صلاة {p} بعد', imsak: 'الإمساك', midnight: 'منتصف الليل', lastThird: 'الثلث الأخير',
  ramadanKareem: 'رمضان كريم', suhoorEnds: 'نهاية السحور', iftar: 'الإفطار', suhoorLeft: 'ينتهي السحور بعد', iftarLeft: 'الإفطار بعد', fastComplete: 'تقبّل الله صيامكم',
  qibla: 'القبلة', quran: 'القرآن', continueReading: 'متابعة القراءة', morningAthkar: 'أذكار الصباح', eveningAthkar: 'أذكار المساء',
  tasbih: 'المسبحة', listen: 'الاستماع', calendar: 'التقويم الهجري', duas: 'الأدعية', names99: 'أسماء الله الحسنى', ayahOfDay: 'آية اليوم',
  settings: 'الإعدادات', notifications: 'التنبيهات', alertOn: 'تم تفعيل تنبيه {p}', alertOff: 'تم إيقاف تنبيه {p}',
  asrHanafi: 'العصر: حنفي', asrStandard: 'العصر: الجمهور (شافعي، مالكي، حنبلي)',
  needLocation: 'حدّد موقعك', needLocationBody: 'تُحسب مواقيت الصلاة واتجاه القبلة حسب موقعك، ولا يغادر موقعك جهازك أبداً.',
  enableLocation: 'تفعيل الموقع', chooseCity: 'اختيار مدينة', setLocation: 'تحديد الموقع',
  welcomeTitle: 'السلام عليكم', welcomeBody: 'مرحباً بك في تطبيق مسلم — القرآن الكريم، ومواقيت صلاة دقيقة مع الأذان والإقامة، وبوصلة القبلة، والأذكار. يعمل بدون إنترنت.',
  locationPrivacy: 'يُستخدم موقعك على جهازك فقط لحساب مواقيت الصلاة والقبلة.',
  notifTitle: 'تنبيهات الأذان', notifBody: 'اسمح بالإشعارات لتصلك تنبيهات الأذان والإقامة. أبقِ التطبيق مفتوحاً في المتصفح لسماع صوت الأذان.',
  allowNotifications: 'السماح بالإشعارات', later: 'لاحقاً', allow: 'سماح',
  locating: 'جارٍ تحديد موقعك…', locationSet: 'تم تحديد الموقع: {n}', locationDenied: 'تم رفض إذن الموقع. فعّله من إعدادات المتصفح أو اختر مدينة.', locationFailed: 'تعذّر تحديد موقعك. حاول مرة أخرى أو اختر مدينة.',
  searchCity: 'ابحث عن مدينة أو دولة', useMyLocation: 'استخدام موقعي الحالي (GPS)', manualCoords: 'إدخال الإحداثيات يدوياً', latitude: 'خط العرض', longitude: 'خط الطول', placeName: 'اسم المكان (اختياري)', save: 'حفظ', invalidCoords: 'أدخل إحداثيات صحيحة', noResults: 'لا توجد نتائج',
  back: 'رجوع', general: 'عام', language: 'اللغة', theme: 'المظهر', theme_auto: 'تلقائي', theme_light: 'فاتح', theme_dark: 'داكن',
  time24: 'نظام ٢٤ ساعة', keepAwake: 'إبقاء الشاشة مضاءة', keepAwakeHint: 'مفيد لسماع الأذان في وقته أثناء فتح التطبيق',
  location: 'الموقع', notSet: 'غير محدد', src_gps: 'GPS', src_city: 'مدينة', src_manual: 'يدوي', updateGps: 'تحديث عبر GPS',
  prayerCalc: 'حساب المواقيت', calcMethod: 'طريقة الحساب', autoMethod: 'تلقائي', fajrAngle: 'زاوية الفجر', ishaAngle: 'زاوية العشاء', asrMethod: 'المذهب في العصر',
  highLat: 'قاعدة خطوط العرض العليا', hl_angle: 'حسب الزاوية (مستحسن)', hl_middle: 'منتصف الليل', hl_seventh: 'سُبع الليل', hl_none: 'بدون',
  ramadanIsha: 'العشاء بعد المغرب بـ١٢٠ دقيقة في رمضان', adjustMinutes: 'تعديل دقيق (بالدقائق)', adjustHint: 'لمطابقة مسجدك', iqamaAfter: 'الإقامة بعد الأذان (بالدقائق)', minutes: 'د', hijriAdj: 'تعديل التاريخ الهجري (أيام)',
  alertsSounds: 'الأذان والتنبيهات والأصوات', adhanVoice: 'صوت الأذان', fajrVoice: 'صوت أذان الفجر', customSound: 'ملف صوتي خاص', customSaved: 'تم حفظ الصوت الخاص', fileTooBig: 'الملف كبير جداً (الحد ٢٥ ميجابايت)', volume: 'مستوى صوت الأذان',
  preReminder: 'تذكير قبل الأذان', minBefore: 'قبل {m} دقائق', off: 'إيقاف', iqamaAlert: 'تنبيه الإقامة', athkarReminder: 'تذكير أذكار الصباح والمساء', kahfReminder: 'الجمعة: تذكير بسورة الكهف',
  testAlert: 'تجربة الأذان والإشعار', testBody: 'هكذا سيظهر تنبيه الأذان.', alertsNote: 'تطبيقات الويب تنبّهك ما دام التطبيق مفتوحاً (حتى في الخلفية). ثبّته على الشاشة الرئيسية لأفضل تجربة. في الآيفون يوقف Safari الأصوات عندما يكون في الخلفية.',
  notifUnsupported: 'هذا المتصفح لا يدعم الإشعارات.', notifGranted: 'الإشعارات مسموحة', notifDenied: 'الإشعارات محظورة — فعّلها من إعدادات المتصفح', notifDefault: 'لم يتم السماح بالإشعارات بعد',
  quranSettings: 'القرآن', showTranslation: 'إظهار الترجمة', translation: 'الترجمة', quranFont: 'خط المصحف', systemFont: 'خط النظام', fontSize: 'حجم الخط', ayahReciter: 'القارئ (آية بآية)', downloadsManager: 'التحميلات للاستخدام دون إنترنت',
  compassOffset: 'تصحيح البوصلة', compassOffsetHint: 'فقط إذا كانت البوصلة منحرفة دائماً',
  backup: 'النسخ الاحتياطي', exportData: 'تصدير', importData: 'استيراد', imported: 'تم الاستيراد', importError: 'ملف غير صالح', resetApp: 'إعادة ضبط التطبيق', resetConfirm: 'سيتم حذف جميع الإعدادات والعلامات والتحميلات على هذا الجهاز.', reset: 'إعادة ضبط', cancel: 'إلغاء',
  aboutText: 'تُحسب مواقيت الصلاة على جهازك. نص القرآن: تنزيل (الرسم العثماني) عبر AlQuran.cloud. التلاوات: mp3quran.net و Islamic Network. تقبّل الله منا ومنكم.',
  quranText: 'نص القرآن', quranArabic: 'القرآن الكريم — الرسم العثماني', tafsirMuyassar: 'التفسير الميسر', availableOffline: 'متاح دون إنترنت', notDownloaded: 'غير محمّل', delete: 'حذف', download: 'تحميل', downloading: 'جارٍ التحميل…',
  deleteConfirm: 'حذف هذا التحميل من جهازك؟', downloadDone: 'اكتمل التحميل', downloadFailed: 'فشل التحميل — تحقق من الاتصال', needInternet: 'يلزم الاتصال بالإنترنت لهذا',
  audioDownloads: 'التلاوات المحمّلة', noAudioDownloads: 'لم يتم تحميل أي تلاوة بعد.', downloadRecitations: 'تحميل التلاوات', storageUsed: 'المساحة المستخدمة', adhanSound: 'الأذان',
  surahs: 'السور', juz: 'الجزء', search: 'بحث', bookmarks: 'العلامات', filterSurah: 'ابحث عن سورة بالاسم أو الرقم', ayahs: 'آية', ayah: 'آية', page: 'صفحة',
  mushafMode: 'المصحف (صفحات)', khatma: 'خطة الختمة', quranOfflineReady: 'القرآن كاملاً محفوظ على جهازك — يعمل دون إنترنت', downloadQuranTitle: 'احفظ القرآن للقراءة دون إنترنت', downloadQuranBody: 'يحمّل النص العربي كاملاً (حوالي ٥ ميجابايت) لتقرأ دون اتصال.', quranReadyOffline: 'تم حفظ القرآن — متاح دون إنترنت',
  searchQuran: 'البحث في القرآن', searchPlaceholder: 'كلمة عربية أو نص من الترجمة', searchHint: 'اكتب حرفين على الأقل. البحث لا يتأثر بالتشكيل.', searchNeedsDownload: 'البحث يعمل على القرآن المحمّل. حمّله أولاً.', resultsCount: '{n} نتيجة',
  noBookmarks: 'لا توجد علامات بعد. اضغط على أي آية لحفظها.', bookmarkAdded: 'تمت إضافة العلامة', bookmarkRemoved: 'تمت إزالة العلامة',
  playFromHere: 'تشغيل من هنا', playThisAyah: 'تكرار هذه الآية', bookmark: 'حفظ علامة', removeBookmark: 'إزالة العلامة', tafsir: 'التفسير', copy: 'نسخ', share: 'مشاركة', markLastRead: 'تعيين كآخر قراءة', openInMushaf: 'فتح في المصحف', copied: 'تم النسخ', savedLastRead: 'تم الحفظ كآخر قراءة',
  tafsirOffline: 'التفسير غير محمّل. اتصل بالإنترنت أو حمّله من صفحة التحميلات.', loadError: 'حدث خطأ أثناء التحميل.', surahOffline: 'هذه السورة غير محفوظة وأنت غير متصل. افتحها مرة مع الإنترنت أو حمّل القرآن.', retry: 'إعادة المحاولة', translationOffline: 'الترجمة غير متاحة دون إنترنت',
  sajda: 'موضع سجدة', play: 'تشغيل', options: 'خيارات', listenTo: 'الاستماع إلى', ayahByAyahHighlight: 'آية بآية (مع التظليل)', fullSurahReciter: 'تلاوة السورة كاملة', readingOptions: 'خيارات القراءة',
  goToPage: 'الذهاب إلى صفحة', go: 'اذهب', nextPage: 'التالية', prevPage: 'السابقة', pageOffline: 'هذه الصفحة غير متاحة دون إنترنت بعد. حمّل القرآن لقراءة المصحف دون اتصال.',
  reciter: 'القارئ', chooseSurah: 'اختر سورة', downloadAll: 'تحميل الكل', downloadedCount: '{n} سورة دون إنترنت', offline: 'محمّلة', notAvailable: 'غير متوفرة', deleted: 'تم الحذف', allDownloaded: 'جميع السور محمّلة بالفعل',
  downloadAllWarn: 'سيتم تحميل {n} سورة (مئات الميجابايت). استخدم شبكة Wi-Fi.', start: 'ابدأ', chooseReciter: 'اختر القارئ', searchReciter: 'ابحث عن قارئ', surahsCount: 'سورة',
  repeat: 'تكرار', repeat_none: 'التكرار متوقف', repeat_all: 'تكرار السورة', repeat_one: 'تكرار الآية / المقطع', sleepTimer: 'مؤقت النوم', minutesN: '{m} دقيقة', autoNext: 'الانتقال للسورة التالية', sleepSet: 'سيتوقف بعد {m} دقيقة', sleepIn: 'إيقاف بعد {m} د', sleepDone: 'مؤقت النوم: توقف التشغيل',
  surahPrefix: 'سورة', surahNotAvailable: 'هذه السورة غير متوفرة لهذا القارئ', audioError: 'تعذّر تشغيل الصوت', audioOffline: 'أنت غير متصل — حمّل هذه التلاوة للاستماع دون إنترنت', tapToPlay: 'اضغط تشغيل لبدء الصوت', ayahByAyah: 'آية بآية', loading: 'جارٍ التحميل…',
  qiblaDirection: 'اتجاه القبلة', compassTapStart: 'اضغط «تشغيل البوصلة» واسمح بالوصول للحركة', startCompass: 'تشغيل البوصلة', facingQibla: 'أنت متجه نحو القبلة', qiblaAngle: 'القبلة', yourHeading: 'اتجاهك', turn: 'استدر', right: 'يميناً', left: 'يساراً',
  kmToMakkah: 'كم إلى مكة', compassTips: 'للحصول على قبلة دقيقة', tip1: 'ضع الهاتف مستوياً (الشاشة للأعلى) بعيداً عن المعادن والمغناطيس والسيارات والأجهزة الإلكترونية.', tip2: 'إذا اضطربت القراءة، قم بالمعايرة: حرّك الهاتف على شكل الرقم 8 عدة مرات.', tip3: 'استدر حتى تصبح الكعبة عند المؤشر العلوي — تتحول الدائرة للأخضر ويهتز الهاتف.', tip4: 'تحقق بالشمس: يخبرك التطبيق بالزاوية بين الشمس والقبلة.',
  calibrate: 'معايرة: حرّك هاتفك على شكل 8', holdFlat: 'ضع الهاتف بشكل مستوٍ', rotateToKaaba: 'استدر حتى تكون الكعبة في الأعلى', compassNoData: 'بانتظار البوصلة…', compassStarting: 'جارٍ تشغيل البوصلة…',
  compassDenied: 'تم رفض الوصول للحركة. اسمح به من الإعدادات › Safari › الحركة والاتجاه ثم أعد التحميل.', noCompass: 'لم يتم العثور على حساس بوصلة في هذا الجهاز. استخدم زاوية القبلة من الشمال الحقيقي، أو دليل الشمس بالأسفل.', compassRelativeOnly: 'هذا المتصفح لا يوفر اتجاه بوصلة حقيقي. جرّب Chrome (أندرويد) أو Safari (آيفون)، أو استخدم دليل الشمس.',
  sunCheck: 'القبلة الآن على بُعد {a}° إلى {side} الشمس.', rightOfSun: 'يمين', leftOfSun: 'يسار', sunBelow: 'الشمس تحت الأفق — دليل الشمس متاح نهاراً.',
  athkar: 'الأذكار', quranDuas: 'أدعية من القرآن', narratedBy: 'رواه', quranTextNeeded: 'افتحه مرة مع الإنترنت أو حمّل القرآن لعرض هذا النص', athkarComplete: 'ما شاء الله! أتممت الأذكار',
  more: 'المزيد', listenDesc: 'تلاوات لكبار القراء', tasbihDesc: 'مسبحة إلكترونية', namesDesc: 'الأسماء الحسنى ومعانيها', duasDesc: 'أدعية من القرآن الكريم', calendarDesc: 'التاريخ الهجري والمناسبات',
  timetable: 'إمساكية الشهر', timetableDesc: 'مواقيت الصلاة للشهر كاملاً', khatmaDesc: 'أتمّ القرآن وفق خطة', zakat: 'حاسبة الزكاة', zakatDesc: 'احسب زكاة مالك', dateConverter: 'محوّل التاريخ', converterDesc: 'هجري ⇄ ميلادي',
  bookmarksDesc: 'الآيات المحفوظة', searchDesc: 'ابحث عن كلمات في القرآن', downloadsDesc: 'إدارة المحتوى دون إنترنت', settingsDesc: 'الصلاة والتنبيهات واللغة', nearbyMosques: 'المساجد القريبة', nearbyDesc: 'فتح الخريطة (يتطلب إنترنت)',
  installHint: 'نصيحة: أضف «مسلم» إلى الشاشة الرئيسية من قائمة المتصفح لاستخدامه كتطبيق يعمل دون إنترنت.',
  count: 'عدّ', custom: 'مخصص', customDhikr: 'ذكرك الخاص', enterDhikr: 'اكتب ذكرك', rounds: 'الدورات', today: 'اليوم', allTime: 'الإجمالي', sound: 'صوت', vibration: 'اهتزاز', tasbihHint: 'نصيحة: على الكمبيوتر اضغط مفتاح المسافة للعد.', roundDone: 'اكتملت الدورة',
  occasion: 'مناسبة', whiteDays: 'الأيام البيض (١٣–١٥)', todayHijri: 'اليوم', todayShort: 'اليوم', daysLeft: 'يوم', upcomingEvents: 'المناسبات القادمة', hijriNote: 'التاريخ الهجري وفق تقويم أم القرى وقد يختلف بيوم حسب رؤية الهلال في بلدك. يمكنك تعديله من الإعدادات.',
  ev_newYear: 'رأس السنة الهجرية', ev_tasua: 'تاسوعاء (٩ محرم)', ev_ashura: 'يوم عاشوراء', ev_mawlid: '١٢ ربيع الأول (المولد النبوي)', ev_isra: 'الإسراء والمعراج (٢٧ رجب)', ev_midShaban: 'منتصف شعبان', ev_ramadan: 'أول أيام رمضان', ev_lastTen: 'العشر الأواخر من رمضان', ev_qadr: 'ليلة ٢٧ رمضان', ev_eidFitr: 'عيد الفطر', ev_dhulHijjah: 'العشر الأوائل من ذي الحجة', ev_tarwiyah: 'يوم التروية', ev_arafah: 'يوم عرفة', ev_eidAdha: 'عيد الأضحى', ev_tashreeq: 'أيام التشريق',
  day: 'اليوم', print: 'طباعة', khatmaStart: 'ابدأ ختمة', khatmaBody: 'اختر عدد الأيام التي تريد ختم القرآن فيها، وسنقسّم الـ٦٠٤ صفحات لك.', khatmaPagesNote: 'حسب مصحف المدينة (٦٠٤ صفحات).', daysWord: 'يوماً',
  dayN: 'اليوم {n} من {t}', todaysPortion: 'ورد اليوم', pagesRange: 'الصفحات {a}–{b}', behindDays: 'متأخر {n} يوم — يمكنك التعويض!', startReading: 'اقرأ', markDone: 'تم الورد', doneToday: 'تم ✓', khatmaComplete: 'تمت الختمة!', resetKhatma: 'حذف خطة الختمة؟',
  currency: 'العملة', zCash: 'النقد والأرصدة البنكية', zGoldG: 'الذهب', zGoldPrice: 'سعر غرام الذهب', zSilverG: 'الفضة', zSilverPrice: 'سعر غرام الفضة', zInvest: 'الاستثمارات وعروض التجارة', zReceivable: 'ديون لك عند الآخرين', zDebts: 'ديون حالّة عليك',
  grams24: '(غرام، عيار ٢٤)', grams: '(غرام)', nisabBasis: 'أساس النصاب', gold85: 'ذهب ٨٥ غ', silver595: 'فضة ٥٩٥ غ', enterPrice: 'أدخل سعر غرام الذهب/الفضة لمعرفة النصاب.', totalAssets: 'إجمالي الأصول', netWealth: 'صافي المال الزكوي', nisab: 'النصاب', zakatDue: 'الزكاة الواجبة (٢٫٥٪)', belowNisab: 'دون النصاب — لا زكاة',
  zakatNote: 'تجب الزكاة في المال الذي بلغ النصاب وحال عليه الحول الهجري. للحالات المعقدة يُرجى سؤال أهل العلم.',
  gregToHijri: 'ميلادي ← هجري', hijriToGreg: 'هجري ← ميلادي', invalidDate: 'تاريخ غير صالح',
  adhanNowTitle: 'حان الآن موعد أذان {p}', adhanNowBody: 'حيّ على الصلاة — حان وقت صلاة {p}', iqamaNowTitle: 'إقامة صلاة {p}', iqamaNowBody: 'أقيمت الصلاة', preTitle: '{p} بعد {m} دقائق', preBody: 'استعد للصلاة — توضأ', stopAdhan: 'إيقاف الأذان', ok: 'حسناً', duaAfterAdhan: 'الدعاء بعد الأذان',
  sunriseTitle: 'الشروق', sunriseBody: 'انتهى وقت صلاة الفجر', athkarMorningTitle: 'أذكار الصباح', athkarEveningTitle: 'أذكار المساء', athkarRemBody: 'لحظة ذكر — افتح أذكارك', kahfTitle: 'الجمعة — سورة الكهف', kahfBody: 'اقرأ سورة الكهف وأكثر من الصلاة على النبي ﷺ',
  updateReady: 'تم تحديث التطبيق إلى أحدث إصدار', openInQuran: 'فتح في المصحف'
};

import { EXTRA } from './i18n-extra.js';
Object.assign(en, EN2, EN3, EN4, EN_OWNER, EN_MOSQ, EN_FIX, EN_UI, EN_FEAT); Object.assign(ar, AR2, AR3, AR4, AR_OWNER, AR_MOSQ, AR_FIX, AR_UI, AR_FEAT);
const dicts = { en, ar, ...EXTRA };
export const LANGS = [
  { code: 'ar', name: 'العربية', en: 'Arabic', rtl: true },
  { code: 'en', name: 'English', en: 'English' },
  { code: 'ur', name: 'اردو', en: 'Urdu', rtl: true },
  { code: 'id', name: 'Bahasa Indonesia', en: 'Indonesian' },
  { code: 'tr', name: 'Türkçe', en: 'Turkish' },
  { code: 'fr', name: 'Français', en: 'French' },
  { code: 'bn', name: 'বাংলা', en: 'Bengali' },
  { code: 'ms', name: 'Bahasa Melayu', en: 'Malay' },
  { code: 'fa', name: 'فارسی', en: 'Persian' },
  { code: 'ru', name: 'Русский', en: 'Russian' },
  { code: 'es', name: 'Español', en: 'Spanish' },
  { code: 'de', name: 'Deutsch', en: 'German' },
  { code: 'hi', name: 'हिन्दी', en: 'Hindi' },
  { code: 'sw', name: 'Kiswahili', en: 'Swahili' },
  { code: 'so', name: 'Soomaali', en: 'Somali' }
];
export const isRtl = (l = settings.lang) => !!(LANGS.find(x => x.code === l) || {}).rtl;
export function t(key, vars) {
  const d = dicts[settings.lang] || en;
  let s = d[key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return s;
}
/** Count-aware text: uses key_one / key_two / key_few / key_many when the language needs them (e.g. Arabic), else key */
export function tp(key, count, vars = {}) {
  let cat = 'other'; try { cat = new Intl.PluralRules(settings.lang).select(count); } catch (e) { }
  const d = dicts[settings.lang] || en, k = key + '_' + cat;
  let s = d[k] ?? d[key] ?? en[k] ?? en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, x) => vars[x] ?? '');
}
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
}
export const _dicts = dicts;
