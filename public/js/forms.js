// Rezervasyon takvimi, doğrulama ve 4 adımlı başvuru formu
(function () {
  var SUBMIT_URL = '/api/submit';
  /* ---------- Form helpers ---------- */
  function setBad(fieldId, bad) {
    var f = document.getElementById(fieldId);
    if (f) f.classList.toggle('bad', !!bad);
    return !bad;
  }
  function valid(el) { return el && el.checkValidity(); }
  function postForm(form) {
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(SUBMIT_URL, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }, signal: ctrl.signal })
      .then(function (res) {
        clearTimeout(t);
        if (res.ok) return;
        return res.json().catch(function () { return {}; }).then(function (j) { throw new Error((j && j.error) || 'Gönderim başarısız'); });
      }, function (err) { clearTimeout(t); throw err; });
  }
  function friendlyError(err) {
    var m = (err && err.message) || '';
    if (/aktivasyon|activation|aktive/i.test(m)) return 'Form henüz aktif değil. Lütfen iletisim.adesmedia@gmail.com adresine doğrudan yaz.';
    return 'Gönderilemedi' + (m ? ' (' + m + ')' : '') + '. Lütfen tekrar dene ya da iletisim.adesmedia@gmail.com adresine yaz.';
  }

  /* ---------- Reservation ---------- */
  var reserveForm = document.getElementById('reserveForm');
  var rdate = document.getElementById('rdate'), rdateISO = document.getElementById('rdateISO');
  var cal = document.getElementById('cal'), calGrid = document.getElementById('calGrid'), calTitle = document.getElementById('calTitle');
  var cur = new Date(); cur.setDate(1);
  var selected = [], blocked = [];
  var fmtISO = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  rdate.addEventListener('click', function () { cal.classList.toggle('open'); });
  rdate.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cal.classList.toggle('open'); } });

  function pushSelected() {
    selected.sort();
    rdateISO.value = selected.join(',');
    rdate.value = selected.map(function (iso) {
      var d = new Date(iso + 'T00:00');
      return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }).join(', ');
  }

  function renderCal() {
    var y = cur.getFullYear(), m = cur.getMonth();
    calTitle.textContent = new Date(y, m, 1).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'tr-TR', { month: 'long', year: 'numeric' });
    var first = new Date(y, m, 1).getDay();
    var offset = first === 0 ? 6 : first - 1;
    var days = new Date(y, m + 1, 0).getDate();
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var cells = [];
    for (var i = 0; i < offset; i++) cells.push('<span></span>');
    for (var d = 1; d <= days; d++) {
      var dt = new Date(y, m, d), iso = fmtISO(dt);
      var isPast = dt < today, isBusy = blocked.indexOf(iso) >= 0, isSel = selected.indexOf(iso) >= 0;
      var cls = 'cal__day' + (isSel ? ' sel' : '') + (isBusy && !isSel ? ' busy' : '');
      cells.push('<button type="button" class="' + cls + '" data-iso="' + iso + '"' + ((isPast || isBusy) && !isSel ? ' disabled' : '') + '>' + d + '</button>');
    }
    calGrid.innerHTML = cells.join('');
    document.dispatchEvent(new CustomEvent('ades:cal'));
  }

  calGrid.addEventListener('click', function (e) {
    var b = e.target.closest('.cal__day');
    if (!b || b.disabled) return;
    var iso = b.dataset.iso, i = selected.indexOf(iso);
    if (i >= 0) selected.splice(i, 1); else selected.push(iso);
    pushSelected();
    setBad('fgDate', false);
    renderCal();
  });
  document.getElementById('calPrev').addEventListener('click', function () { cur.setMonth(cur.getMonth() - 1); renderCal(); });
  document.getElementById('calNext').addEventListener('click', function () { cur.setMonth(cur.getMonth() + 1); renderCal(); });

  // Dolu günler content.json içindeki config.blockedDates ile gelir
  function setBlocked(list) { blocked = (list || []).map(String); renderCal(); }

  reserveForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    ok = setBad('fgName', !valid(document.getElementById('rname'))) && ok;
    ok = setBad('fgEmail', !valid(document.getElementById('remail'))) && ok;
    ok = setBad('fgDate', selected.length === 0) && ok;
    if (!ok) { document.getElementById('reserveStatus').textContent = 'Lütfen işaretli alanları kontrol et.'; return; }

    var btn = document.getElementById('reserveBtn');
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    var status = document.getElementById('reserveStatus');
    status.textContent = ''; status.classList.remove('err');
    postForm(reserveForm).then(function () {
      reserveForm.hidden = true;
      document.getElementById('reserveDone').classList.add('show');
    }).catch(function (err) {
      status.textContent = friendlyError(err); status.classList.add('err');
    }).finally(function () {
      btn.disabled = false; btn.textContent = 'Randevu talebi gönder';
    });
  });

  /* ---------- Application (4 steps) ---------- */
  var applyForm = document.getElementById('applyForm');
  var steps = applyForm.querySelectorAll('.form-step');
  var bars = document.querySelectorAll('#steps span');
  var labels = ['Kişisel bilgiler', 'Deneyim', 'Motivasyon mektubu', 'Özet ve gönder'];
  var current = 1;

  function go(n) {
    current = n;
    steps.forEach(function (s) { s.classList.toggle('active', +s.dataset.step === n); });
    bars.forEach(function (b, i) { b.classList.toggle('on', i < n); });
    document.getElementById('stepLabel').textContent = n + ' / 4 · ' + labels[n - 1];
    if (n === 4) fillReview();
    applyForm.closest('.forms').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function validateStep(n) {
    if (n === 1) {
      var a = setBad('fgFname', !valid(document.getElementById('fname')));
      var b = setBad('fgFemail', !valid(document.getElementById('femail')));
      return a && b;
    }
    if (n === 3) {
      var len = document.getElementById('fletter').value.trim().length;
      return setBad('fgLetter', len < 80);
    }
    return true;
  }

  applyForm.querySelectorAll('[data-next]').forEach(function (btn) {
    btn.addEventListener('click', function () { if (validateStep(current)) go(+btn.dataset.next); });
  });
  applyForm.querySelectorAll('[data-prev]').forEach(function (btn) {
    btn.addEventListener('click', function () { go(+btn.dataset.prev); });
  });

  var letter = document.getElementById('fletter');
  letter.addEventListener('input', function () {
    var len = letter.value.trim().length;
    document.getElementById('letterCount').textContent = len < 80 ? len + ' / 80 karakter' : len + ' karakter, teşekkürler';
    document.getElementById('letterBar').style.width = Math.min(100, (len / 80) * 100) + '%';
    if (len >= 80) setBad('fgLetter', false);
  });
  applyForm.querySelectorAll('[data-fill]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var v = letter.value;
      letter.value = !v.trim() ? chip.dataset.fill : (v.endsWith(' ') ? v + chip.dataset.fill : v + ' ' + chip.dataset.fill);
      letter.dispatchEvent(new Event('input'));
      letter.focus();
    });
  });

  function fillReview() {
    var g = function (id) { return document.getElementById(id).value.trim(); };
    document.getElementById('rvName').textContent = g('fname') || '—';
    document.getElementById('rvEmail').textContent = g('femail') || '—';
    document.getElementById('rvPhone').textContent = g('fphone') || '—';
    var role = document.getElementById('frole').value, city = g('fcity');
    document.getElementById('rvRole').textContent = city ? role + ' · ' + city : role;
    document.getElementById('rvPort').textContent = g('fport') || '—';
    document.getElementById('rvLetter').textContent = letter.value.trim() || '—';
  }

  applyForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateStep(1)) { go(1); return; }
    if (!validateStep(3)) { go(3); return; }
    var btn = document.getElementById('applyBtn');
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    var status = document.getElementById('applyStatus');
    status.textContent = ''; status.classList.remove('err');
    postForm(applyForm).then(function () {
      applyForm.hidden = true;
      document.getElementById('applyDone').classList.add('show');
    }).catch(function (err) {
      status.textContent = friendlyError(err); status.classList.add('err');
    }).finally(function () {
      btn.disabled = false; btn.textContent = 'Başvuruyu gönder';
    });
  });

  window.ADES_setBlocked = setBlocked;
  window.ADES_calState = function () { return { selected: selected, blocked: blocked }; };
  // Müsaitlik görünümünden tarih seçimi: tekrar seçilirse kaldırır
  window.ADES_pickDate = function (iso) {
    var i = selected.indexOf(iso);
    if (i >= 0) selected.splice(i, 1); else if (blocked.indexOf(iso) < 0) selected.push(iso);
    cur = new Date(iso.slice(0, 7) + '-01T00:00');
    pushSelected(); setBad('fgDate', false); renderCal();
  };
  renderCal();
})();
