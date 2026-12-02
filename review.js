/* review.html: the owner reviews every phrase on a computer. Each row shows the
   Hebrew, the transliteration and the Arabic script, with ▶, a note, and 🎙.
   Notes stay in this browser (localStorage) and are copied out for Claude.
   Recordings use rec.js and are saved like the app's 🎙: rec/p/p<id> + recIdx,
   which needs the owner's Google sign-in (admins/<uid> in database.rules.json). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NOTES_KEY = 'arabic_review_notes';   // 'p<id>' → note text
  var FB = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var DOUBLED = /\+([א-ת](?:'|[֑-ׇ])*)/;   // same as app.js: + before a doubled letter → bold

  var notes = {};
  try { notes = JSON.parse(localStorage.getItem(NOTES_KEY)) || {}; } catch (e) {}
  var recIdx = {};       // 'p/p<id>' → t of the owner's recordings (live from Firebase)
  var recBlobs = {};     // path → { t, url } fetched for playing
  var db = null, me = null, isAdmin = null;
  var player = new Audio();
  var playingBtn = null;

  PHRASES.forEach(function (p, i) { p.rank = i + 1; });
  function path(p) { return 'p/p' + p.id; }
  function voiceUrl(p) { return p.audio || ('audio/' + p.id + '.mp3?v=' + AUDIO_V); }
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
  function currentUrl(p) {
    var k = path(p);
    if (!recIdx[k]) return Promise.resolve(voiceUrl(p));
    if (recBlobs[k] && recBlobs[k].t === recIdx[k]) return Promise.resolve(recBlobs[k].url);
    return db.ref('rec/' + k).once('value').then(function (s) {
      var r = s.val();
      if (!r || !r.wav) return voiceUrl(p);
      if (recBlobs[k]) URL.revokeObjectURL(recBlobs[k].url);
      recBlobs[k] = { t: recIdx[k], url: URL.createObjectURL(RecCore.b64Blob(r.wav, 'audio/wav')) };
      return recBlobs[k].url;
    }).catch(function () { return voiceUrl(p); });
  }

  // ── Rows ─────────────────────────────────────────────
  function render() {
    var q = strip($('q').value.trim()), onlyNoted = $('only-noted').classList.contains('on'),
      onlyMine = $('only-mine').classList.contains('on');
    var list = $('list');
    list.innerHTML = '';
    var shown = 0;
    PHRASES.forEach(function (p) {
      if (q && strip(p.he).indexOf(q) < 0 && strip(p.tr).indexOf(q) < 0 && strip(p.ar).indexOf(q) < 0 && String(p.rank) !== q && String(p.id) !== q) return;
      if (onlyNoted && !notes['p' + p.id]) return;
      if (onlyMine && !recIdx[path(p)]) return;
      shown++;
      list.appendChild(row(p));
    });
    if (!shown) list.innerHTML = '<p class="empty">אין משפטים כאלה.</p>';
  }
  function row(p) {
    var r = document.createElement('div');
    r.className = 'row';
    r._p = p;
    r.innerHTML =
      '<div class="num"><b></b></div>' +
      '<div class="he"></div><div class="tr"></div><div class="ar" dir="rtl" lang="ar"></div>' +
      '<div class="acts">' +
        '<button class="round" data-act="play" title="מה ששומעים היום באפליקציה" aria-label="השמעה">▶</button>' +
        '<button class="round rec" data-act="rec" title="להקליט בקול שלי" aria-label="הקלטה">🎙</button>' +
      '</div>' +
      '<div class="note"><input type="text" placeholder="הערה (על העברית, התעתיק או הערבית)"></div>';
    r.querySelector('.num b').textContent = p.rank;
    r.querySelector('.num').appendChild(document.createTextNode(p.cat + ' · id ' + p.id));
    r.querySelector('.he').textContent = p.he;
    appendTr(r.querySelector('.tr'), p.tr);
    r.querySelector('.ar').textContent = p.ar;
    var inp = r.querySelector('.note input');
    inp.value = notes['p' + p.id] || '';
    inp.setAttribute('aria-label', 'הערה למשפט ' + p.rank);
    markRow(r);
    return r;
  }
  function markRow(r) {
    var p = r._p, mine = !!recIdx[path(p)];
    r.classList.toggle('mine', mine);
    r.classList.toggle('noted', !!notes['p' + p.id]);
    var b = r.querySelector('[data-act="rec"]');
    b.classList.toggle('has', mine);
    b.title = mine ? 'כאן כבר מושמעת ההקלטה שלך · להקליט שוב' : 'להקליט בקול שלי';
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
    } else if (act === 'rec') {
      openRec(r);
    } else if (act) {
      recAction(r, act, b);
    }
  });
  $('list').addEventListener('input', function (e) {
    var r = e.target.closest('.row'); if (!r || !e.target.matches('.note input')) return;
    var k = 'p' + r._p.id, v = e.target.value.trim();
    if (v) notes[k] = v; else delete notes[k];
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (er) {}
    r.classList.toggle('noted', !!v);
    countNotes();
  });
  $('q').addEventListener('input', render);
  ['only-noted', 'only-mine'].forEach(function (id) {
    $(id).addEventListener('click', function () {
      var on = !this.classList.contains('on');
      this.classList.toggle('on', on); this.setAttribute('aria-pressed', on ? 'true' : 'false');
      render();
    });
  });
  $('copy').addEventListener('click', function () {
    var lines = ['סקירת כל המשפטים: הערות'];
    PHRASES.forEach(function (p) {
      var n = notes['p' + p.id];
      if (n) lines.push(p.rank + '. ' + p.he + ' [id ' + p.id + '] ✎ ' + n);
    });
    if (lines.length === 1) { toast('אין עדיין הערות'); return; }
    var text = lines.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
      function () { toast('✓ הועתקו ' + (lines.length - 1) + ' הערות: מדביקים בצ\'אט'); },
      function () { window.prompt('להעתיק מכאן:', text); });
  });

  // ── Recording (one row at a time) ─────────────────────
  var recRow = null, take = null, takeUrl = null, plainUrl = null, capTimer = null;
  function openRec(r) {
    if (recRow === r) { closeRec(); return; }
    closeRec();
    recRow = r;
    var box = document.createElement('div');
    box.className = 'recbox';
    box.innerHTML =
      '<button class="big" data-act="rec-go">● להקליט</button>' +
      '<button class="chip hidden" data-act="rec-hear">▶ לשמוע את ההקלטה</button>' +
      '<button class="chip hidden" data-act="rec-plain" title="אותה הקלטה, בלי חיתוך השקט בהתחלה ובסוף">▶ בלי חיתוך</button>' +
      '<button class="btn hidden" data-act="rec-save">✓ לשמור לכולם</button>' +
      '<button class="chip hidden" data-act="rec-voice">▶ הקול המקורי</button>' +
      '<button class="link hidden" data-act="rec-del">↩ למחוק את ההקלטה שלי</button>' +
      '<span class="msg" aria-live="polite"></span>';
    r.appendChild(box);
    refreshRec();
  }
  function closeRec() {
    if (RecCore.active()) { clearTimeout(capTimer); RecCore.cancel(); }
    setTake(null);
    if (recRow) { var b = recRow.querySelector('.recbox'); if (b) b.remove(); }
    recRow = null;
  }
  function q(sel) { return recRow.querySelector(sel); }
  function msg(text, err) { var m = q('.msg'); m.textContent = text; m.classList.toggle('err', !!err); }
  function setTake(blob, plain) {
    if (takeUrl) URL.revokeObjectURL(takeUrl);
    if (plainUrl) URL.revokeObjectURL(plainUrl);
    take = blob; takeUrl = blob ? URL.createObjectURL(blob) : null;
    plainUrl = blob && plain ? URL.createObjectURL(plain) : null;
  }
  function refreshRec() {
    if (!recRow) return;
    var mine = !!recIdx[path(recRow._p)];
    q('[data-act="rec-go"]').classList.remove('on');
    q('[data-act="rec-go"]').textContent = take ? '● להקליט שוב' : '● להקליט';
    q('[data-act="rec-hear"]').classList.toggle('hidden', !take);
    q('[data-act="rec-plain"]').classList.toggle('hidden', !plainUrl);
    q('[data-act="rec-save"]').classList.toggle('hidden', !take);
    q('[data-act="rec-voice"]').classList.toggle('hidden', !mine);
    q('[data-act="rec-del"]').classList.toggle('hidden', !mine);
  }
  function recAction(r, act, b) {
    if (r !== recRow) return;
    var p = r._p;
    if (act === 'rec-go') {
      if (RecCore.stopping()) return;
      if (RecCore.active()) { stopCap(); return; }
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
    } else if (act === 'rec-hear') {
      if (takeUrl) playUrl(takeUrl, b);
    } else if (act === 'rec-plain') {
      if (plainUrl) playUrl(plainUrl, b);
    } else if (act === 'rec-voice') {
      playUrl(voiceUrl(p), b);
    } else if (act === 'rec-save') {
      save(r, b);
    } else if (act === 'rec-del') {
      del(r);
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
  function needAdmin() {
    if (!db) { msg('אין חיבור לענן.', true); return true; }
    if (!me) { msg('קודם נכנסים עם Google (הכפתור למעלה).', true); return true; }
    if (isAdmin === false) { msg('החשבון הזה לא מוגדר כמנהל (admins במסוף Firebase).', true); return true; }
    return false;
  }
  function save(r, b) {
    if (!take || needAdmin()) return;
    var k = path(r._p), blob = take, t = Date.now();
    b.disabled = true; msg('שומר…');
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
      markRow(r); refreshRec();
      msg('✓ נשמר. מעכשיו כולם שומעים את ההקלטה שלך.');
    }, function (e) {
      msg(/permission/i.test(String(e && (e.code || e.message))) ? 'אין הרשאה לשמור: החשבון לא מוגדר כמנהל.' : 'השמירה נכשלה. בודקים חיבור ומנסים שוב.', true);
    }).then(function () { b.disabled = false; });
  }
  function del(r) {
    if (needAdmin() || !confirm('למחוק את ההקלטה שלך? כולם ישמעו שוב את הקול המקורי.')) return;
    var k = path(r._p), up = {};
    up['rec/' + k] = null; up['recIdx/' + k] = null;
    db.ref().update(up).then(function () {
      delete recIdx[k];
      markRow(r); refreshRec();
      msg('✓ נמחק. שומעים שוב את הקול המקורי.');
    }, function () { msg('המחיקה נכשלה.', true); });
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
        db.ref('recIdx/p').on('value', function (s) {
          var v = s.val() || {};
          recIdx = {};
          Object.keys(v).forEach(function (key) { recIdx['p/' + key] = v[key]; });
          markAll();
          refreshRec();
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
