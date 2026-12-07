/* ערבית מבצעית — the "הגייה" (sounds) page: letters Hebrew speakers merge.
   Each section teaches one group of sounds and lets you hear them side by side.

   Section fields:
     key    permanent id (the remembered tab)
     tab    short label on the tab row
     title  heading
     intro  paragraphs (HTML allowed: <b>)
     groups rows of tiles. A group with `quiz: true` is a contrast set: its items
            differ only in the sound being taught, so the listening quiz plays one
            and asks which letter it was.
   Item fields (one item per line: tools/make_audio.py --sounds reads them):
     k      permanent key → audio/sounds/<k>.mp3
     l      the letter this item shows (the quiz answer)
     tr     transliteration, same conventions as data.js ('+' = doubled, bold)
     he     Hebrew meaning ('' for a bare syllable)
     say    what the Arabic voice reads
   Words marked "from the phrases" are taken from data.js and already approved;
   bare syllables and the minimal pairs (درب/ضرب, تين/طين, حال/خال) are new. */

// Bump when files in audio/sounds/ are re-recorded.
var SOUNDS_V = 3;

var SOUNDS = [
  { key: 'd', tab: 'ד · צ\'', title: 'ד, ד\' ו־צ\'',
    intro: [
      '<b>ד</b> (د) היא ד רגילה, כמו בעברית.',
      '<b>ד\'</b> (ذ) בערבית כתובה נשמעת כמו th באנגלית (this). <b>בניב של הגליל אומרים אותה פשוט ד:</b> הַאדַא (זה), לא "הַאד\'ַא". לכן אין ד\' בתעתיק באפליקציה.',
      '<b>צ\'</b> (ض) היא <b>ד כבדה</b>: הלשון רחבה ונלחצת לחך, הלסת יורדת, והקול יוצא עמוק מהגרון. התנועה שאחריה נשמעת כהה, קרובה ל־"אוֹ". באפליקציה כותבים אותה צ\' (אַרְץ\', צַ\'וִּי).',
      'מקשיבים לזוגות: אותה מילה, רק ד קלה מול ד כבדה.'
    ],
    groups: [
      { title: 'הברה', quiz: true, items: [
        { k: 'd-da', l: 'ד', tr: 'דַא', he: '', say: 'دا' },
        { k: 'd-dda', l: 'צ\'', tr: 'צַ\'א', he: '', say: 'ضا' }
      ] },
      { title: 'זוג מילים', quiz: true, items: [
        { k: 'd-darb', l: 'ד', tr: 'דַרְבּ', he: 'שביל', say: 'دَرْب' },
        { k: 'd-ddarb', l: 'צ\'', tr: 'צַ\'רְבּ', he: 'מכה', say: 'ضَرْب' }
      ] },
      { title: 'ד במשפטים', items: [
        { k: 'd-hada', l: 'ד', tr: 'הַאדַא', he: 'זה (ذ שנאמרת ד)', say: 'هادا' },
        { k: 'd-dawa', l: 'ד', tr: 'דַווַא', he: 'תרופה', say: 'دَوا' },
        { k: 'd-daktor', l: 'ד', tr: 'דַכְּתוֹר', he: 'רופא', say: 'دَكْتور' }
      ] },
      { title: 'צ\' במשפטים', items: [
        { k: 'd-ard', l: 'צ\'', tr: 'אַרְץ\'', he: 'אדמה, רצפה', say: 'أَرْض' },
        { k: 'd-dawwi', l: 'צ\'', tr: 'צַ\'+וִי', he: 'תדליק', say: 'ضَوّي' },
        { k: 'd-marid', l: 'צ\'', tr: 'מַרִיץ\'', he: 'חולה', say: 'مَريض' }
      ] }
    ] },

  { key: 't', tab: 'ת · ט', title: 'ת ו־ט',
    intro: [
      'בעברית ת ו־ט נשמעות אותו דבר. <b>בערבית הן שני עיצורים שונים</b>, ומילה אחת יכולה להפוך לאחרת.',
      '<b>ת</b> (ت) היא ת רגילה, קלה, כמו בעברית.',
      '<b>ט</b> (ط) היא <b>ת כבדה</b>: אותו מקום בפה, אבל הלשון רחבה, הלסת יורדת והקול יוצא עמוק. התנועה שאחריה נשמעת כהה: טַא נשמע קרוב ל־"טוֹא", תַא נשמע בהיר, קרוב ל־"תֶא".',
      'טיפ: להגיד ט כאילו הפה מלא, ות כאילו מחייכים.'
    ],
    groups: [
      { title: 'הברה', quiz: true, items: [
        { k: 't-ta', l: 'ת', tr: 'תַא', he: '', say: 'تا' },
        { k: 't-tta', l: 'ט', tr: 'טַא', he: '', say: 'طا' }
      ] },
      { title: 'זוג מילים', quiz: true, items: [
        { k: 't-tin', l: 'ת', tr: 'תִין', he: 'תאנים', say: 'تين' },
        { k: 't-ttin', l: 'ט', tr: 'טִין', he: 'בוץ', say: 'طين' }
      ] },
      { title: 'ת במשפטים', items: [
        { k: 't-taal', l: 'ת', tr: 'תַעַאל', he: 'בוא', say: 'تَعال' },
        { k: 't-talafon', l: 'ת', tr: 'תַלַפוֹן', he: 'טלפון', say: 'تَلَفون' },
        { k: 't-miftah', l: 'ת', tr: 'מַפַאתִיח', he: 'מפתחות', say: 'مَفاتيح' }
      ] },
      { title: 'ט במשפטים', items: [
        { k: 't-talli', l: 'ט', tr: 'טַ+לִּע', he: 'תוציא', say: 'طَلِّع' },
        { k: 't-itfi', l: 'ט', tr: 'אִטְפִי', he: 'תכבה', say: 'اِطْفي' },
        { k: 't-shanta', l: 'ט', tr: 'שַׁנְטַה', he: 'תיק', say: 'شَنْطا' }
      ] }
    ] },

  // ס / צ (owner, 2026-12-07): ص is a heavy s, written צ in the transliteration, and a
  // Hebrew reader says it "ts". Syllables and the pair سيف / صيف are new; the rest
  // are from the phrases.
  { key: 's', tab: 'ס · צ', title: 'ס ו־צ',
    intro: [
      'בעברית צ היא "טְס". <b>בערבית אין צליל כזה.</b> בתעתיק צ היא אות אחרת לגמרי: <b>ס כבדה</b> (ص).',
      '<b>ס</b> (س) היא ס רגילה, קלה, כמו בעברית.',
      '<b>צ</b> (ص) היא ס, אבל <b>כבדה</b>: הלשון רחבה, הלסת יורדת והקול יוצא עמוק. התנועה שאחריה נשמעת כהה. וְצִלְת נשמע "וְסִלְת" כבד, <b>אף פעם לא "וְטְסִלְת"</b>.',
      'זה בדיוק כמו ט מול ת: להגיד צ כאילו הפה מלא, ו־ס כאילו מחייכים.'
    ],
    groups: [
      { title: 'הברה', quiz: true, items: [
        { k: 's-sa', l: 'ס', tr: 'סַא', he: '', say: 'سا' },   // new (approved 2026-12-07)
        { k: 's-ssa', l: 'צ', tr: 'צַא', he: '', say: 'صا' }   // new (approved 2026-12-07)
      ] },
      { title: 'זוג מילים', quiz: true, items: [
        { k: 's-sef', l: 'ס', tr: 'סֵיף', he: 'חרב', say: 'سيف' },   // new (approved 2026-12-07)
        { k: 's-ssef', l: 'צ', tr: 'צֵיף', he: 'קיץ', say: 'صيف' }   // new (approved 2026-12-07)
      ] },
      { title: 'ס במשפטים', items: [
        { k: 's-sakkir', l: 'ס', tr: 'סַ+כִּר', he: 'תסגור', say: 'سَكِّر' },   // from phrase 98
        { k: 's-silah', l: 'ס', tr: 'סִלַאח', he: 'נשק', say: 'سِلاح' },   // from phrase 22
        { k: 's-sayeq', l: 'ס', tr: 'סַאיֵק', he: 'נהג', say: 'سايِء' }   // from phrase 73
      ] },
      { title: 'צ במשפטים', items: [
        { k: 's-sahhi', l: 'צ', tr: 'צַ+חִי', he: 'תעיר', say: 'صَحّي' },   // from phrase 164
        { k: 's-afhasak', l: 'צ', tr: 'אַפְחַצַכּ', he: 'לבדוק אותך', say: 'أَفْحَصَك' },   // from phrase 47
        { k: 's-sidq', l: 'צ', tr: 'צִדְק', he: 'אמת', say: 'صِدْء' }   // from phrase 72
      ] }
    ] },

  { key: 'h', tab: 'ח · ח\' · כּ', title: 'ח, ח\' ו־כּ',
    intro: [
      'בעברית ח ו־כ נשמעות אותו דבר. בערבית יש כאן <b>שלושה</b> עיצורים שונים:',
      '<b>ח</b> (ح) היא <b>ח עמוקה ונקייה, בלי חרחור</b>: נשיפה חמה מאמצע הגרון, כמו כשנושפים על משקפיים כדי לנקות אותן. כמו ח של מי שמדבר עברית במבטא מזרחי.',
      '<b>ח\'</b> (خ) היא ה־ח הרגילה של העברית, עם החרחור מאחור (כמו ח בשם "חיים" במבטא רגיל).',
      '<b>כּ</b> (ك) היא תמיד K, כמו כּ דגושה, <b>גם בסוף מילה</b>: כִּיפַכּ = קִיפַק. אין בערבית כ רפה.'
    ],
    groups: [
      { title: 'הברה', quiz: true, items: [
        { k: 'h-ha', l: 'ח', tr: 'חַא', he: '', say: 'حا' },
        { k: 'h-kha', l: 'ח\'', tr: 'חַ\'א', he: '', say: 'خا' },
        { k: 'h-ka', l: 'כּ', tr: 'כַּא', he: '', say: 'كا' }
      ] },
      { title: 'זוג מילים', quiz: true, items: [
        { k: 'h-hal', l: 'ח', tr: 'חַאל', he: 'מצב', say: 'حال' },
        { k: 'h-khal', l: 'ח\'', tr: 'חַ\'אל', he: 'דוד (אח של אמא)', say: 'خال' }
      ] },
      { title: 'ח במשפטים', items: [
        { k: 'h-iftah', l: 'ח', tr: 'אִפְתַח', he: 'תפתח', say: 'إِفْتَح' },
        { k: 'h-mihtaj', l: 'ח', tr: 'מִחְתַאג\'', he: 'צריך', say: 'مِحْتاج' },
        { k: 'h-hutt', l: 'ח', tr: 'חֻ+טּ', he: 'תשים', say: 'حُطّ' }
      ] },
      { title: 'ח\' במשפטים', items: [
        { k: 'h-khalli', l: 'ח\'', tr: 'חַ\'+לִּי', he: 'תשאיר', say: 'خَلّي' },
        { k: 'h-btokhod', l: 'ח\'', tr: 'בְּתוֹחֻ\'ד', he: 'אתה לוקח', say: 'بْتوخُد' },
        { k: 'h-tkhaf', l: 'ח\'', tr: 'תְחַ\'אף', he: 'תפחד', say: 'تْخاف' }
      ] },
      { title: 'כּ במשפטים', items: [
        { k: 'h-kif', l: 'כּ', tr: 'כִּיף', he: 'איך', say: 'كيف' },
        { k: 'h-kull', l: 'כּ', tr: 'כֻּל', he: 'הכל', say: 'كُلّ' },
        { k: 'h-ismak', l: 'כּ', tr: 'אִסְמַכּ', he: 'השם שלך', say: 'إِسْمَك' }
      ] }
    ] },

  // ר / ע' (owner, 2026-12-03): the Israeli throat ר is the Arabic غ; Arabic ر is
  // rolled. Syllables and غيم are new; the rest are from the phrases. The owner
  // dropped ريم (so no word pair here), غُرْفِة and غْراض (2026-12-03).
  { key: 'r', tab: 'ר · ע\'', title: 'ר ו־ע\'',
    intro: [
      'בעברית של היום ר נאמרת מאחור, בגרון. <b>בערבית ר מהגרון היא אות אחרת: ע\'</b> (غ). מי שאומר ר "ישראלית" נשמע לערבי כאילו אמר ע\'.',
      '<b>ר</b> (ر) היא <b>ר מתגלגלת, בקצה הלשון</b>: הלשון מקישה רגע מאחורי השיניים העליונות, כמו ר של סבא מעיראק או מתימן, או r בספרדית. <b>רוב ה־ר במשפטים הן כאלה</b>: אִרְפַע, רַאיֵח, סַיָּארַה. כשכתוב ר, מגלגלים.',
      '<b>ע\'</b> (غ) היא בדיוק ה־ר הישראלית הרגילה, מהגרון. היא פחות נפוצה, ובתעתיק היא תמיד כתובה ע\'.'
    ],
    groups: [
      { title: 'הברה', quiz: true, items: [
        { k: 'r-ra', l: 'ר', tr: 'רַא', he: '', say: 'را' },   // new
        { k: 'r-gha', l: 'ע\'', tr: 'עַ\'א', he: '', say: 'غا' }   // new
      ] },
      { title: 'ר במשפטים', items: [
        { k: 'r-irfa', l: 'ר', tr: 'אִרְפַע', he: 'תרים', say: 'إِرْفَع' },   // from phrase 1
        { k: 'r-rayeh', l: 'ר', tr: 'רַאיֵח', he: 'הולך', say: 'رايِح' },   // from phrase 35
        { k: 'r-sayyara', l: 'ר', tr: 'סַיָּארַה', he: 'רכב', say: 'سَيّارة' }   // from phrase 4
      ] },
      { title: 'ע\' במשפטים', items: [
        { k: 'r-btishtighil', l: 'ע\'', tr: 'בְּתִשְׁתִעִ\'ל', he: 'אתה עובד', say: 'بْتِشْتِغِل' },   // from phrase 94
        { k: 'r-ghem', l: 'ע\'', tr: 'עֵ\'ים', he: 'עננים', say: 'غيم' }   // new (approved)
      ] }
    ] }
];
