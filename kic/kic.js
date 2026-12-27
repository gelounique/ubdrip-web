/* KEEPITCOMIN' – Ankündigung (v2): Logo-Reveal, Vollbild-Slideshow im Hintergrund, Countdown */
(function () {
  'use strict';
  var root = document.getElementById('kic'); if (!root) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(pointer: fine)').matches;
  var IM = ['/assets/kic-1.webp', '/assets/kic-2.webp', '/assets/kic-3.webp', '/assets/kic-4.webp', '/assets/kic-5.webp', '/assets/kic-6.webp'];
  var bg = root.querySelector('.kic-bg'), N = IM.length;
  var flash = document.createElement('i'); flash.className = 'kic-flash'; flash.setAttribute('aria-hidden', 'true'); root.appendChild(flash);
  var sl = IM.map(function (src) { var d = document.createElement('div'); d.className = 'kic-s'; d.dataset.src = src; bg.appendChild(d); return d; });
  function load(i) { var d = sl[i]; if (!d.dataset.ok) { d.style.setProperty('--im', "url('" + d.dataset.src + "')"); d.dataset.ok = 1; } }

  var cur = -1, busy = false, timer = 0, rootIn = false, DUR = 5000;
  function go(i) {
    i = (i + N) % N; if (i === cur || busy) return;
    load(i); load((i + 1) % N);
    var prev = sl[cur], next = sl[i];
    if (prev && !RM) {
      busy = true;
      prev.classList.remove('on', 'cut'); prev.classList.add('out');
      next.classList.add('on', 'cut');
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      setTimeout(function () { prev.classList.remove('out'); busy = false; }, 1120);
    } else { if (prev) prev.classList.remove('on'); next.classList.add('on'); }
    cur = i; schedule();
  }
  function schedule() { clearTimeout(timer); if (rootIn && !RM) timer = setTimeout(function () { go(cur + 1); }, DUR); }

  // tippen / klicken = nächstes bild, wischen = vor/zurück
  var sx = 0, sy = 0, down = false;
  root.addEventListener('pointerdown', function (e) { if (e.target.closest('a,button')) return; down = true; sx = e.clientX; sy = e.clientY; });
  root.addEventListener('pointerup', function (e) {
    if (!down) return; down = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) go(cur + 1);
  });
  root.style.cursor = 'pointer';

  // parallax, grünes licht und logo-kippen mit der maus
  var logo = root.querySelector('.kic-logo');
  if (FINE && !RM) {
    root.addEventListener('pointermove', function (e) {
      var r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      bg.style.setProperty('--px', (x - .5).toFixed(3)); bg.style.setProperty('--py', (y - .5).toFixed(3));
      root.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); root.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
      logo.style.setProperty('--lx', (x - .5).toFixed(3)); logo.style.setProperty('--ly', (y - .5).toFixed(3));
    });
  }

  // countdown bis zum release (0 Uhr deutsche Zeit), danach "Jetzt draußen."
  var cd = document.getElementById('kic-cd');
  if (cd) {
    var T = Date.parse(cd.dataset.t), cells = {}, tick = 0;
    [].forEach.call(cd.querySelectorAll('[data-u]'), function (b) { cells[b.dataset.u] = b; });
    var set = function (k, v) {
      var b = cells[k], s = String(v).padStart(2, '0'); if (b.textContent === s) return;
      var first = b.textContent === '--'; b.textContent = s;
      if (!first && !RM) { b.classList.remove('t'); void b.offsetWidth; b.classList.add('t'); }
    };
    var out = function () {
      var en = document.documentElement.lang === 'en', p = document.createElement('p');
      p.className = 'kic-out'; p.textContent = en ? 'Out now.' : 'Jetzt draußen.';
      cd.replaceWith(p);
      var l = root.querySelector('.kic-dl'); if (l) l.textContent = 'Release';
      var e = root.querySelector('.kic-eb'); if (e && e.lastChild) e.lastChild.data = en ? 'Latest release' : 'Neuester Release';
    };
    var run = function () {
      clearTimeout(tick);
      var ms = T - Date.now(); if (ms <= 0) { out(); return; }
      var s = Math.ceil(ms / 1000);
      set('d', Math.floor(s / 86400)); set('h', Math.floor(s / 3600) % 24); set('m', Math.floor(s / 60) % 60); set('s', s % 60);
      tick = setTimeout(run, (ms % 1000) + 15);
    };
    run();
  }

  go(0);
  new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      rootIn = en.isIntersecting;
      if (rootIn) root.classList.add('in');
      schedule();
    });
  }, { threshold: .2 }).observe(root);
})();
