# ערבית מבצעית: how-to video script

Matches the app as of 2026-12-03 (app.js v21). **Made 2026-12-02** by
`tools/make_video.py` → `video/aravit-mivtzait-howto.mp4` (not in the repo: 3:11,
4.4 MB). Revised the same day with the owner's notes: מחסום is now **חסם בדרך**
(in the whole app), each mode is first shown on the main screen, tasks are also for
practice before the mission, no GitHub address, and niqqud in `say` where Hila
misread a word (אָלֶף, מִחְזוּר, חוֹפְשִׁיּוֹת, הֲגִיָּה, חֲסַם). Revised again 2026-12-03:
the video opens with the code, then "באפליקציה יש כמה חלקים"; every example is a
different phrase; the fence patrol is the task shown; phrase audio is the owner's
recording where there is one (fetched from Firebase, as the app plays it). Third
round (owner's picks): the example heard is "תעצור את הרכב." in Laith's voice, the
fence patrol shows "מה אתה עושה ליד הגדר?", a short ⭐ part after the bin, and an
install card instead of the help page. The tool's `STEPS` hold the narration line by line: change both together,
then rerun it (`.venv\Scripts\python tools\make_video.py`, dev server on 8100).
Hila's narration ran longer than estimated, so part A is the first **minute**, not
45 seconds, and the video says so. Rewritten with the owner's notes of
2026-12-03: start with learning by importance (2 easy + 2 complex examples), why 💡
helps memory, the screen-timeout tip for hands-free, never "בבית" (it also means
the base): "המסך הראשי" for the app's home, "מסך הבית של הטלפון" for the phone's.

## Format (sent on WhatsApp)

- **Two parts in one file.** Part A, "כל מה שצריך לדעת" (~1:00), is complete on
  its own: whoever stops there can already learn. A title card then says the rest
  is for whoever wants more; part B (~1:40) has a short title card per topic, so
  it is easy to skip. Most viewers drop off by the middle of a video, so
  everything essential is in the first minute. One file, not two (owner,
  2026-12-03).
- **Vertical 9:16, 720×1280**: the screen recordings are of a phone anyway, and it
  fills the screen in WhatsApp.
- **Hebrew subtitles burned in**: many people watch WhatsApp videos muted. The
  subtitles are the narration, line by line.
- **The first seconds hook**: the app on screen and its promise, no intro, and
  the viewer is told right away that the first minute is enough (owner).
- **Size**: 3:11 at 720p came out at 4.4 MB (still pictures compress well), far under WhatsApp's limit
  for a video sent as a video (it plays inline in the chat; a "document" does not).
- Narration in Microsoft's Hebrew voice `he-IL-HilaNeural` (as the app's Hebrew
  prompts), the app's own Arabic where a scene plays Arabic, stitched with `ffmpeg`.
  Hila at +15% speed, so part A ends at 1:05; the whole video runs 3:11.
- Wording is gender-neutral, as in the app (impersonal and plural forms). The
  narration never names an emoji: 🔊 "רמקול", 💡 "נורה", 🗑 "פח", ▶ "השמעה".

**Before the video** the owner sends the team a message with the link; each
soldier gets a code privately (never in the group, never in the repo).

## Part A: כל מה שצריך לדעת (0:00–1:11)

| # | Time | On screen | Narration (Hila) | Sound from the app |
|---|------|-----------|------------------|--------------------|
| A1 | 0:00–0:14 | Title card: the icon, the name, and "הדקה הראשונה בסרטון = כל מה שצריך להתחלה" | ערבית מבצעית: המשפטים שצריך בשטח, בערבית המדוברת של האזור, בלי צורך לקרוא בערבית. הדקה הראשונה של הסרטון הזה היא כל מה שצריך בשביל להתחיל. | — |
| A2 | 0:14–0:36 | Sign-in with the test code; the main screen, the למידה row; then למידה, "לפי חשיבות": "תעצור את הרכב." with 🔊, "אל תזוז!", "אסור להיות בתחום של 200 מטר מהגדר" (id 206), "תביא איתך את כל התרופות שאתה צריך" (id 55) | נכנסים עם הקוד האישי שקיבלתם. באפליקציה יש כמה חלקים. הראשון: למידה. פשוט לומדים לפי סדר החשיבות: מהקצרים והשימושיים ביותר, כמו תעצור את הרכב, ואל תזוז, ועד המורכבים יותר, כמו אסור להיות בתחום של מאתיים מטר מהגדר, או תביא איתך את כל התרופות שאתה צריך. | Phrase 4 (Laith) |
| A3 | 0:36–1:05 | "תראה לי את הידיים.": 🔊, then ✓ למדתי. Then the main screen, the ידיים חופשיות row; hands-free on "אל תזוז!" | בלמידה שומעים את המשפט וחוזרים בקול. כשיודעים אותו לגמרי בעל פה, מסמנים למדתי. ואז, הדרך הטובה ביותר ללמוד, בלי ספק: ידיים חופשיות, עם אוזניה באוזן. שומעים בעברית, מנסים לשלוף את המשפט בערבית, ומקבלים את התשובה. | `audio/he/2.mp3`, a pause, phrase 2 |
| A4 | 1:05–1:11 | Title card: "זה כל מה שצריך. מכאן: פרטים, למי שרוצה" | זה כל מה שצריך כדי להתחיל. מכאן, פרטים למי שרוצה. | — |

