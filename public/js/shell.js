// Her sayfada: menü, dil seçimi ve sayfalar arası karo geçişi
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var I = window.ADES_I18N || { lang: 'tr' };
  var nav = document.querySelector('.nav'), links = nav.querySelector('.nav__links');

  var home = /(^|\/)(index(\.html)?)?$/.test(location.pathname);
  links.insertAdjacentHTML('beforeend', '<li><a href="bul.html">Fotoğraflar</a></li>' +
    '<li class="nav__lang" data-no-i18n><button type="button" data-lang="tr">TR</button><button type="button" data-lang="en">EN</button></li>');
  links.querySelectorAll('[data-lang]').forEach(function (b) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === I.lang));
    b.addEventListener('click', function () {
      var u = new URL(location.href); u.searchParams.set('lang', b.dataset.lang);
      try { localStorage.setItem('ades_lang', b.dataset.lang); } catch (e) {}
      location.href = u.href;
    });
  });
  var menu = document.createElement('button');
  menu.type = 'button'; menu.className = 'nav__menu'; menu.textContent = I.lang === 'en' ? 'Menu' : 'Menü';
  menu.setAttribute('aria-expanded', 'false');
  nav.appendChild(menu);
  function setMenu(open) {
    nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Kapat' : 'Menü';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menu.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Karo geçişi ---------- */
  var KEY = 'ades_tiles';

  function overlay() {
    var cv = document.createElement('canvas'); cv.className = 'tiles';
    cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    return cv;
  }
  // mode 'in': karolar kapanır, 'out': açılır
  function animate(cv, img, origin, mode, done) {
    var g = cv.getContext('2d'), W = cv.width, H = cv.height;
    var cols = W < 700 ? 6 : 14, s = W / cols, rows = Math.ceil(H / s);
    var iw = img && (img.naturalWidth || img.width), ih = img && (img.naturalHeight || img.height);
    var k = img ? Math.max(W / iw, H / ih) : 1;
    var far = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y));
    var start = null, DUR = mode === 'in' ? 620 : 800;
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / DUR);
      g.clearRect(0, 0, W, H);
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        var x = i * s, y = j * s;
        var d = Math.hypot(x + s / 2 - origin.x, y + s / 2 - origin.y) / far;
        var q = Math.max(0, Math.min(1, (p - d * .5) / .5));
        var vis = mode === 'in' ? q : 1 - q;
        if (vis <= 0) continue;
        var w = s * Math.sin(vis * Math.PI / 2), px = x + (s - w) / 2;
        if (img) g.drawImage(img, (x - (W - iw * k) / 2) / k, (y - (H - ih * k) / 2) / k, s / k, s / k, px, y, w + .6, s + .6);
        else { g.fillStyle = (i * 7 + j * 3) % 5 ? '#0d100a' : '#1d2b0c'; g.fillRect(px, y, w + .6, s + .6); }
        var glint = Math.sin(vis * Math.PI);
        if (glint > .1) { g.fillStyle = 'rgba(143,224,31,' + glint * .45 + ')'; g.fillRect(px, y, w, s); }
      }
      if (p < 1) requestAnimationFrame(frame); else done && done();
    }
    requestAnimationFrame(frame);
  }

  var leaving = false;
  function go(url, origin, source) {
    if (reduce || leaving) { if (!leaving) location.href = url; return; }
    leaving = true;
    var small = null;
    if (source) {
      try {
        small = document.createElement('canvas'); small.width = 640; small.height = 400;
        var sw = source.naturalWidth || source.videoWidth || source.width, sh = source.naturalHeight || source.videoHeight || source.height;
        var k = Math.max(640 / sw, 400 / sh);
        small.getContext('2d').drawImage(source, (640 - sw * k) / 2, (400 - sh * k) / 2, sw * k, sh * k);
      } catch (e) { small = null; }
    }
    var cv = overlay(); cv.style.pointerEvents = 'auto';
    animate(cv, small, origin, 'in', function () {
      var data = '';
      // başka siteden gelen görsel dışa aktarılamaz, o durumda düz karolar kullanılır
      try { data = small ? small.toDataURL('image/jpeg', .7) : ''; } catch (e) {}
      try { sessionStorage.setItem(KEY, JSON.stringify({ img: data, x: origin.x / innerWidth, y: origin.y / innerHeight })); } catch (e) {}
      location.href = url;
    });
  }

  function arrive() {
    var raw = null;
    try { raw = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}
    var root = document.documentElement;
    if (!raw || reduce) { root.classList.remove('arriving'); return; }
    var info = JSON.parse(raw), cv = overlay();
    var origin = { x: info.x * cv.width, y: info.y * cv.height };
    function open(img) {
      // ilk kare çizildikten sonra düz örtüyü kaldır
      animate(cv, img, origin, 'out', function () { cv.remove(); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('arriving'); }); });
    }
    if (!info.img) return open(null);
    var img = new Image();
    img.onload = function () { open(img); }; img.onerror = function () { open(null); };
    img.src = info.img;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    if (!/^(project|bul|index)\.html/.test(a.getAttribute('href'))) return;
    if (home && a.getAttribute('href').indexOf('index.html') === 0) return;
    e.preventDefault();
    var x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
    go(a.href, { x: x, y: y }, a.querySelector('.media img, .media canvas, .media video'));
  });
  // geri tuşuyla dönüldüğünde örtü kalmasın
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    leaving = false;
    document.querySelectorAll('canvas.tiles').forEach(function (c) { c.remove(); });
    try { sessionStorage.removeItem(KEY); } catch (x) {}
  });

  window.ADES_go = go;
  arrive();
})();
