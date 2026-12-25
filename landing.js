(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var RED = "245,245,247";

  var LINES = [
    ["> vmrun rax=vmcb", 0],
    ["> guest running", 0],
    ["> #VMEXIT  exitcode 0x400  npf", 1],
    ["> whoami", 0],
    ["> brendon ouk / security engineer", 1]
  ];
  var term = document.getElementById("term");
  function typeLines() {
    if (!term) return;
    if (reduce) {
      term.innerHTML = LINES.map(function (l) { return l[1] ? '<span class="hot">' + l[0] + "</span>" : l[0]; }).join("\n");
      return;
    }
    var done = [], li = 0, ci = 0;
    function render(partial, hot) {
      var html = done.slice();
      html.push((hot ? '<span class="hot">' : "") + partial + (hot ? "</span>" : "") + '<span class="cur"></span>');
      term.innerHTML = html.join("\n");
    }
    function step() {
      var l = LINES[li];
      ci++;
      render(l[0].slice(0, ci), l[1]);
      if (ci < l[0].length) return setTimeout(step, 22 + Math.random() * 30);
      done.push(l[1] ? '<span class="hot">' + l[0] + "</span>" : l[0]);
      li++; ci = 0;
      if (li < LINES.length) setTimeout(step, 320);
    }
    setTimeout(step, 350);
  }

  var WORD = "BRENDON", SUB = "SECURITY ENGINEER";
  var word = document.getElementById("word");
  var FONT_PX = 9, LINE_PX = 10, CW = 6, CH = LINE_PX;
  var timer = 0;

  function buildWord() {
    if (!word) return;
    clearInterval(timer);
    var pm = document.createElement("span");
    pm.className = "bin";
    pm.style.cssText = "position:absolute;visibility:hidden";
    pm.textContent = "0101010101010101010101010101010101010101";
    word.appendChild(pm);
    CW = pm.getBoundingClientRect().width / 40 || 6;
    word.removeChild(pm);
    var cols = Math.max(40, Math.floor(word.clientWidth / CW));
    function mask(text, maxRows) {
      var probe = document.createElement("canvas").getContext("2d");
      probe.font = "100px 'Anton', Impact, sans-serif";
      if ("letterSpacing" in probe) probe.letterSpacing = "4px";
      var mt = probe.measureText(text);
      var ink = (mt.actualBoundingBoxRight || mt.width) + (mt.actualBoundingBoxLeft || 0);
      var cap = mt.actualBoundingBoxAscent || 72;
      var size = 100 * (cols * CW * 0.985) / ink;
      if (maxRows && cap * size / 100 > maxRows * CH) size = 100 * maxRows * CH / cap;
      var rows = Math.ceil(cap * size / 100 / CH);
      var m = document.createElement("canvas");
      m.width = Math.ceil(cols * CW); m.height = rows * CH;
      var mg = m.getContext("2d");
      mg.font = size + "px 'Anton', Impact, sans-serif";
      if ("letterSpacing" in mg) mg.letterSpacing = (4 * size / 100) + "px";
      mg.fillStyle = "#fff";
      mg.fillText(text, (mt.actualBoundingBoxLeft || 0) * size / 100, Math.round(cap * size / 100));
      var data = mg.getImageData(0, 0, m.width, m.height).data;
      var grid = [];
      for (var r = 0; r < rows; r++) {
        var line = [];
        for (var c = 0; c < cols; c++) {
          var hit = 0, x0 = Math.floor(c * CW);
          for (var dy = 2; dy < CH; dy += 3) for (var dx = 1; dx < CW; dx += 2) if (data[((r * CH + dy) * m.width + x0 + dx) * 4 + 3] > 128) hit++;
          line.push(hit >= 6 ? (Math.random() < 0.5 ? "0" : "1") : " ");
        }
        grid.push(line);
      }
      return grid;
    }
    var name = mask(WORD), sub = mask(SUB, Math.max(7, Math.round(name.length * 0.5)));
    word.innerHTML = '<pre class="bin main"></pre><pre class="bin sub"></pre>';
    var preMain = word.children[0], preSub = word.children[1];
    var glitch = null;
    function render() {
      preMain.textContent = name.map(function (l, r) {
        var t = l.join("").replace(/\s+$/, "");
        if (glitch && r >= glitch[0] && r < glitch[0] + glitch[1]) t = glitch[2] > 0 ? " ".repeat(glitch[2]) + t : t.slice(-glitch[2]);
        return t;
      }).join("\n");
      preSub.textContent = sub.map(function (l) { return l.join("").replace(/\s+$/, ""); }).join("\n");
    }
    function flip(grid, share) {
      for (var r = 0; r < grid.length; r++) for (var c = 0; c < grid[r].length; c++) {
        var ch = grid[r][c];
        if (ch !== " " && Math.random() < share) grid[r][c] = ch === "0" ? "1" : "0";
      }
    }
    render();
    if (reduce) return;
    var nextGlitch = Date.now() + 2500;
    timer = setInterval(function () {
      if (window.getSelection && String(window.getSelection()).length) return;
      flip(name, 0.035); flip(sub, 0.035);
      var now = Date.now();
      if (!glitch && now > nextGlitch) {
        glitch = [(Math.random() * name.length) | 0, 1 + ((Math.random() * 3) | 0), (Math.random() < 0.5 ? -1 : 1) * (2 + ((Math.random() * 5) | 0))];
        glitch.until = now + 140;
      } else if (glitch && now > glitch.until) {
        glitch = null;
        nextGlitch = now + 2200 + Math.random() * 3500;
      }
      render();
    }, 110);
  }

  var LOGOS = [
    [["cplusplus", "C++"], ["python", "Python"], ["ASM", "x64 asm"], ["linux", "Linux"], ["sqlite", "SQLite"], ["IDA", "IDA Pro"], ["git", "Git"]],
    [["rust", "Rust"], ["AS", "AngelScript"], ["javascript", "JavaScript"], ["VT-x", "Intel"], ["dotnet", "C#"], ["caddy", "Caddy"], ["HLSL", "Shaders"]],
    [["c", "C"], ["nodedotjs", "Node.js"], ["PS", "PowerShell"], ["ubuntu", "Ubuntu"], ["GHIDRA", "Reverse eng"], ["github", "GitHub"], ["MCP", "Protocol"]]
  ];
  function tile(t) {
    var el = document.createElement("div");
    el.className = "tile";
    el.title = t[1];
    if (/^[a-z]/.test(t[0])) {
      var img = document.createElement("img");
      img.src = "assets/logos/" + t[0] + ".svg";
      img.alt = t[1];
      img.width = 54; img.height = 54;
      el.appendChild(img);
    } else {
      var b = document.createElement("b"); b.textContent = t[0]; el.appendChild(b);
      var s = document.createElement("span"); s.textContent = t[1]; el.appendChild(s);
    }
    return el;
  }
  LOGOS.forEach(function (list, i) {
    var col = document.getElementById("c" + (i + 1));
    if (!col) return;
    for (var rep = 0; rep < 2; rep++) list.forEach(function (t) {
      var el = tile(t);
      if (rep) el.setAttribute("aria-hidden", "true");
      col.appendChild(el);
    });
  });

  var resizeTimer = 0, lastW = -1;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (word && word.clientWidth !== lastW) { lastW = word.clientWidth; buildWord(); } }, 150);
  });

  var shown = false;
  function reveal() {
    if (shown) return;
    shown = true;
    if (word) lastW = word.clientWidth;
    buildWord();
    document.body.classList.add("ready");
    typeLines();
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load("100px 'Anton'"), document.fonts.load('700 8px "Space Mono"'), document.fonts.load("700 13px Silkscreen")]).then(reveal, reveal);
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
    overlay.style.cssText = "position:fixed;inset:0;z-index:100;background:#141416;opacity:0;pointer-events:none;transition:opacity 350ms ease-in;";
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
  var downX = 0, downY = 0;
  document.addEventListener("pointerdown", function (e) { downX = e.clientX; downY = e.clientY; });
  document.addEventListener("click", function (e) {
    if (e.button && e.button !== 0) return;
    if (e.target.closest && e.target.closest("a, .nav")) return;
    var dragged = Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 8;
    if (dragged) return;
    if (window.getSelection) window.getSelection().removeAllRanges();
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
