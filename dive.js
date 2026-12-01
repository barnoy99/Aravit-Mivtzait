/* ערבית מבצעית — "צלילה לעומק" (Dive In): chapters opened from one home tile.
   Owner's plan (SPEC.md, 2026-12-01): built one chapter at a time; the owner
   approves each chapter's Arabic before the next.

   Chapter fields:
     key       permanent id (remembered as state.chapter)
     title     row label · sub: one line under it
     soon      true = listed but not built yet ("בקרוב")
     dir, v    where its recordings live: audio/<dir>/<k>.mp3?v=<v>
     sections  same shape as SOUNDS in sounds.js (tabs when more than one), plus:
               quizBy 'tr' = the quiz plays a word and the answers are the written
               words of its group (instead of letters); quizTitle / quizHint.
               A group may have `text` (HTML: <b>) shown above its tiles.
   Item fields (one item per line: tools/make_audio.py --dive reads them):
     k, l (badge), tr, he, say, as in sounds.js. Every word in chapter "tr" is
     taken from an approved phrase (the id is in the comment). */

// Bump when files in audio/dive/ are re-recorded.
var DIVE_V = 1;

var DIVE = [
  { key: 'tr', title: 'איך קוראים את התעתיק', sub: 'ק, ע, האותיות עם גרש, אות מודגשת',
    dir: 'dive', v: DIVE_V,
    sections: [
      { key: 'tr', tab: 'תעתיק', title: 'איך קוראים את התעתיק', quizBy: 'tr',
        quizTitle: '🎧 מבחן: מה שמעת?', quizHint: 'שומעים מילה ובוחרים איך היא כתובה.',
        intro: [
          'באפליקציה הערבית כתובה <b>באותיות עבריות עם ניקוד מלא</b>. זה התעתיק. לא צריך ללמוד אלפבית חדש: קוראים בדיוק מה שכתוב.',
          'הניקוד הוא התנועות: <span class="vw"><b>בַּ</b> = ba</span><span class="vw"><b>בִּ</b> = bi</span><span class="vw"><b>בֻּ</b> = bu</span><span class="vw"><b>בֵּ</b> = be</span><span class="vw"><b>בּוֹ</b> = bo</span><span class="vw"><b>בּוּ</b> = bū</span><br><b>שווא</b> = בלי תנועה: <span class="vw"><b>בְּ</b> = b</span>',
          'רוב האותיות נשמעות כמו בעברית. כאן כל מה שקצת שונה. ▶ על מילה משמיע אותה.'
        ],
        groups: [
          { title: 'ק נשמעת כמו א', quiz: true,
            text: 'איפה שכתוב <b>ק</b>, בניב הזה <b>לא אומרים ק</b>: עוצרים רגע בגרון, כמו א. וַקִּף נשמע "וַאִּף". יוצא מן הכלל אחד: בפועל "יכול" שומעים ע\' (בְּתִעְ\'דַר).',
            items: [
              { k: 'tr-waqqif', l: 'ק', tr: 'וַ+קִּף', he: 'תעצור', say: 'وَئِّف' },
              { k: 'tr-quddam', l: 'ק', tr: 'קֻ+דַּאם', he: 'קדימה', say: 'ئُدّام' },
              { k: 'tr-tumruq', l: 'ק', tr: 'תֻמְרֻק', he: 'לעבור', say: 'تُمْرُء' }
            ] },
          { title: 'ע אמיתית, מהגרון', quiz: true,
            text: '<b>ע</b> היא ע עמוקה מהגרון. לא בולעים אותה ולא הופכים אותה ל־א.',
            items: [
              { k: 'tr-ala', l: 'ע', tr: 'עַלַא', he: 'על', say: 'عَلا' },
              { k: 'tr-mamnua', l: 'ע', tr: 'מַמְנוּע', he: 'אסור', say: 'مَمْنوع' },
              { k: 'tr-irfa', l: 'ע', tr: 'אִרְפַע', he: 'תרים', say: 'إِرْفَع' }
            ] },
          { title: 'אות עם גרש', quiz: true,
            text: 'גרש אחרי אות = צליל שאין לו אות בעברית. <b>ג\'</b> כמו בג\'ירפה. <b>ח\'</b> כמו ח של רוב הישראלים. <b>ע\'</b> כמו ר מהגרון. <b>צ\'</b> = ד כבדה (יש עליה עוד בפרק הגייה).',
            items: [
              { k: 'tr-jib', l: 'ג\'', tr: 'גִ\'יבּ', he: 'תביא', say: 'جيب' },
              { k: 'tr-khallasna', l: 'ח\'', tr: 'חַ\'+לַּצְנַא', he: 'סיימנו', say: 'خَلَّصْنا' },
              { k: 'tr-ghurfe', l: 'ע\'', tr: 'עֻ\'רְפֵה', he: 'חדר', say: 'غُرْفِة' },
              { k: 'tr-dahr', l: 'צ\'', tr: 'צַ\'הְר', he: 'גב', say: 'ضَهْر' }
            ] },
          { title: 'ח בלי גרש', quiz: true,
            text: '<b>ח</b> בלי גרש היא ח נקייה ועמוקה, בלי חרחור: נשיפה חזקה מהגרון. ההבדל מ־ח\' בפרק הגייה.',
            items: [
              { k: 'tr-ruh', l: 'ח', tr: 'רוּח', he: 'לך', say: 'روح' },
              { k: 'tr-hada', l: 'ח', tr: 'חַדַא', he: 'מישהו', say: 'حَدا' },
              { k: 'tr-iftah', l: 'ח', tr: 'אִפְתַח', he: 'תפתח', say: 'إِفْتَح' }
            ] },
          { title: 'כּ, בּ ו־ו', quiz: true,
            text: '<b>כּ</b> היא תמיד k, גם בסוף מילה (אין ך). <b>בּ</b> היא תמיד b, אף פעם לא v. <b>ו</b> עם תנועה, או <b>וו</b> באמצע מילה, היא w.',
            items: [
              { k: 'tr-idek', l: 'כּ', tr: 'אִידֵיכּ', he: 'הידיים שלך', say: 'إيدَيْك' },
              { k: 'tr-bab', l: 'בּ', tr: 'בַּאבּ', he: 'דלת', say: 'باب' },
              { k: 'tr-wen', l: 'ו', tr: 'וֵין', he: 'איפה', say: 'وين' }
            ] },
          { title: 'ה בסוף מילה', quiz: true,
            text: '<b>ה</b> בסוף מילה היא תנועה: <b>a</b> אחרי ַ, ו־<b>e</b> אחרי ֵ. סַיָּארַה נשמע "סַיָּארָא", בְּלוּזֵה נשמע "בְּלוּזֶה".',
            items: [
              { k: 'tr-sayyara', l: 'ה', tr: 'סַיָּארַה', he: 'רכב', say: 'سَيّارا' },
              { k: 'tr-bluze', l: 'ה', tr: 'בְּלוּזֵה', he: 'חולצה', say: 'بْلوزِة' },
              { k: 'tr-shanta', l: 'ה', tr: 'שַׁנְטַה', he: 'תיק', say: 'شَنْطا' }
            ] },
          { title: 'אות מודגשת = אות כפולה', quiz: true,
            text: 'אות <b>מודגשת</b> היא אות כפולה: מחזיקים אותה רגע יותר. נַזִּל ולא "נַזִל". את ה־י הכפולה לא מדגישים (סַיָּארַה).',
            items: [
              { k: 'tr-nazzil', l: 'זּ', tr: 'נַ+זִּל', he: 'תוריד', say: 'نزّل' },
              { k: 'tr-issa', l: 'סּ', tr: 'אִ+סַּא', he: 'עכשיו', say: 'إِسّا' },
              { k: 'tr-biddi', l: 'דּ', tr: 'בִּ+דִּי', he: 'אני רוצה', say: 'بِدّي' }
            ] }
        ] }
    ] },
  { key: 'sounds', title: 'הגייה', sub: 'ד/צ\' · ת/ט · ח/ח\'/כּ, עם מבחן שמיעה',
    dir: 'sounds', v: (typeof SOUNDS_V !== 'undefined' ? SOUNDS_V : 1),
    sections: (typeof SOUNDS !== 'undefined' ? SOUNDS : []) },
  { key: 'sun', soon: true, title: 'ה\' הידיעה ואותיות השמש', sub: 'אִלְ־, ולמה אומרים אִסַּיָּארַה' },
  { key: 'pron', soon: true, title: 'כינויי גוף', sub: 'אני, אתה, הוא… והסיומות ־ִי, ־ַכּ, ־וֹ' },
  { key: 'gender', soon: true, title: 'לאישה ולקבוצה', sub: 'אותו משפט בזכר, בנקבה וברבים' },
  { key: 'verbs', soon: true, title: 'עבר, הווה, עתיד', sub: 'פעלים מהמשפטים, בכל הזמנים' },
  { key: 'neg', soon: true, title: 'שלילה ושאלות', sub: 'מָא…־שׁ, מִשׁ, ומילות שאלה' },
  { key: 'num', soon: true, title: 'מספרים וזמן', sub: 'לספור, שעות, ימים' }
];
