/* ערבית מבצעית — phrase content.
   Order = rank: most important and simplest first. New phrases are appended in
   rank order; `id` is permanent (progress is keyed by it) and never renumbered.

   Fields:
     id    permanent integer id
     he    the Hebrew prompt (shown, spoken by the Hebrew voice)
     tr    Hebrew-letter transliteration with full niqqud (shown). ق is written ק.
           Doubling is a dagesh, except on ר ח ע א ה and פ: there '+' goes
           before the letter (קַ+רִב) and the app shows that letter in bold.
     ar    the Arabic in Arabic script: NOT shown, kept as the reference spelling
     say   what the Arabic voice actually reads: Arabic script with vowel marks,
           respelled as pronounced where the voice would get it wrong (ق → ء)
     audio optional path to the owner's own recording. Without it the app plays
           audio/<id>.mp3, recorded from `say` by tools/make_audio.py in the
           chosen voice (Microsoft Syrian, ar-SY-LaithNeural). If that file is
           missing, the phone's own Arabic voice reads `say`.
     cat   category label (shown above the card)
     links word alignment: [[hebrew word indexes], [transliteration word indexes]],
           counted on the space-separated words of `he` and `tr`.
           Tapping either side highlights the other. */

// Bump when files in audio/ are re-recorded, so phones fetch the new ones.
var AUDIO_V = 3;

