# ערבית מבצעית: how-to video script (≤ 2 minutes)

Matches the app as of 2026-12-03 (app.js v20): field cheat sheet in כל המשפטים,
✓ ידעתי in בשקט, 🔁 repeats chip, bin moved off home, card labels without a rank.

**Production plan (owner's, 2026-12-01):** real screenshots / screen recordings of
the app at phone size, narration in Microsoft's Hebrew voice `he-IL-HilaNeural`
(as the app's Hebrew prompts), the app's own Arabic recordings where a scene plays
Arabic, stitched with `ffmpeg`. Narration is about 190 words: roughly 85 s of
speech, plus the Arabic clips and short pauses, under 2:00.

Wording is gender-neutral, as in the app (impersonal and plural forms).

| # | Time | On screen | Narration (Hila) | Sound from the app |
|---|------|-----------|------------------|--------------------|
| 1 | 0:00–0:12 | Title "ערבית מבצעית" over the home screen | בשטח, משפט אחד בערבית, נכון ובזמן, עושה את ההבדל. ערבית מבצעית מלמדת בדיוק את המשפטים האלה, בערבית המדוברת של הגליל, בלי לקרוא אות אחת בערבית. | — |
| 2 | 0:12–0:20 | Sign-in: typing a 4-digit number, then כניסה | נכנסים עם מספר אישי בן ארבע ספרות. ההתקדמות נשמרת, גם בטלפון אחר. | — |
| 3 | 0:20–0:32 | Home: the הכנה למשימה row (מחסום, יזומות, סיור מול הגדר) highlighted, then tap מחסום | בבית בוחרים משימה: מחסום, יזומות או סיור מול הגדר. מקבלים את המשפטים שלה, לפי הסדר שבו אומרים אותם בשטח, שלב אחרי שלב. | — |
| 4 | 0:32–0:58 | למידה on "ידיים למעלה!" / אִרְפַע אִידֵיכּ. Tap 🔊, tap the word ידיים (אִידֵיכּ lights up), open 💡, then ✓ למדתי | בלמידה רואים את המשפט בעברית, ומתחתיו הערבית באותיות עבריות. נוגעים ברמקול, שומעים דובר ערבית, וחוזרים אחריו בקול. נגיעה במילה מראה את המילה המקבילה, והנורה מפרקת את המשפט. שני כללים: ק נשמעת כמו א, ואות מודגשת מחזיקים יותר זמן. כשיודעים, למדתי. | `audio/1.mp3` right after "שומעים דובר ערבית" |
| 5 | 0:58–1:18 | ידיים חופשיות running: the captions "בעברית…", "עכשיו להגיד בערבית…", "לחזור אחריו…" | בידיים חופשיות האפליקציה מדברת: שומעים בעברית, מנסים להגיד בערבית, ואז שומעים את התשובה וחוזרים אחריה. אפשר בנסיעה או בשמירה, עם הטלפון בכיס. | `audio/he/2.mp3`, a pause, then `audio/2.mp3` (אל תזוז!) under the captions |
| 6 | 1:18–1:30 | בשקט: the Hebrew card, a tap reveals the Arabic, then tap ✓ ידעתי | ובשקט, בלי קול: רואים עברית, אומרים בראש, נוגעים כדי לגלות. ידעתם? מסמנים ידעתי. | — |
| 7 | 1:30–1:45 | כל המשפטים: tap the מחסום chip, scroll past the stage headings (עצירת הרכב, מסמכים, תשאול…), tap ▶ on one phrase | ובשטח עצמו, כל המשפטים הם שליפה מהירה: בוחרים מחסום, וכל משפט מחכה בשלב שלו, עם כפתור השמעה. | The tapped phrase's `audio/<id>.mp3` |
| 8 | 1:45–1:53 | צלילה לעומק: the chapter list, then a הגייה tile | מי שרוצה יותר, בצלילה לעומק יש הגייה ודקדוק בסיסי, עם מבחני שמיעה. | One הגייה tile, e.g. `audio/sounds/t-ta.mp3` then `t-tta.mp3` |
| 9 | 1:53–2:00 | The help page's "להוסיף למסך הבית", then the app icon on a home screen | שמים את האפליקציה במסך הבית, והיא עובדת גם בלי קליטה. בהצלחה. | — |

## Notes for recording

- The narration avoids emoji names: 🔊 is read "רמקול", 💡 "הנורה", ▶ "כפתור השמעה".
- Record the screens with a fresh test number (not a soldier's), and with 🔁 / ⏱ on
  their defaults (3× / 3) so hands-free runs at its normal pace.
- The IBN account must not appear: its 🎙 buttons would show on screen.
- If a scene runs long, cut scene 8 first: it is extra, not the core loop.
