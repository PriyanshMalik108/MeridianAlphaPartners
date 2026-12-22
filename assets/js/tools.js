/* Meridian Alpha Partners — Capital Toolkit and Lexicon (runs only in the browser; nothing is sent) */
(function () {
  var doc = document;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* ---------- IPO readiness scorecard ---------- */
  var rd = $$('[data-rd]'), RD = window.MAP_RD || [];
  if (rd.length) {
    var area = $('.radar .area'), pts = $('.radar .pts'), n = rd.length;
    var BANDS = [
      [0, 'Early stage', 'Listing is a longer-term goal. Start with the financial, legal and governance foundations.'],
      [40, 'Building', 'Solid foundations with clear work to do before a filing.'],
      [65, 'Approaching', 'Most foundations are in place. Close the remaining gaps and begin pre-marketing.'],
      [85, 'Ready to prepare', 'You look ready to appoint advisers and start preparing the offer document.'],
    ];
    var cur = rd.map(function (r) { return +r.value; }), shown = cur.slice(), raf = 0;
    function pt(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [Math.cos(a) * v * 24, Math.sin(a) * v * 24]; }
    function paint() {
      var done = true;
      for (var i = 0; i < n; i++) { var d = cur[i] - shown[i]; if (Math.abs(d) > 0.01) { shown[i] += d * 0.2; done = false; } else shown[i] = cur[i]; }
      area.setAttribute('points', shown.map(function (v, i) { return pt(i, Math.max(v, 0.08)).map(function (x) { return x.toFixed(1); }).join(','); }).join(' '));
      pts.innerHTML = shown.map(function (v, i) { var p = pt(i, Math.max(v, 0.08)); return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2"/>'; }).join('');
      raf = done ? 0 : requestAnimationFrame(paint);
    }
    function update() {
      cur = rd.map(function (r) { return +r.value; });
      rd.forEach(function (r) { var o = r.parentNode.querySelector('output'); if (o) o.textContent = r.value; r.style.setProperty('--p', (r.value / 5 * 100) + '%'); });
      var score = Math.round(cur.reduce(function (a, b) { return a + b; }, 0) / (n * 5) * 100);
      $('[data-score]').textContent = score;
      var band = BANDS[0]; BANDS.forEach(function (b) { if (score >= b[0]) band = b; });
      $('[data-band]').textContent = band[1]; $('[data-bandtx]').textContent = band[2];
      var order = cur.map(function (v, i) { return [v, i]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).filter(function (x) { return x[0] < 5; }).slice(0, 3);
      $('[data-gaps]').innerHTML = order.length ? order.map(function (x) { var r = RD[x[1]] || {}; return '<li><b>' + r.k + ' · ' + x[0] + '/5</b><span>' + r.fix + '</span></li>'; }).join('') : '<li><b>No gaps flagged</b><span>Every dimension is rated listing-grade. Time to test that with independent diligence.</span></li>';
      var cta = $('[data-rdcta]'); if (cta) cta.href = 'contact.html?type=' + encodeURIComponent('Capital Markets & IPOs') + '&score=' + score;
      if (!raf) raf = requestAnimationFrame(paint);
    }
    rd.forEach(function (r) { r.addEventListener('input', update); });
    update();
  }

  /* ---------- dilution studio ---------- */
  var dpre = $('#dpre');
  if (dpre) {
    var ids = ['dcur', 'dpre', 'draise', 'dfound', 'desop'];
    var COL = { f: '#C9A96A', e: '#5E6A7C', n: '#E9EDF4', o: '#8A6E35' };
    function num(id) { var v = parseFloat($('#' + id).value); return isFinite(v) && v >= 0 ? v : 0; }
    function fmt(v) { return v >= 100 ? Math.round(v).toLocaleString('en-IN') : v.toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
    function pc(v) { return (v * 100).toFixed(v < 0.1 ? 2 : 1) + '%'; }
    function bar(el, parts) {
      el.innerHTML = parts.filter(function (p) { return p[1] > 0.0005; }).map(function (p) { return '<i style="width:' + (p[1] * 100).toFixed(3) + '%;background:' + COL[p[0]] + '" title="' + pc(p[1]) + '"><em>' + (p[1] >= 0.08 ? pc(p[1]) : '') + '</em></i>'; }).join('');
    }
    function calc() {
      var cu = $('#dcur').value.split('|'), sym = cu[0], unit = cu[1];
      var pre = num('dpre'), raise = num('draise'), f0 = Math.min(num('dfound'), 100) / 100, esop = Math.min(num('desop'), 50) / 100;
      var warn = $('[data-o="warn"]'); warn.textContent = '';
      if (!(pre > 0)) { warn.textContent = 'Enter a pre-money valuation above zero.'; return; }
      var post = pre + raise, inv = raise / post;
      var keep = Math.max(0, 1 - inv - esop);
      if (inv + esop >= 1) { warn.textContent = 'The raise and ESOP pool together exceed 100% of the company. Lower one of them.'; return; }
      var f1 = f0 * keep, e1 = (1 - f0) * keep;
      $('[data-o="post"]').textContent = sym + ' ' + fmt(post) + ' ' + unit;
      $('[data-o="inv"]').textContent = pc(inv);
      $('[data-o="fnd"]').textContent = pc(f1);
      $('[data-o="dl"]').textContent = f0 > 0 ? '−' + pc((f0 - f1) / f0) : '—';
      bar($('[data-bar="pre"]'), [['f', f0], ['e', 1 - f0]]);
      bar($('[data-bar="post"]'), [['f', f1], ['e', e1], ['n', inv], ['o', esop]]);
      if (inv > 0.4) warn.textContent = 'A single round above 40% dilution is unusual and can affect control. Worth discussing structure.';
    }
    ids.forEach(function (id) { var el = $('#' + id); el.addEventListener('input', calc); el.addEventListener('change', calc); });
    calc();
  }

  /* ---------- lexicon ---------- */
  var lq = $('#lq');
  if (lq) {
    var terms = $$('.lxt'), groups = $$('.lxg'), chips = $$('[data-lc]'), cat = 'All', none = $('.lexnone');
    function filt() {
      var q = lq.value.trim().toLowerCase(), any = false;
      terms.forEach(function (t) { var ok = (cat === 'All' || t.getAttribute('data-c') === cat) && (!q || t.textContent.toLowerCase().indexOf(q) > -1); t.hidden = !ok; if (ok) any = true; });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.lxt:not([hidden])'); });
      none.hidden = any;
    }
    lq.addEventListener('input', filt);
    chips.forEach(function (c) { c.addEventListener('click', function () { cat = c.getAttribute('data-lc'); chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); }); filt(); }); });
    var h = decodeURIComponent(location.hash || '');
    if (/^#lx-/.test(h)) { var g = doc.getElementById(h.slice(1)); if (g) setTimeout(function () { g.scrollIntoView({ block: 'start' }); g.classList.add('flash'); }, 400); }
  }
})();
