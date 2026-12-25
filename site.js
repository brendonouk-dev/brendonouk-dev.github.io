(function () {
  var t = document.getElementById('clock');
  if (t) {
    var tick = function () {
      t.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).toLowerCase() + ' PT';
    };
    tick(); setInterval(tick, 30000);
  }

  var chips = document.querySelectorAll('.chips button');
  var cards = document.querySelectorAll('[data-tags]');
  var count = document.getElementById('shown');
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.toggle('on', x === b); });
      var want = b.dataset.tag, n = 0;
      cards.forEach(function (c) {
        var show = want === 'all' || c.dataset.tags.split(' ').indexOf(want) >= 0;
        c.style.display = show ? '' : 'none';
        if (show) n++;
      });
      if (count) count.textContent = n + (n === 1 ? ' project' : ' projects');
    });
  });

  var links = document.querySelectorAll('.toc a');
  if (links.length && 'IntersectionObserver' in window) {
    var heads = Array.prototype.map.call(links, function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    heads.forEach(function (h) { if (h) io.observe(h); });
  }
})();

(function () {
  var cards = document.querySelectorAll(".grid .card");
  if (!cards.length) return;
  var box = document.createElement("div");
  box.className = "tech-modal card-modal";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.hidden = true;
  box.innerHTML = '<div class="tm-panel"><button class="tm-close" aria-label="Close">×</button><div class="tm-body"></div></div>';
  document.body.appendChild(box);
  var body = box.querySelector(".tm-body"), last = null;
  function open(card) {
    last = card;
    var img = card.querySelector("img.thumb"), no = card.querySelector(".no"), h = card.querySelector("h3"),
        p = card.querySelector("p"), tags = card.querySelector(".tags"), go = card.querySelector("a.go");
    body.innerHTML =
      (img ? '<a class="cm-pic" href="' + img.getAttribute("src") + '" target="_blank" rel="noopener"><img src="' + img.getAttribute("src") + '" alt="' + (img.getAttribute("alt") || "").replace(/"/g, "&quot;") + '"></a>' : "") +
      (no ? '<span class="k">' + no.innerHTML + "</span>" : "") +
      "<h2>" + (h ? h.innerHTML : "") + "</h2>" +
      (p ? '<p class="tm-lead">' + p.innerHTML + "</p>" : "") +
      (tags ? '<div class="tags">' + tags.innerHTML + "</div>" : "") +
      (card.dataset.shots ? '<p class="label">screenshots</p><div class="tm-pics cm-shots">' + card.dataset.shots.split(";").map(function (x) { var p = x.split("|"); return '<figure><a href="' + p[0] + '" target="_blank" rel="noopener"><img src="' + p[0] + '" alt="' + (p[1] || "") + '"></a><figcaption>' + (p[1] || "") + "</figcaption></figure>"; }).join("") + "</div>" : "") +
      (go ? '<div class="tm-where"><a href="' + go.getAttribute("href") + '">' + go.textContent + "</a></div>" : '<p class="cm-private">Private project: no public write-up or code yet.</p>');
    box.hidden = false;
    document.body.classList.add("tm-on");
    box.querySelector(".tm-close").focus();
  }
  function close() { box.hidden = true; document.body.classList.remove("tm-on"); if (last) last.focus(); }
  box.addEventListener("click", function (e) { if (e.target === box || e.target.closest(".tm-close")) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
  cards.forEach(function (card) {
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.classList.add("clickable");
    card.addEventListener("click", function (e) { if (e.target.closest("a")) return; open(card); });
    card.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target === card) { e.preventDefault(); open(card); } });
  });
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t && t.classList.contains("card")) setTimeout(function () { open(t); }, 200); }
})();
