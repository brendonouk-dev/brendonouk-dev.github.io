(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var BAYER = [
    [0, 48, 12, 60, 3, 51, 15, 63], [32, 16, 44, 28, 35, 19, 47, 31],
    [8, 56, 4, 52, 11, 59, 7, 55], [40, 24, 36, 20, 43, 27, 39, 23],
    [2, 50, 14, 62, 1, 49, 13, 61], [34, 18, 46, 30, 33, 17, 45, 29],
    [10, 58, 6, 54, 9, 57, 5, 53], [42, 26, 38, 22, 41, 25, 37, 21]
  ];

  var SHIELD = "M512 150L812 262L812 500C812 690 690 820 512 890C334 820 212 690 212 500L212 262Z";
  var KEY_HEAD = [512, 470, 72];
  var KEY_STEM = "M480 520L544 520L566 700L458 700Z";

  var ringsGen = 0;
  function drawRings(canvas) {
    var gen = ++ringsGen;
    var C = (canvas.clientWidth || 450) < 400 ? 2 : 3, N = Math.max(60, Math.round((canvas.clientWidth || 450) / C));
    canvas.width = N * C;
    canvas.height = N * C;
    var VIEW = 860, CX = 512, CY = 512;
    var mask = document.createElement("canvas");
    mask.width = N; mask.height = N;
    var mg = mask.getContext("2d");
    var ms = N / VIEW;
    mg.setTransform(ms, 0, 0, ms, -(CX - VIEW / 2) * ms, -(CY - VIEW / 2) * ms);
    mg.fillStyle = "#fff";
    mg.fill(new Path2D(SHIELD));
    mg.globalCompositeOperation = "destination-out";
    mg.beginPath(); mg.arc(KEY_HEAD[0], KEY_HEAD[1], KEY_HEAD[2], 0, Math.PI * 2); mg.fill();
    mg.fill(new Path2D(KEY_STEM));
    var cover = mg.getImageData(0, 0, N, N).data;
    var A = [255, 46, 136], B = [236, 236, 236];
    var cv = document.createElement("canvas");
    cv.width = canvas.width; cv.height = canvas.height;
    var g = cv.getContext("2d");
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var dx = (x + 0.5) / N * 2 - 1, dy = (y + 0.5) / N * 2 - 1;
        var r = Math.sqrt(dx * dx + dy * dy);
        var t = (BAYER[y & 7][x & 7] + 0.5) / 64;
        var n = rnd();
        var cov = cover[(y * N + x) * 4 + 3] / 255;
        if (cov > 0.05) {
          var light = Math.min(Math.max(0.5 - dx * 0.35 - dy * 0.45, 0), 1);
          var lum = cov * (0.2 + 0.24 * light + 0.08 * n) * (0.7 + 0.45 * r);
          if (lum <= t) continue;
          var k = Math.min(Math.max((x + y) / (2 * N) * 1.2 - 0.1, 0), 1);
          var j2 = Math.floor((n - 0.5) * 26);
          g.fillStyle = "rgb(" + (A[0] + (B[0] - A[0]) * k + j2 | 0) + "," + (A[1] + (B[1] - A[1]) * k + j2 | 0) + "," + (A[2] + (B[2] - A[2]) * k + j2 | 0) + ")";
          g.fillRect(x * C, y * C, C - 1, C - 1);
          continue;
        }
        if (r > 0.94 && r < 0.98) {
          var deg = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
          var tick = deg % 10 < 1.6 ? 0.42 : (deg % 2 < 0.6 ? 0.12 : 0);
          if (tick <= t) continue;
          g.fillStyle = "rgb(120,120,126)";
          g.fillRect(x * C, y * C, C - 1, C - 1);
        }
      }
    }
    var ctx = canvas.getContext("2d");
    ctx.drawImage(cv, 0, 0);
    if (reduce) return;
    var W = canvas.width;
    var glitchUntil = 0, nextGlitch = performance.now() + 1200, slices = [];
    function frame(now) {
      if (gen !== ringsGen) return;
      ctx.clearRect(0, 0, W, W);
      ctx.drawImage(cv, 0, 0);
      if (now > nextGlitch) {
        glitchUntil = now + 90 + Math.random() * 110;
        nextGlitch = now + 1400 + Math.random() * 3000;
        slices = [];
        var k = 3 + Math.floor(Math.random() * 4);
        for (var i = 0; i < k; i++) slices.push([Math.floor(Math.random() * W), 4 + Math.floor(Math.random() * 24), (Math.random() < 0.5 ? -1 : 1) * (6 + Math.floor(Math.random() * 22))]);
      }
      if (now < glitchUntil) {
        slices.forEach(function (s, i) {
          ctx.clearRect(0, s[0], W, s[1]);
          ctx.drawImage(cv, 0, s[0], W, s[1], s[2], s[0], W, s[1]);
          if (i === 0) {
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 0.35;
            ctx.fillStyle = "#ff2e88";
            ctx.fillRect(0, s[0], W, Math.max(2, s[1] / 4));
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";
          }
        });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var WORD = "BRENDON";
  var shadowTimer = 0, wordShadowShare = 0;
  function drawWord(canvas) {
    clearInterval(shadowTimer);
    var C = (canvas.clientWidth || 600) < 480 ? 2 : 3, PAD = 3, WC = Math.max(80, Math.round((canvas.clientWidth || 600) / C));
    var probe = document.createElement("canvas").getContext("2d");
    probe.font = "700 100px Silkscreen, 'Courier New', monospace";
    var mt = probe.measureText(WORD);
    var left = mt.actualBoundingBoxLeft || 0;
    var tw = (mt.actualBoundingBoxRight || mt.width) + left;
    var asc = mt.actualBoundingBoxAscent || 76;
    var FONT_PX = 12.5;
    var u = Math.max(2, Math.floor((WC - PAD * 2) / (tw / FONT_PX)));
    var s = u / FONT_PX;
    WC = Math.ceil(tw * s) + PAD * 2;
    asc = Math.round(asc / FONT_PX) * FONT_PX;
    var LH = Math.round(asc * s) + PAD * 2;
    var GAP = Math.max(3, Math.round(asc * s * 0.08)), SH = Math.max(14, Math.round(asc * s * 0.42));
    var HC = LH + GAP + SH;
    wordShadowShare = (GAP + SH) / WC;
    canvas.width = WC * C;
    canvas.height = HC * C;
    canvas.style.width = (WC * C) + "px";
    var UNIT = 10, GW = Math.ceil(tw / FONT_PX) + 2, GH = Math.round(asc / FONT_PX) + 1;
    var m = document.createElement("canvas");
    m.width = GW * UNIT; m.height = GH * UNIT;
    var mg = m.getContext("2d");
    mg.font = "700 " + (UNIT * 8) + "px Silkscreen, 'Courier New', monospace";
    mg.textBaseline = "alphabetic";
    mg.fillStyle = "#f00";
    mg.fillText(WORD, left * UNIT / FONT_PX, Math.round(asc / FONT_PX) * UNIT);
    var gp = mg.getImageData(0, 0, m.width, m.height).data;
    var grid = [];
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) grid.push(gp[((gy * UNIT + UNIT / 2) * m.width + gx * UNIT + UNIT / 2) * 4] > 127 ? 1 : 0);
    function cov(x, y) {
      var gx2 = Math.floor((x - PAD) / u), gy2 = Math.floor((y - PAD) / u);
      if (gx2 < 0 || gy2 < 0 || gx2 >= GW || gy2 >= GH) return 0;
      return grid[gy2 * GW + gx2];
    }
    var VM_A = [255, 46, 136], VM_B = [226, 30, 112];
    var base = document.createElement("canvas");
    base.width = canvas.width; base.height = LH * C;
    var g = base.getContext("2d");
    var seed = 23;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var top = LH, bottom = 0;
    for (var y = 0; y < LH; y++) {
      for (var x = 0; x < WC; x++) {
        var c = cov(x, y);
        if (c < 0.05) continue;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        var n = rnd();
        var light = 1 - y / LH * 0.5 - x / WC * 0.2;
        if (c < 0.5) continue;
        var lum = 0.62 + 0.3 * light + 0.1 * n;
        if (lum <= (BAYER[y & 7][x & 7] + 0.5) / 64) continue;
        var k = y / LH;
        var col = [VM_A[0] + (VM_B[0] - VM_A[0]) * k, VM_A[1] + (VM_B[1] - VM_A[1]) * k, VM_A[2] + (VM_B[2] - VM_A[2]) * k];
        var jt = Math.floor((n - 0.5) * 22);
        g.fillStyle = "rgb(" + (col[0] + jt | 0) + "," + (col[1] + jt | 0) + "," + (col[2] + jt | 0) + ")";
        g.fillRect(x * C, y * C, C - 1, C - 1);
      }
    }
    var foot = [];
    for (var x2 = 0; x2 < WC; x2++) {
      var hit = 0;
      for (var y2 = bottom - 5; y2 <= bottom; y2++) if (y2 >= 0 && cov(x2, y2) > 0.3) hit++;
      foot.push(hit / 6);
    }
    var ctx = canvas.getContext("2d");
    function paintShadow() {
      ctx.clearRect(0, LH * C, canvas.width, (GAP + SH) * C);
      for (var k = 0; k < SH; k++) {
        var fade = Math.pow(1 - k / SH, 1.7);
        for (var xx = 0; xx < WC; xx++) {
          if (foot[xx] <= 0) continue;
          if (Math.random() > foot[xx] * fade * 0.42) continue;
          ctx.fillStyle = "rgba(255,46,136," + (0.18 + 0.32 * fade).toFixed(2) + ")";
          ctx.fillRect(xx * C, (LH + GAP + k) * C, C - 1, C - 1);
        }
      }
    }
    ctx.drawImage(base, 0, 0);
    paintShadow();
    if (!reduce) shadowTimer = setInterval(paintShadow, 160);
  }

  var word = document.getElementById("word"), rings = document.getElementById("rings");
  var lastW = -1, lastR = -1;
  function layoutArt(force) {
    var kept = word ? word.style.width : "";
    if (word) word.style.width = "";
    var ww = word ? word.clientWidth : 0, rw = rings ? rings.clientWidth : 0;
    if (word && (force || ww !== lastW)) { lastW = ww; drawWord(word); }
    else if (word) word.style.width = kept;
    if (rings && rw !== lastR) { lastR = rw; drawRings(rings); }
    var hero = document.querySelector(".hero");
    var row = hero && getComputedStyle(hero).flexDirection === "row";
    if (word) word.style.marginTop = row ? Math.round(word.clientWidth * wordShadowShare) + "px" : "";
  }
  var resizeTimer = 0;
  window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { layoutArt(false); }, 150); });

  var shown = false;
  function reveal() { if (shown) return; shown = true; layoutArt(true); document.body.classList.add("ready"); }
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('400 14px "Space Mono"'), document.fonts.load('700 12px "Space Mono"'), document.fonts.load("700 13px Silkscreen")]).then(reveal, reveal);
    setTimeout(reveal, 1500);
  } else reveal();

  var MAIN = "home.html";
  var promptEl = document.getElementById("prompt");
  var going = false, overlay = null;
  var SKIP = { Tab: 1, Shift: 1, Control: 1, Alt: 1, Meta: 1, CapsLock: 1, Escape: 1 };
  function enter() {
    if (going) return;
    going = true;
    if (promptEl) promptEl.classList.add("go");
    if (reduce) { location.href = MAIN; return; }
    overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.cssText = "position:fixed;inset:0;z-index:100;background:#050505;opacity:0;pointer-events:none;transition:opacity 350ms ease-in;";
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.style.opacity = "1"; }, 16);
    setTimeout(function () { location.href = MAIN; }, 400);
  }
  document.addEventListener("keydown", function (e) {
    if (SKIP[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement;
    if ((e.key === "Enter" || e.key === " ") && a && a.tagName === "A") return;
    if (e.key === " ") e.preventDefault();
    enter();
  });
  document.addEventListener("pointerdown", function (e) {
    if (e.button && e.button !== 0) return;
    if (e.target.closest && e.target.closest("a, .nav")) return;
    enter();
  });
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    going = false;
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    if (promptEl) promptEl.classList.remove("go");
  });
})();
