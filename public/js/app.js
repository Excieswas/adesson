// Ana sayfa bölümleri
(function () {
  'use strict';
  var A = window.ADES, esc = A.esc;
  var $ = function (id) { return document.getElementById(id); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var projects = [], cat = 'Tümü', view = 'stack';

  $('year').textContent = new Date().getFullYear();

  /* ---------- İşler ---------- */
  function renderWorks() {
    var list = projects.filter(function (p) { return cat === 'Tümü' || p.category === cat; });
    var box = $('works'); box.textContent = ''; $('peek').classList.remove('on');
    if (!list.length) { box.textContent = 'Projeler yakında burada.'; return; }
    box.className = view === 'stack' ? 'stack' : 'list';
    list.forEach(function (p, n) {
      var a = document.createElement('a');
      a.href = 'project.html?i=' + p.i;
      var meta = esc(p.category) + (p.year ? ', ' + esc(p.year) : '');
      if (view === 'stack') {
        a.className = 'panel'; a.style.setProperty('--n', Math.min(n, 4));
        a.appendChild(A.media(p));
        a.insertAdjacentHTML('beforeend', '<span class="panel__body"><h3>' + esc(p.title) + '</h3><span><p class="kind">' + meta + '</p>' +
          (p.description ? '<p>' + esc(p.description) + '</p>' : '') + '<span class="panel__go">Projeyi aç</span></span></span><span class="panel__dim"></span>');
      } else {
        a.innerHTML = '<strong>' + esc(p.title) + '</strong><span>' + esc(p.category) + '</span><span>' + esc(p.year) + '</span>';
        a.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'mouse') return;
          var k = $('peek'); k.textContent = ''; k.appendChild(A.media(p)); movePeek(e); k.classList.add('on');
        });
        a.addEventListener('pointermove', movePeek);
        a.addEventListener('pointerleave', function () { $('peek').classList.remove('on'); });
      }
      box.appendChild(a);
    });
    scroll();
  }
  function movePeek(e) {
    var x = Math.min(e.clientX + 28, innerWidth - 360), y = Math.min(e.clientY - 115, innerHeight - 250);
    $('peek').style.transform = 'translate(' + x + 'px,' + Math.max(80, y) + 'px)';
  }
  function renderFilters() {
    var cats = ['Tümü'];
    projects.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    $('filters').innerHTML = cats.length < 3 ? '' : cats.map(function (c) {
      return '<button type="button" class="btn" aria-pressed="' + (c === cat) + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }
  $('filters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b) return;
    cat = b.dataset.cat; renderFilters(); renderWorks();
  });
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      view = b.dataset.view;
      document.querySelectorAll('[data-view]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      renderWorks();
    });
  });

  /* ---------- Kaydırmaya bağlı hareket ---------- */
  var ticking = false;
  function progress(el, from, to) { // öğenin üstü ekranın "from" noktasından "to" noktasına giderken 0..1
    var t = el.getBoundingClientRect().top / innerHeight;
    return Math.max(0, Math.min(1, (from - t) / (from - to)));
  }
  function scroll() {
    ticking = false;
    $('nav').classList.toggle('solid', scrollY > innerHeight * .8);
    var lead = $('about1'), words = lead.children, lit = Math.round(progress(lead, .9, .3) * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('lit', reduce || i < lit);
    $('flowLine').style.transform = 'scaleX(' + (reduce ? 1 : progress($('flow'), .9, .4)) + ')';
    if (reduce) return;
    document.querySelectorAll('.ticker div').forEach(function (row) {
      var v = +row.dataset.speed, r = row.parentNode.getBoundingClientRect();
      var off = (innerHeight - r.top) * v;
      row.style.transform = 'translateX(' + (v < 0 ? off : off - row.offsetWidth / 3) + 'px)';
    });
    var panels = document.querySelectorAll('.panel');
    for (var n = 0; n < panels.length - 1; n++) {
      var a = panels[n].getBoundingClientRect(), b = panels[n + 1].getBoundingClientRect();
      var cover = Math.max(0, Math.min(1, 1 - (b.top - a.top) / a.height));
      panels[n].style.transform = 'scale(' + (1 - cover * .06) + ')';
      panels[n].querySelector('.panel__dim').style.opacity = cover * .65;
    }
    document.querySelectorAll('.wall > *').forEach(function (el, k) {
      var r = el.parentNode.getBoundingClientRect();
      var t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      el.style.transform = 'translateY(' + (k % 3 === 1 ? -t * 56 : t * 28) + 'px)';
    });
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(scroll); } }, { passive: true });
  addEventListener('resize', scroll);

  /* ---------- Hizmetler ---------- */
  var svc = Array.prototype.slice.call(document.querySelectorAll('#svc button'));
  function openSvc(b) { svc.forEach(function (o) { o.setAttribute('aria-expanded', String(o === b)); }); }
  svc.forEach(function (b) {
    b.addEventListener('click', function () { openSvc(b); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') openSvc(b); });
    b.addEventListener('focus', function () { openSvc(b); });
  });
  openSvc(svc[0]);

  /* ---------- SSS ---------- */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q'), a = item.querySelector('.faq-a');
    q.addEventListener('click', function () {
      var open = !item.classList.contains('open');
      item.classList.toggle('open', open); q.setAttribute('aria-expanded', String(open));
      a.style.maxHeight = open ? a.scrollHeight + 'px' : null;
    });
  });

  /* ---------- Form sekmeleri ---------- */
  function tab(id) {
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      var on = b.dataset.tab === id; b.setAttribute('aria-pressed', String(on)); $(b.dataset.tab).hidden = !on;
    });
  }
  if ($('avGo')) $('avGo').addEventListener('click', function () { tab('rezervasyon'); });
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); }); });
  function fromHash() {
    var h = location.hash.slice(1);
    if (h === 'basvur' || h === 'rezervasyon') { tab(h); $(h).scrollIntoView(); }
  }
  addEventListener('hashchange', fromHash);

  /* ---------- Ayna küre (logodaki karolardan) ---------- */
  function mirrorBall() {
    var cv = $('ball').querySelector('canvas'), g = cv.getContext('2d');
    var S = 800; cv.width = cv.height = S;
    var spin = 0, vel = .0042, drag = null, on = false, raf = 0;
    var r = S * .34, c = S / 2, rows = 22;
    function seed(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return x - Math.floor(x); }
    function draw() {
      g.clearRect(0, 0, S, S);
      for (var k = 0; k < 46; k++) { // küreden saçılan ışık lekeleri
        var ang = seed(k, 1) * 6.283 + spin * 1.6, dist = r * (1.12 + seed(k, 2) * .34);
        g.save(); g.translate(c + Math.cos(ang) * dist, c + Math.sin(ang) * dist * .92); g.rotate(ang);
        g.fillStyle = seed(k, 3) > .45 ? 'rgba(143,224,31,.55)' : 'rgba(225,230,215,.4)';
        g.fillRect(-4, -9 - seed(k, 4) * 8, 8, 18 + seed(k, 4) * 16); g.restore();
      }
      for (var i = 0; i < rows; i++) {
        var la0 = -Math.PI / 2 + Math.PI * i / rows, la1 = la0 + Math.PI / rows;
        var y0 = c + Math.sin(la0) * r, y1 = c + Math.sin(la1) * r;
        var rr0 = Math.cos(la0) * r, rr1 = Math.cos(la1) * r;
        var n = Math.max(8, Math.round(Math.cos((la0 + la1) / 2) * 46));
        for (var j = 0; j < n; j++) {
          var lo = j / n * 6.283 + spin, lo1 = lo + 6.283 / n;
          var mid = (lo + lo1) / 2, z = Math.cos(mid);
          if (z <= 0) continue;
          var light = Math.pow(Math.max(0, Math.cos(mid + .65) * Math.cos((la0 + la1) / 2 + .5)), 2);
          var flash = Math.pow(Math.max(0, Math.cos(mid * 3 + seed(i, j) * 6.283)), 24);
          var v = Math.min(255, 22 + z * 46 + light * 190 + seed(i, j) * 40 + flash * 200);
          var green = seed(j, i) > .72;
          g.fillStyle = green ? 'rgb(' + Math.round(v * .56) + ',' + Math.round(Math.min(255, v * 1.12)) + ',' + Math.round(v * .14) + ')'
                              : 'rgb(' + Math.round(v * .95) + ',' + Math.round(v) + ',' + Math.round(v * .9) + ')';
          g.beginPath();
          g.moveTo(c + Math.sin(lo) * rr0, y0 + 1); g.lineTo(c + Math.sin(lo1) * rr0 - 1.5, y0 + 1);
          g.lineTo(c + Math.sin(lo1) * rr1 - 1.5, y1 - 1); g.lineTo(c + Math.sin(lo) * rr1, y1 - 1);
          g.fill();
        }
      }
      g.fillStyle = '#8a9080'; g.fillRect(c - 2, 0, 4, c - r);
    }
    function loop() {
      raf = 0; if (!on) return;
      if (!drag) { spin += vel; vel += (.0042 - vel) * .02; }
      draw(); raf = requestAnimationFrame(loop);
    }
    cv.addEventListener('pointerdown', function (e) { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) {
      if (drag === null) return;
      var d = e.clientX - drag; drag = e.clientX; spin += d * .008; vel = d * .008; if (reduce) draw();
    });
    cv.addEventListener('pointerup', function () { drag = null; });
    cv.addEventListener('pointercancel', function () { drag = null; });
    if (reduce) return draw();
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on && !raf) loop(); }).observe(cv);
  }

  /* ---------- Ayna karo baş harfler ---------- */
  function monogram(cv) {
    var N = 22, S = 660, cell = S / N;
    cv.width = cv.height = S;
    var mask = document.createElement('canvas'); mask.width = mask.height = N;
    var m = mask.getContext('2d'), g = cv.getContext('2d'), raf = 0, t = 0;
    function paint() {
      var data = m.getImageData(0, 0, N, N).data;
      g.clearRect(0, 0, S, S);
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var inside = data[(y * N + x) * 4 + 3] > 110;
        var seed = Math.sin(x * 91.7 + y * 47.3) * 43758.5; seed -= Math.floor(seed);
        var sweep = Math.pow(Math.max(0, Math.cos((x + y) * .22 - 2.4 - t)), 6);
        var v = inside ? 90 + seed * 90 + sweep * 110 : 14 + seed * 12 + sweep * 26;
        var green = inside && seed > .55;
        g.fillStyle = green ? 'rgb(' + Math.round(v * .6) + ',' + Math.round(Math.min(255, v * 1.15)) + ',' + Math.round(v * .15) + ')'
                            : 'rgb(' + Math.round(v * .95) + ',' + Math.round(Math.min(255, v)) + ',' + Math.round(v * .9) + ')';
        g.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
      }
    }
    function build() {
      m.clearRect(0, 0, N, N); m.font = '900 ' + N * .86 + 'px Anybody, sans-serif';
      m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText(cv.dataset.letter, N / 2, N * .46); paint();
    }
    build();
    if (document.fonts) document.fonts.load('900 20px Anybody').then(build);
    var card = cv.parentNode;
    function tick() { t += .09; paint(); raf = requestAnimationFrame(tick); }
    card.addEventListener('pointerenter', function () { if (!reduce && !raf) tick(); });
    card.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); raf = 0; });
  }

  /* ---------- İçerik ---------- */
  function show(id, html, box) { if (html) { $(box).innerHTML = html; $(id).hidden = false; } }
  function src(u) { return A.imageUrl(u); }

  function fill(data) {
    var c = data.config || {};
    function text(id, v) { if (v) $(id).textContent = v; }
    text('aboutTitle', c.aboutTitle); text('teamTitle', c.teamTitle); text('galleryTitle', c.galleryTitle);
    text('blogTitle', c.blogTitle); text('testiTitle', c.testiTitle); text('about2', A.local(c.aboutText2, c.aboutText2En));
    $('about1').innerHTML = A.local(c.aboutText1, c.aboutText1En).split(/\s+/).map(function (w) { return '<span>' + esc(w) + ' </span>'; }).join('');

    // Admin'den özel bir "hakkımızda" görseli yüklenmişse küre yerine o gösterilir
    var about = c.covers && c.covers.about;
    if (about && !/about-cover\.jpg$/.test(about) && src(about)) $('ball').innerHTML = '<img alt="ADES Medya ekibi" src="' + esc(src(about)) + '">';
    else mirrorBall();

    $('stats').innerHTML = (c.stats || []).filter(function (s) { return s.value && s.value.toLocaleLowerCase('tr').indexOf('yakında') < 0; }).map(function (s) {
      return '<div><b>' + esc(s.value) + '</b>' + esc(s.label) + '</div>';
    }).join('');

    var phone = (c.phone || '').replace(/\D/g, '').replace(/^(90|0)/, '');
    var ig = (c.instagram || '').replace(/^@/, '');
    if (c.email) { $('mail').textContent = c.email; $('mail').href = 'mailto:' + c.email; }
    $('tel').textContent = c.phone || ''; $('tel').href = 'tel:+90' + phone;
    $('wa').href = 'https://wa.me/90' + phone;
    $('ig').href = $('igFollow').href = 'https://instagram.com/' + ig;
    $('ig').textContent = '@' + ig;
    $('cityLine').textContent = c.city ? c.city + ', Türkiye' : '';

    show('galeri', (data.gallery || []).filter(function (x) { return src(x.image); }).map(function (x) {
      return '<figure><img loading="lazy" src="' + esc(src(x.image)) + '" alt="' + esc(x.title || '') + '"><figcaption>' + esc([x.title, x.meta].filter(Boolean).join(', ')) + '</figcaption></figure>';
    }).join(''), 'gallery');

    show('instagram', (data.igfeed || []).filter(function (x) { return src(x.image); }).slice(0, 6).map(function (x, k, all) {
      if (all.length < 3) return ''; // tek iki kareyle duvar kurulmaz
      var link = A.safeLink(x.link) || 'https://instagram.com/' + ig;
      return '<a href="' + esc(link) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(src(x.image)) + '" alt="Instagram gönderisi" onerror="this.remove()">' +
        (x.likes ? '<small>' + esc(x.likes) + ' beğeni</small>' : '') + '</a>';
    }).join(''), 'wall');

    var team = (data.team || []).filter(function (m) { return m.name; });
    var leads = team.filter(function (m) { return m.rank === 'Lider'; });
    var rest = team.filter(function (m) { return m.rank !== 'Lider'; });
    show('ekip', leads.map(function (m) {
      var h = (m.instagram || '').replace(/^@/, '');
      return '<article class="lead">' + (src(m.image) ? '<div class="lead__bg"><img alt="" loading="lazy" src="' + esc(src(m.image)) + '"></div>' : '<canvas class="lead__bg" data-letter="' + esc(m.name.trim().charAt(0).toLocaleUpperCase('tr')) + '"></canvas>') +
        '<h3>' + esc(m.name) + '</h3><p>' + esc(m.role) + '</p>' + (h ? '<a href="https://instagram.com/' + esc(h) + '" target="_blank" rel="noopener">@' + esc(h) + '</a>' : '') + '</article>';
    }).join(''), 'leads');
    document.querySelectorAll('canvas[data-letter]').forEach(monogram);
    $('crew').innerHTML = rest.map(function (m) { return '<li><b>' + esc(m.name) + '</b><span>' + esc(m.role) + '</span></li>'; }).join('');
    if (team.length) $('ekip').hidden = false;

    show('referanslar', (data.partners || []).filter(function (x) { return x.name; }).map(function (x) { return '<span>' + esc(x.name) + '</span>'; }).join(''), 'partners');
    show('yorumlar', (data.testimonials || []).filter(function (x) { return x.quote; }).map(function (x) {
      return '<blockquote>' + esc(x.quote) + '<cite>' + esc(x.title) + '</cite></blockquote>';
    }).join(''), 'quotes');
    show('haberler', (data.blog || []).filter(function (x) { return x.title; }).map(function (x) {
      return '<a href="' + esc(A.safeLink(x.link) || '#haberler') + '">' + esc(x.title) + '<span>' + esc([x.tag, x.date].filter(Boolean).join(', ')) + '</span></a>';
    }).join(''), 'posts');

    if (window.ADES_setBlocked) window.ADES_setBlocked(c.blockedDates);
  }

  A.load().catch(function () { return {}; }).then(function (data) {
    projects = A.projects(data);
    fill(data);
    renderFilters();
    renderWorks();
    window.ADES_reel(projects);
    scroll();
    fromHash();
  });
})();
