# ערבית מבצעית — product decisions

Phrase-learning PWA for Israeli soldiers (Hebrew speakers) who need spoken
Palestinian Arabic in the field. A sibling of Le Français au Quotidien and
Le Français en Débat, built on the same architecture: static HTML/CSS/JS, no
build step, service worker, Firebase Realtime DB for sync.

Decided with the owner on 2026-11-29. The dialect rules are in `DIALECT.md`
and the ranked phrase list is in `PHRASES-DRAFT.md`.

## Users and progress

- **One shared link.** On first open the soldier enters a **name and a 4-digit
  PIN**. That pair is his identity, and the same name and PIN on a new phone
  restores his progress.
- Progress is saved on the phone (localStorage) and backed up to a **new,
  dedicated Firebase project**, separate from the French apps.
- Up to about 20 users. Android (Chrome) first, iPhone later.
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

- **Home screen** with room to add pages later. The pronunciation page stays
  **hidden until it exists**.
- **Learning:** a card with Hebrew and Arabic. The **"I know it"** button marks
  a phrase learned. It can be moved back from the list.
- **Hands-free:** Hebrew first, a gap to try it aloud, then the Arabic ×N.
- **Silent:** shows the Hebrew, tap to reveal the Arabic, tap for the next card.
  No sound.
- **Pool switch** for hands-free and silent: New / Learned / All.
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
  relevant) disappears everywhere. A "סל מחזור" row on home lists binned phrases
  with ↩ restore. No confirmation: a 5-second "בטל" undo bar instead.
- **Options copied from Le Français en Débat:** number of repeats **1×–5×** and
  pace **⏱ 1–5**, the time left to repeat (1 slow, 5 fast).
- Progress means **new → learned**, plus stars. Home shows e.g. "12 / 55".
