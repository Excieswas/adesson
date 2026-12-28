// Sahne: proje görselleri disko küresi karoları gibi dönerek değişir
(function () {
  'use strict';
  var A = window.ADES;
  var DUR = 6500, TURN = 1300;

  window.ADES_reel = function (list) {
    var root = document.getElementById('top');
    var cv = document.getElementById('reel');
    var g = cv.getContext('2d');
    var titleEl = document.getElementById('reelTitle');
    var catEl = document.getElementById('reelCat');
    var linkEl = document.getElementById('reelLink');
    var countEl = document.getElementById('reelCount');
    var noteEl = document.getElementById('reelNote');
    var stripEl = document.getElementById('strip');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!list.length) {
      titleEl.textContent = 'Yakında';
      root.classList.add('reel--empty');
      return;
    }

    var W = 0, H = 0, cols = 0, rows = 0, tile = 0;
    var idx = 0, prev = -1, turnStart = 0, shownAt = 0, elapsed = 0, last = 0;
    var origin = { x: .5, y: .5 };
    var pointer = { x: -999, y: -999, nx: 0, ny: 0 };
    var held = false, userPaused = false, visible = true, raf = 0;

    var srcs = list.map(function (p) {
      var s = { el: null, real: false, at: 0 };
      function usePoster() { s.el = A.poster(p); s.real = false; if (list[idx] === p) note(); }
      if (p.video) {
        var v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.onloadeddata = function () { s.el = v; s.real = true; note(); };
        v.onerror = usePoster; v.src = p.video; s.video = v; usePoster();
      } else if (p.image) {
        usePoster();
        var img = new Image();
        img.onload = function () { s.el = img; s.real = true; note(); thumb(p.i); };
        img.src = p.image;
      } else usePoster();
      return s;
    });

    function note() { if (srcs && srcs[idx]) noteEl.hidden = srcs[idx].real; }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var r = cv.getBoundingClientRect();
      W = cv.width = Math.round(r.width * dpr);
      H = cv.height = Math.round(r.height * dpr);
      cols = r.width < 700 ? 7 : 16;
      tile = W / cols;
      rows = Math.ceil(H / tile);
    }

    // görselin "cover" yerleşimi, yavaş yakınlaşma ve imleç kayması ile
    function place(s, age) {
      var el = s.el;
      var iw = el.videoWidth || el.naturalWidth || el.width, ih = el.videoHeight || el.naturalHeight || el.height;
      var zoom = reduce ? 1.04 : 1.04 + Math.min(age / (DUR + TURN), 1) * .08;
      var k = Math.max(W / iw, H / ih) * zoom;
      var dw = iw * k, dh = ih * k;
      return { el: el, x: (W - dw) / 2 - pointer.nx * W * .012, y: (H - dh) / 2 - pointer.ny * H * .012, k: k, iw: iw, ih: ih };
    }

    function piece(f, tx, ty, tw, th, dx, dy, dw, dh) {
      var sx = (tx - f.x) / f.k, sy = (ty - f.y) / f.k, sw = tw / f.k, sh = th / f.k;
      sx = Math.max(0, Math.min(sx, f.iw - sw)); sy = Math.max(0, Math.min(sy, f.ih - sh));
      g.drawImage(f.el, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    function draw(now) {
      var turning = prev >= 0 && now - turnStart < TURN;
      var cur = place(srcs[idx], now - shownAt);
      g.fillStyle = '#060705'; g.fillRect(0, 0, W, H);

      if (!turning) {
        prev = -1;
        g.drawImage(cur.el, cur.x, cur.y, cur.iw * cur.k, cur.ih * cur.k);
        // imlecin altındaki karolar ayna gibi ayrışır
        var rad = tile * 2.2;
        if (!reduce && pointer.x > -900) {
          var c0 = Math.max(0, Math.floor((pointer.x - rad) / tile)), c1 = Math.min(cols - 1, Math.floor((pointer.x + rad) / tile));
          var r0 = Math.max(0, Math.floor((pointer.y - rad) / tile)), r1 = Math.min(rows - 1, Math.floor((pointer.y + rad) / tile));
          for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
            var x = c * tile, y = r * tile;
            var d = Math.hypot(x + tile / 2 - pointer.x, y + tile / 2 - pointer.y);
            var t = Math.max(0, 1 - d / rad);
            if (!t) continue;
            var inset = t * tile * .07;
            g.fillStyle = '#060705'; g.fillRect(x, y, tile + 1, tile + 1);
            piece(cur, x, y, tile, tile, x + inset, y + inset, tile - inset * 2, tile - inset * 2);
            g.fillStyle = 'rgba(232,255,205,' + (t * t * .16) + ')';
            g.fillRect(x + inset, y + inset, tile - inset * 2, tile - inset * 2);
          }
        }
        return;
      }

      var old = place(srcs[prev], now - turnStart + DUR);
      var p = (now - turnStart) / TURN;
      var ox = origin.x * W, oy = origin.y * H, far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        var px = i * tile, py = j * tile;
        var delay = Math.hypot(px + tile / 2 - ox, py + tile / 2 - oy) / far * .55;
        var q = Math.max(0, Math.min(1, (p - delay) / .45));
        var e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        var sx = Math.abs(Math.cos(e * Math.PI));
        var w = tile * sx, gap = (tile - w) / 2;
        var f = e < .5 ? old : cur;
        if (w < .5) continue;
        piece(f, px, py, tile, tile, px + gap, py, w + .6, tile + .6);
        var glint = Math.sin(e * Math.PI);
        if (glint > .05) {
          g.fillStyle = ((i * 7 + j * 13) % 9 === 0) ? 'rgba(255,255,255,' + glint * .75 + ')' : 'rgba(150,230,60,' + glint * .22 + ')';
          g.fillRect(px + gap, py, w, tile);
        }
      }
    }

    function frame(now) {
      raf = 0;
      if (!visible) return;
      var dt = last ? Math.min(now - last, 100) : 0; last = now;
      var running = !held && !userPaused && list.length > 1;
      if (running) elapsed += dt;
      var bar = stripEl.querySelector('.on i');
      if (bar) bar.style.transform = 'scaleX(' + Math.min(elapsed / DUR, 1) + ')';
      if (elapsed >= DUR && prev < 0) go(idx + 1);
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } }

    function text() {
      var p = list[idx];
      titleEl.textContent = p.title;
      // uzun adlar sığsın diye boyut karakter sayısına göre ayarlanır
      titleEl.style.setProperty('--len', Math.max(7, Math.min(p.title.length, 22)));
      titleEl.classList.remove('in'); void titleEl.offsetWidth; titleEl.classList.add('in');
      catEl.textContent = p.category + (p.year ? ', ' + p.year : '');
      linkEl.href = 'project.html?i=' + p.i;
      countEl.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
      note();
      Array.prototype.forEach.call(stripEl.children, function (b, k) {
        b.classList.toggle('on', k === idx);
        b.setAttribute('aria-current', k === idx ? 'true' : 'false');
        if (k !== idx) b.querySelector('i').style.transform = 'scaleX(0)';
      });
    }

    function go(n, from) {
      var next = (n + list.length) % list.length;
      if (next === idx) return;
      var now = performance.now();
      prev = reduce ? -1 : idx;
      if (srcs[idx].video) srcs[idx].video.pause();
      idx = next; turnStart = now; shownAt = now; elapsed = 0;
      origin = from || { x: Math.random(), y: Math.random() };
      var v = srcs[idx].video; if (v) { var pr = v.play(); if (pr) pr.catch(function () {}); }
      text(); start();
    }

    function thumb(i) {
      var b = stripEl.children[i];
      if (!b) return;
      var c = b.querySelector('canvas'), s = srcs[i].el;
      c.getContext('2d').drawImage(s, 0, 0, c.width, c.height);
    }

    stripEl.innerHTML = list.map(function (p, k) {
      return '<button type="button" data-n="' + k + '" aria-label="' + A.esc(p.title) + '"><canvas width="160" height="100"></canvas><i></i></button>';
    }).join('');
    list.forEach(function (p, k) { thumb(k); });
    stripEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (b) go(+b.dataset.n, { x: .5, y: 1 });
    });
    document.getElementById('prevBtn').addEventListener('click', function () { go(idx - 1, { x: 0, y: .5 }); });
    document.getElementById('nextBtn').addEventListener('click', function () { go(idx + 1, { x: 1, y: .5 }); });
    var pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.textContent = userPaused ? 'Oynat' : 'Durdur';
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
    });

    var controls = root.querySelector('.reel__bar');
    controls.addEventListener('pointerenter', function () { held = true; });
    controls.addEventListener('pointerleave', function () { held = false; });
    controls.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) held = true; });
    controls.addEventListener('focusout', function () { held = false; });

    function move(e) {
      var r = cv.getBoundingClientRect(), k = W / r.width;
      pointer.x = (e.clientX - r.left) * k; pointer.y = (e.clientY - r.top) * k;
      pointer.nx = (e.clientX - r.left) / r.width - .5; pointer.ny = (e.clientY - r.top) / r.height - .5;
    }
    cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') move(e); });
    cv.addEventListener('pointerleave', function () { pointer.x = pointer.y = -999; });
    var down = null;
    cv.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; held = true; });
    cv.addEventListener('pointerup', function (e) {
      held = false;
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1), { x: dx < 0 ? 1 : 0, y: .5 });
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) window.ADES_go('project.html?i=' + list[idx].i, { x: e.clientX, y: e.clientY }, srcs[idx].el);
    });
    cv.addEventListener('pointercancel', function () { held = false; down = null; });

    document.addEventListener('keydown', function (e) {
      if (!visible || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') go(idx - 1, { x: 0, y: .5 });
      if (e.key === 'ArrowRight') go(idx + 1, { x: 1, y: .5 });
    });

    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(root);
    window.addEventListener('resize', resize);
    resize(); shownAt = performance.now(); text(); start();
  };
})();
