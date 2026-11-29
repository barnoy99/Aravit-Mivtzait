/* ערבית מבצעית — phrase content.
   Order = rank: most important and simplest first. New phrases are appended in
   rank order; `id` is permanent (progress is keyed by it) and never renumbered.

   Fields:
     id    permanent integer id
     he    the Hebrew prompt (shown, spoken by the Hebrew voice)
     tr    Hebrew-letter transliteration with full niqqud (shown). ق is written ק.
     ar    the Arabic in Arabic script: NOT shown, kept as the reference spelling
     say   what the Arabic voice actually reads: Arabic script with vowel marks,
           respelled as pronounced where the voice would get it wrong (ق → ء)
     audio optional path to the owner's own recording; overrides the voice
     cat   category label (shown above the card)
     links word alignment: [[hebrew word indexes], [transliteration word indexes]],
           counted on the space-separated words of `he` and `tr`.
           Tapping either side highlights the other. */
var PHRASES = [
  { id: 1, cat: 'שליטה',
    he: 'ידיים למעלה!', tr: 'אִרְפַע אִידֵיכּ',
    ar: 'ارفع ايديك', say: 'إِرْفَع إيدَيْك',
    links: [[[0], [1]], [[1], [0]]] },

  { id: 2, cat: 'שליטה',
    he: 'אל תזוז!', tr: 'מָא תִתְחַרַּכִּשׁ',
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
    he: 'תכבה את המנוע.', tr: 'טַפִי אִלְמוֹטוֹר',
    ar: 'طفّي الموتور', say: 'طَفّي المُوتُور',
    links: [[[0], [0]], [[1, 2], [1]]] },

  { id: 6, cat: 'זיהוי',
    he: 'תעודת זהות, בבקשה.', tr: 'אִלְהַווִיֶּה, לַאוּ סַמַחְת',
    ar: 'الهوية، لو سمحت', say: 'الهَوِيِّة، لَو سَمَحْت',
    links: [[[0, 1], [0]], [[2], [1, 2]]] },

  { id: 7, cat: 'רכב',
    he: 'תצא מהרכב לאט.', tr: 'אִנְזַל מִן אִסַּיָּארַה עַלַא מַהְלַכּ',
    ar: 'انزل من السيارة على مهلك', say: 'اِنْزَل مِن السَّيّارة عَلى مَهْلَك',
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
    links: [[[0], [0]], [[1], [1]]] }
];
