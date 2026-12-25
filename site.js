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
