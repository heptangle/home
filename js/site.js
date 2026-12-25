/* Pages, scrolling and content. The drawing itself lives in scene.js */
(function () {
  'use strict';
  var F = window.Figure, body = document.body, cv = document.getElementById('figure');
  var pages = {}, page = '', live = null;
  document.querySelectorAll('.page').forEach(function (p) { pages[p.id.slice(5)] = p; });
  var mobile = matchMedia('(max-width:820px)');
  if (matchMedia('(hover:none)').matches) document.documentElement.classList.add('touch');
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  /* ---------- works ---------- */
  all('[data-works]').forEach(function (box) {
    (window.WORKS[box.dataset.works] || []).forEach(function (w) {
      var a = el('article', 'work'), m = el('p', 'meta');
      m.append(el('span', '', w.type), el('span', '', w.date));
      a.append(m, el('h3', '', w.title));
      if (w.sub) a.append(el('p', 'sub', w.sub));
      var url = w.doi ? 'https://doi.org/' + w.doi : w.url, row = el('div', 'row');
      if (w.abstract) { var d = el('details'); d.append(el('summary', '', 'Abstract'), el('p', '', w.abstract)); row.append(d); }
      if (url) {
        var o = el('p', 'out'), l = el('a', '', w.link || (w.doi || /zenodo/.test(url) ? 'Read on Zenodo' : 'Open'));
        l.href = url; l.target = '_blank'; l.rel = 'noopener'; o.append(l); row.append(o);
      }
      if (row.children.length) a.append(row);
      box.append(a);
    });
  });

  /* ---------- where the figure stands ---------- */
  function fit(w, h) { // largest scale that fits a share of the window, for a figure of half-size 1
    return Math.min(w * innerWidth / innerHeight, h);
  }
  function placeFigure(snap) {
    var m = mobile.matches, form = live ? live.dataset.form : 'seal', wide = form !== 'seal';
    F.follow = false;
    if (page === 'research') {
      var off = scrollY / innerHeight * 2;
      if (m) F.place(-0.08, 0.5 + off, fit(0.62, 0.32), snap); else F.place(0.44, off, fit(0.44, 0.66), snap);
      F.follow = scrollY > 2;
      return;
    }
    if (page === 'contact') { F.place(m ? 0.7 : 0.62, m ? 0.75 : 0, m ? 0.55 : fit(0.62, 0.95), snap); return; }
    if (m) { if (form === 'face') { F.place(0.02, 0.4, fit(0.86, 0.4), snap); return; } var deep = form === 'foresight' || form === 'providence'; F.place(deep ? -0.09 : 0, page === 'home' ? 0.36 : 0.42, deep ? fit(0.64, 0.36) : wide ? fit(0.8, 0.42) : fit(0.84, 0.42), snap); return; }
    if (form === 'face') { F.place(0.44, -0.04, fit(0.5, 0.84), snap); return; }
    if (form === 'providence') { F.place(0.3, 0, fit(0.36, 0.7), snap); return; }
    if (live && form === 'seal' && +live.dataset.stage > 0 && +live.dataset.stage < 8) { F.place(0.42, -0.07, fit(0.48, 0.74), snap); return; }
    if (wide) F.place(form === 'year' ? 0.42 : 0.4, 0, form === 'year' ? fit(0.46, 0.8) : fit(0.42, 0.74), snap);
    else F.place(0.42, 0, fit(0.52, 0.82), snap);
  }

  /* ---------- steps ---------- */
  function setLive(s) {
    if (!s || s === live) return;
    if (live) live.classList.remove('live');
    live = s; s.classList.add('live');
    var d = s.dataset, st = +d.stage || 0;
    F.show(d.form, d.form === 'year' ? { year: d.year } : { stage: st });
    placeFigure();
    all('.index', pages[page]).forEach(function (ix) {
      var on = ix.classList.contains('years') ? !!d.year : (st > 0);
      ix.classList.toggle('on', on);
      all('[data-goto]', ix).forEach(function (b) { if (b.dataset.goto === s.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    });
    $('.labels').classList.toggle('on', d.form === 'providence' && F.ok);
  }
  function onScroll() {
    body.classList.toggle('scrolled', scrollY > innerHeight * 0.7);
    if (page === 'research') { placeFigure(); return; }
    if (page !== 'heptangle' && page !== 'about') return;
    var mid = innerHeight * (mobile.matches ? 0.74 : 0.5), best = null;
    all('.step', pages[page]).some(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { best = s; return true; } });
    setLive(best);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { placeFigure(true); onScroll(); });

  function go(id) {
    var t = document.getElementById(id); if (!t) return;
    var y = t.getBoundingClientRect().top + scrollY;
    if (t.classList.contains('step')) y += mobile.matches ? -innerHeight * 0.27 : (t.offsetHeight - innerHeight) / 2;
    scrollTo({ top: y, behavior: F.reduced ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-goto]');
    if (b) { e.preventDefault(); go(b.dataset.goto); return; }
    // pressing an angle of the seal opens its stage
    if (page === 'heptangle' && live && live.dataset.form === 'seal' && +live.dataset.stage > 0 && !e.target.closest('a,button,p,h2')) {
      var k = F.stageAt(e.clientX, e.clientY); if (k) go('stage-' + k);
    }
  });
  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var c = '';
    if (page === 'heptangle' && live && +live.dataset.stage > 0 && F.stageAt(e.clientX, e.clientY)) c = 'pointer';
    else if (page === 'home' && F.ok && !e.target.closest('a,p,h1,header')) c = 'grab';
    body.style.cursor = c;
  }, { passive: true });

  /* ---------- research logos ---------- */
  all('.logos button').forEach(function (b) {
    function s() { F.show(b.dataset.form); }
    b.addEventListener('pointerenter', s); b.addEventListener('focus', s);
  });

  /* ---------- labels on the cone ---------- */
  var labels = all('.labels span').map(function (s) { return { s: s, p: s.dataset.at.split(',').map(Number) }; });
  F.onframe = function () {
    if (!live || live.dataset.form !== 'providence') return;
    labels.forEach(function (l) {
      var q = F.project(l.p[0], l.p[1], l.p[2]), w = l.s.offsetWidth;
      l.s.style.transform = 'translate(' + Math.min(q.x + 14, innerWidth - w - 6).toFixed(1) + 'px,' + (q.y - 12).toFixed(1) + 'px)';
    });
  };

  /* ---------- pages ---------- */
  var titles = { home: 'Borna Ardehi · Heptangle Lab', heptangle: 'What is Heptangle?', about: 'Who am I?', research: 'Research', contact: 'Contact' };
  function route() {
    var h = location.hash.slice(1).split('/'), name = pages[h[0]] ? h[0] : 'home', initial = !page;
    if (name !== page) {
      if (live) { live.classList.remove('live'); live = null; }
      Object.keys(pages).forEach(function (k) { pages[k].hidden = k !== name; });
      page = name; body.dataset.page = page; body.style.cursor = '';
      document.title = page === 'home' ? titles.home : titles[page] + ' · Heptangle Lab';
      all('nav a').forEach(function (a) { if (a.hash === '#' + page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      $('.labels').classList.remove('on');
      scrollTo(0, 0);
      if (page === 'home') F.show('seal', {});
      if (page === 'contact') F.show('seal', { fade: mobile.matches ? 0.1 : 0.3 });
      if (page === 'research') F.show('foresight');
      placeFigure(initial);
      onScroll();
    } else if (!h[1]) scrollTo({ top: 0, behavior: 'smooth' });
    if (h[1] && document.getElementById('y' + h[1])) go('y' + h[1]);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('hashchange', route);

  /* ---------- contact ---------- */
  var card = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Ardehi;Borna;;;M.A.', 'FN:Borna Ardehi', 'ORG:LMU Munich;Geschwister-Scholl-Institut für Politikwissenschaft', 'TITLE:Pre-doctoral Researcher, ERC PINPOINT', 'EMAIL;TYPE=INTERNET:ardehi.borna@lmu.de', 'URL:https://heptangle.github.io/home/', 'ADR;TYPE=WORK:;;Maria-Theresia-Straße 21;München;;81675;Germany', 'END:VCARD'].join('\r\n');
  $('#vcard').href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(card);
  try {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs ? qrcode.stringToBytesFuncs['UTF-8'] : qrcode.stringToBytes;
    var q = qrcode(0, 'L'); q.addData(card); q.make();
    $('#qr').innerHTML = q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }).replace(/fill="white"/, 'fill="none"').replace(/fill="black"/, 'fill="#111"');
  } catch (err) { $('#qr').remove(); }

  /* the year numerals need the font before they are drawn */
  var ready = document.fonts ? Promise.race([document.fonts.load('500 300px Tomorrow', '0123456789'), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
  ready.then(function () { route(); cv.classList.add('on'); }, function () { route(); cv.classList.add('on'); });
})();
