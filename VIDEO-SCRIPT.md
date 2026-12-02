# ערבית מבצעית: how-to video script

Matches the app as of 2026-12-03 (app.js v21). Rewritten with the owner's notes of
2026-12-03: start with learning by importance (2 easy + 2 complex examples), why 💡
helps memory, the screen-timeout tip for hands-free, never "בבית" (it also means
the base): "המסך הראשי" for the app's home, "מסך הבית של הטלפון" for the phone's.

## Format (sent on WhatsApp)

- **Two parts in one file.** Part A, "כל מה שצריך לדעת" (~45 s), is complete on
  its own: whoever stops there can already learn. A title card then says the rest
  is for whoever wants more; part B (~1:40) has a short title card per topic, so
  it is easy to skip. Most viewers drop off by the middle of a video, so
  everything essential is in the first 45 seconds. One file, not two (owner,
  2026-12-03).
- **Vertical 9:16, 720×1280**: the screen recordings are of a phone anyway, and it
  fills the screen in WhatsApp.
- **Hebrew subtitles burned in**: many people watch WhatsApp videos muted. The
  subtitles are the narration, line by line.
- **The first seconds hook**: the app on screen and its promise, no intro, and
  the viewer is told right away that the first 45 seconds are enough (owner).
- **Size**: about 2:25 at 720p is roughly 15–25 MB, far under WhatsApp's limit
  for a video sent as a video (it plays inline in the chat; a "document" does not).
- Narration in Microsoft's Hebrew voice `he-IL-HilaNeural` (as the app's Hebrew
  prompts), the app's own Arabic where a scene plays Arabic, stitched with `ffmpeg`.
  About 320 words: roughly 2:15 of speech, about 2:25 with clips and pauses.
- Wording is gender-neutral, as in the app (impersonal and plural forms). The
  narration never names an emoji: 🔊 "רמקול", 💡 "נורה", 🗑 "פח", ▶ "השמעה".

**Before the video** the owner sends the team a message with the link; each
soldier gets a code privately (never in the group, never in the repo).

## Part A: כל מה שצריך לדעת (0:00–0:48)

| # | Time | On screen | Narration (Hila) | Sound from the app |
|---|------|-----------|------------------|--------------------|
| A1 | 0:00–0:09 | The app opening on a phone, cards flicking by; on screen: "45 השניות הראשונות = כל מה שצריך" | ערבית מבצעית: המשפטים שצריך בשטח, בערבית המדוברת של האזור. בלי לקרוא אות אחת בערבית. ארבעים וחמש השניות הראשונות הן כל מה שצריך. | — |
| A2 | 0:09–0:24 | למידה, "לפי חשיבות": "ידיים למעלה!", "אל תזוז!", then fast forward to "אסור להיות בתחום של 200 מטר מהגדר" (id 206) and "תביא איתך את כל התרופות שאתה צריך" (id 55) | פשוט לומדים לפי סדר החשיבות: מהקצרים והשימושיים ביותר, כמו ידיים למעלה, ואל תזוז, ועד המורכבים יותר, כמו אסור להיות בתחום של מאתיים מטר מהגדר, או תביא איתך את כל התרופות שאתה צריך. | `audio/1.mp3` softly under "ידיים למעלה" |
| A3 | 0:24–0:43 | למידה: tap 🔊, then ✓ למדתי. Then ידיים חופשיות running, earbuds in | בלמידה שומעים את המשפט וחוזרים בקול. כשיודעים אותו לגמרי בעל פה, מסמנים למדתי. ואז, הדרך הטובה ביותר ללמוד, בלי ספק: ידיים חופשיות, עם אוזניה באוזן. שומעים בעברית, מנסים לשלוף את המשפט בערבית, ומקבלים את התשובה. | `audio/he/2.mp3`, a pause, `audio/2.mp3` |
| A4 | 0:43–0:48 | Title card: "זה כל מה שצריך. מכאן: פרטים, למי שרוצה" | זה כל מה שצריך כדי להתחיל. מכאן, פרטים למי שרוצה. | — |

