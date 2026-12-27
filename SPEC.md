# ערבית מבצעית — product decisions

Phrase-learning PWA for Israeli soldiers (Hebrew speakers) who need spoken
Palestinian Arabic in the field. A sibling of Le Français au Quotidien and
Le Français en Débat, built on the same architecture: static HTML/CSS/JS, no
build step, service worker, Firebase Realtime DB for sync.

Decided with the owner on 2026-11-29. The dialect rules are in `DIALECT.md`
and the ranked phrase list is in `PHRASES-DRAFT.md`.

## Users and progress

- **One shared link.** Each soldier signs in with a **4-digit user number**
  (owner, 2026-11-30: no names on the internet). The owner sends the names; each
  gets a random number, and the name ↔ number list stays with the owner, never in
  this public repo or in Firebase. The same number on a new phone restores the
  progress. (Replaced name + 4-digit PIN; a phone signed in the old way asks for
  the number once and carries its progress over.)
- Progress is saved on the phone (localStorage) and backed up to a **new,
  dedicated Firebase project**, separate from the French apps, at
  `users/<number>`. Rules: `database.rules.json` (only 4-digit paths, no listing).
- Up to about 20 users. Android (Chrome) first, iPhone later.
- **Progress page** (`progress.html`, owner 2026-12-03): per soldier, time per part
  (this week / 30 days / all), days active, last used, phrases learned (and per task),
  and a daily chart of the last 28 days. Names only in the owner's browser. The app
  doesn't tell the soldiers (owner's choice).
- **Codes are 4 digits** (owner, 2026-12-03), from an easy pool (7272, 4554, 1967);
  9999 (the owner's old test code) is retired.
- **The owner's account (code 3141**, owner 2026-12-03; was the letters code IBN,
  then 9999 for the owner's own progress: both retired, both move to 3141) can replace any recording (phrases, הגייה,
  צלילה לעומק) with their own voice, from a 🎙 button. It reaches everyone right
  away, through Firebase; saving needs the owner's Google sign-in. Not the Hebrew
  prompt (owner, 2026-12-02).
- Hosting: **GitHub Pages** under the owner's account, like the French apps.
  The content is publicly reachable by anyone who has the URL.

## Content and display

- The UI is in **Hebrew, right-to-left**.
- The Arabic is shown as **Hebrew-letter transliteration only, with full
  niqqud**. No Arabic script on screen, because soldiers can't read it. The
  Arabic script is still stored behind the scenes, because the Arabic voice
  needs it.
- **ق is written ק** (as spelled), though it is pronounced as a glottal stop.
  The future pronunciation page has to teach this.
- Masculine forms only. A few plural (-u) commands for groups.
- Phrases are ordered by importance and simplicity, so the first 20 are the
  best 20. Start with **10 phrases** to test the built-in voice.
- **Tapping a Hebrew word highlights the matching Arabic word(s).** Each phrase
  carries a word-alignment map.

## Audio

- Hebrew prompt: **pre-recorded** in Microsoft's Hebrew female voice
  (he-IL-HilaNeural), the owner's pick on 2026-11-30, because the phone's own
  Hebrew voice sounded poor. The phone's voice is only a fallback.
- Arabic answer: **pre-recorded files** in Microsoft's **Syrian** male voice
  (ar-SY-LaithNeural). The owner picked it on 2026-11-30 after comparing
  Google Translate (female only) and Microsoft's Jordanian, Syrian and Lebanese
  voices on all 55 phrases. The phone's built-in Arabic voice was "awful".
- Phrases the recording gets wrong are flagged to the owner, who records them
  personally. The owner's recording overrides the file for that phrase.

## Modes and options

