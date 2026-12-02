/* ערבית מבצעית — the owner's recorder, shared by app.js (the IBN account's 🎙)
   and review.html. Records the microphone with the browser's recorder (works the
   same on Android, iPhone and a computer), then makes a small mono WAV: trimmed to the
   voice, faded at both ends and brought to a steady loudness, so taps on start /
   stop don't matter. Exposes window.RecCore.
   The browser's voice-call filters (echo cancellation, noise suppression, auto
   gain) are off: they cut words out of a recording (owner: "it cuts out",
   2026-12-03), especially right after the page played a recording. */
(function () {
  'use strict';
  var REC_RATE = 22050;   // Hz
  var cap = null;         // the running capture
  // The browser's own recorder (MediaRecorder) captures the voice: it runs off the
  // page's thread, so nothing is dropped when the page is busy. The old way, raw
  // samples through a ScriptProcessor on the page's thread, dropped pieces of the
  // owner's voice in the middle and at the end (2026-12-03); it stays only as a
  // fallback for a browser without MediaRecorder. The recording is then decoded
  // back to samples for makeWav.
  var TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  function capStart() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ctx = new Ctx();     // made inside the tap, or iPhone keeps it silent; also decodes
    if (ctx.resume) ctx.resume();
    var c = { ctx: ctx, parts: [], chunks: [], len: 0, stream: null, mr: null };
    cap = c;
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } })
      .then(function (stream) {
        if (cap !== c) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        c.stream = stream;
        if (window.MediaRecorder) {
          var type = null;
          for (var i = 0; i < TYPES.length && !type; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(TYPES[i])) type = TYPES[i];
          var opts = { audioBitsPerSecond: 128000 };
          if (type) opts.mimeType = type;
          c.mr = new MediaRecorder(stream, opts);
          c.mr.ondataavailable = function (e) { if (e.data && e.data.size) c.parts.push(e.data); };
          c.mr.start(500);
          return;
        }
        c.src = ctx.createMediaStreamSource(stream);
        c.node = ctx.createScriptProcessor(4096, 1, 1);
        var mute = ctx.createGain(); mute.gain.value = 0;   // the node must reach the speakers to run; silently
        c.node.onaudioprocess = function (e) {
          var d = e.inputBuffer.getChannelData(0);
          c.chunks.push(new Float32Array(d)); c.len += d.length;
        };
        c.src.connect(c.node); c.node.connect(mute); mute.connect(ctx.destination);
      }, function (e) { capEnd(); throw e; });
  }
  // Stop after `tail` ms more (default 500), so the last syllable said as the
  // button is pressed is kept: resolves { data, rate }, or null.
  var stopping = false;
  function capStop(tail) {
    var c = cap;
    if (!c || stopping) return Promise.resolve(null);
    stopping = true;
    return new Promise(function (res) { setTimeout(res, tail === undefined ? 500 : tail); })
      .then(function () {
        if (cap !== c) return null;                             // cancelled meanwhile
        if (!c.mr) return capEnd();
        return new Promise(function (res) {
          c.mr.onstop = function () { res(); };
          try { c.mr.stop(); } catch (e) { res(); }
        }).then(function () {
          if (cap !== c) throw new Error('cancelled');          // keep nothing
          var blob = new Blob(c.parts, { type: c.mr.mimeType || 'audio/webm' });
          return new Response(blob).arrayBuffer();
        }).then(function (buf) {
          return new Promise(function (res, rej) { c.ctx.decodeAudioData(buf, res, rej); });
        }).then(function (ab) {
          var n = ab.length, data = new Float32Array(n), ch = ab.numberOfChannels;
          for (var k = 0; k < ch; k++) {
            var d = ab.getChannelData(k);
            for (var i = 0; i < n; i++) data[i] += d[i] / ch;
          }
          return { data: data, rate: ab.sampleRate };
        }).catch(function () { return null; })
          .then(function (raw) { if (cap === c) capEnd(); return raw; });
      })
      .then(function (raw) { stopping = false; return raw; });
  }
  // Stop now. Returns the samples of the fallback capture (MediaRecorder's come
  // from capStop), else null: a cancel keeps nothing.
  function capEnd() {
    var c = cap; cap = null;
    if (!c) return null;
    try { if (c.mr && c.mr.state !== 'inactive') c.mr.stop(); } catch (e) {}
    try { if (c.node) { c.node.onaudioprocess = null; c.node.disconnect(); } if (c.src) c.src.disconnect(); } catch (e) {}
    if (c.stream) c.stream.getTracks().forEach(function (t) { t.stop(); });
    var rate = c.ctx.sampleRate;
    try { c.ctx.close(); } catch (e) {}
    if (c.mr) return null;
    var all = new Float32Array(c.len), o = 0;
    c.chunks.forEach(function (ch) { all.set(ch, o); o += ch.length; });
    return { data: all, rate: rate };
  }
  // Raw samples → a mono 16-bit WAV at 22 kHz, or null when no voice was heard.
  // keepAll: no trimming at all (the review page's "▶ בלי חיתוך", to tell a cut
  // made here from one made by the microphone).
  function makeWav(raw, keepAll) {
    var ratio = raw.rate / REC_RATE, n = Math.floor(raw.data.length / ratio), i, j;
    if (n < REC_RATE * 0.2) return null;
    var x = new Float32Array(n), mean = 0;
    for (i = 0; i < n; i++) {   // average each step: resample without aliasing
      var a = Math.floor(i * ratio), b = Math.max(a + 1, Math.floor((i + 1) * ratio)), s = 0;
      for (j = a; j < b; j++) s += raw.data[j] || 0;
      x[i] = s / (b - a); mean += x[i];
    }
    mean /= n;
    for (i = 0; i < n; i++) x[i] -= mean;
    // Loudness in 20 ms windows: keep from the first loud window to the last.
    var W = Math.round(REC_RATE * 0.02), win = [], peak = 0;
    for (i = 0; i + W <= n; i += W) {
      var e2 = 0;
      for (j = i; j < i + W; j++) e2 += x[j] * x[j];
      e2 = Math.sqrt(e2 / W); win.push(e2); if (e2 > peak) peak = e2;
    }
    if (peak < 0.004) return null;
    // A low threshold and wide margins: soft sounds (ש, ח, ס, a final ה) stay in.
    var th = Math.max(peak * 0.05, 0.002), first = -1, last = -1;
    for (i = 0; i < win.length; i++) if (win[i] >= th) { if (first < 0) first = i; last = i; }
    var start = keepAll ? 0 : Math.max(0, first * W - Math.round(REC_RATE * 0.2));
    var end = keepAll ? n : Math.min(n, (last + 1) * W + Math.round(REC_RATE * 0.4));
    var y = x.subarray(start, end), m = 0;
    for (i = 0; i < y.length; i++) m = Math.max(m, Math.abs(y[i]));
    var gain = Math.min(0.9 / m, 30), F = Math.round(REC_RATE * 0.01);
    var buf = new ArrayBuffer(44 + y.length * 2), v = new DataView(buf);
    function str(o, t) { for (var k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + y.length * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, REC_RATE, true); v.setUint32(28, REC_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, y.length * 2, true);
    for (i = 0; i < y.length; i++) {
      var f = Math.min(1, i / F, (y.length - 1 - i) / F);   // 10 ms fades: no clicks
      var q = Math.max(-1, Math.min(1, y[i] * gain * f));
      v.setInt16(44 + i * 2, q < 0 ? q * 0x8000 : q * 0x7FFF, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }
  function b64Blob(b64, type) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type });
  }
  function blobB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }

  window.RecCore = {
    MAX: 15,                                   // seconds: a recording stops by itself after this
    start: capStart,                           // call straight from a tap; resolves once the mic is live
    stop: capStop,                             // → Promise of { data, rate } raw samples, or null
    cancel: function () { stopping = false; capEnd(); },   // stop now, keep nothing
    active: function () { return !!cap; },
    stopping: function () { return stopping; },
    makeWav: makeWav,                          // raw → WAV blob, or null when no voice was heard
    b64Blob: b64Blob,
    blobB64: blobB64
  };
})();
