# ערבית מבצעית: how-to video script (≤ 2 minutes)

Matches the app as of 2026-12-03 (app.js v20): field cheat sheet in כל המשפטים,
✓ ידעתי in בשקט, 🔁 repeats chip, bin moved off home, card labels without a rank.
Owner's corrections of 2026-12-03 are in (the region's dialect, not "the Galilee";
"קוד אישי", never "מספר אישי", which soldiers would read as their army number; the
why of hands-free; an ending on where to start; what ✓ למדתי and 🗑 do; the
help page is always there).

**Production plan (owner's, 2026-12-01):** real screenshots / screen recordings of
the app at phone size, narration in Microsoft's Hebrew voice `he-IL-HilaNeural`
(as the app's Hebrew prompts), the app's own Arabic recordings where a scene plays
Arabic, stitched with `ffmpeg`. Narration is about 255 words: roughly 105 s of
speech, plus the Arabic clips and short pauses, about 2:05–2:10. To get under
2:00, trim scene 8 first, then the last sentence of scene 5.

**Before the video** the owner sends the team a message with the link and each
soldier's code (the codes go to each soldier, never in a group or in the repo).

Wording is gender-neutral, as in the app (impersonal and plural forms).

| # | Time | On screen | Narration (Hila) | Sound from the app |
|---|------|-----------|------------------|--------------------|
| 1 | 0:00–0:11 | Title "ערבית מבצעית" over the home screen | בשטח, משפט אחד בערבית, נכון ובזמן, עושה את ההבדל. ערבית מבצעית מלמדת בדיוק את המשפטים האלה, בערבית המדוברת של האזור, בלי לקרוא אות אחת בערבית. | — |
| 2 | 0:11–0:17 | Sign-in: typing a 4-digit code, then כניסה | נכנסים עם קוד אישי בן ארבע ספרות. ההתקדמות נשמרת, גם בטלפון אחר. | — |
| 3 | 0:17–0:27 | Home: the הכנה למשימה row (מחסום, יזומות, סיור מול הגדר) highlighted, then tap מחסום | בבית בוחרים משימה: מחסום, יזומות או סיור מול הגדר. מקבלים את המשפטים שלה, לפי הסדר שבו אומרים אותם בשטח, שלב אחרי שלב. | — |
| 4 | 0:27–0:56 | למידה on "ידיים למעלה!" / אִרְפַע אִידֵיכּ. Tap 🔊, tap the word ידיים (אִידֵיכּ lights up), open 💡, then ✓ למדתי | בלמידה רואים את המשפט בעברית, ומתחתיו הערבית באותיות עבריות. נוגעים ברמקול, שומעים דובר ערבית, וחוזרים אחריו בקול. נגיעה במילה מראה את המילה המקבילה, והנורה מפרקת את המילה לחלקיה, כדי ללמוד איך השפה עובדת. שני כללים: ק נשמעת כמו א, ואות מודגשת מחזיקים יותר זמן. כשיודעים את המשפט לגמרי בעל פה, למדתי: הוא יוצא מהלמידה, ונשאר לחזרה בידיים חופשיות ובשקט. | `audio/1.mp3` right after "שומעים דובר ערבית" |
| 4b | 0:56–1:03 | Tap 🗑 on a card: "המשפט עבר לסל המחזור" with בטל; then the 🗑 סל מחזור link at the bottom of כל המשפטים | משפט שלא רלוונטי לכם? הפח מעביר אותו לסל המחזור, ומכל המשפטים אפשר להחזיר אותו. | — |
| 5 | 1:03–1:20 | ידיים חופשיות running: the captions "בעברית…", "עכשיו להגיד בערבית…", "לחזור אחריו…" | בידיים חופשיות האפליקציה מדברת: שומעים בעברית, מנסים להגיד בערבית, ואז שומעים את התשובה וחוזרים אחריה. זו הדרך האפקטיבית ביותר ללמוד: להאזין, ולנסות לשלוף את המשפט בערבית. אפשר בנסיעה או בשמירה, עם הטלפון בכיס. | `audio/he/2.mp3`, a pause, then `audio/2.mp3` (אל תזוז!) under the captions |
| 6 | 1:20–1:29 | בשקט: the Hebrew card, a tap reveals the Arabic, then tap ✓ ידעתי | בסביבה שצריך לשמור בה על שקט? בשקט: רואים עברית, אומרים בראש, נוגעים כדי לגלות. ידעתם? מסמנים ידעתי. | — |
| 7 | 1:29–1:38 | כל המשפטים: tap the מחסום chip, scroll past the stage headings (עצירת הרכב, מסמכים, תשאול…), tap ▶ on one phrase | ובשטח עצמו, כל המשפטים הם שליפה מהירה: בוחרים מחסום, וכל משפט מחכה בשלב שלו, עם כפתור השמעה. | The tapped phrase's `audio/<id>.mp3` |
| 8 | 1:38–1:48 | צלילה לעומק: the chapter list, then a הגייה tile | מי שרוצה להרחיב קצת את ההבנה של השפה, בצלילה לעומק יש הגייה ודקדוק בסיסי, עם מבחני שמיעה. הדוגמאות שם בכוונה מתוך המשפטים שלנו. | One הגייה tile, e.g. `audio/sounds/t-ta.mp3` then `t-tta.mp3` |
| 9 | 1:48–2:08 | The help page's "להוסיף למסך הבית", the app icon on a home screen, the home screen with the task row, then a tap on "איך זה עובד" | ומאיפה מתחילים? נכנסים עם הקוד שקיבלתם, שמים את האפליקציה במסך הבית, והיא עובדת גם בלי קליטה. בוחרים את המשימה, ומתחילים בלמידה. כמה דקות ביום, בקול. וכל ההסבר מחכה תמיד בבית, באיך זה עובד. בהצלחה. | — |

## Notes for recording

- The narration avoids emoji names: 🔊 is read "רמקול", 💡 "הנורה", ▶ "כפתור השמעה".
- Record the screens with a fresh test code (not a soldier's), and with 🔁 / ⏱ on
  their defaults (3× / 3) so hands-free runs at its normal pace.
- The IBN account must not appear: its 🎙 buttons would show on screen.
- If a scene runs long, cut scene 8 first: it is extra, not the core loop.
