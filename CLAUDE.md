# ערבית מבצעית — conventions

A phrase-learning PWA that teaches Israeli soldiers (Hebrew speakers) spoken
Northern/Galilee Palestinian Arabic for the field. It is a sibling of
`../Le-Francais-au-Quotidien` and `../Le-Francais-en-Debat`, with the same stack:
plain HTML/CSS/JS, no build step, a service worker, and Firebase sync.

Read before changing anything:
- **`SPEC.md`**: every product decision the owner made, such as name+PIN users,
  modes, options and display rules.
- **`DIALECT.md`**: the dialect rules every Arabic phrase must follow.
- **`data.js`** has every phrase in rank order (196 on 2026-12-01, after the
  owner's full review and the יזומות / סיור tasks; dropped ids are never reused). The first 105 were merged
  2026-11-30 from `NEXT-25.md`, `NEXT-45.md` and `ORDER-V3.md` (kept as history;
  `PHRASES-DRAFT.md` and `ORDER-V2.md` are older). **`data.js` is now the source.**
  `BREAKDOWN.md` is the readable copy of the 💡 breakdowns (`bd`); edit both.
- **Tasks** (הכנה למשימה) are `TASKS` in `data.js`: stages of phrase ids, existing
  and new. New task phrases are drafted in a `NEXT-<TASK>.md` table and approved on
  a listen page: `.venv\Scripts\python tools\draft_page.py NEXT-<TASK>.md <outdir>`
  (records each row's `say`), published with `audio.json`. The owner's ✗ there
  means "drop the phrase".
- **Owner-only (`admin: true`)** on a phrase or a task in `data.js` (owner, 2026-12-08):
  shown only to 3141 (`LOAD_MASTER` in `app.js`; `progress.js` drops them too). New
  phrases the owner tries in the app before the soldiers get them. Now: the task
  מעצר בבית · מתקדם and phrases 227–289 (`NEXT-ARREST-ADV.md`; 269 dropped, a duplicate of 67); the task למה? · תשובות
  למשפחה and phrases 290–305 (`NEXT-WHY.md`). The task כללי (`general`, phrases 306–, `NEXT-GENERAL.md`):
  everyday phrases the owner asks for now and then, not necessarily military. The task צדקת דרכנו (`justice`):
  the debate (why we are here, who started, the war); shares 290–300 with למה?, new 318–322, 341–348 and 349 (`NEXT-JUSTICE.md`); read in order it is one text, said to one person (אתה) about the Palestinians in plural (אתם). The task מילים (`words`, phrases 350–,
  `NEXT-WORDS.md`): single words the owner finds hard, a verb as he-past + he-future
  (חיכה, יחכה), a noun as singular + plural (ערך, ערכים); a stage per source. מעצר בבית and 207–226
  (`NEXT-ARREST.md`) started that way and were opened to everyone 2026-12-08. On approval, remove `admin` from the phrases
  (and the task, if the soldiers should get it) and add the ids to `IMPORTANCE`.
- To give the owner a page to read and hear everything, and mark each phrase
  ✓ / ✗ / ✎ (copied back to chat): `python tools/review_page.py . <outdir>`
  builds it from `data.js` + `audio/`, then publish `<outdir>/index.html` with
  `audio.json` as an artifact.

## Content (`data.js`)

- `PHRASES` order is the **rank**: most important and simplest first. Append new
  phrases in rank order. `id` is permanent and never renumbered, because
  progress is keyed by it.
- The fields are documented at the top of `data.js`: `he`, `tr` (shown
  transliteration), `ar` (reference script, never shown), `say` (what the
  Arabic voice reads), optional `audio` (the owner's recording, which overrides
  the voice), `cat` and `links` (word alignment for tap-to-highlight).
- **No Arabic script in the UI.** `tr` is Hebrew letters with **full niqqud**,
  following these conventions:
  - ق → ק (said as a glottal stop)
  - ص → צ: a heavy s, never "ts" (explained in Dive In: the transliteration
    chapter and הגייה ס · צ, owner 2026-12-07); ض → צ'
  - ك → כּ, even at the end of a word, never ך
  - consonant w → וו
  - tāʾ marbūṭa → ה
  - خ → ח', ج → ג', غ → ע'. **Vowel marks go on the letter, before the
    geresh** (`גְ'`, not `ג'ְ`): a mark on the apostrophe shows as a box on Android.
  - b → בּ, always with a dagesh, so it isn't read as v
  - doubling (shadda) → **every** doubled letter gets a `+` before it
    (`וַ+קִּף`, `קַ+רִב`) and the app renders it bold (`appendTr` in `app.js`);
    the owner's rule, 2026-11-30: bold = hold the letter longer. **Except י**:
    a doubled י keeps only its dagesh, no bold (owner). Keep the dagesh too
    where it shows (not on ר ח ע א ה; on פ it would mean p).
- The 💡 breakdown explains every ending and prefix on **every** card where it
  appears, not only the first time (owner, 2026-12-01): `־ַכּ / ־כּ = שלך`, the
  ת before it (`גְ'ווַאבְּתַכּ`, `סַיָּארְתַכּ`), and `אִלְ־` whose ל is swallowed
  before ת ט ד צ צ' ס ז שׁ נ ר ל and, in this dialect, ג' (owner, 2026-12-05:
  `אִ+גִּ'דַאר`, not `אִלְגִ'דַאר`), doubling the letter (`אִצַּנְדוּק`). No `+` in `bd`.
- Masculine forms only. Every new Arabic phrase needs the owner's approval.
- `links` index the space-separated words of `he` and `tr`. Recheck them
  whenever either string changes.
- **Arabic audio is pre-recorded**, not the phone's voice: `audio/<id>.mp3`,
  made from `say` by `tools/make_audio.py` in Microsoft's Syrian male voice
  (`ar-SY-LaithNeural`, the owner's pick). After adding or changing a phrase,
  run the tool (pass ids to re-record), then bump `AUDIO_V` in `data.js`.
  `sw.js` loads `data.js` and precaches every recording for offline use.
  The phone's Arabic voice is only a fallback when a file is missing.
  **No computer needed for missing files:** `.github/workflows/record-audio.yml`
  runs `make_audio.py` (all four modes) on GitHub when `data.js`, `sounds.js` or
  `dive.js` change on main (or by hand), and commits what it recorded. Cloud
  sessions can't reach Microsoft's voice. After it commits, bump the `_V` and
  `CACHE_VERSION` so phones fetch the new files.
- **The sounds page (הגייה)** is `sounds.js` (sections, tiles, quiz sets) with
  recordings in `audio/sounds/<k>.mp3`: `tools/make_audio.py --sounds [keys]`,
  then bump `SOUNDS_V`. These use the Jordanian voice `ar-JO-TaimNeural` at -35%,
  not Laith: Laith barely makes ض / ط heavy, so every pair sounded the same
  (owner's pick, 2026-12-01). `sw.js` loads `sounds.js` and precaches them too. Its
  minimal pairs and bare syllables are new Arabic: the owner approves them.
- **צלילה לעומק (Dive In)** is `dive.js`: the chapter list and each chapter's
  content, in the sounds-page shape (sections → groups → tiles, a quiz). The
  home tile opens `screen-dive`; a chapter renders on `screen-sounds`, which
  also shows הגייה. Recordings in `audio/dive/<k>.mp3`, Laith's voice (owner):
  `tools/make_audio.py --dive [keys]`, then bump `DIVE_V`. `sw.js` precaches
  them. Each item's comment says where its Arabic comes from (`= phrase N`:
  copy `audio/N.mp3` instead of recording; `from phrase N`; `new`). New Arabic
  is approved on `python tools/dive_review.py . <outdir> [chapter keys]`,
  published with `audio.json` like the other review pages. A group with
  `wide: true` is a table (one row per item); in a letter quiz the badges are
  the answers, so they differ within a quiz group.
- **The Hebrew prompt is pre-recorded too**: `audio/he/<id>.mp3` from `he`, in
  Microsoft's Hebrew female voice (`he-IL-HilaNeural`, owner's pick):
  `tools/make_audio.py --he [ids]`. Re-record it whenever a phrase's `he` changes.
- **iPhone (Safari):** all recordings play through one shared `<audio>` player
  that the first tap unlocks (`unlockAudio` in `app.js`), so hands-free can play
  from timers. `sw.js` answers `Range` requests with 206 slices of the cached
  file, which Safari needs for audio. Untested on a real iPhone so far.
- When a recording sounds wrong, respell `say` as pronounced first, e.g.
  ق → ء, and re-record. If that fails, ask the owner to record it and set `audio`.

## Cache-busting (every asset change)

1. Bump that file's `?v=N` in `index.html`.
2. Update the same URL in `SHELL` in `sw.js` (for `data.js`, it's `DATA_JS`).
3. Bump `CACHE_VERSION` in `sw.js`.

## Running and testing

- Preview with the `arabic` launch config (port 8100) at
  `http://localhost:8100/index.html?local`. `?local` skips the service worker
  and the cloud.
- A plain `/` load registers the service worker, which then serves stale files.
  Unregister it and clear caches before re-testing.
- Users are **4-digit numbers** (owner, 2026-12-03; were 3 digits), handed out from
  an easy-to-remember pool (7272, 4554, 1967), no names anywhere (owner). The name ↔ number list
  is the owner's and never goes in the repo (it is public) or Firebase. State is
  in localStorage `arabic_state_<number>`, the signed-in user in `arabic_user`
  (`{ code }`). Per-phrase maps are keyed `'p<id>'`, because Firebase
  turns integer-keyed objects into arrays.
- Cloud sync is dormant while `FIREBASE_CONFIG` is `null` (it is set: project
  `grey-3141`). It
  syncs `users/<number>`, last write wins on `updatedAt`, except that a phone with
  no progress for that number always takes the cloud copy. Rules:
  `database.rules.json`, pasted into the Firebase console.
- **`progress.html` + `progress.js`** (owner, 2026-12-03): how each soldier uses the
  app, on phone or desktop, not linked from the app. The app counts active seconds per
  part (`learn`, `hf`, `silent`, `list`, `dive` = chapters and הגייה) while a part is
  on screen and tapped in the last 2 minutes, or while hands-free plays; kept in
  localStorage `arabic_usage_pending` and added to `usage/<code>/<day>/<part>` with
  `increment()`, plus `usage/<code>/last`. 3141 is not counted. Listing `users` and
  `usage` needs the owner's Google sign-in (admins/<uid>). Names are typed on the page
  and kept only in that browser (`arabic_progress_names`). `?demo` shows made-up data.
  The soldiers are not told (owner's choice).
- **`review.html` + `review.js`**: the owner's review of every recording on a computer
  (not linked from the app), in two views: the phrases, and every הגייה / צלילה לעומק
  tile chapter by chapter (a key shared by chapters is listed once). Hebrew,
  transliteration, Arabic script, ▶ (what the app plays today), a note per row
  (localStorage, copied out to chat) and the recorder, open on every row, saved for
  everyone like the app's. `rec.js` (`RecCore`) is the recorder both use.
- **The owner's account, code `3141`** (`MASTER_CODE`; owner, 2026-12-03, was the
  letters code `IBN`): a 4-digit code like any other, synced to `users/3141`. The
  retired codes 9999 (the owner's old test code) and IBN are refused at sign-in, and
  a phone still signed in with one moves to 3141 (`RETIRED` in `app.js`). 9999's
  progress on a phone is merged into 3141's once (flag `arabic_merged_9999`). It shows 🎙: on the learn card and in the list, and a 🎙 mode on a
  chapter / הגייה screen where tapping a tile opens the recorder. The recording
  (mono WAV, 22 kHz, trimmed and normalized in `makeWav`) replaces the voice for
  everyone: `rec/<path>` = `{ wav, t }` plus `recIdx/<path>` = `t`, which every
  phone watches live. path = `p/p<id>` or `<chapter dir>/k-<k>`. Phones keep
  copies in Cache Storage `arabic-rec` (`sw.js` never deletes it). Writing needs
  the owner's Google sign-in and their uid under `admins/` (set by hand in the
  console): the code is public, so it only shows the buttons. When a phrase's
  `say` changes and is re-recorded, the owner's own recording still wins: delete
  it in the recorder (↩) if the new voice should play.

UI text is Hebrew, RTL, written to fit **both men and women** where it reasonably
can (infinitives and impersonal forms: "לחזור אחריו…", "✓ למדתי", "לוחצים"). The
app is for female soldiers too; the Arabic phrases themselves stay masculine.
Code comments are English.

**Colours and sizes (2026-12-27):** every colour is a variable in `:root`, with its night
value in `.night` (style.css). Text colours (`--olive`, `--c-hf`…) turn light at night, so
a fill under light text uses its own `--…-fill` with `--on-fill`; never `#fff` on `--olive`.
Text needs 4.5:1 in both modes, a tap area 44px. `@media (max-height: 700px)` tightens the
practice screens for small phones: check 320×568, 360×640 and 390×844.

Back / next sit in a row right above the bottom bar: › (right) = next, ‹ (left)
= back, and both stop at the ends. The app reopens on the last screen and phrase
(`lastScreen`, `learnPosBy` per theme, `hfPos` / `slPos` per pool).