var PHRASES = [
  { id: 1, cat: 'שליטה',
    he: 'ידיים למעלה!', tr: 'אִרְפַע אִידֵיכּ',
    ar: 'ارفع ايديك', say: 'إِرْفَع إيدَيْك',
    links: [[[0], [1]], [[1], [0]]] },

  { id: 2, cat: 'שליטה',
    he: 'אל תזוז!', tr: 'מָא תִתְחַ+רַכִּשׁ',
    ar: 'ما تتحرّكش', say: 'ما تِتْحَرَّكِش',
    links: [[[0], [0]], [[1], [1]]] },

  { id: 3, cat: 'שליטה',
    he: 'תראה לי את הידיים.', tr: 'פַרְג\'ִינִי אִידֵיכּ',
    ar: 'فرجيني ايديك', say: 'فَرْجيني إيدَيْك',
    links: [[[0, 1], [0]], [[2, 3], [1]]] },

  { id: 4, cat: 'רכב',
    he: 'תעצור את הרכב.', tr: 'וַקִּף אִסַּיָּארַה',
    ar: 'وقّف السيارة', say: 'وَئِّف السَّيّارة',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 5, cat: 'רכב',
    he: 'תכבה את המנוע.', tr: 'אִטְפִי אִלְמוֹטוֹר',
    ar: 'اطفي الموتور', say: 'اِطْفي المُوتُور',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 6, cat: 'זיהוי',
    he: 'תעודת זהות, בבקשה.', tr: 'אִלְהַווִיֶּה, לַאוּ סַמַחְת',
    ar: 'الهوية، لو سمحت', say: 'الهَوِيِّة، لَو سَمَحْت',
    links: [[[0, 1], [0]], [[2], [1, 2]]] },

  { id: 7, cat: 'רכב',
    he: 'תצא מהרכב לאט.', tr: 'אִנְזַל מִן אִסַּיָּארַה עַלַא מַהְלַכּ',
    ar: 'انزل من السيارة على مهلك', say: 'اِنْزَل مِن السَّيّارا عَلى مَهْلَك',
    links: [[[0], [0]], [[1], [1, 2]], [[2], [3, 4]]] },

  { id: 8, cat: 'שליטה',
    he: 'תסתובב.', tr: 'לִף',
    ar: 'لفّ', say: 'لِفّ',
    links: [[[0], [0]]] },

  { id: 9, cat: 'תקשורת',
    he: 'תחכה כאן.', tr: 'אִסְתַנַּא הוּן',
    ar: 'استنّى هون', say: 'اِسْتَنّى هُون',
    links: [[[0], [0]], [[1], [1]]] },

  { id: 10, cat: 'תקשורת',
    he: 'בוא הנה.', tr: 'תַעַאל לַהוּן',
    ar: 'تعال لهون', say: 'تَعال لَهُون',
    links: [[[0], [0]], [[1], [1]]] },

  { id: 11, cat: 'רכב',
    he: 'תשים את המפתחות על הגג.', tr: 'חֻטּ אִלְמַפַאתִיח פוֹק אִסַּיָּארַה',
    ar: 'حطّ المفاتيح فوق السيارة', say: 'حُطّ المَفاتيح فوء السَّيّارة',
    links: [[[0], [0]], [[1, 2], [1]], [[3, 4], [2, 3]]] },

  { id: 12, cat: 'חיפוש',
    he: 'תרים את החולצה.', tr: 'אִרְפַע אִלְבְּלוּזֵה',
    ar: 'ارفع البلوزة', say: 'إِرْفَع البْلوزِة',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 14, cat: 'שליטה',
    he: 'תעמוד שם ותישאר במקום.', tr: 'אוּקַף הְנַאכּ וּח\'ַלִּיכּ מַחַלַּכּ',
    ar: 'اوقف هناك وخلّيك محلّك', say: 'أوئَف هْناك وْخَلّيك مَحَلَّك',
    links: [[[0], [0]], [[1], [1]], [[2], [2]], [[3], [3]]] },

  { id: 15, cat: 'תקשורת',
    he: 'תחזור אחורה.', tr: 'אִרְג\'ַע לַווַרַא',
    ar: 'ارجع لورا', say: 'إِرْجَع لَوَرا',
    links: [[[0], [0]], [[1], [1]]] },

  { id: 16, cat: 'תקשורת',
    he: 'אתה מדבר עברית?', tr: 'בְּתִחְכִּי עִבְרַאנִי?',
    ar: 'بتحكي عبراني؟', say: 'بْتِحْكي عِبْراني؟',
    links: [[[0, 1], [0]], [[2], [1]]] },

  { id: 17, cat: 'תקשורת',
    he: 'תירגע.', tr: 'אִהְדַא',
    ar: 'اهدا', say: 'إِهْدا',
    links: [[[0], [0]]] },

  { id: 18, cat: 'תקשורת',
    he: 'אני לא מבין.', tr: 'מִשׁ פַאהֵם',
    ar: 'مش فاهم', say: 'مِش فاهِم',
    links: [[[1], [0]], [[0, 2], [1]]] },

  { id: 19, cat: 'רכב',
    he: 'תוריד את החלון.', tr: 'נַזִּל אִשֻּׁבַּאכּ',
    ar: 'نزّل الشبّاك', say: 'نَزِّل الشُّبّاك',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 20, cat: 'רכב',
    he: 'תפתח את תא המטען.', tr: 'אִפְתַח אִצַּנְדוּק',
    ar: 'افتح الصندوق', say: 'إِفْتَح الصَّنْدوء',
    links: [[[0], [0]], [[1, 2, 3], [1]]] },

  { id: 21, cat: 'זיהוי',
    he: 'מה השם שלך?', tr: 'שוּ אִסְמַכּ?',
    ar: 'شو اسمك؟', say: 'شو إِسْمَك؟',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 22, cat: 'רכב',
    he: 'יש נשק ברכב?', tr: 'פִי סִלַאח בִּסַּיָּארַה?',
    ar: 'في سلاح بالسيارة؟', say: 'في سِلاح بِالسَّيّارة؟',
    links: [[[0], [0]], [[1], [1]], [[2], [2]]] },

  { id: 23, cat: 'שליטה',
    he: 'תתקרב לאט.', tr: 'קַ+רִב עַלַא מַהְלַכּ',
    ar: 'قرّب على مهلك', say: 'ئَرِّب عَلى مَهْلَك',
    links: [[[0], [0]], [[1], [1, 2]]] },

  { id: 25, cat: 'שליטה',
    he: 'תשים את הידיים מאחורי הראש.', tr: 'חֻטּ אִידֵיכּ וַרַא רַאסַכּ',
    ar: 'حطّ ايديك ورا راسك', say: 'حُطّ إيدَيْك وَرا راسَك',
    links: [[[0], [0]], [[1, 2], [1]], [[3], [2]], [[4], [3]]] },

  { id: 26, cat: 'חיפוש',
    he: 'תחזיר את החולצה למטה.', tr: 'נַזִּל אִלְבְּלוּזֵה',
    ar: 'نزّل البلوزة', say: 'نَزِّل البْلوزِة',
    links: [[[0, 3], [0]], [[1, 2], [1]]] },

  { id: 27, cat: 'חיפוש',
    he: 'תרוקן את הכיסים.', tr: 'טַלִּע כֻּל שִׁי מִן ג\'ְווַאבְּתַכּ',
    ar: 'طلّع كلّ شي من جوابتك', say: 'طَلِّع كُلّ شي مِن جْوابْتَك',
    links: [[[0], [0, 1, 2]], [[1, 2], [3, 4]]] },

  { id: 28, cat: 'רפואי',
    he: 'מישהו פצוע?', tr: 'פִי חַדַא מַג\'ְרוּח?',
    ar: 'في حدا مجروح؟', say: 'في حَدا مَجْروح؟',
    links: [[[0], [0, 1]], [[1], [2]]] },

  { id: 29, cat: 'רפואי',
    he: 'אתה צריך רופא?', tr: 'מִחְתַאג\' דַכְּתוֹר?',
    ar: 'محتاج دكتور؟', say: 'مِحْتاج دَكْتور؟',
    links: [[[0, 1], [0]], [[2], [1]]] },

  { id: 30, cat: 'רכב',
    he: 'כולם לצאת מהרכב.', tr: 'כֻּלְּכוּ אִנְזַלוּ מִן אִסַּיָּארַה',
    ar: 'كلّكو انزلوا من السيارة', say: 'كُلُّكو اِنْزَلوا مِن السَّيّارة',
    links: [[[0], [0]], [[1], [1]], [[2], [2, 3]]] }
];