## Part B: הפרטים (0:45–2:25), a title card per topic

| # | Time | Title card · on screen | Narration (Hila) | Sound from the app |
|---|------|------------------------|------------------|--------------------|
| B1 | 0:45–0:56 | **הכנה למשימה** · the app's main screen, the task row, tap מחסום | לפני משימה, בוחרים אותה במסך הראשי של האפליקציה: מחסום, יזומות או סיור מול הגדר. המשפטים מגיעים לפי הסדר שבו אומרים אותם בשטח. | — |
| B2 | 0:56–1:20 | **הכרטיס** · tap the word ידיים (אִידֵיכּ lights up), open 💡 | נגיעה במילה מראה את המילה המקבילה. ולמה יש נורה? כי שינון כמו תוכי נשכח מהר, ומה שמבינים נשאר. הנורה מפרקת כל מילה לחלקיה, כדי לראות ממה המשפט בנוי ואיך השפה עובדת. ושני כללי קריאה: ק נשמעת כמו א, ואות מודגשת מחזיקים יותר זמן. | — |
| B3 | 1:20–1:30 | **למדתי ופח** · ✓ למדתי, then 🗑 ("המשפט עבר לסל המחזור" with בטל), then the bin link at the bottom of כל המשפטים | משפט שלמדתם יוצא מהלמידה, ונשאר לחזרה. משפט שלא רלוונטי לכם? הפח מעביר אותו לסל המחזור, ומכל המשפטים אפשר להחזיר אותו. | — |
| B4 | 1:30–1:48 | **ידיים חופשיות** · hands-free running; then the phone's Settings → Display → Screen timeout | ידיים חופשיות מתאים לנסיעה, להליכה, או לכל סיטואציה שבה אפשר להיות עם אוזניה באוזן. אם המסך נכבה אחרי דקה או שתיים, מאריכים את זמן כיבוי המסך בהגדרות הטלפון, וזה ממשיך דקות ארוכות בלי לגעת בכלום. | — |
| B5 | 1:48–1:57 | **בשקט** · a tap reveals the Arabic, then ✓ ידעתי | בסביבה שצריך לשמור בה על שקט: בשקט. רואים עברית, אומרים בראש, נוגעים כדי לגלות. ידעתם לחלוטין, בלי ספק? מסמנים ידעתי. | — |
| B6 | 1:57–2:05 | **בשטח** · כל המשפטים: tap מחסום, scroll past the stage headings, ▶ on one phrase | ובשטח עצמו, כל המשפטים הם שליפה מהירה: בוחרים מחסום, וכל משפט מחכה בשלב שלו, עם השמעה. | The tapped phrase's `audio/<id>.mp3` |
| B7 | 2:05–2:15 | **צלילה לעומק** · the chapter list; tap איך קוראים את התעתיק, then הגייה | מי שרוצה להרחיב את ההבנה של השפה: צלילה לעומק. הכי חשוב שם, ולפי הסדר: איך קוראים את התעתיק, ואז הגייה. הדוגמאות בכוונה מתוך המשפטים שלנו. | — |
| B8 | 2:15–2:28 | **מאיפה מתחילים** · sign-in with a 4-digit code, adding to the phone's home screen, the app icon, then a tap on "איך זה עובד" | ומאיפה מתחילים? נכנסים עם הקוד האישי שקיבלתם, ושמים את האפליקציה במסך הבית של הטלפון שלכם. היא עובדת גם בלי קליטה. וכל ההסבר מחכה תמיד באיך זה עובד. בהצלחה. | — |

## Notes for recording

- Record the screens with a fresh test code (not a soldier's), and with 🔁 / ⏱ on
  their defaults (3× / 3) so hands-free runs at its normal pace.
- The IBN account must not appear: its 🎙 buttons would show on screen.
- Hands-free already asks the phone to keep the screen on while it plays; B4's tip
  is for phones that ignore that (battery saver, some iPhones).
- If part B runs long, shorten B7, then B3.
