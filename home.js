/* BarFlow home page, concept A. No libraries. */
(function () {
  'use strict';
  var AR = document.documentElement.lang === 'ar', $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ev(n) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ event: true, path: n, title: n }); } catch (e) {} }
  var said = {}; function once(n) { if (!said[n]) { said[n] = 1; ev(n + (AR ? '-ar' : '-en')); } }
  function press(l, b) { l.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }

  // a pack = count, sizes (uint32, little endian), then the pictures one after another; gives picture addresses
  function pack(u, type, cb) {
    fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
      var d = new DataView(b), n = d.getUint32(0, true), o = 4 + 4 * n, l = []; for (var i = 0; i < n; i++) { var z = d.getUint32(4 + 4 * i, true); l.push(URL.createObjectURL(new Blob([new Uint8Array(b, o, z)], { type: type }))); o += z; } cb(l);
    }).catch(function () {});
  }

  /* ---- 1. The cage: 96 pictures per group (3.75 degrees apart); drag, arrow keys, or touch a schedule row ---- */
  var st = $('.stage'), cv = $('.stage canvas'), g = cv.getContext('2d'), SM = innerWidth < 700, CN = navigator.connection || {}, SLOW = SM || CN.saveData || /2g|3g/.test(CN.effectiveType || ''), N = 96, DIR = st.dataset.dir + (SM ? 's' : 'l'), set = { 1: [], 2: [], 3: [] }, S = 3, full = { 3: 1 }, pos = 0, old = null, fade = 1;
  function put(s, i, blob) { var im = new Image(); im.onload = function () { set[s][i] = im; if (s === S && i === idx()) draw(); }; im.src = blob; }
  var got = {}, hand = !SLOW;                                                           // two packs per group: 12 pictures first, the gaps on a fast line at once, on a phone only when a hand comes near
  function gaps(s, end) { if (got[s]) return; got[s] = 1; pack(DIR + s + 'b.bin', 'image/avif', function (m) { var k = 0; for (var i = 0; i < N; i += 2) if (i % 8) put(s, i, m[k++]); if (end) setTimeout(end, 500); }); }
  function all(s, cb, end) { pack(DIR + s + 'a.bin', 'image/avif', function (l) { l.forEach(function (u, k) { put(s, k * 8, u); }); setTimeout(function () { if (cb) cb(); }, 150); full[s] = 2; if (hand) gaps(s, end); }); }
  function wake() { if (hand) return; hand = true; for (var s in full) if (full[s] === 2) gaps(+s); }
  function near(s, i) { for (var k = 0; k <= N / 2; k++) { if (set[s][(i + k) % N]) return set[s][(i + k) % N]; if (set[s][(i - k + N) % N]) return set[s][(i - k + N) % N]; } return null; }
  function idx() { return ((Math.round(pos) % N) + N) % N; }
  function draw() {
    var im = near(S, idx()); if (!im) return;
    if (cv.width !== im.width) { cv.width = im.width; cv.height = im.height; }
    g.clearRect(0, 0, cv.width, cv.height);
    if (old && fade < 1) { var o = near(old, idx()); g.globalAlpha = 1; if (o) g.drawImage(o, 0, 0); g.globalAlpha = fade; }
    g.drawImage(im, 0, 0); g.globalAlpha = 1; st.classList.add('on');
  }
  var raf = 0;
  function glide(to, ms) { cancelAnimationFrame(raf); if (CALM) { pos = to; fade = 1; draw(); return; } var a = pos, t0 = performance.now(); (function f(t) { var x = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - x, 3); pos = a + (to - a) * e; fade = Math.min(1, x * ms / 350); draw(); if (x < 1) raf = requestAnimationFrame(f); })(t0); }
  addEventListener('load', function () { all(3, function first() { if (!set[3][0]) return setTimeout(first, 100); draw(); var p = $('.stage picture'); if (p) p.remove(); }, function () { if (!st.classList.contains('used') && S === 3) glide(24, 2600); }); });
  var rows = $$('.sch button');
  rows.forEach(function (b) {
    b.onclick = function () { var s = +b.dataset.s; if (s === S) return; wake(); press(rows, b); once('cage-row'); var go = function () { old = S; S = s; fade = 0; glide(pos + 8, 900); }; if (full[s]) go(); else { full[s] = 1; all(s, go); } };
  });
  var x0 = null, p0 = 0, v = 0, lx = 0, lt = 0;
  st.addEventListener('pointerdown', wake); st.addEventListener('focus', wake);
  st.addEventListener('pointerdown', function (e) { cancelAnimationFrame(raf); fade = 1; x0 = lx = e.clientX; p0 = pos; v = 0; lt = e.timeStamp; st.setPointerCapture(e.pointerId); });
  st.addEventListener('pointermove', function (e) { if (x0 === null) return; pos = p0 + (e.clientX - x0) / st.clientWidth * N * .6; var dt = e.timeStamp - lt; if (dt > 0) v = (e.clientX - lx) / dt; lx = e.clientX; lt = e.timeStamp; draw(); st.classList.add('used'); once('cage-turn'); });
  function up() { if (x0 === null) return; x0 = null; if (Math.abs(v) > .15) glide(pos + v * 14, 900); }
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); st.classList.add('used'); pos += d * 2; fade = 1; draw(); } });

  /* ---- 2. Pull the link straight (frames: concept_B/src/link3d.py) ---- */
  (function () {
  var CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, DATA = {"w":{"n":48,"w":1200,"h":547,"tip":[[0.57589,0.26743],[0.58004,0.27082],[0.58718,0.28078],[0.59479,0.29134],[0.60277,0.30238],[0.61103,0.31376],[0.61949,0.32437],[0.62812,0.33334],[0.63675,0.34239],[0.6453,0.35143],[0.65369,0.36035],[0.66187,0.36906],[0.66977,0.37748],[0.67736,0.38554],[0.6846,0.39318],[0.69147,0.40033],[0.69796,0.40697],[0.70408,0.41306],[0.70982,0.4186],[0.7152,0.42357],[0.72024,0.428],[0.72544,0.4341],[0.73058,0.44087],[0.73528,0.44653],[0.74237,0.44824],[0.75449,0.44678],[0.76599,0.44474],[0.77687,0.44216],[0.78715,0.43911],[0.79639,0.43578],[0.80443,0.43228],[0.81211,0.42842],[0.8195,0.42429],[0.82666,0.41997],[0.83526,0.41515],[0.84338,0.41047],[0.85096,0.40605],[0.85802,0.40197],[0.86459,0.39834],[0.8707,0.39525],[0.87639,0.39279],[0.88172,0.39106],[0.88673,0.39016],[0.89124,0.39062],[0.89507,0.39298],[0.89825,0.39737],[0.9008,0.40393],[0.90275,0.41276]],"tip2":[[0.62874,0.33261],[0.62142,0.3126],[0.61574,0.29887],[0.60907,0.28556],[0.60135,0.27278],[0.59253,0.26065],[0.58258,0.24926],[0.5715,0.23872],[0.55928,0.22911],[0.54594,0.22049],[0.53153,0.21294],[0.51609,0.2065],[0.49968,0.20122],[0.48239,0.19713],[0.46429,0.19427],[0.44548,0.19265],[0.42604,0.19229],[0.40608,0.19321],[0.38571,0.19541],[0.36502,0.1989],[0.34413,0.20368],[0.32339,0.21174],[0.30274,0.22216],[0.28204,0.23328],[0.26434,0.24246],[0.25223,0.25031],[0.24016,0.25911],[0.22817,0.26882],[0.21634,0.27938],[0.20426,0.29088],[0.19182,0.30331],[0.17987,0.31637],[0.16852,0.33002],[0.15784,0.34421],[0.14954,0.35853],[0.14167,0.37345],[0.13415,0.38896],[0.12698,0.40504],[0.12014,0.42165],[0.11365,0.43879],[0.10748,0.45643],[0.10164,0.47456],[0.0961,0.49318],[0.09124,0.51191],[0.08736,0.5303],[0.08449,0.54822],[0.08264,0.56553],[0.08181,0.5821]],"A":[[0.36504,0.97167],[0.77426,0.63306]],"B":[[0.30507,0.92714],[0.21344,0.46784]],"C":[0.578,0.165],"L":[[0.08087,0.66421],[0.91418,0.48925]]},"m":{"n":48,"w":720,"h":750,"tip":[[0.63234,0.34378],[0.63852,0.34637],[0.64868,0.35356],[0.65918,0.36099],[0.66993,0.36849],[0.68083,0.37593],[0.69189,0.38248],[0.70308,0.38752],[0.71413,0.39217],[0.72494,0.39634],[0.7354,0.39994],[0.74543,0.40291],[0.75494,0.40521],[0.76384,0.40681],[0.77209,0.40769],[0.77962,0.40787],[0.78641,0.40737],[0.79244,0.40622],[0.79768,0.40447],[0.80216,0.40218],[0.8059,0.3994],[0.81012,0.39743],[0.81415,0.39577],[0.81671,0.39359],[0.82073,0.38845],[0.82957,0.37994],[0.83646,0.37139],[0.84154,0.36292],[0.84499,0.35463],[0.84655,0.34684],[0.84627,0.33971],[0.84523,0.33286],[0.84365,0.32634],[0.84178,0.32016],[0.84132,0.31351],[0.84058,0.30745],[0.83969,0.30203],[0.83885,0.29726],[0.83824,0.29315],[0.83804,0.28972],[0.83845,0.28695],[0.83963,0.28486],[0.84175,0.28345],[0.84452,0.28282],[0.84767,0.28303],[0.85129,0.2841],[0.85551,0.28605],[0.86044,0.2889]],"tip2":[[0.71281,0.39306],[0.70194,0.37842],[0.69292,0.36812],[0.68187,0.35794],[0.66866,0.34805],[0.65321,0.33862],[0.63548,0.32982],[0.61549,0.32183],[0.59327,0.31481],[0.56892,0.30893],[0.54256,0.30431],[0.51433,0.3011],[0.4844,0.29942],[0.45296,0.29937],[0.42023,0.30103],[0.38641,0.30447],[0.35174,0.30975],[0.31644,0.31689],[0.28074,0.32592],[0.24489,0.33684],[0.20911,0.34964],[0.17442,0.36545],[0.14092,0.38378],[0.10865,0.40364],[0.08173,0.42222],[0.0643,0.43861],[0.04831,0.45586],[0.03387,0.47378],[0.02107,0.49218],[0.00929,0.51118],[-0.00168,0.53075],[-0.01069,0.55021],[-0.01771,0.56937],[-0.02276,0.58806],[-0.02361,0.60499],[-0.02313,0.62141],[-0.02159,0.63728],[-0.01915,0.65257],[-0.01597,0.66723],[-0.01224,0.68123],[-0.00815,0.69456],[-0.00389,0.70724],[0.00035,0.71926],[0.00494,0.73067],[0.01023,0.74145],[0.01612,0.75157],[0.02252,0.76103],[0.02932,0.76981]],"A":[[0.24533,0.83803],[0.93685,0.62126]],"B":[[0.15147,0.79762],[0.05299,0.45298]],"C":[0.6,0.245],"L":[[0.06389,0.81312],[0.89826,0.3153]]}};
  var st = $('#stage'), cv = $('#cv'), cx = cv.getContext('2d'), grip = $('#grip'), ov = $('#ov'), mq = matchMedia('(max-width:700px)');
  var set, M, N, F, t = 0, goal = 0, shown = -1, drag = null, raf = 0, used = false, done = false;

  var asked = {};
  function take(i, u) { var im = F[i] = new Image(), s = set; im.onload = function () { im.ok = 1; if (s === set) { shown = -1; paint(); } }; im.src = u; }
  function soon() { var s = set; seen(st, '900px 0px', function () { if (s === set) rest(); }); }
  function rest() { var s = set; if (asked[s]) return; asked[s] = 1; pack(st.dataset.dir + s + '.bin', 'image/webp', function (l) { if (s !== set) { asked[s] = 0; return; } l.forEach(function (u, i) { take(i, u); }); }); }
  function near(i) { for (var d = 0; d < N; d++) { if (F[i - d] && F[i - d].ok) return i - d; if (F[i + d] && F[i + d].ok) return i + d; } return -1; }
  function line(p, q, w, h, txt, off) {                                               // dimension line with 45 degree ticks, text along it
    var a = [p[0] * w, p[1] * h], b = [q[0] * w, q[1] * h], g = Math.atan2(b[1] - a[1], b[0] - a[0]), d = g * 180 / Math.PI; if (d > 90 || d < -90) d += 180;
    var k = function (c) { return 'M' + (c[0] - 6 * Math.cos(g - .8)) + ' ' + (c[1] - 6 * Math.sin(g - .8)) + 'l' + 12 * Math.cos(g - .8) + ' ' + 12 * Math.sin(g - .8); };
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -Math.sin(g) * off, ny = Math.cos(g) * off;
    return '<path pathLength="1" d="M' + a + 'L' + b + '"/><path pathLength="1" d="' + k(a) + k(b) + '"/>' + (txt ? '<text transform="translate(' + (mx + nx) + ' ' + (my + ny) + ') rotate(' + d + ')">' + txt + '</text>' : '');
  }
  function dims() {
    var w = st.clientWidth, h = st.clientHeight; ov.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    ov.innerHTML = '<g id="dim0">' + line(M.A[0], M.A[1], w, h, 'A', 17) + line(M.B[0], M.B[1], w, h, 'B', -17) + '<text x="' + M.C[0] * w + '" y="' + M.C[1] * h + '">C</text></g><g id="dimL">' + line(M.L[0], M.L[1], w, h, '', 0) + '</g>';
  }
  function setup() {
    var s = mq.matches ? 'm' : 'w'; if (s === set) return dims();
    set = s; M = DATA[s]; N = M.n; F = []; cv.width = M.w; cv.height = M.h; shown = -1; asked[s] = 0; take(0, st.dataset.dir + s + '_00.webp'); dims(); paint();
    if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
  }
  function tip(x) { var p = x * (N - 1), i = Math.min(N - 2, Math.floor(p)), f = p - i, a = M.tip[i], b = M.tip[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  function paint() {
    var i = near(Math.round(t * (N - 1)));
    if (i >= 0 && i !== shown) { shown = i; cx.clearRect(0, 0, M.w, M.h); cx.drawImage(F[i], 0, 0, M.w, M.h); }
    var p = tip(t); grip.style.transform = 'translate(' + p[0] * st.clientWidth + 'px,' + p[1] * st.clientHeight + 'px)';
    ov.firstChild.style.opacity = Math.max(0, 1 - t / .05);
    var d = t > .985; if (d !== done) { done = d; st.classList.toggle('done', d); $('.tb').classList.toggle('done', d); $('#live').textContent = d ? st.dataset.say : ''; if (d && used) once('demo-bend'); }
    grip.setAttribute('aria-valuenow', Math.round(goal * 100)); grip.setAttribute('aria-valuetext', d ? st.dataset.say : Math.round(goal * 100) + '%');
  }
  var last = 0;
  function tick(now) {
    raf = 0; var k = goal - t, f = Math.min(6, Math.max(.3, (now - (last || now - 16)) / 16.7)); last = now;   // f: frames of 60 Hz since the last picture, so slow screens keep the same speed
    if (CALM) t = goal; else if (drag) t += k * Math.min(1, .45 * f); else t += Math.sign(k) * Math.min(Math.abs(k), f * Math.max(.0015, Math.min(.022, Math.abs(k) * .12)));   // a pull follows the hand, a release runs like a bending machine
    if (Math.abs(goal - t) < .001) t = goal; paint(); if (t !== goal) run(); else last = 0;
  }
  function run() { if (!raf) raf = requestAnimationFrame(tick); }
  function to(x) { goal = Math.max(0, Math.min(1, x)); run(); }
  function touch() { if (!used) { used = true; st.classList.add('moved'); rest(); } }
  function follow(px, py) {                                                           // nearest place on the path of the bar end; sideways counts most, so a level pull also works
    var w = st.clientWidth, h = st.clientHeight, best = 1e9, g = goal;
    if (set === 'm') { var a = M.tip[0], b = M.tip[N - 1], cx1 = (b[0] - a[0]) * w, cy1 = (b[1] - a[1]) * h; return to(((px - a[0] * w) * cx1 + (py - a[1] * h) * cy1) / (cx1 * cx1 + cy1 * cy1)); }   // phone: the path is short, so the pull is measured along its chord
    for (var n = 0, o = -1; n < 6 && o !== g; n++) {                                  // walk along the path, so that one fast flick also gets all the way
      o = g; best = 1e9;
      for (var x = Math.max(0, o - .3); x <= Math.min(1, o + .3) + 1e-9; x += .005) { var p = tip(Math.min(1, x)), d = Math.hypot(p[0] * w - px, (p[1] * h - py) * .3) + Math.abs(x - o) * 2; if (d < best) { best = d; g = Math.min(1, x); } }
    }
    to(g > .985 ? 1 : g);
  }
  grip.addEventListener('pointerdown', function (e) { if (e.button) return; var r = st.getBoundingClientRect(), p = tip(t); drag = { x: e.clientX, y: e.clientY, ox: p[0] * r.width - (e.clientX - r.left), oy: p[1] * r.height - (e.clientY - r.top), far: 0 }; goal = t; grip.setPointerCapture(e.pointerId); touch(); });
  grip.addEventListener('pointermove', function (e) { if (!drag) return; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); var r = st.getBoundingClientRect(); if (drag.far > 4) follow(e.clientX - r.left + drag.ox, e.clientY - r.top + drag.oy); });
  function drop() { if (!drag) return; var tap = drag.far <= 4; drag = null; if (tap) to(goal > .5 ? 0 : 1); else if (goal > .88) to(1); else if (goal < .04) to(0); }
  grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);
  grip.addEventListener('keydown', function (e) { var k = { ArrowRight: .06, ArrowUp: .06, ArrowLeft: -.06, ArrowDown: -.06, PageUp: .25, PageDown: -.25, Home: -1, End: 1, Enter: goal > .5 ? -1 : 1, ' ': goal > .5 ? -1 : 1 }[e.key]; if (!k) return; e.preventDefault(); touch(); to(goal + k); });
  $('#back').onclick = function () { to(0); grip.focus({ preventScroll: true }); };
  setup(); addEventListener('resize', function () { setup(); paint(); });
  function seen(el, m, f) { if (!('IntersectionObserver' in window)) return f(); new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: m }).observe(el); }
  if (!CALM) seen(grip, '-25% 0px', function () { setTimeout(function () { if (!used) { to(.09); setTimeout(function () { if (!used) to(0); }, 800); } }, 700); });   // one small nudge shows that the end moves
  })();

  /* ---- 3. Cutting plan demo. The search is the one tested in the first redesign; the program has its own exact solver ---- */
  var LIST = [[[4850, 12], [3200, 8], [5800, 12], [1400, 20]], [[2350, 24], [4500, 10], [3700, 16], [1900, 14]], [[5600, 9], [2100, 30], [2500, 12]]], li = 0;
  function fill(L, C, S) {                                                          // the fullest bar of length S from what is left
    var best = 0, bc = null, cur = L.map(function () { return 0; }), nodes = 0;
    (function go(i, used) {
      if (used > best) { best = used; bc = cur.slice(); }
      if (best === S || i === L.length || ++nodes > 3000) return;
      for (var n = Math.min(C[i], Math.floor((S - used) / L[i])); n >= 0; n--) { cur[i] = n; go(i + 1, used + n * L[i]); if (best === S) break; }
      cur[i] = 0;
    })(0, 0);
    return bc && { S: S, used: best, c: bc };
  }
  function solve(items, stocks) {
    var it = items.slice().sort(function (a, b) { return b.l - a.l; }), L = it.map(function (x) { return x.l; }), need = 0, best = null, t0 = Date.now(), seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    it.forEach(function (x) { need += x.l * x.q; });
    for (var run = 0; run < 400 && (run < 12 || Date.now() - t0 < 70); run++) {
      var C = it.map(function (x) { return x.q; }), total = 0, bars = [], left = need;
      while (left > 0) {
        var f = 0; while (!C[f]) f++;
        var pick = null, ps = 9;
        stocks.forEach(function (S) {
          if (S < L[f]) return;
          var D = C.slice(); D[f]--; if (run % 3 === 2) for (var z = 0; z < D.length; z++) if (z !== f && rnd() < .3) D[z] = 0;
          var p = fill(L, D, S - L[f]) || { used: 0, c: L.map(function () { return 0; }) }, u = p.used + L[f], sc = (S - u) / S + (run ? rnd() * .06 : 0);
          if (sc < ps) { ps = sc; pick = { S: S, used: u, c: p.c.slice() }; pick.c[f]++; }
        });
        var m = 1e9; pick.c.forEach(function (n, i) { if (n) m = Math.min(m, Math.floor(C[i] / n)); }); if (run % 2) m = Math.max(1, Math.ceil(m * rnd()));
        pick.c.forEach(function (n, i) { C[i] -= n * m; }); left -= pick.used * m; total += pick.S * m; pick.n = m; bars.push(pick);
        if (best && total >= best.total) break;
      }
      if (left <= 0 && (!best || total < best.total)) { best = { total: total, bars: bars }; if (total === need) break; }
    }
    var g = {}; best.bars.forEach(function (b) { var k = b.S + ':' + b.c; if (g[k]) g[k].n += b.n; else g[k] = b; });
    var alone = 0; it.forEach(function (x) { alone += Math.min.apply(0, stocks.filter(function (S) { return S >= x.l; }).map(function (S) { return Math.ceil(x.q / Math.floor(S / x.l)) * S; })); });
    return { need: need, total: best.total, L: L, alone: alone, bars: Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.S - a.S || b.n - a.n; }) };
  }
  window.BF_DEMO = { solve: solve };
  function plan() {
    var L = $$('.chips input:checked').map(function (c) { return +c.value; }); if (!L.length) { $('.chips input[value="12000"]').checked = true; L = [12000]; }
    var s = solve(LIST[li].map(function (x) { return { l: x[0], q: x[1] }; }), L), mx = Math.max.apply(0, s.bars.map(function (b) { return b.S; })), d = 0;
    $('.bars').innerHTML = s.bars.slice(0, 7).map(function (b, bi) {
      var h = ''; b.c.forEach(function (c, i) { for (; c > 0; c--) h += '<div class="pc" style="flex:' + s.L[i] + ' 1 0;animation-delay:' + (d++ * 25) + 'ms;background-position-x:' + -d * 37 + 'px"><b>' + 'abcdef'[i] + '</b></div>'; });
      if (b.S - b.used > 0) h += '<div class="pc x" style="flex:' + (b.S - b.used) + ' 1 0;animation-delay:' + (d++ * 25) + 'ms"></div>';
      return '<div class="ln"><em>n<sub>' + (bi + 1) + '</sub> × S<sub>' + ([8000, 9000, 10000, 12000].indexOf(b.S) + 1) + '</sub></em><div style="width:' + b.S / mx * 100 + '%">' + h + '</div></div>';
    }).join('');
    [s.alone, s.total].forEach(function (x, k) { var r = $$('.cmp div')[k]; r.children[0].style.width = s.need / Math.max(s.alone, s.total) * 100 + '%'; r.children[1].style.width = (x - s.need) / Math.max(s.alone, s.total) * 100 + '%'; });
    $('.sum').innerHTML = s.alone > s.total ? (AR ? '<u>البرتقالي</u> هدر، والتخطيط معاً يقلّله.' : '<u>Orange</u> is waste. Planning together leaves less of it.') : (AR ? 'لا فرق مع هذه الأطوال. جرّب طولاً آخر.' : 'No difference with these lengths. Try another one.');
  }
  function late(el, f) { if (!('IntersectionObserver' in window)) return f(); new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: '500px 0px' }).observe(el); }
  $('.chips').addEventListener('change', function () { plan(); once('demo-cut'); });
  $('#other').onclick = function () { li = (li + 1) % LIST.length; plan(); once('demo-cut'); };
  late($('.cut'), plan);                                                               // worked out only when the visitor gets near it

  /* ---- 4. Price tabs ---- */
  var seg = $$('.seg button'); function tab(b) { press(seg, b); $$('.plans').forEach(function (p) { p.hidden = p.id !== b.dataset.g; }); }
  seg.forEach(function (b) { b.onclick = function () { tab(b); ev('prices-' + b.dataset.g + (AR ? '-ar' : '-en')); }; }); tab(seg[0]);
  $$('[data-tab]').forEach(function (a) { a.addEventListener('click', function () { seg.forEach(function (b) { if (b.dataset.g === a.dataset.tab) tab(b); }); }); });
  $$('[data-ev]').forEach(function (a) { a.addEventListener('click', function () { ev(a.dataset.ev + (AR ? '-ar' : '-en')); }); });

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null; if (!a) return;
    var h = a.getAttribute('href') || '', L = AR ? 'ar' : 'en', c = a.classList;
    if (c.contains('buy')) { var m = h.match(/plan=([a-z0-9]+)/); ev('buy-' + (m ? m[1] : 'x') + '-' + L); }
    else if (c.contains('buynow')) ev('cta-buy-' + L);
    else if (c.contains('cpBtn')) ev('get-cuttingplan-store-' + L);
    else if (c.contains('dl')) ev('download-' + (a.getAttribute('data-file') || 'file') + '-' + L);
    else if (h.indexOf('mailto:') === 0) ev('email-' + L);
    else if (/youtube\.com|youtu\.be/.test(h)) ev('out-youtube');
    else if (h.indexOf('linkedin.com') > -1) ev('out-linkedin');
    else if (h.indexOf('/guides/') > -1) ev('open-guide-' + L);
  }, true);
})();
