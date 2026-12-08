/* progress.html: the owner sees how each soldier uses the app (owner, 2026-12-03).
   Data: users/<code> (progress: learned, ⭐, 🗑) and usage/<code> ({ <day>: { part: sec },
   last }), written by app.js. Listing either needs the owner's Google sign-in
   (admins/<uid> in database.rules.json). Names live only in this browser
   (NAMES_KEY); the cloud holds codes only. ?demo shows made-up data, no cloud. */
(function () {
  'use strict';
  var FB = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var NAMES_KEY = 'arabic_progress_names';   // the owner's "name code" lines, this browser only
  var DAYS_KEY = 'arabic_progress_days';
  // Not listed: the owner's own account, and 9999, the owner's retired test code
  // (its copy stays in users/9999; app.js refuses it at sign-in).
  var HIDE = { '3141': true, '9999': true };
  var PARTS = [
    { k: 'learn', he: 'למידה' }, { k: 'hf', he: 'ידיים חופשיות' }, { k: 'silent', he: 'בשקט' },
    { k: 'list', he: 'כל המשפטים' }, { k: 'dive', he: 'צלילה לעומק והגייה' }
  ];
  var DEMO = /[?&]demo\b/.test(location.search);
  var $ = function (id) { return document.getElementById(id); };
  var users = {}, usage = {}, loaded = false, open = null, db = null, me = null, isAdmin = null, readErr = false;
  var days = 7;
  try { var d0 = localStorage.getItem(DAYS_KEY); if (d0 !== null) days = +d0; } catch (e) {}

  // Owner-only phrases and tasks (admin: true in data.js) don't count for the soldiers.
  PHRASES = PHRASES.filter(function (p) { return !p.admin; });
  TASKS = TASKS.filter(function (t) { return !t.admin; });

  var PHRASE_IDS = {};
  PHRASES.forEach(function (p) { PHRASE_IDS['p' + p.id] = true; });

  // ── Helpers ──
  function dayKey(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function lastDays(n) {   // the last n day keys, oldest first, today last
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i).getTime()));
    return out;
  }
  function fmt(sec) {
    var m = Math.round(sec / 60);
    if (m < 60) return m + ' דק׳';
    return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2) + ' שע׳';
  }
  function ago(t) {
    if (!t) return 'עוד לא נכנס/ה';
    var d = Math.round((new Date(dayKey(Date.now())) - new Date(dayKey(t))) / 864e5);
    return d <= 0 ? 'היום' : d === 1 ? 'אתמול' : 'לפני ' + d + ' ימים';
  }
  function names() {
    var map = {}, order = [];
    var txt = '';
    try { txt = localStorage.getItem(NAMES_KEY) || ''; } catch (e) {}
    txt.split(/\r?\n/).forEach(function (line) {
      var m = line.match(/\b(\d{4})\b/);
      if (!m) return;
      var name = line.replace(m[0], '').replace(/[\t,;:|-]+/g, ' ').trim();
      if (!map[m[1]]) order.push(m[1]);
      map[m[1]] = name || m[1];
    });
    return { map: map, order: order };
  }

  // Seconds per part over the chosen period (0 = all), and the days with any use.
  function sumUp(code) {
    var u = usage[code] || {}, keys = Object.keys(u).filter(function (k) { return /^\d{4}-\d\d-\d\d$/.test(k); });
    var inPeriod = days ? lastDays(days) : keys;
    var per = {}, total = 0, active = 0;
    PARTS.forEach(function (p) { per[p.k] = 0; });
    inPeriod.forEach(function (d) {
      var day = u[d]; if (!day) return;
      var any = 0;
      PARTS.forEach(function (p) { var s = +day[p.k] || 0; per[p.k] += s; total += s; any += s; });
      if (any >= 60) active++;   // a day counts from one minute of use
    });
    return { per: per, total: total, active: active, last: u.last || 0 };
  }
  function learnedOf(code) {
    var l = (users[code] && users[code].learned) || {}, n = 0;
    Object.keys(l).forEach(function (k) { if (PHRASE_IDS[k]) n++; });
    var tasks = TASKS.map(function (t) {
      var ids = [];
      t.stages.forEach(function (s) { ids = ids.concat(s.ids); });
      return { name: t.name, done: ids.filter(function (id) { return l['p' + id]; }).length, of: ids.length };
    });
    return { n: n, tasks: tasks };
  }
  function seg(part, sec, widthPct) {
    var s = document.createElement('span');
    s.style.background = 'var(--p-' + part.k + ')';
    s.style.width = widthPct + '%';
    s.setAttribute('data-tip', part.he + ': ' + fmt(sec));
    return s;
  }

  // ── Render ──
  function render() {
    var segBtns = document.querySelectorAll('[data-days]');
    for (var i = 0; i < segBtns.length; i++) segBtns[i].classList.toggle('on', +segBtns[i].getAttribute('data-days') === days);
    var list = $('list');
    list.innerHTML = '';
    if (!loaded) {
      var m = document.createElement('div'); m.className = 'msg';
      m.textContent = DEMO ? '' : readErr ? 'אין הרשאה לקרוא את הנתונים. אם נכנסת עם חשבון המנהל, צריך להדביק את החוקים המעודכנים (database.rules.json) במסוף Firebase.' :
        !db ? 'אין חיבור לענן.' : !me ? 'נכנסים עם Google (חשבון המנהל) כדי לראות את הנתונים.' :
        isAdmin === false ? 'החשבון הזה לא מוגדר כמנהל.' : 'טוען…';
      list.appendChild(m); $('summary').textContent = ''; return;
    }
    var nm = names();
    var codes = {};
    Object.keys(users).concat(Object.keys(usage), nm.order).forEach(function (c) { if (/^\d{4}$/.test(c) && !HIDE[c]) codes[c] = true; });
    var rows = Object.keys(codes).map(function (c) { return { code: c, name: nm.map[c], s: sumUp(c), l: learnedOf(c) }; });
    rows.sort(function (a, b) { return b.s.total - a.s.total || b.s.last - a.s.last || (a.name || a.code).localeCompare(b.name || b.code, 'he'); });
    var max = Math.max.apply(null, rows.map(function (r) { return r.s.total; }).concat(1));
    var activeN = rows.filter(function (r) { return r.s.total >= 60; }).length;
    $('summary').textContent = (days ? 'ב־' + days + ' הימים האחרונים' : 'מאז ההתחלה') + ': ' + activeN + ' מתוך ' + rows.length + ' השתמשו באפליקציה.';

    var head = document.createElement('div'); head.className = 'row head';
    head.innerHTML = '<span>חייל</span><span>נכנס לאחרונה</span><span>ימים פעילים</span><span>זמן</span><span>לפי חלקים</span><span>משפטים שנלמדו</span>';
    list.appendChild(head);
    rows.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'row' + (r.s.total < 60 ? ' idle' : '') + (open === r.code ? ' open' : '');
      row.innerHTML =
        '<span class="name"></span>' +
        '<span class="sub"><span class="lbl">נכנס/ה:</span><span class="ago"></span></span>' +
        '<span class="num"><span class="lbl">ימים:</span><span class="act" dir="ltr"></span></span>' +
        '<span class="num"><span class="lbl">זמן:</span><b class="tot"></b></span>' +
        '<span class="partcol"><span class="bar"></span></span>' +
        '<span class="learned"><span class="num ln" dir="ltr"></span><div class="track"><b></b></div></span>';
      var n = row.querySelector('.name');
      n.textContent = r.name || r.code;
      if (r.name && r.name !== r.code) { var sm = document.createElement('small'); sm.textContent = r.code; n.appendChild(sm); }
      row.querySelector('.ago').textContent = ago(r.s.last);
      row.querySelector('.act').textContent = days ? r.s.active + ' / ' + days : String(r.s.active);
      row.querySelector('.tot').textContent = fmt(r.s.total);
      var bar = row.querySelector('.bar');
      PARTS.forEach(function (p) { var s = r.s.per[p.k]; if (s >= 30) bar.appendChild(seg(p, s, 100 * s / max)); });
      row.querySelector('.ln').textContent = r.l.n + ' / ' + PHRASES.length;
      row.querySelector('.track b').style.width = (100 * r.l.n / PHRASES.length) + '%';
      row.addEventListener('click', function (e) {
        if (e.target.closest('.detail')) return;
        open = open === r.code ? null : r.code; render();
      });
      if (open === r.code) row.appendChild(detail(r));
      list.appendChild(row);
    });
  }
  // A soldier's last 28 days, day by day, and totals per part since the start.
  function detail(r) {
    var box = document.createElement('div'); box.className = 'detail';
    var h = document.createElement('h3'); h.textContent = 'דקות ביום, 28 הימים האחרונים'; box.appendChild(h);
    var u = usage[r.code] || {}, ds = lastDays(28);
    var dayMax = Math.max.apply(null, ds.map(function (d) {
      var t = 0; PARTS.forEach(function (p) { t += +((u[d] || {})[p.k]) || 0; }); return t;
    }).concat(60));
    var chart = document.createElement('div'); chart.className = 'days';
    ds.forEach(function (d) {
      var col = document.createElement('div'); col.className = 'day';
      var t = 0;
      PARTS.forEach(function (p) {
        var s = +((u[d] || {})[p.k]) || 0; if (s < 30) return; t += s;
        var b = document.createElement('span');
        b.style.background = 'var(--p-' + p.k + ')'; b.style.height = (100 * s / dayMax) + '%';
        b.setAttribute('data-tip', d.slice(8) + '/' + d.slice(5, 7) + ' · ' + p.he + ': ' + fmt(s));
        col.appendChild(b);
      });
      if (!t) col.setAttribute('data-tip', d.slice(8) + '/' + d.slice(5, 7) + ': לא השתמש/ה');
      chart.appendChild(col);
    });
    box.appendChild(chart);
    var ticks = document.createElement('div'); ticks.className = 'ticks';
    ds.forEach(function (d, i) { var s = document.createElement('span'); s.textContent = (i % 7 === 0 || i === 27) ? d.slice(8) + '/' + d.slice(5, 7) : ''; ticks.appendChild(s); });
    box.appendChild(ticks);
    var all = { per: {}, total: 0 };
    PARTS.forEach(function (p) { all.per[p.k] = 0; });
    Object.keys(u).forEach(function (d) { if (/^\d{4}-/.test(d)) PARTS.forEach(function (p) { var s = +u[d][p.k] || 0; all.per[p.k] += s; all.total += s; }); });
    var tot = document.createElement('div'); tot.className = 'totals';
    var t0 = document.createElement('b'); t0.textContent = 'מאז ההתחלה: ' + fmt(all.total); tot.appendChild(t0);
    PARTS.forEach(function (p) {
      var s = document.createElement('span');
      s.innerHTML = '<i style="background:var(--p-' + p.k + ')"></i>';
      s.appendChild(document.createTextNode(p.he + ' ' + fmt(all.per[p.k])));
      tot.appendChild(s);
    });
    box.appendChild(tot);
    var tasks = document.createElement('div'); tasks.className = 'tasks';
    tasks.textContent = 'נלמדו לפי משימה: ' + r.l.tasks.map(function (t) { return t.name + ' ' + t.done + '/' + t.of; }).join(' · ');
    box.appendChild(tasks);
    return box;
  }

  // ── Legend, tooltips, controls ──
  PARTS.forEach(function (p) {
    var s = document.createElement('span');
    s.innerHTML = '<i style="background:var(--p-' + p.k + ')"></i>';
    s.appendChild(document.createTextNode(p.he));
    $('legend').appendChild(s);
  });
  var tip = $('tip');
  function showTip(e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.classList.add('hidden'); return; }
    tip.textContent = t.getAttribute('data-tip');
    tip.classList.remove('hidden');
    var x = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8), y = e.clientY - tip.offsetHeight - 10;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  document.addEventListener('pointermove', showTip);
  document.addEventListener('pointerdown', showTip);
  document.addEventListener('scroll', function () { tip.classList.add('hidden'); }, true);
  document.querySelector('.seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-days]'); if (!b) return;
    days = +b.getAttribute('data-days');
    try { localStorage.setItem(DAYS_KEY, String(days)); } catch (er) {}
    render();
  });
  $('names-btn').addEventListener('click', function () {
    try { $('names-text').value = localStorage.getItem(NAMES_KEY) || ''; } catch (e) {}
    $('names-dlg').showModal();
  });
  $('names-cancel').addEventListener('click', function () { $('names-dlg').close(); });
  $('names-save').addEventListener('click', function () {
    try { localStorage.setItem(NAMES_KEY, $('names-text').value); } catch (e) {}
    $('names-dlg').close(); render();
  });

  // ── Data ──
  function showWho() {
    var w = $('who');
    $('google').classList.toggle('hidden', DEMO || !!me || !db);
    w.classList.toggle('bad', !!me && isAdmin === false);
    w.textContent = DEMO ? 'הדגמה: נתונים מומצאים' : !db ? '' : !me ? 'לא מחובר' : isAdmin === false ? 'מחובר, אבל לא כמנהל' : 'מחובר';
  }
  function watch() {
    var got = 0;
    function done() { if (++got >= 2) { loaded = true; render(); } }
    function fail() { readErr = true; render(); }
    db.ref('users').on('value', function (s) { users = s.val() || {}; if (loaded) render(); else done(); }, fail);
    db.ref('usage').on('value', function (s) { usage = s.val() || {}; if (loaded) render(); else done(); }, fail);
  }
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  if (DEMO) {
    // Made-up soldiers, to see the page without the cloud.
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    ['1917', '1945', '1789', '1776', '1492', '1948', '1956'].forEach(function (c, i) {
      var u = {}, learned = {};
      lastDays(40).forEach(function (d) {
        if (rnd() < 0.25 + i * 0.07) return;
        var day = {};
        PARTS.forEach(function (p, j) { if (rnd() < 0.55) day[p.k] = Math.round(rnd() * (j === 1 ? 1500 : 700)); });
        u[d] = day;
      });
      u.last = Date.now() - Math.round(rnd() * 5) * 864e5;
      PHRASES.slice(0, Math.round(rnd() * 90)).forEach(function (p) { learned['p' + p.id] = 1; });
      usage[c] = u; users[c] = { learned: learned, updatedAt: 1 };
    });
    users['1066'] = { updatedAt: 1 };
    loaded = true;
  } else if (window.FIREBASE_CONFIG) {
    load(FB + 'firebase-app-compat.js')
      .then(function () { return Promise.all([load(FB + 'firebase-database-compat.js'), load(FB + 'firebase-auth-compat.js')]); })
      .then(function () {
        firebase.initializeApp(FIREBASE_CONFIG);
        db = firebase.database();
        firebase.auth().onAuthStateChanged(function (u) {
          me = u; isAdmin = null; showWho(); render();
          if (u) db.ref('admins/' + u.uid).once('value').then(
            function (s) { if (me !== u) return; isAdmin = s.val() === true; showWho(); if (isAdmin) watch(); else render(); },
            function () { if (me === u) { isAdmin = false; showWho(); render(); } });
        });
        showWho(); render();
      })
      .catch(function () { db = null; showWho(); render(); });
  }
  $('google').addEventListener('click', function () {
    firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function (e) {
      var code = (e && e.code) || '';
      if (/popup-closed|cancelled-popup/.test(code)) return;
      alert(/unauthorized-domain/.test(code) ? 'צריך להוסיף את ' + location.hostname + ' ל־Authorized domains' : 'הכניסה נכשלה (' + code + ')');
    });
  });
  showWho();
  render();
})();
