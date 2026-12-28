// Ortak yardımcılar: içerik yükleme, görsel adresleri, temsili sahne görselleri
window.ADES = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Drive dosya linkini görsel adresine çevirir (dosya "bağlantıya sahip herkes" olmalı).
  // Google Fotoğraflar ve Drive klasör sayfaları görsel değildir, boş döner.
  function imageUrl(u) {
    if (!u) return '';
    // Stok fotoğraflar ADES'in işi değil, gösterilmez
    if (/images\.unsplash\.com/.test(u)) return '';
    var m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]+)/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w2000';
    if (/photos\.google\.com|photos\.app\.goo\.gl|drive\.google\.com/.test(u)) return '';
    return u;
  }
  function isVideo(u) { return !!u && /(\.(mp4|webm)(\?|$))|^data:video\//i.test(u); }
  function safeLink(u) { return /^(https?:|mailto:|tel:)/i.test(u || '') ? u : ''; }

  function galleryLink(u) {
    u = safeLink(u);
    return /^https?:\/\/(drive|photos)\.google\.com\/?$/i.test(u) ? '' : u;
  }
  // İngilizce görünümde varsa admin'deki İngilizce alan kullanılır
  function local(tr, en) {
    var I = window.ADES_I18N;
    return I && I.lang === 'en' ? (en || I.t(tr || '')) : (tr || '');
  }

  function fetchJson(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function load() {
    return fetchJson('/content.json').catch(function () { return fetchJson('content.json'); });
  }

  function projects(data) {
    return ((data && data.islerimiz) || []).filter(function (p) { return p && p.title; }).map(function (p, i) {
      return {
        i: i, title: p.title, image: imageUrl(p.image), video: isVideo(p.video) ? p.video : '',
        link: galleryLink(p.link), category: p.category || 'Etkinlik', year: p.year || '',
        description: local(p.description, p.descriptionEn), process: local(p.process, p.processEn), subs: p.subs || [],
        gallery: Array.isArray(p.gallery) ? p.gallery.map(imageUrl).filter(Boolean) : []
      };
    });
  }

  /* ---------- Temsili sahne görselleri ----------
     Gerçek fotoğraf eklenene kadar gösterilir. Proje adından türetilir,
     aynı proje her zaman aynı görseli alır. */
  function rng(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5; var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var GELS = [
    ['#8fe01f', '#19c6a0', '#e9ffd0'],
    ['#ff3d77', '#7b3dff', '#ffd1e0'],
    ['#2f7bff', '#19d3e6', '#d6ecff'],
    ['#ff9b1f', '#ff3b2f', '#ffe7c2']
  ];
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function glow(g, x, y, r, color, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function beam(g, x, y, tx, ty, spread, color, a) {
    var gr = g.createLinearGradient(x, y, tx, ty);
    gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y);
    g.lineTo(tx + spread, ty); g.lineTo(tx - spread, ty); g.closePath(); g.fill();
  }

  function concert(g, W, H, R, c) {
    glow(g, W * .5, H * .55, W * .6, c[1], .35);
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 11; i++) {
      var x = W * (.04 + .92 * i / 10);
      beam(g, x, H * .02, W * R(), H * (.75 + R() * .3), 40 + R() * 110, c[i % 2], .22 + R() * .3);
      glow(g, x, H * (.02 + R() * .09), 24 + R() * 66, c[2], .35 + R() * .55);
    }
    for (var k = 0; k < 260; k++) glow(g, R() * W, R() * H * .7, 2 + R() * R() * 18, c[R() > .6 ? 2 : 0], .25 + R() * .5);
    glow(g, W * .5, H * .68, W * .28, c[2], .55);
    g.globalCompositeOperation = 'source-over';
    // seyirci silüeti
    for (var row = 0; row < 3; row++) {
      var base = H * (.8 + row * .085), s = 24 + row * 13;
      g.fillStyle = 'rgba(3,4,3,' + (.72 + row * .14) + ')';
      g.strokeStyle = g.fillStyle; g.lineCap = 'round';
      for (var px = -s; px < W + s; px += s * (1.25 + R() * .6)) {
        var py = base + R() * s * .9;
        g.beginPath(); g.arc(px, py, s * .62, 0, 7); g.fill();
        g.beginPath(); g.ellipse(px, py + s * 2.3, s * 1.15, s * 1.9, 0, 0, 7); g.fill();
        if (R() > .68) {
          var dir = R() > .5 ? 1 : -1;
          g.lineWidth = s * .34; g.beginPath(); g.moveTo(px + dir * s * .8, py + s);
          g.lineTo(px + dir * s * (1.1 + R() * .6), py - s * (1.2 + R() * 1.4)); g.stroke();
        }
      }
      g.fillRect(0, base + s * 2, W, H);
    }
  }

  function conference(g, W, H, R, c) {
    glow(g, W * .62, H * .3, W * .55, c[0], .3);
    g.fillStyle = rgba(c[2], .9); g.fillRect(W * .2, H * .14, W * .6, H * .4);
    var sg = g.createLinearGradient(W * .2, H * .14, W * .8, H * .54);
    sg.addColorStop(0, rgba(c[0], .92)); sg.addColorStop(1, rgba(c[1], .7));
    g.fillStyle = sg; g.fillRect(W * .2, H * .14, W * .6, H * .4);
    g.globalCompositeOperation = 'lighter';
    beam(g, W * .28, 0, W * .42, H * .72, 150, c[2], .3);
    beam(g, W * .78, 0, W * .66, H * .72, 140, c[1], .34);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#070807';
    g.fillRect(W * .14, H * .62, W * .72, H * .05);
    g.beginPath(); g.arc(W * .4, H * .43, 30, 0, 7); g.fill();
    g.beginPath(); g.ellipse(W * .4, H * .56, 50, 92, 0, 0, 7); g.fill();
    g.fillRect(W * .37, H * .52, W * .06, H * .12);
    for (var row = 0; row < 4; row++) {
      var y = H * (.74 + row * .08), s = 20 + row * 9;
      g.fillStyle = 'rgba(4,5,5,' + (.8 + row * .06) + ')';
      for (var x = R() * s; x < W + s; x += s * 2.5) {
        g.beginPath(); g.arc(x, y, s * .7, 0, 7); g.fill();
        g.beginPath(); g.ellipse(x, y + s * 2.1, s * 1.1, s * 1.6, 0, 0, 7); g.fill();
      }
    }
  }

  function mirrorBall(g, W, H, R, c) {
    var cx = W * (.56 + R() * .16), cy = H * .45, r = H * .33;
    glow(g, cx - r, cy - r * .5, W * .45, c[0], .42);
    glow(g, cx + r, cy + r * .7, W * .4, c[1], .34);
    g.strokeStyle = 'rgba(220,225,215,.4)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, cy - r); g.stroke();
    var rows = 26;
    for (var i = 0; i < rows; i++) {
      var a0 = -Math.PI / 2 + Math.PI * i / rows, a1 = a0 + Math.PI / rows;
      var y0 = cy + Math.sin(a0) * r, y1 = cy + Math.sin(a1) * r;
      var rr = Math.cos((a0 + a1) / 2) * r;
      var n = Math.max(6, Math.round(rr / r * 44));
      for (var j = 0; j < n; j++) {
        var b0 = -Math.PI / 2 + Math.PI * j / n, b1 = b0 + Math.PI / n;
        var x0 = cx + Math.sin(b0) * rr, x1 = cx + Math.sin(b1) * rr;
        var light = Math.max(0, Math.cos((a0 + .6)) * Math.cos((b0 + .7)));
        var v = Math.floor(24 + light * 190 * (.45 + R() * .7));
        g.fillStyle = R() > .84 ? c[R() > .5 ? 0 : 1] : 'rgb(' + v + ',' + (v + 6) + ',' + v + ')';
        if (R() > .975) g.fillStyle = '#fff';
        g.fillRect(x0 + 1, y0 + 1, Math.max(1, x1 - x0 - 2), Math.max(1, y1 - y0 - 2));
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 230; k++) {
      var x = R() * W, y = R() * H, s = 4 + R() * 16;
      g.save(); g.translate(x, y); g.rotate(Math.atan2(y - cy, x - cx));
      g.fillStyle = rgba(c[R() > .7 ? 2 : (R() > .5 ? 0 : 1)], .12 + R() * .42);
      g.fillRect(-s, -s * .3, s * 2, s * .6); g.restore();
    }
    for (var f = 0; f < 7; f++) {
      var fx = cx - r * .7 + R() * r * 1.1, fy = cy - r * .7 + R() * r * .9, len = 26 + R() * 70;
      glow(g, fx, fy, 16 + R() * 14, '#ffffff', .65);
      beam(g, fx, fy, fx, fy - len, 1, '#ffffff', .8); beam(g, fx, fy, fx, fy + len, 1, '#ffffff', .8);
      g.save(); g.translate(fx, fy); g.rotate(Math.PI / 2);
      beam(g, 0, 0, 0, -len, 1, '#ffffff', .8); beam(g, 0, 0, 0, len, 1, '#ffffff', .8); g.restore();
    }
    g.globalCompositeOperation = 'source-over';
  }

  var cache = {};
  function poster(p) {
    var key = p.title + '|' + p.category;
    if (cache[key]) return cache[key];
    var W = 1600, H = 1000, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), R = rng(key);
    g.fillStyle = '#060705'; g.fillRect(0, 0, W, H);
    var words = (p.title + ' ' + p.category).toLocaleLowerCase('tr');
    var gel = GELS[p.i % GELS.length];
    if (/konser|festival/.test(words)) concert(g, W, H, R, gel);
    else if (/konferans|mun|panel|kurumsal/.test(words)) conference(g, W, H, R, gel);
    else mirrorBall(g, W, H, R, gel);
    cache[key] = cv;
    return cv;
  }

  // Kartlar için DOM öğesi: video, fotoğraf ya da temsili görsel
  function media(p, src) {
    var box = document.createElement('div');
    box.className = 'media';
    function fallback() {
      var src2 = poster(p), cv = document.createElement('canvas');
      cv.width = 800; cv.height = 500;
      cv.getContext('2d').drawImage(src2, 0, 0, 800, 500);
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', p.title + ' (temsili görsel)');
      box.textContent = ''; box.appendChild(cv); box.classList.add('is-poster');
    }
    var url = src === undefined ? p.image : src;
    if (src === undefined && p.video) {
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'; v.src = p.video;
      v.onerror = fallback;
      box.appendChild(v);
      box.addEventListener('mouseenter', function () { var r = v.play(); if (r) r.catch(function () {}); });
      box.addEventListener('mouseleave', function () { v.pause(); });
    } else if (url) {
      var img = new Image();
      img.alt = p.title; img.loading = 'lazy'; img.decoding = 'async';
      img.onerror = fallback; img.src = url;
      box.appendChild(img);
    } else fallback();
    return box;
  }

  return { esc: esc, imageUrl: imageUrl, safeLink: safeLink, galleryLink: galleryLink, local: local, load: load, projects: projects, poster: poster, media: media };
})();