- **Home screen** with room to add pages later.
- **הגייה (sounds page, owner, 2026-11-30):** a deeper look at the letters Hebrew
  speakers merge: ד / ד' (ذ, said ד here) / צ' (ض), ת / ט, ח / ח' / כּ, ר / ע' (the
  throat ר is غ; Arabic ر is rolled: owner, 2026-12-03). Each tab
  explains the sound, plays syllables and a minimal pair side by side (and "one
  after the other"), words from the phrases, and a listening quiz. Content in
  `sounds.js`, recordings in `audio/sounds/` (Jordanian voice ar-JO-TaimNeural, slower: owner, 2026-12-01; Laith made the pairs sound alike).
- **Quiz rounds (owner, 2026-12-05):** every quiz in הגייה and צלילה לעומק is a
  round of a known length, shown before the start ("במבחן N שאלות"): each quiz
  item of the tab once, at least 6 and at most 12 (a big tab takes its groups in
  turn). During it: "שאלה X מתוך N · נשארו Y". A wrong answer comes back two
  questions later in the same round (at most twice), so N grows by one and the
  counter says so; ⏭ skips a question to the end. The summary gives "נכון בפעם
  הראשונה" and lists what to go over again.
- **צלילה לעומק (Dive In, owner, 2026-12-01; all eight chapters built: the owner
  approved chapter 1, then said "do all chapters, it's great", so chapters 3–8 were
  built at once and their new Arabic goes to one review page):** one home tile
  replaces הגייה and opens a list of chapters, each entered on its own:
  הגייה (today's page and its three tabs); the article אל and the sun letters
  (אַ+סַּיָּארַה, no ל); לאישה ולקבוצה (the same app phrase in masculine,
  feminine and plural, plus the suffixes ‎-ak / -ik / -kum); עבר, הווה, עתיד
  (8-10 key verbs in command, present, past and future, for אני, אתה, הוא, אתם,
  each from an app phrase); שלילה ושאלות; מספרים וזמן. Feminine forms appear
  only here; the phrases stay masculine.
  Owner's choices (2026-12-01): two more chapters, **איך קוראים את התעתיק**
  (first: ק / ע' / ח', bold = doubled, no Arabic script) and **כינויי גוף**
  (pronouns and their endings, before the verbs chapter). Each chapter is a
  short explanation, example tables with ▶, and a small quiz at the end, like
  הגייה. Examples in Laith's voice, like the phrases. Chapters 3–8: ה' הידיעה ואותיות
  השמש · כינויי גוף (words, possessive endings, object endings, with tabs) ·
  לאישה ולקבוצה (8 app phrases in m / f / pl) · עבר, הווה, עתיד (פתח, עמל, חכא,
  ראח for אני, אתה, הוא, אנחנו, אתם; future with רַח) · שלילה ושאלות · מספרים
  וזמן. Their new Arabic is approved on `tools/dive_review.py`'s page.
- **הכנה למשימה (tasks, owner, 2026-12-01):** a separate set of
  tasks, each with its own phrase list that works like a theme in every mode
  (Learn, hands-free, silent, ⭐). `TASKS` in data.js, in stage order; home shows
  them in their own row and colour, the chip row puts them right after "לפי
  חשיבות", and the card names the task and stage. **Built so far: חסם בדרך** (was מחסום; renamed by the owner 2026-12-02) (65
  phrases: 30 existing + 35 new, ids 114–149; 135 dropped) יזומות (75: 36 existing + 39 new, ids 150–188) and סיור מול הגדר (45: 27 existing + 18 new, ids 189–206). Within each stage the
  phrases follow the order they are said in the field (owner, 2026-12-01). Tasks: חסם בדרך (a snap checkpoint on a road),
  יזומות (road block, arresting a wanted man at home, searching for weapons),
  סיור מול הגדר (farmers and shepherds, people and cars on the patrol road).
  ליווי מסיק was dropped (owner, 2026-12-01: not relevant to the unit). A task reuses existing phrases where they fit, and every new task
  phrase also joins the main list under a fitting theme and in the importance
  order. The owner picks each task's phrases on a review page with ✓ / ✗.
- **Learning:** a card with Hebrew and Arabic. The **"I know it"** button marks
  a phrase learned. It can be moved back from the list. **AUTO** under 🔊
  (owner, 2026-12-03) plays the Arabic on every move to another card.
- **Hands-free:** Hebrew first, a gap to try it aloud, then the Arabic ×N.
- **Silent (בשקט, renamed 2026-12-03):** shows the Hebrew, tap to reveal the Arabic, tap for the next card.
  Silent unless asked (owner, 2026-12-17): 🔊 under the card plays the Arabic once it is revealed
  (dimmed before, so it never gives the answer away), and AUTO under it plays it the moment it is revealed.
  No sound. After the reveal, **✓ ידעתי** marks the phrase learned (owner, 2026-12-03).
- **Design pass (owner, 2026-12-27: "change all that you think should change"):**
  - Home, in order: progress line · **למידה**, which names the next phrase ("ממשיכים: …",
    with the task or theme it is in) · hands-free (the only filled tile, הכי מומלץ) · tasks ·
    the other modes · themes folded under "התקדמות לפי נושא" · help.
  - **Night mode** (🌙 on home): follows the phone's setting until tapped. Per phone.
  - Learn: 🔊 is the big button in the middle, ☆ and 💡 beside it, ✓ למדתי an outline.
    🗑 sits in the top bar on Learn, hands-free and silent, away from the main buttons.
  - כל המשפטים: compact rows. A tap plays the phrase, ★ ✓ show on the row, ⋯ opens
    ☆ ✓ 💡 🗑 (and the theme); in an open row a tap on a word shows its match.
  - Hands-free options in words: "🔁 חזרות: 3", "⏱ הפסקה: בינונית" (still 1–5 inside).
  - An empty נלמדו round offers a "ללמידה" button.
- **Pool switch** for hands-free and silent: New / Learned / All, one per mode.
  Hands-free starts on Learned (owner, 2026-12-03: it is for reviewing); silent on New.
- **⭐ Keep:** star any phrase. Every mode has a "⭐ only" toggle.
- **Themes (owner's choice, 2026-11-30):** one ranked list, grouped by situation
  in order of happening (שליטה, רכב, תנועה, דיבור, שאלות, חיפוש, תיקים, רפואה,
  שדה, בית); a phrase's `cat` is its theme. A chip row "הכל + themes" on Learn,
  hands-free and silent filters practice (default הכל, works with the other
  options). Home shows learned/total per theme; tapping one opens Learn on it.
- **"לפי חשיבות"** (owner, 2026-11-30) replaces "הכל" as the first theme chip, in
  amber: every phrase ordered by how likely it is to be used, ignoring ease
  (`IMPORTANCE` in data.js). Control commands, then car checks, then search and
  questioning pressure, then field, house, medical, and friendly phrases last.
  Approved by the owner as listed.
- **💡 Word breakdown** under each phrase in Learn and the list (`bd`).
- **🗑 Recycle bin:** in every mode and the list. A binned phrase (too easy, not
  relevant) disappears everywhere. The bin (↩ restore) is reached from a link at the
  bottom of כל המשפטים, shown only when it has phrases (moved off home, owner,
  2026-12-03). No confirmation: a 5-second "בטל" undo bar instead.
- **Options copied from Le Français en Débat:** number of repeats **🔁 1×–5×** (one
  chip that cycles, like ⏱, owner 2026-12-03) and pace **⏱ 1–5**, the time left to
  repeat (1 slow, 5 fast).
- **כל המשפטים is also the field cheat sheet** (owner, 2026-12-03): the same chip row
  (לפי חשיבות, tasks, themes) filters it; a task shows its phrases under stage
  headings, in field order. "⭐ בלבד" there is the list's own (`listStar`).
- The card label names the theme, or the task and stage; no rank number.
- Progress means **new → learned**, plus stars. Home shows e.g. "12 / 55", once.
