// Müsaitlik: geniş ekranda 12 ay tek bakışta, dar ekranda ay ay
(function () {
  'use strict';
  var box = document.getElementById('avail');
  if (!box || !window.ADES_calState) return;
  var en = (window.ADES_I18N || {}).lang === 'en';
  var loc = en ? 'en-GB' : 'tr-TR';
  var narrow = matchMedia('(max-width: 999px)');
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var offset = 0, focusIso = null;
  var state = window.ADES_calState();

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function month(i) { return new Date(today.getFullYear(), today.getMonth() + i, 1); }

  function day(dt) {
    var id = iso(dt), past = dt < today, busy = state.blocked.indexOf(id) >= 0, sel = state.selected.indexOf(id) >= 0;
    var wd = dt.getDay(), cls = 'av__day' + (wd === 0 || wd === 6 ? ' we' : '') + (past ? ' past' : busy ? ' busy' : '') + (sel ? ' sel' : '') + (+dt === +today ? ' today' : '');
    var status = past ? (en ? 'past' : 'geçmiş') : sel ? (en ? 'selected' : 'seçildi') : busy ? (en ? 'booked' : 'dolu') : (en ? 'free' : 'boş');
    var name = dt.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
    return '<button type="button" tabindex="-1" class="' + cls + '" data-iso="' + id + '"' + (past || (busy && !sel) ? ' aria-disabled="true"' : '') +
      (sel ? ' aria-pressed="true"' : '') + ' aria-label="' + name + ', ' + status + '" title="' + name + ', ' + status + '">' + dt.getDate() + '</button>';
  }

  function year() {
    var html = '';
    for (var i = 0; i < 12; i++) {
      var m = month(i), y = m.getFullYear(), mo = m.getMonth(), n = new Date(y, mo + 1, 0).getDate(), row = '';
      for (var d = 1; d <= 31; d++) row += d <= n ? day(new Date(y, mo, d)) : '<span></span>';
      html += '<div class="av__row"><b>' + m.toLocaleDateString(loc, { month: 'short', year: '2-digit' }) + '</b>' + row + '</div>';
    }
    return '<div class="av__year">' + html + '</div>';
  }

  function single() {
    var m = month(offset), y = m.getFullYear(), mo = m.getMonth(), n = new Date(y, mo + 1, 0).getDate();
    var first = (m.getDay() + 6) % 7, cells = '';
    for (var w = 0; w < 7; w++) cells += '<i>' + new Date(2024, 0, 1 + w).toLocaleDateString(loc, { weekday: 'short' }) + '</i>';
    for (var s = 0; s < first; s++) cells += '<span></span>';
    for (var d = 1; d <= n; d++) cells += day(new Date(y, mo, d));
    return '<div class="av__head"><button type="button" class="btn" data-step="-1"' + (offset === 0 ? ' disabled' : '') + ' aria-label="' + (en ? 'Previous month' : 'Önceki ay') + '">&lsaquo;</button>' +
      '<strong aria-live="polite">' + m.toLocaleDateString(loc, { month: 'long', year: 'numeric' }) + '</strong>' +
      '<button type="button" class="btn" data-step="1"' + (offset === 11 ? ' disabled' : '') + ' aria-label="' + (en ? 'Next month' : 'Sonraki ay') + '">&rsaquo;</button></div>' +
      '<div class="av__month">' + cells + '</div>';
  }

  function render() {
    var had = box.contains(document.activeElement) && document.activeElement.dataset.iso;
    box.innerHTML = narrow.matches ? single() : year();
    var days = box.querySelectorAll('.av__day');
    var stop = (focusIso && box.querySelector('[data-iso="' + focusIso + '"]')) || box.querySelector('.av__day:not(.past)') || days[0];
    if (stop) { stop.tabIndex = 0; if (had) stop.focus(); }
  }

  box.addEventListener('click', function (e) {
    var step = e.target.closest('[data-step]');
    if (step) {
      offset = Math.max(0, Math.min(11, offset + +step.dataset.step)); render();
      var again = box.querySelector('[data-step="' + step.dataset.step + '"]:not(:disabled)') || box.querySelector('[data-step]:not(:disabled)');
      if (again) again.focus();
      return;
    }
    var b = e.target.closest('.av__day');
    if (!b || b.getAttribute('aria-disabled')) return;
    focusIso = b.dataset.iso;
    window.ADES_pickDate(focusIso);
  });
  box.addEventListener('keydown', function (e) {
    var move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!move || !e.target.dataset.iso) return;
    e.preventDefault();
    var d = new Date(e.target.dataset.iso + 'T00:00');
    // yıl görünümünde satır ay olduğu için yukarı/aşağı ay değiştirir
    if (!narrow.matches && Math.abs(move) === 7) d.setMonth(d.getMonth() + move / 7); else d.setDate(d.getDate() + move);
    var next = box.querySelector('[data-iso="' + iso(d) + '"]');
    if (!next) return;
    e.target.tabIndex = -1; next.tabIndex = 0; next.focus(); focusIso = next.dataset.iso;
  });

  document.addEventListener('ades:cal', function () { state = window.ADES_calState(); render(); });
  narrow.addEventListener('change', render);
  render();
})();
