/* ערבית מבצעית — app logic. One IIFE, no framework.
   Screens: signin, home, learn, hf (hands-free), silent, list, bin, dive (צלילה לעומק),
   sounds (one Dive In chapter, הגייה included), help. */
(function () {
  'use strict';

  // ── Constants ─────────────────────────────────────────
  var USER_KEY = 'arabic_user';            // { code } of the signed-in soldier (4 digits)
  var STATE_PREFIX = 'arabic_state_';      // + user key → that soldier's progress
  var PACE = { 1: 1.6, 2: 1.3, 3: 1, 4: 0.75, 5: 0.55 };   // ⏱ 1–5, copied from Le Français en Débat
  var AR_RATE = 0.8;                       // Arabic voice a little slow, for learners
  var HE_RATE = 1.0;
  var LOCAL_ONLY = /[?&]local\b/.test(location.search);  // ?local = never touch the cloud
  // The owner's account (3141, owner 2026-12-03): shows 🎙 buttons that replace a
  // recording for everyone. The code is public (so is this repo); saving for everyone
  // also needs the owner's Google sign-in, checked by database.rules.json (admins/<uid>).
  var MASTER_CODE = '3141';
  // Retired codes: refused at sign-in; a phone still signed in with one moves to the
  // new code. 9999 was the owner's test code (its progress moves too), IBN the old
  // letters code of the owner's account.
  var RETIRED = { '9999': '3141', 'IBN': '3141' };
  function makeUser(code) { return { code: code, key: code, master: code === MASTER_CODE }; }

  // Owner-only content (owner, 2026-12-08): a phrase or task with `admin: true` in
  // data.js shows only to the master code: new phrases the owner tries before the
  // soldiers get them. Decided at load from the saved user; signing in across that
  // line reloads the page (signIn).
  var LOAD_MASTER = (function () {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) {}
    var c = s && s.code ? String(s.code) : '';
    return (RETIRED[c.toUpperCase()] || c) === MASTER_CODE;
  })();
  if (!LOAD_MASTER) {
    PHRASES = PHRASES.filter(function (p) { return !p.admin; });
    if (typeof TASKS !== 'undefined') TASKS = TASKS.filter(function (t) { return !t.admin; });
  }

  var $ = function (id) { return document.getElementById(id); };
  var byId = {};
  var THEMES = [];        // phrase `cat`s in order of first appearance: the theme filter
  PHRASES.forEach(function (p, i) {
    p.rank = i + 1; byId[p.id] = p;
    if (THEMES.indexOf(p.cat) < 0) THEMES.push(p.cat);
  });
  // "לפי חשיבות" (no theme): IMPORTANCE in data.js, most likely to be used first.
  // With a theme picked, phrases keep the situation order of PHRASES (rank).
  var IMP = (typeof IMPORTANCE !== 'undefined') ? IMPORTANCE : [];
  PHRASES.forEach(function (p) {
    var k = IMP.indexOf(p.id);
    p.imp = k < 0 ? IMP.length + p.rank : k;
  });
  // Tasks (הכנה למשימה): picked like a theme, stored in state.theme as 'task:<key>'.
  // A task keeps its own order (stage by stage) and names the stage on the card.
  var TASK_BY = {};
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(function (t) {
    var o = { key: 'task:' + t.key, name: t.name, admin: !!t.admin, order: {}, stage: {}, n: 0 };
    t.stages.forEach(function (s) {
      s.ids.forEach(function (id) { if (byId[id] && o.order[id] === undefined) { o.order[id] = o.n++; o.stage[id] = s.t; } });
    });
    TASK_BY[o.key] = o;
  });
  var TASK_KEYS = Object.keys(TASK_BY);

  var user = null;       // { code, key }: no names anywhere, only the 4-digit code (owner, 2026-12-03; was 3 digits)
  var state = null;
  var db = null;
  var cloudReadOk = false;
  var current = 'signin';

  // ── State ─────────────────────────────────────────────
  // Per-phrase maps are keyed 'p<id>' (not bare ids): Firebase turns objects with
  // integer keys into arrays.
  function defaults() {
    return {
      v: 1, updatedAt: 0,
      learned: {},          // 'p<id>' → timestamp
      star: {},             // 'p<id>' → timestamp
      bin: {},              // 'p<id>' → timestamp: in the recycle bin, hidden everywhere else
      learnPosBy: {},       // theme ('' → '*') → id of the card Learn is on in that theme
      lastScreen: 'home',   // reopening the app returns here
      pool: 'new',          // silent: 'new' | 'learned' | 'all'
      hfPool: 'learned',    // hands-free, its own: starts on review of what was learned (owner, 2026-12-03)
      starOnly: false,
      listStar: false,      // the phrase list: ⭐ only
      learnAuto: false,     // Learn: AUTO plays the Arabic on every move to another card
      slAuto: false,        // silent: AUTO plays the Arabic as soon as it is revealed
      theme: '',            // '' = all themes, else one phrase `cat` (Learn, hands-free, silent)
      reps: 3,             // 1–5 Arabic repeats per phrase
      pace: 3,              // ⏱ 1–5
      hfPos: {},            // pool key → id of the current phrase
      slPos: {},
      helpSeen: false,
      soundsTab: '',        // the open chapter's section (tab key)
      chapter: 'tr'         // the Dive In chapter last opened (dive.js key)
    };
  }

  function normalize(s) {
    var d = defaults();
    s = s || {};
    for (var k in d) if (s[k] === undefined || s[k] === null) s[k] = d[k];
    ['learned', 'star', 'bin', 'hfPos', 'slPos', 'learnPosBy'].forEach(function (k) {
      if (typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    });
    if (!PACE[s.pace]) s.pace = 3;
    if ([1, 2, 3, 4, 5].indexOf(s.reps) < 0) s.reps = 3;
    if (['new', 'learned', 'all'].indexOf(s.pool) < 0) s.pool = 'new';
    if (['new', 'learned', 'all'].indexOf(s.hfPool) < 0) s.hfPool = 'learned';
    if (THEMES.indexOf(s.theme) < 0 && !TASK_BY[s.theme]) s.theme = '';
    delete s.name; delete s.learnPos;   // fields of older versions
    return s;
  }

  function saveLocal() {
    try { localStorage.setItem(STATE_PREFIX + user.key, JSON.stringify(state)); } catch (e) {}
  }
  function saveCloud() {
    if (db && cloudReadOk) { try { db.ref('users/' + user.key).set(state); } catch (e) {} }
  }
  function save() {
    state.updatedAt = Date.now();
    saveLocal();
    saveCloud();
  }

  var localFresh = false;   // true = this phone had no progress for this code yet
  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(STATE_PREFIX + user.key)); } catch (e) {}
    localFresh = !s;
    state = normalize(s);
  }

  // ── Cloud sync (dormant until firebase-config.js has a config) ──
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  // ☁ next to the user number on home once the cloud copy has been read.
  function setCloudMark() {
    var el = $('home-cloud');
    if (el) el.classList.toggle('hidden', !cloudReadOk);
  }
  // The Firebase SDK (app + database), loaded once per page and shared by progress
  // sync and the shared recordings. Rejects when the cloud is off (?local, no config).
  var FB_BASE = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var fbPromise = null;
  function fbLoad() {
    if (LOCAL_ONLY || !window.FIREBASE_CONFIG) return Promise.reject(new Error('cloud off'));
    if (!fbPromise) {
      fbPromise = (window.firebase && firebase.database ? Promise.resolve() :
        loadScript(FB_BASE + 'firebase-app-compat.js')
          .then(function () { return loadScript(FB_BASE + 'firebase-database-compat.js'); }))
        .then(function () {
          if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
          return firebase.database();
        });
      fbPromise.catch(function () { fbPromise = null; });   // offline: try again next time
    }
    return fbPromise;
  }
  function initCloud() {
    setCloudMark();
    if (LOCAL_ONLY || !window.FIREBASE_CONFIG) return;
    var key = user.key;
    fbLoad()
      .then(function (d) {
        db = d;
        return db.ref('users/' + key).once('value');
      })
      .then(function (snap) {
        if (!user || user.key !== key) return;   // switched user while offline
        cloudReadOk = true;
        var cloud = snap.val();
        // Last write wins, by updatedAt. A phone that had nothing for this code
        // always takes the cloud copy: its own updatedAt only says that the help
        // screen was opened a moment ago, not that it holds newer progress.
        if (cloud && (localFresh || (cloud.updatedAt || 0) > (state.updatedAt || 0))) {
          state = normalize(cloud);
          state.helpSeen = true;
          saveLocal();
          if (current !== 'hf') refreshScreen();   // hands-free picks it up on the next phrase
        } else if (!cloud || (state.updatedAt || 0) > (cloud.updatedAt || 0)) {
          saveCloud();
        }
        localFresh = false;
        setCloudMark();
        usageFlush();
      })
      .catch(function () { /* offline or blocked: keep working locally */ });
  }

  // ── Usage, for the owner's progress page (progress.html; owner, 2026-12-03) ──
  // Active seconds per part per day, counted while a part's screen is open and in
  // use (a tap in the last 2 minutes, the page on screen) or while hands-free plays.
  // Kept on the phone in USAGE_KEY ({ code: { day: { part: sec }, last } }) until
  // added to usage/<code>/<day>/<part> with increment(), so offline time counts too.
  // The owner's account is not counted.
  var USAGE_KEY = 'arabic_usage_pending';
  var lastTap = Date.now(), lastTick = Date.now(), usageBusy = false;
  function usagePart(screen) {
    if (screen === 'learn' || screen === 'hf' || screen === 'silent' || screen === 'dive' || screen === 'sounds') {
      return screen === 'sounds' ? 'dive' : screen;   // הגייה and the chapters: one part, as on home
    }
    return screen === 'list' || screen === 'bin' ? 'list' : null;
  }
  function dayKey(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function usageRead() { try { return JSON.parse(localStorage.getItem(USAGE_KEY)) || {}; } catch (e) { return {}; } }
  function usageTick() {
    var now = Date.now(), gap = now - lastTick;
    lastTick = now;
    if (!user || user.master || !/^\d{4}$/.test(user.key)) return;
    var playing = current === 'hf' && hfRunning;
    if (!playing && (document.hidden || now - lastTap > 120000)) return;
    var p = usageRead(), k = user.key;
    p[k] = p[k] || {};
    p[k].last = now;
    var part = usagePart(current), sec = Math.round(Math.min(gap, playing ? 90000 : 15000) / 1000);
    if (part && sec > 0) {
      var d = dayKey(now);
      p[k][d] = p[k][d] || {};
      p[k][d][part] = (p[k][d][part] || 0) + sec;
    }
    try { localStorage.setItem(USAGE_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function usageFlush() {
    if (usageBusy || !db || LOCAL_ONLY || !window.firebase) return;
    var sent = usageRead(), up = {}, inc = firebase.database.ServerValue.increment;
    Object.keys(sent).forEach(function (code) {
      if (!/^\d{4}$/.test(code)) return;
      Object.keys(sent[code]).forEach(function (d) {
        if (d === 'last') { up['usage/' + code + '/last'] = sent[code].last; return; }
        Object.keys(sent[code][d]).forEach(function (part) { up['usage/' + code + '/' + d + '/' + part] = inc(sent[code][d][part]); });
      });
    });
    if (!Object.keys(up).length) return;
    usageBusy = true;
    db.ref().update(up).then(function () {
      // Take off what was sent; seconds counted meanwhile stay for next time.
      var p = usageRead();
      Object.keys(sent).forEach(function (code) {
        if (!p[code]) return;
        Object.keys(sent[code]).forEach(function (d) {
          if (d === 'last') { if (p[code].last === sent[code].last) delete p[code].last; return; }
          if (!p[code][d]) return;
          Object.keys(sent[code][d]).forEach(function (part) {
            p[code][d][part] = (p[code][d][part] || 0) - sent[code][d][part];
            if (p[code][d][part] <= 0) delete p[code][d][part];
          });
          if (!Object.keys(p[code][d]).length) delete p[code][d];
        });
        if (!Object.keys(p[code]).length) delete p[code];
      });
      try { localStorage.setItem(USAGE_KEY, JSON.stringify(p)); } catch (e) {}
    }).catch(function () { /* offline or rules not updated yet: keep it for next time */ })
      .then(function () { usageBusy = false; });
  }
  ['pointerdown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastTap = Date.now(); }, true);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { usageTick(); usageFlush(); }
    else { lastTick = Date.now(); lastTap = Date.now(); }
  });
  setInterval(usageTick, 5000);
  setInterval(usageFlush, 60000);

  // ── Phrase helpers ────────────────────────────────────
  function pk(id) { return 'p' + id; }
  function isLearned(id) { return !!state.learned[pk(id)]; }
  function isStar(id) { return !!state.star[pk(id)]; }
  function setLearned(id, on) {
    if (on) state.learned[pk(id)] = Date.now(); else delete state.learned[pk(id)];
    save();
  }
  function toggleStar(id) {
    if (isStar(id)) delete state.star[pk(id)]; else state.star[pk(id)] = Date.now();
    save();
    return isStar(id);
  }
  function isBinned(id) { return !!state.bin[pk(id)]; }
  function setBinned(id, on) {
    if (on) state.bin[pk(id)] = Date.now(); else delete state.bin[pk(id)];
    save();
  }
  // Every phrase not in the recycle bin, in rank order.
  function active() { return PHRASES.filter(function (p) { return !isBinned(p.id); }); }

  function curTask() { return TASK_BY[state.theme] || null; }
  function inTheme(p) {
    var t = curTask();
    if (t) return t.order[p.id] !== undefined;
    return !state.theme || p.cat === state.theme;
  }
  function orderOf(p) { var t = curTask(); return t ? t.order[p.id] : state.theme ? p.rank : p.imp; }
  function ordered(list) {
    if (state.theme && !curTask()) return list;
    return list.slice().sort(function (a, b) { return orderOf(a) - orderOf(b); });
  }
  // What the picked theme is called in messages: 'בנושא "רכב"' / 'במשימה "חסם בדרך"'.
  function themePhrase() { var t = curTask(); return t ? 'במשימה "' + t.name + '"' : 'בנושא "' + state.theme + '"'; }
  // Label above a card: the task and stage while practising a task, else the theme.
  function cardLabel(p) {
    var t = curTask();
    return t ? t.name + ' · ' + t.stage[p.id] : p.cat;
  }
  // pk: which pool setting, 'hfPool' (hands-free) or 'pool' (silent).
  function poolKey(pk) { return state[pk] + (state.starOnly ? '*' : '') + (state.theme ? '|' + state.theme : ''); }
  function poolList(pk) {
    return ordered(active().filter(function (p) {
      if (!inTheme(p)) return false;
      if (state.starOnly && !isStar(p.id)) return false;
      if (state[pk] === 'new') return !isLearned(p.id);
      if (state[pk] === 'learned') return isLearned(p.id);
      return true;
    }));
  }
  function wordCount(s) { return String(s).trim().split(/\s+/).length; }
  // Also drops the '+' doubling marker used in `tr`.
  function stripNiqqud(s) { return String(s).replace(/[֑-ׇ+]/g, ''); }

  // In `tr`, '+' before a letter marks it doubled (shadda) where a dagesh can't
  // show it (ר ח ע א ה, and פ where a dagesh would mean p). Shown in bold.
  var DOUBLED = /\+([א-ת](?:'|[֑-ׇ])*)/;
  function appendTr(el, text) {
    text.split(DOUBLED).forEach(function (t, i) {
      if (!t) return;
      if (i % 2) {
        var b = document.createElement('b');
        b.className = 'dbl';
        b.textContent = t;
        el.appendChild(b);
      } else {
        el.appendChild(document.createTextNode(t));
      }
    });
  }

  // ── Word-by-word cards ────────────────────────────────
  // Each side is split on spaces into <span class="w" data-i>. Tapping a word lights
  // up its link group on both sides (phrase.links = [[heIdx], [trIdx]] pairs).
  function renderWords(el, text, side) {
    el.innerHTML = '';
    text.split(' ').forEach(function (w, i) {
      if (i) el.appendChild(document.createTextNode(' '));
      var s = document.createElement('span');
      s.className = 'w';
      if (side === 't') appendTr(s, w); else s.textContent = w;
      s.setAttribute('data-i', i);
      s.setAttribute('data-side', side);
      el.appendChild(s);
    });
  }
  function fillCard(heEl, trEl, p) {
    renderWords(heEl, p.he, 'h');
    renderWords(trEl, p.tr, 't');
    heEl._phrase = trEl._phrase = p;
    heEl._other = trEl; trEl._other = heEl;
  }
  // 💡 word breakdown: p.bd lines; pointed (niqqud) words are transliteration → bold.
  function renderBd(ul, p) {
    ul.innerHTML = '';
    (p.bd || []).forEach(function (line) {
      var li = document.createElement('li');
      line.split(/(\s+)/).forEach(function (tok) {
        if (/[ְ-ׇ]/.test(tok)) {
          var b = document.createElement('b');
          b.className = 'bd-tr';
          b.textContent = tok;
          li.appendChild(b);
        } else {
          li.appendChild(document.createTextNode(tok));
        }
      });
      ul.appendChild(li);
    });
  }
  // 💡 button + box pair (hands-free, silent): reset on every new phrase.
  function resetBd(btn, box, p) {
    btn.classList.toggle('hidden', !(p && p.bd && p.bd.length));
    btn.classList.remove('on');
    btn.setAttribute('aria-expanded', 'false');
    box.classList.add('hidden');
  }
  function bindBd(btn, box, current) {
    btn.addEventListener('click', function () {
      var p = current(); if (!p) return;
      var open = box.classList.contains('hidden');
      if (open) renderBd(box, p);
      box.classList.toggle('hidden', !open);
      btn.classList.toggle('on', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) box.scrollIntoView({ block: 'nearest' });
    });
    // The box sits inside the tap-to-pause / tap-to-reveal area: reading it is not a tap.
    box.addEventListener('click', function (e) { e.stopPropagation(); });
  }
  function clearHl(el) {
    var ws = el.querySelectorAll('.w.hl');
    for (var i = 0; i < ws.length; i++) ws[i].classList.remove('hl');
  }
  function onWordTap(e) {
    var w = e.target.closest ? e.target.closest('.w') : null;
    if (!w) return false;
    if (w.closest('#sl-body') && !slRevealed) return false;         // בשקט before the reveal: the tap reveals
    if (w.closest('.item.compact') && !w.closest('.item.open')) return false;   // a closed list row: the tap plays
    var box = w.parentNode, other = box._other, p = box._phrase;
    if (!p || !other) return false;
    var side = w.getAttribute('data-side'), i = +w.getAttribute('data-i');
    var wasOn = w.classList.contains('hl');
    clearHl(box); clearHl(other);
    if (wasOn) return true;
    var heBox = side === 'h' ? box : other, trBox = side === 'h' ? other : box;
    var link = null;
    (p.links || []).forEach(function (l) {
      if ((side === 'h' ? l[0] : l[1]).indexOf(i) >= 0) link = l;
    });
    if (!link) { w.classList.add('hl'); return true; }
    link[0].forEach(function (k) { var x = heBox.querySelector('[data-i="' + k + '"]'); if (x) x.classList.add('hl'); });
    link[1].forEach(function (k) { var x = trBox.querySelector('[data-i="' + k + '"]'); if (x) x.classList.add('hl'); });
    return true;
  }
  document.addEventListener('click', function (e) {
    if (onWordTap(e)) e.stopPropagation();
  }, true);

  // ── Audio: TTS, recordings, beep, wake-lock ───────────
  var voices = [];
  function loadVoices() { if ('speechSynthesis' in window) voices = speechSynthesis.getVoices() || []; }
  function pickVoice(lang) {
    var prefixes = lang === 'he' ? ['he', 'iw'] : ['ar'];
    for (var i = 0; i < voices.length; i++) {
      var l = voices[i].lang.replace('_', '-').toLowerCase();
      for (var j = 0; j < prefixes.length; j++) if (l.indexOf(prefixes[j]) === 0) return voices[i];
    }
    return null;
  }

  // Speaks `text`, then calls cb once. Android clips the first syllable when speak()
  // follows cancel() at once, so each utterance starts after a short lead-in; a
  // fallback timer covers an engine that never fires onend (same as Débat).
  var lastCancel = 0, waiting = [], audioEl = null;
  function cancelSpeech() {
    lastCancel = Date.now();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (audioEl) { audioEl.onended = audioEl.onerror = null; audioEl.pause(); audioEl = null; }
    var w = waiting; waiting = [];
    w.forEach(function (x) { clearTimeout(x.t); });
  }
  function speak(text, lang, rate, cb) {
    cb = cb || function () {};
    if (!('speechSynthesis' in window)) { setTimeout(cb, 1500); return; }
    var done = false, fallback = null;
    function finish() { if (done) return; done = true; clearTimeout(fallback); cb(); }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'he' ? 'he-IL' : 'ar';
    u.rate = rate;
    var v = pickVoice(lang);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.onend = finish; u.onerror = finish;
    var lead = Math.max(350, 700 - (Date.now() - lastCancel));
    fallback = setTimeout(finish, Math.max(3000, wordCount(text) * 700 / rate + 2500) + lead);
    var entry = {};
    entry.t = setTimeout(function () {
      var k = waiting.indexOf(entry); if (k >= 0) waiting.splice(k, 1);
      speechSynthesis.speak(u);
    }, lead);
    waiting.push(entry);
  }
  // The Arabic: recorded file first (owner's recording, else audio/<id>.mp3 in the
  // chosen voice); if it can't play, fall back to the phone's Arabic voice.
  // iPhone: one shared <audio> player, unlocked by the first tap (see unlockAudio),
  // because Safari blocks a new player started from a timer, as in hands-free.
  function phraseUrl(p) { return p.audio || ('audio/' + p.id + '.mp3?v=' + AUDIO_V); }
  function audioUrl(p) { return recUrl('p/p' + p.id) || phraseUrl(p); }   // the owner's shared recording wins
  // The Hebrew prompt is recorded too (Microsoft's Hila voice): audio/he/<id>.mp3.
  function hebrewUrl(p) { return 'audio/he/' + p.id + '.mp3?v=' + AUDIO_V; }
  var player = new Audio();
  player.preload = 'auto';
  var playToken = 0;
  // Play a recording on the shared player; if it can't play, call fallbackSpeak(cb).
  function playFile(url, fallbackSpeak, cb) {
    cb = cb || function () {};
    var my = ++playToken, done = false;
    audioEl = player;
    function finish() { if (done) return; done = true; if (my === playToken && audioEl === player) audioEl = null; cb(); }
    function fallback() {
      if (done) return;
      if (my !== playToken || audioEl !== player) { finish(); return; }   // cancelled or replaced
      done = true; audioEl = null;
      fallbackSpeak(cb);
    }
    player.onended = function () { if (my === playToken) finish(); };
    player.onerror = function () { if (my === playToken) fallback(); };
    player.src = url;
    var pr = player.play();
    if (pr && pr.catch) pr.catch(function (e) {
      // NotAllowedError = autoplay blocked; AbortError = paused/replaced; else a load failure.
      if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) finish(); else fallback();
    });
  }
  function speakArabic(p, cb) {
    playFile(audioUrl(p), function (done) { speak(p.say || p.ar, 'ar', AR_RATE, done); }, cb);
  }
  function speakHebrew(p, cb) {
    playFile(hebrewUrl(p), function (done) { speak(p.he, 'he', HE_RATE, done); }, cb);
  }

  // ── Shared recordings: the owner's own voice ──────────
  // The owner's account can record any phrase or Dive In / הגייה tile, and the
  // recording replaces the voice for everyone. In Firebase: rec/<path> =
  // { wav: base64, t } and a small index recIdx/<path> = t that every phone
  // watches. path = 'p/p<id>' for a phrase, '<chapter dir>/k-<k>' for a tile
  // (prefixed keys: Firebase turns integer keys into arrays). Each phone keeps
  // its copies in Cache Storage 'arabic-rec' (sw.js leaves it alone), so they
  // play offline, and plays them from blob URLs.
  var REC_CACHE = 'arabic-rec';
  var REC_IDX_KEY = 'arabic_rec_idx';   // path → t of the copies on this phone
  var recUrls = {};                      // path → blob URL
  var recIdx = {};
  var recPending = {};                   // path → t being saved from this phone right now
  try { recIdx = JSON.parse(localStorage.getItem(REC_IDX_KEY)) || {}; } catch (e) {}
  function recUrl(path) { return recUrls[path] || null; }
  function recSaveIdx() { try { localStorage.setItem(REC_IDX_KEY, JSON.stringify(recIdx)); } catch (e) {} }
  function recCache() { return ('caches' in window) ? caches.open(REC_CACHE) : Promise.reject(new Error('no cache')); }
  function recSet(path, blob, t) {
    if (recUrls[path]) URL.revokeObjectURL(recUrls[path]);
    recUrls[path] = URL.createObjectURL(blob);
    recIdx[path] = t; recSaveIdx();
    recChanged();
    return recCache().then(function (c) {
      return c.put('rec/' + path, new Response(blob, { headers: { 'Content-Type': 'audio/wav' } }));
    }).catch(function () {});
  }
  function recDrop(path) {
    if (recUrls[path]) URL.revokeObjectURL(recUrls[path]);
    delete recUrls[path]; delete recIdx[path]; recSaveIdx();
    recChanged();
    return recCache().then(function (c) { return c.delete('rec/' + path); }).catch(function () {});
  }
  // At start: the copies already on this phone (works offline)…
  function recLoadLocal() {
    var paths = Object.keys(recIdx);
    if (!paths.length) return Promise.resolve();
    return recCache().then(function (c) {
      return Promise.all(paths.map(function (path) {
        return c.match('rec/' + path).then(function (res) {
          if (!res) { delete recIdx[path]; return; }
          return res.blob().then(function (b) { recUrls[path] = URL.createObjectURL(b); });
        });
      }));
    }).then(function () { recSaveIdx(); recChanged(); }).catch(function () {});
  }
  // …then the cloud index, watched live: new, changed and removed recordings
  // reach every open app within seconds.
  function recWatch() {
    fbLoad().then(function (d) {
      d.ref('recIdx').on('value', function (snap) {
        var v = snap.val() || {}, idx = {};
        Object.keys(v).forEach(function (kind) {
          Object.keys(v[kind] || {}).forEach(function (key) { idx[kind + '/' + key] = v[kind][key]; });
        });
        Object.keys(recIdx).forEach(function (path) { if (!(path in idx) && !(path in recPending)) recDrop(path); });
        Object.keys(idx).forEach(function (path) {
          if ((recIdx[path] === idx[path] && recUrls[path]) || recPending[path] === idx[path]) return;
          d.ref('rec/' + path).once('value').then(function (s) {
            var r = s.val();
            if (r && r.wav) recSet(path, b64Blob(r.wav, 'audio/wav'), r.t || idx[path]);
          }).catch(function () {});
        });
      }, function () {});
    }).catch(function () {});
  }
  var b64Blob = RecCore.b64Blob, blobB64 = RecCore.blobB64;   // rec.js
  // The owner's account sees which cards and tiles already have the owner's voice.
  function recChanged() {
    if (!user || !user.master) return;
    if (current === 'learn') markLearnRec();
    if (current === 'list') markListRec();
    if (current === 'sounds' && sndRecMode) markTilesRec();
  }

  // ── Recorder (the owner's account only) ───────────────────────
  var REC_MAX = RecCore.MAX;   // seconds
  var take = null;         // the last recording (a WAV blob), not saved yet
  var takeUrl = null;
  var capTimer = null;
  var recTarget = null;    // { path, where, he, tr, orig, say }
  // Capture and WAV making live in rec.js (shared with review.html).
  var capStart = RecCore.start, makeWav = RecCore.makeWav;

  function phraseTarget(p) {
    return { path: 'p/p' + p.id, where: cardLabel(p), he: p.he, tr: p.tr, orig: phraseUrl(p), say: p.say || p.ar };
  }
  function tileTarget(it) {
    return { path: tilePath(it), where: (chap.title || 'הגייה') + ' · ' + it.l, he: it.he || 'הברה', tr: it.tr, orig: tileUrl(it), say: it.say };
  }
  function recPlay(url, btn) {
    cancelSpeech();
    if (btn) btn.classList.add('playing');
    var t = recTarget;
    playFile(url, function (done) { speak(t.say, 'ar', AR_RATE, done); }, function () { if (btn) btn.classList.remove('playing'); });
  }
  function recStatus(text, isErr) {
    var el = $('rec-status');
    el.textContent = text;
    el.classList.toggle('error', !!isErr);
  }
  function setTake(blob) {
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    take = blob; takeUrl = blob ? URL.createObjectURL(blob) : null;
    $('rec-after').classList.toggle('hidden', !blob);
  }
  function recRefresh() {
    var path = recTarget.path, has = !!recUrls[path];
    $('rec-has').textContent = has ? '✓ כאן כבר מושמעת ההקלטה שלך, מ־' + new Date(recIdx[path]).toLocaleDateString('he-IL') + '.' : '';
    $('rec-has').classList.toggle('hidden', !has);
    $('rec-tts').classList.toggle('hidden', !has);
    $('rec-reset').classList.toggle('hidden', !has);
    $('rec-btn').classList.remove('on');
    $('rec-btn-text').textContent = take ? 'להקליט שוב' : 'להקליט';
    $('rec-save').textContent = LOCAL_ONLY ? '✓ לשמור (רק בטלפון הזה)' : '✓ לשמור לכולם';
  }
  function openRecorder(t) {
    cancelSpeech();
    recTarget = t;
    setTake(null);
    $('rec-where').textContent = t.where;
    $('rec-he').textContent = t.he;
    $('rec-tr').innerHTML = '';
    appendTr($('rec-tr'), t.tr);
    recStatus('');
    recRefresh();
    $('rec-sheet').classList.remove('hidden');
    recAuthLoad();
  }
  function recClose() {
    if (RecCore.active()) { clearTimeout(capTimer); RecCore.cancel(); }
    cancelSpeech();
    setTake(null);
    $('rec-sheet').classList.add('hidden');
    recTarget = null;
  }
  function recOpen() { return !$('rec-sheet').classList.contains('hidden'); }

  $('rec-cur').addEventListener('click', function () { recPlay(recUrls[recTarget.path] || recTarget.orig, this); });
  $('rec-tts').addEventListener('click', function () { recPlay(recTarget.orig, this); });
  $('rec-hear').addEventListener('click', function () { if (takeUrl) recPlay(takeUrl, this); });
  $('rec-close').addEventListener('click', function () {
    if (take && !confirm('ההקלטה לא נשמרה. לסגור בלי לשמור?')) return;
    recClose();
  });
  $('rec-btn').addEventListener('click', function () {
    if (RecCore.stopping()) return;
    if (RecCore.active()) { recStopCap(); return; }
    cancelSpeech();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { recStatus('הדפדפן הזה לא מאפשר הקלטה.', true); return; }
    setTake(null);
    this.classList.add('on');
    $('rec-btn-text').textContent = 'לעצור';
    recStatus('פותח מיקרופון… רגע לפני שמדברים.');
    capStart().then(function () {
      if (!RecCore.active()) return;
      recStatus('● מקליט: אומרים את המשפט עכשיו, ואז נוגעים "לעצור".');
      clearTimeout(capTimer);
      capTimer = setTimeout(function () { if (RecCore.active()) recStopCap(); }, REC_MAX * 1000);
    }, function (e) {
      recRefresh();
      recStatus(e && e.name === 'NotAllowedError' ? 'אין גישה למיקרופון: מאשרים אותה בהגדרות הדפדפן ומנסים שוב.' : 'לא הצלחתי להתחיל להקליט.', true);
    });
  });
  function recStopCap() {
    clearTimeout(capTimer);
    recStatus('מסיים…');
    RecCore.stop().then(function (raw) {
      if (!recTarget) return;   // closed meanwhile
      recTakeReady(raw && makeWav(raw));
    });
  }
  function recTakeReady(blob) {
    setTake(blob);
    recRefresh();
    if (!blob) { recStatus('לא נשמע קול. מנסים שוב, קרוב יותר לטלפון.', true); return; }
    recStatus('');
    recPlay(takeUrl, $('rec-hear'));   // hear it once right away
  }
  $('rec-save').addEventListener('click', function () {
    if (!take || !recTarget) return;
    var path = recTarget.path, blob = take, t = Date.now(), btn = this;
    if (LOCAL_ONLY) { recSet(path, blob, t).then(recSaved); return; }
    if (!recAuthUser) { recStatus('קודם נכנסים עם Google (הכפתור למעלה).', true); return; }
    btn.disabled = true;
    recStatus('שומר…');
    recPending[path] = t;
    blobB64(blob).then(function (b64) {
      return fbLoad().then(function (d) {
        var up = {};
        up['rec/' + path] = { wav: b64, t: t };
        up['recIdx/' + path] = t;
        return d.ref().update(up);
      });
    }).then(function () { return recSet(path, blob, t); })
      .then(recSaved, function (e) { recStatus(recErr(e), true); })
      .then(function () { delete recPending[path]; btn.disabled = false; });
  });
  function recSaved() {
    setTake(null);
    recRefresh();
    recStatus(LOCAL_ONLY ? '✓ נשמר בטלפון הזה.' : '✓ נשמר. מעכשיו כולם שומעים את ההקלטה שלך.');
  }
  $('rec-reset').addEventListener('click', function () {
    if (!recTarget || !confirm('למחוק את ההקלטה שלך? כולם ישמעו שוב את הקול המקורי.')) return;
    var path = recTarget.path;
    function done() { recRefresh(); recStatus('✓ נמחק. שומעים שוב את הקול המקורי.'); }
    if (LOCAL_ONLY) { recDrop(path).then(done); return; }
    if (!recAuthUser) { recStatus('קודם נכנסים עם Google (הכפתור למעלה).', true); return; }
    fbLoad().then(function (d) {
      var up = {};
      up['rec/' + path] = null;
      up['recIdx/' + path] = null;
      return d.ref().update(up);
    }).then(function () { return recDrop(path); })
      .then(done, function (e) { recStatus(recErr(e), true); });
  });
  function recErr(e) {
    if (/permission/i.test(String(e && (e.code || e.message)))) {
      recAdmin = false; recAuthShow();
      return 'אין הרשאה לשמור: החשבון הזה עוד לא מוגדר כמנהל (המזהה למטה).';
    }
    return 'השמירה נכשלה. בודקים קליטה ומנסים שוב.';
  }

  // Google sign-in, needed only to save for everyone (database.rules.json lets
  // only the uids listed under admins/ write recordings).
  var recAuthUser = null, recAdmin = null, recAuthBound = false;
  function recAuthLoad() {
    if (LOCAL_ONLY || !window.FIREBASE_CONFIG) { $('rec-login').classList.add('hidden'); return; }
    fbLoad().then(function () {
      return firebase.auth ? null : loadScript(FB_BASE + 'firebase-auth-compat.js');
    }).then(function () {
      if (!recAuthBound) {
        recAuthBound = true;
        firebase.auth().onAuthStateChanged(function (u) {
          recAuthUser = u; recAdmin = null; recAuthShow();
          if (u) recCheckAdmin();
        });
        firebase.auth().getRedirectResult().catch(function () {});
      }
      recAuthShow();
    }).catch(function () { recStatus('אין חיבור לענן כרגע: אפשר להקליט ולשמוע, השמירה לכולם צריכה קליטה.', true); });
  }
  function recAuthShow() {
    $('rec-login').classList.toggle('hidden', !!recAuthUser || !recAuthBound);
    var el = $('rec-uid');
    if (!recAuthUser || recAdmin !== false) { el.classList.add('hidden'); return; }
    el.innerHTML = '';
    el.appendChild(document.createTextNode('החשבון הזה עוד לא מנהל. במסוף Firebase מוסיפים תחת admins את המזהה הזה עם הערך true: '));
    var c = document.createElement('code'); c.textContent = recAuthUser.uid; el.appendChild(c);
    var b = document.createElement('button'); b.className = 'btn-link'; b.textContent = 'העתקה';
    b.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(recAuthUser.uid).then(function () { b.textContent = '✓ הועתק'; }, function () {});
    });
    el.appendChild(b);
    el.classList.remove('hidden');
  }
  function recCheckAdmin() {
    var u = recAuthUser;
    fbLoad().then(function (d) { return d.ref('admins/' + u.uid).once('value'); })
      .then(function (s) { if (u === recAuthUser) { recAdmin = s.val() === true; recAuthShow(); } },
            function () { if (u === recAuthUser) { recAdmin = false; recAuthShow(); } });
  }
  $('rec-google').addEventListener('click', function () {
    if (!window.firebase || !firebase.auth) { recStatus('רגע, עוד טוען…'); return; }
    var prov = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(prov).catch(function (e) {
      var code = (e && e.code) || '';
      if (/popup-blocked|operation-not-supported/.test(code)) return firebase.auth().signInWithRedirect(prov);
      if (/popup-closed|cancelled-popup/.test(code)) return;
      if (/unauthorized-domain/.test(code)) { recStatus('צריך להוסיף את ' + location.hostname + ' לרשימת Authorized domains במסוף Firebase.', true); return; }
      recStatus('הכניסה נכשלה (' + code + ').', true);
    });
  });

  // First tap anywhere unlocks sound for the rest of the session (iPhone Safari):
  // a silent clip on the shared player, an empty utterance, and the beep's AudioContext.
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  var audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try { if (!player.src) { player.src = SILENT; var pr = player.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
    try {
      if ('speechSynthesis' in window) {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      }
    } catch (e) {}
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) {}
  }
  document.addEventListener('touchend', unlockAudio, true);
  document.addEventListener('click', unlockAudio, true);

  var actx = null;
  function beep(cb) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 880; g.gain.value = 0.06;
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + 0.12);
    } catch (e) {}
    setTimeout(cb, 300);
  }

  var wakeLock = null;
  function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (wl) {
      wakeLock = wl;
      wl.addEventListener('release', function () { wakeLock = null; });
    }).catch(function () {});
  }
  function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; } }

  // ── Navigation ────────────────────────────────────────
  var ENTER = {};
  var LEAVE = {};
  function go(name, fromPop) {
    if (recOpen()) recClose();   // the phone's back button leaves the recorder too
    if (LEAVE[current]) LEAVE[current]();
    hideToast();   // "undo" belongs to the screen the phrase was deleted on
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.add('hidden');
    $('screen-' + name).classList.remove('hidden');
    var from = current;
    current = name;
    window.scrollTo(0, 0);
    if (!fromPop && name !== 'home' && name !== 'signin' && from === 'home') history.pushState({ s: name }, '');
    if (state && name !== 'signin' && name !== 'help' && state.lastScreen !== name) { state.lastScreen = name; save(); }
    if (ENTER[name]) ENTER[name]();
  }
  function refreshScreen() { if (ENTER[current]) ENTER[current](); }
  window.addEventListener('popstate', function () {
    if (current !== 'home' && current !== 'signin') go('home', true);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-go]') : null;
    if (!b) return;
    var to = b.getAttribute('data-go');
    if (to === 'home' && current !== 'home' && history.state && history.state.s) { history.back(); return; }
    go(to);
  });

  // ── Sign-in ───────────────────────────────────────────
  function signIn() {
    var code = $('in-code').value.trim();
    var err = $('signin-error');
    if (RETIRED[code.toUpperCase()]) { err.textContent = 'הקוד הזה כבר לא בשימוש.'; err.classList.remove('hidden'); return; }
    if (!/^\d{4}$/.test(code)) { err.textContent = 'הקוד האישי הוא 4 ספרות.'; err.classList.remove('hidden'); return; }
    err.classList.add('hidden');
    user = makeUser(code);
    try { localStorage.setItem(USER_KEY, JSON.stringify({ code: code })); } catch (e) {}
    if (user.master !== LOAD_MASTER) { location.reload(); return; }   // owner-only phrases in or out
    startSession();
  }
  function startSession() {
    loadState();
    initCloud();
    if (!state.helpSeen) {
      state.helpSeen = true; save();
      go('home');
      go('help');
    } else {
      // Reopen where the soldier left off (home stays underneath for the back button).
      // Read it before go('home'), which records 'home' as the last screen.
      var resume = state.lastScreen;
      go('home');
      if (['learn', 'hf', 'silent', 'list', 'bin', 'dive', 'sounds'].indexOf(resume) >= 0) go(resume);
    }
  }
  $('btn-signin').addEventListener('click', signIn);
  $('in-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') signIn(); });
  $('btn-switch-user').addEventListener('click', function () {
    if (!confirm('להחליף משתמש? ההתקדמות של קוד ' + user.code + ' נשמרת.')) return;
    try { localStorage.removeItem(USER_KEY); } catch (e) {}
    user = null; state = null; db = null; cloudReadOk = false;
    $('in-code').value = '';
    go('signin');
  });

  // ── Home ──────────────────────────────────────────────
  ENTER.home = function () {
    var act = active();
    var total = act.length;
    var learned = act.filter(function (p) { return isLearned(p.id); }).length;
    var stars = act.filter(function (p) { return isStar(p.id); }).length;
    $('home-stats').innerHTML = '<span dir="ltr"><b>' + learned + '</b> / ' + total + '</span> נלמדו' +
      '<span class="sep">·</span><b>' + stars + '</b> ⭐';
    $('home-bar').style.width = (total ? 100 * learned / total : 0) + '%';
    // למידה says where it goes on: the next phrase, and the task or theme it is in.
    var q = learnQueue(), next = q.list[q.idx], t = curTask();
    var where = t ? t.name : state.theme;
    $('home-next').textContent = !next ? (where ? where + ': הכל נלמד ✓' : 'הכל נלמד ✓')
      : (learned || where ? 'ממשיכים' : 'מתחילים') + (where ? ' ב' + where : '') + ': ' + next.he;
    renderHomeThemes(act);
    $('home-user').textContent = user.master ? 'מנהל (' + user.code + ') · 🎙 פעיל' : 'קוד ' + user.code;
    $('admin-progress').classList.toggle('hidden', !user.master);   // small link to the team's progress page (progress.html)
    setCloudMark();
  };

  // 🌙: night colours. Follows the phone until tapped; tapping back to what the phone
  // says follows it again. Per phone, not per user ('arabic_night' = 'on' | 'off').
  var NIGHT_KEY = 'arabic_night';
  var nightMq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function nightPick() { try { return localStorage.getItem(NIGHT_KEY); } catch (e) { return null; } }
  function setNight() {
    var v = nightPick(), on = v ? v === 'on' : !!(nightMq && nightMq.matches);
    document.documentElement.classList.toggle('night', on);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', on ? '#14160F' : '#3F4E2A');
    $('btn-night').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('btn-night').classList.toggle('on', on);
  }
  $('btn-night').addEventListener('click', function () {
    var on = !document.documentElement.classList.contains('night');
    try {
      if (on === !!(nightMq && nightMq.matches)) localStorage.removeItem(NIGHT_KEY);
      else localStorage.setItem(NIGHT_KEY, on ? 'on' : 'off');
    } catch (e) {}
    setNight();
  });
  if (nightMq) { if (nightMq.addEventListener) nightMq.addEventListener('change', setNight); else nightMq.addListener(setNight); }
  setNight();

  // Home: learned / total per task and per theme. Tapping one opens Learn on it.
  function homeChip(box, key, name, list, cls) {
    if (!list.length) return;
    var done = list.filter(function (p) { return isLearned(p.id); }).length;
    var b = document.createElement('button');
    b.className = 'theme-chip' + (cls ? ' ' + cls : '') + (done === list.length ? ' done' : '');
    b.setAttribute('data-theme', key);
    b.innerHTML = '<span class="theme-name"></span><span class="theme-count" dir="ltr">' + done + '/' + list.length + '</span>' +
      '<span class="theme-bar"><i style="width:' + Math.round(100 * done / list.length) + '%"></i></span>';
    b.querySelector('.theme-name').textContent = name;
    box.appendChild(b);
  }
  function renderHomeThemes(act) {
    var box = $('home-themes');
    box.innerHTML = '';
    THEMES.forEach(function (t) {
      homeChip(box, t, t, act.filter(function (p) { return p.cat === t; }));
    });
    var tbox = $('home-tasks');
    tbox.innerHTML = '';
    TASK_KEYS.forEach(function (k) {
      var t = TASK_BY[k];
      homeChip(tbox, k, t.name, act.filter(function (p) { return t.order[p.id] !== undefined; }), 'task-chip' + (t.admin ? ' task-admin' : ''));
    });
    $('home-tasks-wrap').classList.toggle('hidden', !tbox.children.length);
  }
  ['home-themes', 'home-tasks'].forEach(function (id) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('[data-theme]'); if (!b) return;
      state.theme = b.getAttribute('data-theme'); save();
      go('learn');
    });
  });

  // Chip row on Learn / hands-free / silent: "לפי חשיבות", the tasks, then every theme.
  function renderThemes(box) {
    box.innerHTML = '';
    [''].concat(TASK_KEYS, THEMES).forEach(function (t) {
      var b = document.createElement('button');
      var task = TASK_BY[t];
      b.className = 'chip chip-theme' + (t ? '' : ' chip-imp') + (task ? ' chip-task' : '') + (state.theme === t ? ' on' : '');
      b.setAttribute('data-theme-pick', t);
      b.setAttribute('aria-pressed', state.theme === t ? 'true' : 'false');
      b.textContent = task ? task.name : (t || 'לפי חשיבות');
      box.appendChild(b);
    });
    var on = box.querySelector('.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function bindThemes(box, onChange) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-theme-pick]'); if (!b) return;
      state.theme = b.getAttribute('data-theme-pick'); save();
      renderThemes(box);
      onChange();
    });
  }

  // ── Learn ─────────────────────────────────────────────
  var learnList = [], learnIdx = 0;
  ENTER.learn = function () {
    renderThemes($('learn-themes'));
    $('learn-done-text').textContent = state.theme
      ? 'כל המשפטים ' + themePhrase() + ' נלמדו. אפשר לבחור נושא אחר למעלה, או "לפי חשיבות".'
      : 'כל המשפטים נלמדו. אפשר לחזור עליהם ב"ידיים חופשיות" או ב"בשקט".';
    var q = learnQueue();
    learnList = q.list; learnIdx = q.idx;
    showLearn();
  };
  // What Learn goes through now, and the card it resumes on (home shows it too).
  function learnQueue() {
    var list = ordered(active().filter(function (p) { return !isLearned(p.id) && inTheme(p); })), idx = 0;
    // Each theme (and "by importance") remembers its own place.
    var pos = state.learnPosBy[themeKey()];
    if (pos) {
      var at = byId[pos];
      if (at) {
        // Resume on that card, or on the first unlearned one after it.
        for (var i = 0; i < list.length; i++) if (orderOf(list[i]) >= orderOf(at)) { idx = i; break; }
      }
    }
    return { list: list, idx: idx };
  }
  LEAVE.learn = function () { cancelSpeech(); };
  function showLearn() {
    cancelSpeech();
    var empty = !learnList.length;
    $('learn-body').classList.toggle('hidden', empty);
    $('learn-footer').classList.toggle('hidden', empty);
    $('learn-done').classList.toggle('hidden', !empty);
    $('learn-counter').textContent = empty ? '' : (learnIdx + 1) + ' / ' + learnList.length;
    $('learn-prev').disabled = empty || learnIdx === 0;
    $('learn-next').disabled = empty || learnIdx >= learnList.length - 1;
    $('learn-bin').disabled = empty;
    markLearnRec();
    if (empty) return;
    var p = learnList[learnIdx];
    $('learn-cat').textContent = cardLabel(p);
    fillCard($('learn-he'), $('learn-tr'), p);
    setStarBtn($('learn-star'), p.id);
    $('learn-bd').classList.toggle('hidden', !(p.bd && p.bd.length));
    $('learn-bd').classList.remove('on');
    $('learn-bd').setAttribute('aria-expanded', 'false');
    $('learn-bd-box').classList.add('hidden');
    setAutoBtn();
    if (state.learnPosBy[themeKey()] !== p.id) { state.learnPosBy[themeKey()] = p.id; save(); }
  }
  function themeKey() { return state.theme || '*'; }
  bindThemes($('learn-themes'), function () { ENTER.learn(); });
  $('learn-prev').addEventListener('click', function () { if (learnIdx > 0) { learnIdx--; showLearn(); learnAutoPlay(); } });
  $('learn-next').addEventListener('click', function () { if (learnIdx < learnList.length - 1) { learnIdx++; showLearn(); learnAutoPlay(); } });
  // AUTO (under 🔊): every move to another card plays its Arabic, as if 🔊 were tapped.
  function setAutoBtn() {
    var b = $('learn-auto');
    b.classList.toggle('on', !!state.learnAuto);
    b.setAttribute('aria-pressed', state.learnAuto ? 'true' : 'false');
  }
  function learnAutoPlay() { if (state.learnAuto && learnList[learnIdx]) $('learn-play').click(); }
  $('learn-auto').addEventListener('click', function () {
    state.learnAuto = !state.learnAuto; save();
    setAutoBtn();
    if (state.learnAuto) learnAutoPlay();
  });
  $('learn-play').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (!p) return;
    var btn = this;
    cancelSpeech();
    btn.classList.add('playing');
    speakArabic(p, function () { btn.classList.remove('playing'); });
  });
  // 🎙 (the owner's account): record this phrase in the owner's voice, for everyone.
  // Filled in when the card already plays the owner's recording.
  function markLearnRec() {
    var b = $('learn-rec'), p = learnList[learnIdx];
    b.classList.toggle('hidden', !user || !user.master || !p);
    b.classList.toggle('on', !!(p && recUrl('p/p' + p.id)));
  }
  $('learn-rec').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (p) openRecorder(phraseTarget(p));
  });
  $('learn-star').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (p) { toggleStar(p.id); setStarBtn(this, p.id); }
  });
  $('learn-bd').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (!p) return;
    var box = $('learn-bd-box'), open = box.classList.contains('hidden');
    if (open) renderBd(box, p);
    box.classList.toggle('hidden', !open);
    this.classList.toggle('on', open);
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) box.scrollIntoView({ block: 'nearest' });
  });
  function learnDropCurrent() {
    learnList.splice(learnIdx, 1);
    if (learnIdx >= learnList.length) learnIdx = Math.max(0, learnList.length - 1);
    showLearn();
    learnAutoPlay();
  }
  $('learn-know').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (!p) return;
    setLearned(p.id, true);
    learnDropCurrent();
  });
  $('learn-bin').addEventListener('click', function () {
    var p = learnList[learnIdx]; if (!p) return;
    binPhrase(p.id);
    learnDropCurrent();
  });

  function setStarBtn(btn, id) {
    var on = isStar(id);
    btn.classList.toggle('on', on);
    btn.textContent = on ? '★' : '☆';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  // ── Shared options (pool, ⭐ only, reps, pace) ─────────
  function renderOptions(box, pk) {
    var b = box.querySelectorAll('[data-pool]');
    for (var i = 0; i < b.length; i++) b[i].classList.toggle('on', b[i].getAttribute('data-pool') === state[pk]);
    var s = box.querySelector('[data-staronly]');
    s.classList.toggle('on', state.starOnly);
    s.setAttribute('aria-pressed', state.starOnly ? 'true' : 'false');
  }
  function bindOptions(box, pk, onChange) {
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-pool')) { state[pk] = t.getAttribute('data-pool'); save(); onChange('pool'); }
      else if (t.hasAttribute('data-staronly')) { state.starOnly = !state.starOnly; save(); onChange('pool'); }
      renderOptions(box, pk);
    });
  }
  function emptyText(pk) {
    if (state.theme) return 'אין כאן משפטים ' + themePhrase() + ' עם הבחירה הזו. אפשר לבחור נושא אחר, "לפי חשיבות", או "חדשים / נלמדו / הכל".';
    if (state.starOnly) return 'אין משפטים עם ⭐ בקבוצה הזו. אפשר לסמן ⭐ בלמידה או ברשימה.';
    if (state[pk] === 'learned') return 'עדיין אין משפטים שנלמדו. בלמידה, לוחצים על ✓ למדתי.';
    if (state[pk] === 'new') return 'אין משפטים חדשים, הכל נלמד ✓. אפשר לבחור "נלמדו" או "הכל".';
    return 'אין משפטים.';
  }
  // Nothing learned yet: the way out of an empty round is Learn.
  function showEmptyGo(btn, pk, empty) {
    btn.classList.toggle('hidden', !(empty && state[pk] === 'learned' && !state.starOnly));
  }
  function indexFor(list, posMap, pk) {
    var id = posMap[poolKey(pk)];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return 0;
  }

  // ── Hands-free ────────────────────────────────────────
  // Per phrase: beep → Hebrew → silence to try → (Arabic → silence to repeat) × reps → next.
  var hfList = [], hfIdx = 0, hfRunning = false, hfSteps = [], hfStep = 0, hfTimer = null, hfToken = 0;

  ENTER.hf = function () {
    renderThemes($('hf-themes'));
    renderOptions($('hf-options'), 'hfPool');
    setHfOpts();
    hfStop();
    hfLoadList();
  };
  LEAVE.hf = function () { hfStop(); };
  // The two options in words: ⏱ is the pause, not the voice speed.
  var PACE_NAME = ['', 'ארוכה מאוד', 'ארוכה', 'בינונית', 'קצרה', 'קצרה מאוד'];
  function setHfOpts() {
    $('hf-pace').textContent = '⏱ הפסקה: ' + PACE_NAME[state.pace];
    $('hf-reps').textContent = '🔁 חזרות: ' + state.reps;
  }

  function hfLoadList() {
    hfList = poolList('hfPool');
    hfIdx = indexFor(hfList, state.hfPos, 'hfPool');
    var empty = !hfList.length;
    $('hf-body').classList.toggle('hidden', empty);
    $('hf-empty').classList.toggle('hidden', !empty);
    $('hf-empty-text').textContent = empty ? emptyText('hfPool') : '';
    showEmptyGo($('hf-empty-go'), 'hfPool', empty);
    $('hf-toggle').disabled = empty;
    $('hf-star').disabled = empty;
    $('hf-bin').disabled = empty;
    $('hf-bd').disabled = empty;
    if (empty) $('hf-bd-box').classList.add('hidden');
    hfShow(false);
  }
  function hfShow(reveal) {
    var empty = !hfList.length;
    $('hf-counter').textContent = empty ? '' : (hfIdx + 1) + ' / ' + hfList.length;
    $('hf-prev').disabled = empty || hfIdx === 0;
    $('hf-next').disabled = empty || hfIdx >= hfList.length - 1;
    if (empty) return;
    var p = hfList[hfIdx];
    $('hf-cat').textContent = cardLabel(p);
    fillCard($('hf-he'), $('hf-tr'), p);
    $('hf-tr').style.visibility = reveal ? 'visible' : 'hidden';
    setStarBtn($('hf-star'), p.id);
    resetBd($('hf-bd'), $('hf-bd-box'), p);
    state.hfPos[poolKey('hfPool')] = p.id; save();
    if (!hfRunning) setCaption('');
  }
  function setCaption(t, paused) {
    var c = $('hf-caption');
    c.textContent = t;
    c.classList.toggle('paused', !!paused);
  }
  function buildSteps(p) {
    var gap = Math.round((3000 + wordCount(p.tr) * 700) * PACE[state.pace]);
    var s = [{ t: 'beep' }, { t: 'he', cap: 'בעברית…' }, { t: 'wait', ms: gap, cap: 'עכשיו להגיד בערבית…' }, { t: 'reveal' }];
    for (var r = 1; r <= state.reps; r++) {
      s.push({ t: 'ar', cap: 'בערבית' + (state.reps > 1 ? ' (' + r + '/' + state.reps + ')' : '') });
      s.push({ t: 'wait', ms: gap, cap: 'לחזור אחריו…' });
    }
    s.push({ t: 'next' });
    return s;
  }
  function hfRun() {
    var tok = hfToken;
    var st = hfSteps[hfStep];
    var p = hfList[hfIdx];
    if (!st || !p) return;
    function next() { if (tok !== hfToken) return; hfStep++; hfRun(); }
    if (st.cap) setCaption(st.cap);
    if (st.t === 'beep') beep(next);
    else if (st.t === 'he') speakHebrew(p, next);
    else if (st.t === 'ar') speakArabic(p, function () { if (tok === hfToken) setTimeout(next, 250); });
    else if (st.t === 'wait') hfTimer = setTimeout(next, st.ms);
    else if (st.t === 'reveal') { $('hf-tr').style.visibility = 'visible'; next(); }
    else if (st.t === 'next') {
      setCaption('הבא…');
      hfTimer = setTimeout(function () {
        if (tok !== hfToken) return;
        var wrapped = hfIdx >= hfList.length - 1;
        hfIdx = wrapped ? 0 : hfIdx + 1;
        hfStartPhrase();
        if (wrapped) setCaption('סבב הושלם, מתחילים מההתחלה');
      }, 1200);
    }
  }
  function hfStartPhrase() {
    hfToken++;
    clearTimeout(hfTimer);
    cancelSpeech();
    hfShow(false);
    hfSteps = buildSteps(hfList[hfIdx]);
    hfStep = 0;
    if (hfRunning) hfRun();
  }
  function hfPlay() {
    if (!hfList.length) return;
    hfRunning = true;
    requestWakeLock();
    $('hf-toggle').textContent = '⏸ עצור';
    if (!hfSteps.length) { hfStartPhrase(); return; }
    hfToken++;
    // Resume: a pause mid-sentence replays that sentence from its start.
    hfRun();
  }
  function hfPause() {
    hfRunning = false;
    hfToken++;
    clearTimeout(hfTimer);
    cancelSpeech();
    releaseWakeLock();
    $('hf-toggle').textContent = '▶ המשך';
    setCaption('בהשהיה. נגיעה להמשך', true);
  }
  function hfStop() {
    hfRunning = false;
    hfToken++;
    clearTimeout(hfTimer);
    cancelSpeech();
    releaseWakeLock();
    hfSteps = []; hfStep = 0;
    $('hf-toggle').textContent = '▶ התחל';
  }
  function hfToggle() { if (hfRunning) hfPause(); else hfPlay(); }
  $('hf-toggle').addEventListener('click', hfToggle);
  $('hf-body').addEventListener('click', hfToggle);
  $('hf-prev').addEventListener('click', function () {
    if (hfIdx <= 0) return;   // stops at the first phrase, no wrap
    hfIdx--;
    hfStartPhrase();
  });
  $('hf-next').addEventListener('click', function () {
    if (hfIdx >= hfList.length - 1) return;
    hfIdx++;
    hfStartPhrase();
  });
  $('hf-star').addEventListener('click', function () {
    var p = hfList[hfIdx]; if (p) { toggleStar(p.id); setStarBtn(this, p.id); }
  });
  bindBd($('hf-bd'), $('hf-bd-box'), function () { return hfList[hfIdx]; });
  $('hf-bin').addEventListener('click', function () {
    var p = hfList[hfIdx]; if (!p) return;
    binPhrase(p.id);
    hfList.splice(hfIdx, 1);
    if (!hfList.length) { hfStop(); hfLoadList(); return; }
    if (hfIdx >= hfList.length) hfIdx = 0;
    hfStartPhrase();   // keeps playing if it was playing
  });
  $('hf-pace').addEventListener('click', function () {
    state.pace = state.pace % 5 + 1; save();
    setHfOpts();
  });
  $('hf-reps').addEventListener('click', function () {   // applies from the next phrase
    state.reps = state.reps % 5 + 1; save();
    setHfOpts();
  });
  bindThemes($('hf-themes'), function () { hfStop(); hfLoadList(); });
  bindOptions($('hf-options'), 'hfPool', function (what) {
    if (what === 'pool') { hfStop(); hfLoadList(); }
  });

  // ── Silent ────────────────────────────────────────────
  var slList = [], slIdx = 0, slRevealed = false;
  ENTER.silent = function () {
    renderThemes($('sl-themes'));
    renderOptions($('sl-options'), 'pool');
    slLoadList();
  };
  function slLoadList() {
    slList = poolList('pool');
    slIdx = indexFor(slList, state.slPos, 'pool');
    var empty = !slList.length;
    $('sl-body').classList.toggle('hidden', empty);
    $('sl-empty').classList.toggle('hidden', !empty);
    $('sl-empty-text').textContent = empty ? emptyText('pool') : '';
    showEmptyGo($('sl-empty-go'), 'pool', empty);
    $('sl-advance').disabled = empty;
    $('sl-star').disabled = empty;
    $('sl-bin').disabled = empty;
    $('sl-bd').disabled = empty;
    if (empty) $('sl-bd-box').classList.add('hidden');
    slShow(false);
  }
  function slShow(reveal) {
    slRevealed = reveal;
    var empty = !slList.length;
    $('sl-counter').textContent = empty ? '' : (slIdx + 1) + ' / ' + slList.length;
    $('sl-prev').disabled = empty || slIdx === 0;
    $('sl-next').disabled = empty || slIdx >= slList.length - 1;
    if (empty) return;
    var p = slList[slIdx];
    $('sl-cat').textContent = cardLabel(p);
    fillCard($('sl-he'), $('sl-tr'), p);
    $('sl-tr').classList.toggle('hidden', !reveal);
    $('sl-hidden').classList.toggle('hidden', reveal);
    resetBd($('sl-bd'), $('sl-bd-box'), p);
    $('sl-advance').textContent = reveal ? 'הבא' : 'גלה';
    $('sl-hint').textContent = 'נגיעה במסך = הכרטיס הבא';
    $('sl-hint').style.visibility = reveal ? '' : 'hidden';   // before the reveal the card itself says what to do
    $('sl-know').classList.toggle('hidden', !reveal || isLearned(p.id));
    setStarBtn($('sl-star'), p.id);
    state.slPos[poolKey('pool')] = p.id; save();
    // 🔊 only once the Arabic shows (hearing it first would give the answer away).
    cancelSpeech(); $('sl-play').classList.remove('playing');
    $('sl-play').disabled = !reveal;
    setSlAutoBtn();
    if (reveal && state.slAuto) $('sl-play').click();
  }
  function setSlAutoBtn() {
    var b = $('sl-auto');
    b.classList.toggle('on', !!state.slAuto);
    b.setAttribute('aria-pressed', state.slAuto ? 'true' : 'false');
  }
  $('sl-play').addEventListener('click', function (e) {
    e.stopPropagation();   // not a tap on the card (which would advance)
    var p = slList[slIdx]; if (!p || !slRevealed) return;
    var btn = this;
    cancelSpeech();
    btn.classList.add('playing');
    speakArabic(p, function () { btn.classList.remove('playing'); });
  });
  // AUTO (under 🔊): revealing the Arabic plays it at once.
  $('sl-auto').addEventListener('click', function (e) {
    e.stopPropagation();
    state.slAuto = !state.slAuto; save();
    setSlAutoBtn();
    if (state.slAuto && slRevealed) $('sl-play').click();
  });
  LEAVE.silent = function () { cancelSpeech(); };
  function slAdvance() {
    if (!slList.length) return;
    if (!slRevealed) { slShow(true); return; }
    slIdx = slIdx < slList.length - 1 ? slIdx + 1 : 0;
    slShow(false);
  }
  $('sl-advance').addEventListener('click', slAdvance);
  // ✓ after the reveal: knew it, so it is learned. Under "חדשים" it leaves the round.
  $('sl-know').addEventListener('click', function (e) {
    e.stopPropagation();
    var p = slList[slIdx]; if (!p) return;
    setLearned(p.id, true);
    if (state.pool !== 'new') { slAdvance(); return; }
    slList.splice(slIdx, 1);
    if (!slList.length) { slLoadList(); return; }
    if (slIdx >= slList.length) slIdx = 0;
    slShow(false);
  });
  $('sl-body').addEventListener('click', slAdvance);
  $('sl-prev').addEventListener('click', function () {
    if (slIdx <= 0) return;   // stops at the first card, no wrap
    slIdx--; slShow(false);
  });
  $('sl-next').addEventListener('click', function () {
    if (slIdx >= slList.length - 1) return;
    slIdx++; slShow(false);
  });
  $('sl-star').addEventListener('click', function () {
    var p = slList[slIdx]; if (p) { toggleStar(p.id); setStarBtn(this, p.id); }
  });
  bindBd($('sl-bd'), $('sl-bd-box'), function () { return slList[slIdx]; });
  $('sl-bin').addEventListener('click', function () {
    var p = slList[slIdx]; if (!p) return;
    binPhrase(p.id);
    slList.splice(slIdx, 1);
    if (!slList.length) { slLoadList(); return; }
    if (slIdx >= slList.length) slIdx = 0;
    slShow(false);
  });
  bindThemes($('sl-themes'), function () { slLoadList(); });
  bindOptions($('sl-options'), 'pool', function () { slLoadList(); });

  // ── List ──────────────────────────────────────────────
  ENTER.list = function () {
    renderThemes($('list-themes'));
    setListStar();
    renderList();
  };
  function setListStar() {
    var b = $('list-star');
    b.classList.toggle('on', !!state.listStar);
    b.setAttribute('aria-pressed', state.listStar ? 'true' : 'false');
  }
  $('list-star').addEventListener('click', function () {
    state.listStar = !state.listStar; save();
    setListStar(); renderList();
  });
  bindThemes($('list-themes'), function () { renderList(); window.scrollTo(0, 0); });
  LEAVE.list = function () { cancelSpeech(); };
  var SPEAKER_SVG = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
  var BIN_SVG = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>';
  // The picked task or theme (the same chip row as practice), in its own order: a
  // task stage by stage under stage headings, so it works as a cheat sheet in the field.
  function renderList() {
    var q = stripNiqqud($('list-search').value.trim());
    var ol = $('list');
    ol.innerHTML = '';
    var shown = 0, task = curTask(), stage = null;
    ordered(active().filter(inTheme)).forEach(function (p) {
      if (state.listStar && !isStar(p.id)) return;
      if (q && stripNiqqud(p.he).indexOf(q) < 0 && stripNiqqud(p.tr).indexOf(q) < 0) return;
      if (task && task.stage[p.id] !== stage) {
        stage = task.stage[p.id];
        var h = document.createElement('li');
        h.className = 'list-stage';
        h.textContent = stage;
        ol.appendChild(h);
      }
      shown++;
      var li = document.createElement('li');
      li.className = 'item compact';
      // One line of Hebrew and one of Arabic; a tap plays it. ⋯ opens the rest, and
      // in an open row a tap on a word shows its match, as on the cards.
      li.innerHTML =
        '<button class="item-play" data-act="play" aria-label="השמעה">' + SPEAKER_SVG + '</button>' +
        '<span class="item-text"><span class="item-he"></span><span class="item-tr"></span></span>' +
        '<span class="item-marks"></span>' +
        '<button class="item-more" data-act="more" aria-label="עוד" aria-expanded="false">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>' +
        '<span class="item-btns hidden">' +
          '<span class="item-num"></span>' +
          '<button class="btn-round btn-star" data-act="star" aria-label="כוכב"></button>' +
          '<button class="btn-round btn-learned" data-act="learned" aria-label="נלמד">✓</button>' +
          (p.bd && p.bd.length ? '<button class="btn-round btn-bd" data-act="bd" aria-label="פירוק המילים" aria-expanded="false">💡</button>' : '') +
          '<button class="btn-round btn-bin" data-act="bin" aria-label="לסל המחזור">' + BIN_SVG + '</button>' +
          (user.master ? '<button class="btn-round btn-rec" data-act="rec" aria-label="להקליט את המשפט בקול שלי">🎙</button>' : '') +
        '</span>' +
        (p.bd && p.bd.length ? '<ul class="bd item-bd hidden"></ul>' : '');
      li.querySelector('.item-num').textContent = p.cat;
      fillCard(li.querySelector('.item-he'), li.querySelector('.item-tr'), p);
      setStarBtn(li.querySelector('[data-act="star"]'), p.id);
      li.querySelector('[data-act="learned"]').classList.toggle('on', isLearned(p.id));
      li._id = p.id;
      setMarks(li, p.id);
      ol.appendChild(li);
    });
    if (!shown) {
      var e = document.createElement('li');
      e.className = 'list-empty';
      e.textContent = 'לא נמצאו משפטים' + (state.theme ? ' ' + themePhrase() + '. אפשר לבחור "לפי חשיבות" כדי לחפש בכולם.' : '.') +
        (state.listStar ? ' (מוצגים רק משפטים עם ⭐)' : '');
      ol.appendChild(e);
    }
    var binned = PHRASES.length - active().length;
    $('list-bin').textContent = '🗑 סל מחזור: ' + binned + (binned === 1 ? ' משפט' : ' משפטים');
    $('list-bin').classList.toggle('hidden', !binned);
    markListRec();
  }
  // ★ and ✓ of a closed row.
  function setMarks(li, id) {
    li.querySelector('.item-marks').innerHTML =
      (isStar(id) ? '<span class="mark-star" role="img" aria-label="מסומן בכוכב">★</span>' : '') +
      (isLearned(id) ? '<span class="mark-ok" role="img" aria-label="נלמד">✓</span>' : '');
  }
  // 🎙 in the list (the owner's account): filled in where the owner's recording plays.
  function markListRec() {
    var bs = $('list').querySelectorAll('[data-act="rec"]');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', !!recUrl('p/p' + bs[i].closest('.item')._id));
  }
  $('list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'), li = e.target.closest('.item');
    if (!li) return;
    if (!b) {   // the row itself plays (not its open buttons or breakdown)
      if (e.target.closest('.item-btns, .item-bd')) return;
      b = li.querySelector('[data-act="play"]');
    }
    var p = byId[li._id];
    var act = b.getAttribute('data-act');
    if (act === 'play') {
      cancelSpeech();
      var was = this.querySelectorAll('.item-play.playing');
      for (var i = 0; i < was.length; i++) was[i].classList.remove('playing');
      b.classList.add('playing');
      speakArabic(p, function () { b.classList.remove('playing'); });
    }
    else if (act === 'more') {
      var show = !li.classList.contains('open');
      li.classList.toggle('open', show);
      li.querySelector('.item-btns').classList.toggle('hidden', !show);
      b.setAttribute('aria-expanded', show ? 'true' : 'false');
      if (!show) {   // closing also closes the breakdown and clears the words
        var bx = li.querySelector('.item-bd'), bb = li.querySelector('[data-act="bd"]');
        if (bx) bx.classList.add('hidden');
        if (bb) { bb.classList.remove('on'); bb.setAttribute('aria-expanded', 'false'); }
        clearHl(li);
      }
    }
    else if (act === 'star') { toggleStar(p.id); setStarBtn(b, p.id); setMarks(li, p.id); }
    else if (act === 'learned') { setLearned(p.id, !isLearned(p.id)); b.classList.toggle('on', isLearned(p.id)); setMarks(li, p.id); }
    else if (act === 'bin') { cancelSpeech(); binPhrase(p.id); renderList(); }
    else if (act === 'rec') { openRecorder(phraseTarget(p)); }
    else if (act === 'bd') {
      var box = li.querySelector('.item-bd'), open = box.classList.contains('hidden');
      if (open) renderBd(box, p);
      box.classList.toggle('hidden', !open);
      b.classList.toggle('on', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  });
  $('list-search').addEventListener('input', renderList);

  // ── Dive In (צלילה לעומק): the chapter list ───────────
  // Chapters live in dive.js. A built chapter opens on the "sounds" screen, which
  // renders any chapter: its sections (tabs when more than one), tile groups with
  // ▶, and a listening quiz.
  var CHAPTERS = (typeof DIVE !== 'undefined') ? DIVE : [];
  function chapterOf(key) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].key === key && !CHAPTERS[i].soon) return CHAPTERS[i];
    for (i = 0; i < CHAPTERS.length; i++) if (!CHAPTERS[i].soon) return CHAPTERS[i];
    return { key: 'sounds', dir: 'sounds', v: SOUNDS_V, sections: SOUNDS };
  }
  ENTER.dive = function () {
    var ol = $('dive-list');
    ol.innerHTML = '';
    CHAPTERS.forEach(function (c, i) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.className = 'dive-row' + (c.soon ? ' soon' : '');
      b.disabled = !!c.soon;
      b.setAttribute('data-chapter', c.key);
      b.innerHTML = '<span class="dive-n"></span><span class="dive-text"><span class="dive-title"></span><span class="dive-sub"></span></span>';
      b.querySelector('.dive-n').textContent = i + 1;
      b.querySelector('.dive-title').textContent = c.title;
      b.querySelector('.dive-sub').textContent = c.soon ? 'בקרוב · ' + c.sub : c.sub;
      li.appendChild(b);
      ol.appendChild(li);
    });
  };
  $('dive-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-chapter]'); if (!b || b.disabled) return;
    state.chapter = b.getAttribute('data-chapter'); save();
    go('sounds');
  });

  // ── A chapter (the "sounds" screen) ───────────────────
  // הגייה = sounds.js: letters Hebrew speakers merge (ד / צ', ת / ט, ח / ח' / כּ).
  // Every tile plays its recording (audio/<chapter dir>/<k>.mp3); a group marked
  // `quiz` is used by the listening quiz (in הגייה it is also a contrast set,
  // played side by side). quizBy 'tr': the answers are the group's written words.
  var chap = null;      // the open chapter (dive.js)
  var sndQuiz = null;   // { item, group, answered } of the current question
  var sndScore = { right: 0, total: 0 };   // right = right the first time a question was asked
  // A quiz is a round of a known length (owner, 2026-12-05): every quiz item of the
  // tab once, at least QUIZ_MIN and at most QUIZ_MAX questions, shown up front. A
  // wrong answer puts that question back two questions later, so it is asked again
  // in the same round; the round grows by one and the counter says so.
  var QUIZ_MIN = 6, QUIZ_MAX = 12;
  var quizRun = null;   // { deck: [{ it, g, again }], i, missed: { k: item } } or null before the start
  var sndSeq = 0;       // bumped to stop a running "one after the other"
  function tileUrl(it) { return 'audio/' + chap.dir + '/' + it.k + '.mp3?v=' + chap.v; }
  function tilePath(it) { return chap.dir + '/k-' + it.k; }
  function soundUrl(it) { return recUrl(tilePath(it)) || tileUrl(it); }   // the owner's shared recording wins
  function playSound(it, cb) {
    playFile(soundUrl(it), function (done) { speak(it.say, 'ar', AR_RATE, done); }, cb);
  }
  function sndSection() {
    var S = chap.sections;
    for (var i = 0; i < S.length; i++) if (S[i].key === state.soundsTab) return S[i];
    return S[0];
  }
  // What a quiz answer is: the letter (הגייה) or the word itself (quizBy 'tr').
  function ansKey(it) { return sndSection().quizBy === 'tr' ? it.k : it.l; }
  function sndStop() {
    sndSeq++;
    cancelSpeech();
    var on = $('sounds-body').querySelectorAll('.playing');
    for (var i = 0; i < on.length; i++) on[i].classList.remove('playing');
  }
  ENTER.sounds = function () {
    chap = chapterOf(state.chapter); sndQuiz = null; sndScore = { right: 0, total: 0 }; quizRun = null;
    setRecMode(false);
    $('sounds-rec').classList.toggle('hidden', !user.master);
    renderSounds();
  };
  LEAVE.sounds = function () { sndStop(); };
  // 🎙 mode (the owner's account): tapping a tile opens the recorder instead of playing it.
  // Tiles that already play the owner's recording are marked.
  var sndRecMode = false;
  function setRecMode(on) {
    sndRecMode = on;
    $('sounds-rec').classList.toggle('on', on);
    $('sounds-rec').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('sounds-rec-note').classList.toggle('hidden', !on);
    $('sounds-body').classList.toggle('rec-mode', on);
    markTilesRec();
  }
  function markTilesRec() {
    var tiles = $('sounds-body').querySelectorAll('.snd-tile');
    for (var i = 0; i < tiles.length; i++) {
      var it = sndItem(tiles[i].getAttribute('data-k'));
      tiles[i].classList.toggle('has-rec', sndRecMode && !!(it && recUrl(tilePath(it))));
    }
  }
  $('sounds-rec').addEventListener('click', function () { sndStop(); setRecMode(!sndRecMode); });

  function renderSounds() {
    var sec = sndSection();
    var tabs = $('sounds-tabs');
    tabs.innerHTML = '';
    tabs.classList.toggle('hidden', chap.sections.length < 2);
    chap.sections.forEach(function (x) {
      var b = document.createElement('button');
      b.className = 'seg-btn' + (x === sec ? ' on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', x === sec ? 'true' : 'false');
      b.setAttribute('data-tab', x.key);
      b.textContent = x.tab;
      tabs.appendChild(b);
    });
    var body = $('sounds-body');
    body.innerHTML = '';
    var h = document.createElement('h2'); h.textContent = sec.title; body.appendChild(h);
    sec.intro.forEach(function (t) {
      var p = document.createElement('p'); p.innerHTML = t; body.appendChild(p);   // static text from sounds.js / dive.js
    });
    sec.groups.forEach(function (g, gi) {
      var box = document.createElement('section');
      box.className = 'snd-group' + (g.quiz && !sec.quizBy && !g.wide ? ' snd-contrast' : '');
      var t = document.createElement('h3'); t.textContent = g.title; box.appendChild(t);
      if (g.text) { var p = document.createElement('p'); p.className = 'snd-text'; p.innerHTML = g.text; box.appendChild(p); }
      var row = document.createElement('div'); row.className = 'snd-tiles' + (g.wide ? ' wide' : '');   // wide: one row per item
      g.items.forEach(function (it) { row.appendChild(sndTile(it, 'play')); });
      box.appendChild(row);
      if ((g.quiz && !sec.quizBy) || g.wide) {
        var seq = document.createElement('button');
        seq.className = 'chip snd-seq';
        seq.setAttribute('data-seq', gi);
        seq.textContent = g.wide ? '▶ הכל ברצף' : '▶ להשוות: אחת אחרי השנייה';
        box.appendChild(seq);
      }
      body.appendChild(box);
    });
    var q = document.createElement('section');
    q.className = 'snd-quiz';
    q.innerHTML = '<h3></h3><p class="muted"></p>' +
      '<p class="snd-progress"></p>' +
      '<div class="snd-q-btns"><button class="btn-primary" data-quiz="new">▶ שאלה</button>' +
      '<button class="chip" data-quiz="again" disabled>🔁 שוב</button></div>' +
      '<div class="snd-answers"></div><p class="snd-feedback" aria-live="polite"></p>' +
      '<p class="snd-score muted" dir="rtl"></p>';
    q.querySelector('h3').textContent = sec.quizTitle || '🎧 מבחן שמיעה';
    q.querySelector('p').textContent = sec.quizHint || 'שומעים הברה או מילה ובוחרים איזו אות נשמעה.';
    body.appendChild(q);
    renderQuiz();
    markTilesRec();
  }
  function sndTile(it, act) {
    var b = document.createElement('button');
    b.className = 'snd-tile';
    b.setAttribute('data-act', act);
    b.setAttribute('data-k', it.k);
    b.innerHTML = '<span class="snd-l"></span><span class="snd-tr"></span><span class="snd-he"></span>';
    b.querySelector('.snd-l').textContent = it.l;
    appendTr(b.querySelector('.snd-tr'), it.tr);
    b.querySelector('.snd-he').textContent = it.he || 'הברה';
    return b;
  }
  function sndItem(k) {
    var found = null;
    chap.sections.forEach(function (sec) { sec.groups.forEach(function (g) { g.items.forEach(function (it) { if (it.k === k) found = it; }); }); });
    return found;
  }

  function renderQuiz() {
    var body = $('sounds-body');
    var ans = body.querySelector('.snd-answers');
    var fb = body.querySelector('.snd-feedback');
    var byWord = sndSection().quizBy === 'tr';
    // Answers that are words (אני, אתה…) rather than one letter get a smaller font
    var byLabel = !byWord && !!sndQuiz && sndQuiz.group.items.some(function (x) { return x.l.length > 2; });
    ans.innerHTML = ''; fb.textContent = ''; fb.className = 'snd-feedback';
    var again = body.querySelector('[data-quiz="again"]'), go = body.querySelector('[data-quiz="new"]');
    var prog = body.querySelector('.snd-progress'), score = body.querySelector('.snd-score');
    var size = quizRun ? quizRun.deck.length : quizSize();
    again.disabled = !sndQuiz || !quizRun || quizRun.done;
    again.classList.toggle('hidden', !!(quizRun && quizRun.done));
    score.textContent = '';
    if (!quizRun) {   // before the start: how long the round is
      prog.textContent = 'במבחן ' + size + ' שאלות.';
      go.textContent = '▶ להתחיל · ' + size + ' שאלות';
      return;
    }
    if (quizRun.done) {   // the summary
      var miss = Object.keys(quizRun.missed).map(function (k) { return quizRun.missed[k]; });
      prog.textContent = 'סיימת! נכון בפעם הראשונה: ' + sndScore.right + ' מתוך ' + sndScore.total + '.';
      go.textContent = '▶ מבחן חדש';
      if (miss.length) {
        fb.className = 'snd-feedback';
        fb.appendChild(document.createTextNode('כדאי לחזור על: '));
        miss.forEach(function (it, n) {
          if (n) fb.appendChild(document.createTextNode(' · '));
          var w = document.createElement('span'); w.className = 'snd-fb-tr'; appendTr(w, it.tr); fb.appendChild(w);
        });
      }
      return;
    }
    var left = quizRun.deck.length - quizRun.i - (sndQuiz.answered ? 1 : 0);
    prog.textContent = 'שאלה ' + (quizRun.i + 1) + ' מתוך ' + quizRun.deck.length +
      (quizRun.deck[quizRun.i].again ? ' · שאלה חוזרת' : '') + ' · נשארו ' + left;
    go.textContent = !sndQuiz.answered ? '⏭ לדלג' : left ? '▶ שאלה הבאה' : '▶ לסיכום';
    if (sndScore.total) score.textContent = 'נכון בפעם הראשונה ' + sndScore.right + ' מתוך ' + sndScore.total;
    // One answer per item in the group: its letter (הגייה) or its written word (quizBy 'tr').
    sndQuiz.group.items.forEach(function (it) {
      var b = document.createElement('button');
      b.className = 'snd-answer' + (byWord ? ' by-word' : byLabel ? ' by-label' : '');
      b.setAttribute('data-answer', ansKey(it));
      if (byWord) appendTr(b, it.tr); else b.textContent = it.l;
      if (sndQuiz.answered) {
        b.disabled = true;
        if (ansKey(it) === ansKey(sndQuiz.item)) b.classList.add('right');
        else if (ansKey(it) === sndQuiz.picked) b.classList.add('wrong');
      }
      ans.appendChild(b);
    });
    if (sndQuiz.answered) {
      var it = sndQuiz.item, ok = sndQuiz.picked === ansKey(it);
      fb.className = 'snd-feedback ' + (ok ? 'ok' : 'bad');
      fb.textContent = ok ? '✓ נכון: ' : (byWord ? '✗ שמעת: ' : byLabel ? '✗ התשובה: ' + it.l + '. ' : '✗ זאת הייתה ' + it.l + ': ');
      var tr = document.createElement('span'); tr.className = 'snd-fb-tr'; appendTr(tr, it.tr);
      fb.appendChild(tr);
      if (it.he) fb.appendChild(document.createTextNode(' (' + it.he + ')'));
      if (!ok && quizRun.deck.length > quizRun.i + 1 && quizRun.deck.slice(quizRun.i + 1).some(function (q) { return q.it.k === it.k; }))
        fb.appendChild(document.createTextNode('. השאלה תחזור עוד מעט.'));
    }
  }
  // The tab's quiz items, once each, with the group whose items are the answers.
  function quizPool() {
    var seen = {}, out = [];
    sndSection().groups.forEach(function (g) {
      if (!g.quiz) return;
      g.items.forEach(function (it) { if (!seen[it.k]) { seen[it.k] = 1; out.push({ it: it, g: g }); } });
    });
    return out;
  }
  function quizSize() { var n = quizPool().length; return n ? Math.max(QUIZ_MIN, Math.min(QUIZ_MAX, n)) : 0; }
  function shuffled(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // QUIZ_MAX of a big tab: taken group by group in turn, so every group is asked.
  // A small tab is gone round again (reshuffled) until the round is full.
  function buildDeck() {
    var pool = quizPool(), n = quizSize();
    if (!n) return [];
    var byG = [];
    pool.forEach(function (q) {
      var b = byG.filter(function (x) { return x.g === q.g; })[0];
      if (!b) { b = { g: q.g, list: [] }; byG.push(b); }
      b.list.push(q);
    });
    byG.forEach(function (b) { b.list = shuffled(b.list); });
    var order = [];
    for (var r = 0; order.length < pool.length; r++) byG.forEach(function (b) { if (b.list[r]) order.push(b.list[r]); });
    var deck = shuffled(order.slice(0, n));
    while (deck.length < n) {
      var more = shuffled(pool);
      if (more[0].it.k === deck[deck.length - 1].it.k && more.length > 1) more.push(more.shift());
      deck = deck.concat(more.slice(0, n - deck.length));
    }
    return deck.map(function (q) { return { it: q.it, g: q.g }; });
  }
  function askCurrent() {
    var q = quizRun.deck[quizRun.i];
    sndQuiz = { item: q.it, group: q.g, answered: false, picked: '' };
    renderQuiz();
    sndStop();
    playSound(q.it);
  }
  // ▶: start a round, the next question, skip one (asked again at the end), or the summary.
  function newQuestion() {
    if (!quizRun || quizRun.done) {
      var deck = buildDeck();
      if (!deck.length) return;
      quizRun = { deck: deck, i: 0, missed: {} };
      sndScore = { right: 0, total: 0 };
      askCurrent();
      return;
    }
    if (sndQuiz && !sndQuiz.answered) {   // skipped: back at the end of the round
      var cur = quizRun.deck[quizRun.i];
      quizRun.deck.push({ it: cur.it, g: cur.g, again: true, count: !cur.again });   // still scored once
    }
    quizRun.i++;
    if (quizRun.i >= quizRun.deck.length) { quizRun.done = true; sndQuiz = null; sndStop(); renderQuiz(); return; }
    askCurrent();
  }
  // A wrong answer: the same question comes back two questions later in this round.
  function quizAnswered(ok) {
    var cur = quizRun.deck[quizRun.i];
    if (!cur.again || cur.count) { sndScore.total++; if (ok) sndScore.right++; }
    if (!ok) {
      quizRun.missed[cur.it.k] = cur.it;
      // Back at most twice per round, so a hard one can't make the round endless;
      // the summary lists it under "כדאי לחזור על".
      var n = (cur.tries || 0) + 1;
      if (n <= 2) quizRun.deck.splice(Math.min(quizRun.i + 3, quizRun.deck.length), 0, { it: cur.it, g: cur.g, again: true, tries: n });
    }
  }

  $('sounds-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    sndStop();
    state.soundsTab = b.getAttribute('data-tab'); save();
    sndQuiz = null; sndScore = { right: 0, total: 0 }; quizRun = null;
    renderSounds();
    window.scrollTo(0, 0);
  });
  $('sounds-body').addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.getAttribute('data-act') === 'play' && sndRecMode) {
      sndStop();
      openRecorder(tileTarget(sndItem(t.getAttribute('data-k'))));
    } else if (t.getAttribute('data-act') === 'play') {
      sndStop();
      t.classList.add('playing');
      playSound(sndItem(t.getAttribute('data-k')), function () { t.classList.remove('playing'); });
    } else if (t.hasAttribute('data-seq')) {
      // A, B, (C,) A, B, (C) with a short gap: the contrast heard back to back.
      // A wide group (a table: אני, אתה, הוא…) plays once, top to bottom.
      sndStop();
      var g = sndSection().groups[+t.getAttribute('data-seq')];
      var order = g.wide ? g.items : g.items.concat(g.items), my = sndSeq, tiles = t.parentNode.querySelectorAll('.snd-tile');
      t.classList.add('playing');
      (function next(i) {
        if (my !== sndSeq) return;
        for (var j = 0; j < tiles.length; j++) tiles[j].classList.toggle('playing', j === i % g.items.length && i < order.length);
        if (i >= order.length) { t.classList.remove('playing'); return; }
        playSound(order[i], function () { setTimeout(function () { next(i + 1); }, 450); });
      })(0);
    } else if (t.getAttribute('data-quiz') === 'new') {
      newQuestion();
    } else if (t.getAttribute('data-quiz') === 'again') {
      if (sndQuiz) { sndStop(); playSound(sndQuiz.item); }
    } else if (t.hasAttribute('data-answer') && sndQuiz && !sndQuiz.answered && quizRun) {
      sndQuiz.answered = true;
      sndQuiz.picked = t.getAttribute('data-answer');
      quizAnswered(sndQuiz.picked === ansKey(sndQuiz.item));
      renderQuiz();
    }
  });

  // ── Recycle bin ───────────────────────────────────────
  // 🗑 hides a phrase from every mode and the list; the bin screen brings it back.
  var toastTimer = null, toastId = null;
  function binPhrase(id) {
    setBinned(id, true);
    toastId = id;
    $('toast-text').textContent = 'המשפט עבר לסל המחזור';
    $('toast').classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 5000);
  }
  function hideToast() { clearTimeout(toastTimer); toastId = null; $('toast').classList.add('hidden'); }
  $('toast-undo').addEventListener('click', function () {
    var id = toastId; hideToast();
    if (id == null) return;
    restorePhrase(id);
    // Come back to the restored phrase in the mode it was deleted from.
    if (current === 'learn') state.learnPosBy[themeKey()] = id;
    else if (current === 'hf') state.hfPos[poolKey('hfPool')] = id;
    else if (current === 'silent') state.slPos[poolKey('pool')] = id;
    save();
    refreshScreen();
  });
  function restorePhrase(id) { setBinned(id, false); }

  ENTER.bin = function () { renderBin(); };
  LEAVE.bin = function () { cancelSpeech(); };
  function renderBin() {
    var ol = $('bin-list');
    ol.innerHTML = '';
    var items = PHRASES.filter(function (p) { return isBinned(p.id); });
    $('bin-empty').classList.toggle('hidden', items.length > 0);
    items.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'item';
      li.innerHTML =
        '<span class="item-num">' + p.cat + '</span>' +
        '<span class="item-he"></span><span class="item-tr"></span>' +
        '<span class="item-btns">' +
          '<button class="btn-round" data-act="play" aria-label="השמעה">' + SPEAKER_SVG + '</button>' +
          '<button class="btn-restore" data-act="restore">↩ החזר</button>' +
        '</span>';
      fillCard(li.querySelector('.item-he'), li.querySelector('.item-tr'), p);
      li._id = p.id;
      ol.appendChild(li);
    });
  }
  $('bin-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var p = byId[b.closest('.item')._id];
    if (b.getAttribute('data-act') === 'play') {
      cancelSpeech(); b.classList.add('playing');
      speakArabic(p, function () { b.classList.remove('playing'); });
    } else {
      cancelSpeech(); restorePhrase(p.id); renderBin();
    }
  });

  // ── Boot ──────────────────────────────────────────────
  if ('speechSynthesis' in window) {
    loadVoices();
    speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && hfRunning) requestWakeLock();
  });
  if ('serviceWorker' in navigator && !LOCAL_ONLY) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  recLoadLocal().then(recWatch);   // the owner's shared recordings, for everyone

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) {}
  // 9999's progress on this phone joins 3141's, once (✓, ⭐ and 🗑 from both; 3141's
  // settings win). Its cloud copy is gone (deleted 2026-12-03), so the phone's copy is
  // what is left of it; the newer updatedAt sends the merged progress to the cloud.
  Object.keys(RETIRED).forEach(function (from) {
    if (from === 'IBN') return;   // IBN's progress stayed on the phone; the owner kept 9999's
    var to = RETIRED[from], flag = 'arabic_merged_' + from;
    try {
      if (localStorage.getItem(flag)) return;
      var a = JSON.parse(localStorage.getItem(STATE_PREFIX + from) || 'null');
      if (!a) return;
      var b = JSON.parse(localStorage.getItem(STATE_PREFIX + to) || 'null') || a;
      if (b !== a) ['learned', 'star', 'bin'].forEach(function (k) {
        var src = a[k] || {};
        b[k] = b[k] || {};
        Object.keys(src).forEach(function (id) { if (!b[k][id]) b[k][id] = src[id]; });
      });
      b.updatedAt = Date.now();
      localStorage.setItem(STATE_PREFIX + to, JSON.stringify(b));
      localStorage.setItem(flag, '1');
    } catch (e) {}
  });
  // A phone still signed in with a retired code moves to its new one.
  if (saved && RETIRED[saved.code]) {
    saved = { code: RETIRED[saved.code] };
    try { localStorage.setItem(USER_KEY, JSON.stringify(saved)); } catch (e) {}
  }
  if (saved && /^\d{4}$/.test(saved.code)) {
    user = makeUser(saved.code);
    startSession();
  } else {
    go('signin');
  }
})();
