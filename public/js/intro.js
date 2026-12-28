// İlk girişte: karolar uçup ADES yazısını kurar, sonra dağılarak siteyi açar
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('intro')) return;

  function run() {
    var cv = document.createElement('canvas'); cv.className = 'tiles intro-cv';
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr);
    var g = cv.getContext('2d');
    document.body.appendChild(cv);

    var mask = document.createElement('canvas'), MW = 64, MH = 20;
    mask.width = MW; mask.height = MH;
    var m = mask.getContext('2d');
    m.font = '900 19px Anybody, "Arial Black", sans-serif';
    m.textAlign = 'center'; m.textBaseline = 'middle';
    m.fillText('ADES', MW / 2, MH / 2 + 1, MW - 2);
    var data = m.getImageData(0, 0, MW, MH).data;

    var cell = Math.min(W * .86 / MW, H * .4 / MH);
    var ox = (W - MW * cell) / 2, oy = (H - MH * cell) / 2;
    var tiles = [];
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
      if (data[(y * MW + x) * 4 + 3] < 120) continue;
      var a = Math.random() * 6.283, far = Math.max(W, H) * (.5 + Math.random() * .6);
      tiles.push({
        x: ox + x * cell, y: oy + y * cell,
        sx: W / 2 + Math.cos(a) * far, sy: H / 2 + Math.sin(a) * far,
        delay: Math.random() * 350 + x * 4, green: Math.random() > .5, v: .55 + Math.random() * .45, seed: Math.random() * 6.283
      });
    }

    var start = null, over = false;
    var BUILD = 1300, HOLD = 2050, END = 2750;
    function finish() {
      if (over) return; over = true;
      cv.remove(); skip.remove(); root.classList.remove('intro');
      try { sessionStorage.setItem('ades_intro', '1'); } catch (e) {}
    }
    var skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'intro-skip'; skip.textContent = 'Geç';
    skip.addEventListener('click', finish);
    cv.addEventListener('click', finish);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });
    document.body.appendChild(skip);

    function frame(now) {
      if (over) return;
      if (start === null) start = now;
      var t = now - start;
      var out = Math.max(0, (t - HOLD) / (END - HOLD));
      g.clearRect(0, 0, W, H);
      g.globalAlpha = 1 - out; g.fillStyle = '#060705'; g.fillRect(0, 0, W, H);
      root.classList.remove('intro');
      for (var i = 0; i < tiles.length; i++) {
        var q = tiles[i];
        var p = Math.max(0, Math.min(1, (t - q.delay) / (BUILD - 400)));
        var e = 1 - Math.pow(1 - p, 4);
        var px = q.sx + (q.x - q.sx) * e, py = q.sy + (q.y - q.sy) * e;
        if (out > 0) { var k = out * out * 1.8; px += (q.x - W / 2) * k; py += (q.y - H / 2) * k; }
        var flash = Math.pow(Math.max(0, Math.cos(t / 260 - q.x / (cell * 7) + q.seed * .2)), 10);
        var v = Math.min(255, q.v * 200 + flash * 160);
        g.fillStyle = q.green ? 'rgb(' + Math.round(v * .65) + ',' + Math.round(Math.min(255, v * 1.15)) + ',' + Math.round(v * .15) + ')'
                              : 'rgb(' + Math.round(v * .95) + ',' + Math.round(v) + ',' + Math.round(v * .9) + ')';
        var spin = p < 1 ? Math.abs(Math.cos(p * 9 + q.seed)) : 1;
        var s = cell * .88 * (1 + out);
        g.fillRect(px + (s - s * spin) / 2, py, s * spin, s);
      }
      g.globalAlpha = 1;
      if (t < END) requestAnimationFrame(frame); else finish();
    }
    requestAnimationFrame(frame);
    setTimeout(finish, 4500);
  }

  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load('900 19px Anybody'), new Promise(function (r) { setTimeout(r, 600); })]).then(run, run);
  } else run();
})();