## Part B: הפרטים (1:11–3:11), a section label per topic in the subtitle band

| # | Time | Title card · on screen | Narration (Hila) | Sound from the app |
|---|------|------------------------|------------------|--------------------|
| B1 | 1:11 | **הכנה למשימה** · the main screen, tap סיור מול הגדר; Learn in that task on "מה אתה עושה ליד הגדר?" | לקראת משימה מתאמנים עליה: בוחרים אותה במסך הראשי של האפליקציה, חסם בדרך, יזומות או סיור מול הגדר. המשפטים מגיעים לפי הסדר שבו אומרים אותם בשטח. | — |
| B2 | 1:23 | **הכרטיס** · "מה יש לך ביד?": tap ביד (בְּאִידַכּ lights up), open 💡; the help page's two reading rules | נגיעה במילה מראה את המילה המקבילה. ולמה יש נורה? כי שינון כמו תוכי נשכח מהר, ומה שמבינים נשאר. הנורה מפרקת כל מילה לחלקיה, כדי לראות ממה המשפט בנוי ואיך השפה עובדת. ושני כללי קריאה שכדאי להכיר מראש: ק נשמעת כמו א, ואות מודגשת מחזיקים יותר זמן. | — |
| B3 | 1:46 | **למדתי ופח** · "תוריד את זה לרצפה!" ✓ למדתי; 🗑 on "תעמוד במקום, אל תתקרב." (with בטל); the bin link at the bottom of כל המשפטים | משפט שאתם כבר שולטים בו יוצא מהלמידה, ונשאר לחזרה. משפט שלא רלוונטי לכם? הפח מעביר אותו לסל המחזור, ומכל המשפטים אפשר להחזיר אותו. | — |
| B3b | 1:59 | **כוכב** · ⭐ on "תעצור בצד."; the "⭐ בלבד" chip in hands-free | משפט קשה, או ששווה לחזור אליו? מסמנים בכוכב, וכוכב בלבד מתרגל רק אותם. | — |
| B4 | 2:07 | **ידיים חופשיות** · the main screen, its row; then the phone's Settings → Display → Screen timeout | ידיים חופשיות מתאים לנסיעה, להליכה, או לכל סיטואציה שבה אפשר להיות עם אוזניה באוזן. אם המסך בידיים חופשיות נכבה אחרי דקה או שתיים, מאריכים את זמן כיבוי המסך בהגדרות הטלפון, וזה ממשיך דקות ארוכות בלי לגעת בכלום. | — |
| B5 | 2:24 | **בשקט** · the main screen, its row; "תוריד את החלון.": a tap reveals the Arabic, then ✓ ידעתי | בסביבה שצריך לשמור בה על שקט: בשקט. רואים עברית, אומרים בראש, נוגעים כדי לגלות. ידעתם לחלוטין, בלי ספק? מסמנים ידעתי. | — |
| B6 | 2:37 | **בשטח** · the main screen, the כל המשפטים row; then סיור מול הגדר by stage, ▶ on "מה אתה עושה ליד הגדר?" | ובשטח עצמו, כל המשפטים הם שליפה מהירה: בוחרים סיור מול הגדר, וכל משפט מחכה בשלב שלו, עם השמעה. | — |
| B7 | 2:46 | **צלילה לעומק** · the main screen, its row; the chapter list; איך קוראים את התעתיק | מי שרוצה להרחיב את ההבנה של השפה: צלילה לעומק. הכי חשוב שם, ולפי הסדר: איך קוראים את התעתיק, ואז הגייה. הדוגמאות בכוונה מתוך המשפטים שלנו. | — |
| B8 | 3:00 | **לסיום** · a card: how to add the app to the phone's home screen (Android / iPhone); a "מסך הבית" card with the owner's phone screen and a ring on the app icon (`video/home-screen.png`, kept out of the repo), the main screen's איך זה עובד row, an end card (no web address: owner) | שמים את האפליקציה במסך הבית של הטלפון שלכם. היא עובדת גם בלי קליטה. וכל ההסבר מחכה תמיד באיך זה עובד. בהצלחה. | — |

## Notes for recording

- Record the screens with a fresh test code (not a soldier's), and with 🔁 / ⏱ on
  their defaults (3× / 3) so hands-free runs at its normal pace.
- The owner's account (3141) must not appear: its 🎙 buttons would show on screen.
- Hands-free already asks the phone to keep the screen on while it plays; B4's tip
  is for phones that ignore that (battery saver, some iPhones).
- If part B runs long, shorten B7, then B3.
