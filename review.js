/* review.html: the owner reviews every recording on a computer: the 196 phrases,
   and every tile of הגייה and the צלילה לעומק chapters (owner, 2026-12-03). Each
   row shows the Hebrew, the transliteration and the Arabic script, with ▶, a note
   and the recorder. Notes stay in this browser (localStorage) and are copied out
   for Claude. Recordings use rec.js and are saved like the app's 🎙: rec/<path> +
   recIdx/<path>, path = p/p<id> or <chapter dir>/k-<k>, which needs the owner's
   Google sign-in (admins/<uid> in database.rules.json). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NOTES_KEY = 'arabic_review_notes';   // 'p<id>' (phrase) or 't:<dir>/<k>' (tile) → note text
  var VIEW_KEY = 'arabic_review_view';     // 'p' phrases | 't' sounds and chapters
  var FB = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var DOUBLED = /\+([א-ת](?:'|[֑-ׇ])*)/;   // same as app.js: + before a doubled letter → bold

  var notes = {};
  try { notes = JSON.parse(localStorage.getItem(NOTES_KEY)) || {}; } catch (e) {}
  var recIdx = {};       // path → t of the owner's recordings (live from Firebase)
  var recBlobs = {};     // path → { t, url } fetched for playing
  var db = null, me = null, isAdmin = null;
  var player = new Audio();
  var playingBtn = null;

  // Everything to review, as rows: the phrases, then every chapter tile (a key
  // used in several chapters is one recording: listed once, where it first appears).
  var ITEMS = [];
  PHRASES.forEach(function (p, i) {
    ITEMS.push({ kind: 'p', key: 'p' + p.id, path: 'p/p' + p.id, big: String(i + 1), sub: p.cat + ' · id ' + p.id,
      he: p.he, tr: p.tr, ar: p.ar, url: p.audio || ('audio/' + p.id + '.mp3?v=' + AUDIO_V),
      ids: [String(i + 1), String(p.id)], label: (i + 1) + '. ' + p.he + ' [id ' + p.id + ']' });
  });
  var seenTile = {};
  (typeof DIVE !== 'undefined' ? DIVE : []).forEach(function (c) {
    if (c.soon) return;
    c.sections.forEach(function (sec) {
      sec.groups.forEach(function (g) {
        g.items.forEach(function (it) {
          var pth = c.dir + '/k-' + it.k;
          if (seenTile[pth]) return;
          seenTile[pth] = true;
          var where = c.title + (c.sections.length > 1 ? ' · ' + sec.tab : '') + ' · ' + g.title;
          ITEMS.push({ kind: 't', chapter: c.title, key: 't:' + c.dir + '/' + it.k, path: pth, big: it.l, sub: where,
            he: it.he || 'הברה', tr: it.tr, ar: it.say, url: 'audio/' + c.dir + '/' + it.k + '.mp3?v=' + c.v,
            ids: [it.k], label: where + ' · ' + it.tr.replace(/\+/g, '') + ' (' + (it.he || 'הברה') + ') [' + it.k + ']' });
        });
      });
    });
  });
  var view = 'p';
  try { view = localStorage.getItem(VIEW_KEY) === 't' ? 't' : 'p'; } catch (e) {}
  function strip(s) { return String(s).replace(/[֑-ׇ+'ًٌٍَُِّْ]/g, ''); }

  function toast(text) {
    var t = $('toast');
    t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }
  function appendTr(el, text) {
    text.split(DOUBLED).forEach(function (t, i) {
      if (!t) return;
      if (i % 2) { var b = document.createElement('b'); b.textContent = t; el.appendChild(b); }
      else el.appendChild(document.createTextNode(t));
    });
  }

  // ── Playing ──────────────────────────────────────────
  function stopPlay() {
    player.pause(); player.onended = player.onerror = null;
    if (playingBtn) playingBtn.classList.remove('playing');
    playingBtn = null;
  }
  function playUrl(url, btn) {
    stopPlay();
    playingBtn = btn || null;
    if (btn) btn.classList.add('playing');
    player.onended = player.onerror = stopPlay;
    player.src = url;
    var pr = player.play();
    if (pr && pr.catch) pr.catch(stopPlay);
  }
  // What the app plays today: the owner's recording if there is one, else the voice.
  function currentUrl(it) {
    var k = it.path;
    if (!recIdx[k]) return Promise.resolve(it.url);
    if (recBlobs[k] && recBlobs[k].t === recIdx[k]) return Promise.resolve(recBlobs[k].url);
    return db.ref('rec/' + k).once('value').then(function (s) {
      var r = s.val();
      if (!r || !r.wav) return it.url;
      if (recBlobs[k]) URL.revokeObjectURL(recBlobs[k].url);
      recBlobs[k] = { t: recIdx[k], url: URL.createObjectURL(RecCore.b64Blob(r.wav, 'audio/wav')) };
      return recBlobs[k].url;
    }).catch(function () { return it.url; });
  }

  // ── Rows ─────────────────────────────────────────────
  function render() {
    var q = strip($('q').value.trim()), onlyNoted = $('only-noted').classList.contains('on'),
      onlyMine = $('only-mine').classList.contains('on');
    if (recRow) { if (RecCore.active()) { clearTimeout(capTimer); RecCore.cancel(); } setTake(null); recRow = null; }
    var vb = document.querySelectorAll('[data-view]');
    for (var i = 0; i < vb.length; i++) vb[i].classList.toggle('on', vb[i].getAttribute('data-view') === view);
    var list = $('list');
    list.innerHTML = '';
    var shown = 0, chapter = null;
    ITEMS.forEach(function (it) {
      if (it.kind !== view) return;
      if (q && strip(it.he).indexOf(q) < 0 && strip(it.tr).indexOf(q) < 0 && strip(it.ar).indexOf(q) < 0 && it.ids.indexOf(q) < 0) return;
      if (onlyNoted && !notes[it.key]) return;
      if (onlyMine && !recIdx[it.path]) return;
      if (it.chapter && it.chapter !== chapter) {
        chapter = it.chapter;
        var h = document.createElement('h2'); h.className = 'chapter'; h.textContent = chapter;
        list.appendChild(h);
      }
      shown++;
      list.appendChild(row(it));
    });
    if (!shown) list.innerHTML = '<p class="empty">אין כאן כלום עם הבחירה הזו.</p>';
  }
  function row(it) {
    var r = document.createElement('div');
    r.className = 'row' + (it.kind === 't' ? ' tile' : '');
    r._p = it;
    r.innerHTML =
      '<div class="num"><b></b></div>' +
      '<div class="he"></div><div class="tr"></div><div class="ar" dir="rtl" lang="ar"></div>' +
      '<div class="note"><input type="text" placeholder="הערה (על העברית, התעתיק או הערבית)"></div>' +
      // The recorder is always open on every row (owner, 2026-12-03).
      '<div class="recbox">' +
        '<button class="round" data-act="play" title="מה ששומעים היום באפליקציה" aria-label="השמעה">▶</button>' +
        '<button class="big" data-act="rec-go">● להקליט</button>' +
        '<button class="chip hidden" data-act="rec-hear">▶ לשמוע את ההקלטה</button>' +
        '<button class="chip hidden" data-act="rec-plain" title="אותה הקלטה, בלי חיתוך השקט בהתחלה ובסוף">▶ בלי חיתוך</button>' +
        '<button class="btn hidden" data-act="rec-save">✓ לשמור לכולם</button>' +
        '<button class="chip hidden" data-act="rec-voice">▶ הקול המקורי</button>' +
        '<button class="link hidden" data-act="rec-del">↩ למחוק את ההקלטה שלי</button>' +
        '<span class="msg" aria-live="polite"></span>' +
      '</div>';
    r.querySelector('.num b').textContent = it.big;
    r.querySelector('.num').appendChild(document.createTextNode(it.sub));
    r.querySelector('.he').textContent = it.he;
    appendTr(r.querySelector('.tr'), it.tr);
    r.querySelector('.ar').textContent = it.ar;
    var inp = r.querySelector('.note input');
    inp.value = notes[it.key] || '';
    inp.setAttribute('aria-label', 'הערה: ' + it.label);
    markRow(r);
    return r;
  }
  function markRow(r) {
    var it = r._p, mine = !!recIdx[it.path];
    r.classList.toggle('mine', mine);
    r.classList.toggle('noted', !!notes[it.key]);
    refreshRec(r);
  }
  function markAll() {
    var rows = $('list').querySelectorAll('.row');
    for (var i = 0; i < rows.length; i++) markRow(rows[i]);
  }
  function countNotes() {
    $('n-notes').textContent = Object.keys(notes).length;
  }

  $('list').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var r = b.closest('.row'), p = r && r._p;
    var act = b.getAttribute('data-act');
    if (act === 'play') {
      if (playingBtn === b) { stopPlay(); return; }
      currentUrl(p).then(function (u) { playUrl(u, b); });
    } else if (act) {
      recAction(r, act, b);
    }
  });
  $('list').addEventListener('input', function (e) {
    var r = e.target.closest('.row'); if (!r || !e.target.matches('.note input')) return;
    var k = r._p.key, v = e.target.value.trim();
    if (v) notes[k] = v; else delete notes[k];
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (er) {}
    r.classList.toggle('noted', !!v);
    countNotes();
  });
  $('q').addEventListener('input', render);
  document.querySelector('.views').addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]'); if (!b) return;
    view = b.getAttribute('data-view');
    try { localStorage.setItem(VIEW_KEY, view); } catch (er) {}
    render(); window.scrollTo(0, 0);
  });
  ['only-noted', 'only-mine'].forEach(function (id) {
    $(id).addEventListener('click', function () {
      var on = !this.classList.contains('on');
      this.classList.toggle('on', on); this.setAttribute('aria-pressed', on ? 'true' : 'false');
      render();
    });
  });
  $('copy').addEventListener('click', function () {
    var lines = ['סקירה: הערות'];
    ITEMS.forEach(function (it) {
      var n = notes[it.key];
      if (n) lines.push(it.label + ' ✎ ' + n);
    });
    if (lines.length === 1) { toast('אין עדיין הערות'); return; }
    var text = lines.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
      function () { toast('✓ הועתקו ' + (lines.length - 1) + ' הערות: מדביקים בצ\'אט'); },
      function () { window.prompt('להעתיק מכאן:', text); });
  });

  // ── Recording (every row has its recorder; one take at a time) ──
  // recRow is the row whose take is held; starting on another row drops it.
  var recRow = null, take = null, takeUrl = null, plainUrl = null, capTimer = null;
  function useRow(r) {
    if (recRow === r) return;
    var old = recRow;
    if (RecCore.active()) { clearTimeout(capTimer); RecCore.cancel(); }
    setTake(null);
    recRow = r;
    if (old && old.isConnected) { old.classList.remove('taking'); old.querySelector('.msg').textContent = ''; refreshRec(old); }
    r.classList.add('taking');
  }
  function q(sel, r) { return (r || recRow).querySelector(sel); }
  function msg(text, err, r) { var m = q('.msg', r); m.textContent = text; m.classList.toggle('err', !!err); }
  function setTake(blob, plain) {
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    if (plainUrl) URL.revokeObjectURL(plainUrl);
    take = blob; takeUrl = blob ? URL.createObjectURL(blob) : null;
    plainUrl = blob && plain ? URL.createObjectURL(plain) : null;
  }
  function refreshRec(r) {
    r = r || recRow;
    if (!r) return;
    var mine = !!recIdx[r._p.path], t = r === recRow && take, go = q('[data-act="rec-go"]', r);
    if (r !== recRow || !RecCore.active()) {
      go.classList.remove('on');
      go.textContent = t || mine ? '● להקליט שוב' : '● להקליט';
    }
    q('[data-act="rec-hear"]', r).classList.toggle('hidden', !t);
    q('[data-act="rec-plain"]', r).classList.toggle('hidden', !(r === recRow && plainUrl));
    q('[data-act="rec-save"]', r).classList.toggle('hidden', !t);
    q('[data-act="rec-voice"]', r).classList.toggle('hidden', !mine);
    q('[data-act="rec-del"]', r).classList.toggle('hidden', !mine);
  }
  function recAction(r, act, b) {
    var p = r._p;
    if (act === 'rec-voice') { playUrl(p.url, b); return; }
    if (act === 'rec-del') { del(r); return; }
    if (act === 'rec-go') {
      if (RecCore.stopping()) return;
      if (RecCore.active() && recRow === r) { stopCap(); return; }
      useRow(r);
      stopPlay();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('הדפדפן הזה לא מאפשר הקלטה.', true); return; }
      setTake(null); refreshRec();
      b.classList.add('on'); b.textContent = '■ לעצור';
      msg('פותח מיקרופון… רגע לפני שמדברים.');
      RecCore.start().then(function () {
        if (!RecCore.active() || recRow !== r) return;
        msg('● מקליט: אומרים את המשפט עכשיו, ואז לוחצים "לעצור".');
        clearTimeout(capTimer);
        capTimer = setTimeout(function () { if (RecCore.active() && recRow === r) stopCap(); }, RecCore.MAX * 1000);
      }, function (e) {
        refreshRec();
        msg(e && e.name === 'NotAllowedError' ? 'אין גישה למיקרופון: מאשרים אותה בדפדפן (סמל המנעול ליד הכתובת) ומנסים שוב.' : 'לא הצלחתי להתחיל להקליט.', true);
      });
    } else if (r !== recRow) {
      return;
    } else if (act === 'rec-hear') {
      if (takeUrl) playUrl(takeUrl, b);
    } else if (act === 'rec-plain') {
      if (plainUrl) playUrl(plainUrl, b);
    } else if (act === 'rec-save') {
      save(r, b);
    }
  }
  function stopCap() {
    clearTimeout(capTimer);
    var r = recRow;
    msg('מסיים…');
    RecCore.stop().then(function (raw) {
      if (recRow !== r) return;   // closed meanwhile
      takeReady(raw && RecCore.makeWav(raw), raw && RecCore.makeWav(raw, true));
    });
  }
  function takeReady(blob, plain) {
    setTake(blob, plain);
    refreshRec();
    if (!take) { msg('לא נשמע קול. מנסים שוב, קרוב יותר למיקרופון.', true); return; }
    msg('');
    playUrl(takeUrl, q('[data-act="rec-hear"]'));   // hear it once right away
  }
  function needAdmin(r) {
    if (!db) { msg('אין חיבור לענן.', true, r); return true; }
    if (!me) { msg('קודם נכנסים עם Google (הכפתור למעלה).', true, r); return true; }
    if (isAdmin === false) { msg('החשבון הזה לא מוגדר כמנהל (admins במסוף Firebase).', true, r); return true; }
    return false;
  }
  function save(r, b) {
    if (!take || needAdmin(r)) return;
    var k = r._p.path, blob = take, t = Date.now();
    b.disabled = true; msg('שומר…', false, r);
    RecCore.blobB64(blob).then(function (b64) {
      var up = {};
      up['rec/' + k] = { wav: b64, t: t };
      up['recIdx/' + k] = t;
      return db.ref().update(up);
    }).then(function () {
      if (recBlobs[k]) URL.revokeObjectURL(recBlobs[k].url);
      recBlobs[k] = { t: t, url: URL.createObjectURL(blob) };
      recIdx[k] = t;
      setTake(null);
      markRow(r);
      msg('✓ נשמר. מעכשיו כולם שומעים את ההקלטה שלך.', false, r);
    }, function (e) {
      msg(/permission/i.test(String(e && (e.code || e.message))) ? 'אין הרשאה לשמור: החשבון לא מוגדר כמנהל.' : 'השמירה נכשלה. בודקים חיבור ומנסים שוב.', true, r);
    }).then(function () { b.disabled = false; });
  }
  function del(r) {
    if (needAdmin(r) || !confirm('למחוק את ההקלטה שלך? כולם ישמעו שוב את הקול המקורי.')) return;
    var k = r._p.path, up = {};
    up['rec/' + k] = null; up['recIdx/' + k] = null;
    db.ref().update(up).then(function () {
      delete recIdx[k];
      markRow(r);
      msg('✓ נמחק. שומעים שוב את הקול המקורי.', false, r);
    }, function () { msg('המחיקה נכשלה.', true, r); });
  }

  // ── Firebase: who is signed in, and the owner's recordings ──
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function showWho() {
    var w = $('who');
    $('google').classList.toggle('hidden', !!me || !db);
    w.classList.toggle('bad', !!me && isAdmin === false);
    w.textContent = !db ? 'אין חיבור לענן: אפשר לקרוא ולשמוע, לא לשמור הקלטות.' :
      !me ? 'לא מחובר: אפשר לקרוא, לשמוע ולכתוב הערות.' :
      isAdmin === false ? 'מחובר, אבל לא כמנהל' : 'מחובר: אפשר לשמור הקלטות';
  }
  if (window.FIREBASE_CONFIG) {
    load(FB + 'firebase-app-compat.js')
      .then(function () { return Promise.all([load(FB + 'firebase-database-compat.js'), load(FB + 'firebase-auth-compat.js')]); })
      .then(function () {
        firebase.initializeApp(FIREBASE_CONFIG);
        db = firebase.database();
        db.ref('recIdx').on('value', function (s) {
          var v = s.val() || {};
          recIdx = {};
          Object.keys(v).forEach(function (kind) {
            Object.keys(v[kind] || {}).forEach(function (key) { recIdx[kind + '/' + key] = v[kind][key]; });
          });
          markAll();
        }, function () {});
        firebase.auth().onAuthStateChanged(function (u) {
          me = u; isAdmin = null; showWho();
          if (u) db.ref('admins/' + u.uid).once('value').then(
            function (s) { if (me === u) { isAdmin = s.val() === true; showWho(); } },
            function () { if (me === u) { isAdmin = false; showWho(); } });
        });
        showWho();
      })
      .catch(function () { db = null; showWho(); });
  }
  $('google').addEventListener('click', function () {
    var prov = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(prov).catch(function (e) {
      var code = (e && e.code) || '';
      if (/popup-closed|cancelled-popup/.test(code)) return;
      toast(/unauthorized-domain/.test(code) ? 'צריך להוסיף את ' + location.hostname + ' ל־Authorized domains' : 'הכניסה נכשלה (' + code + ')');
    });
  });

  showWho();
  countNotes();
  render();
})();
