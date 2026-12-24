/* Meridian Alpha Partners — site behaviour */
(function () {
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- preloader ---------- */
  var pre = $('.pre');
  if (pre) {
    if (store('map-seen') || reduce) { pre.remove(); pre = null; }
    else {
      store('map-seen', '1');
      setTimeout(function () { pre.classList.add('done'); setTimeout(function () { pre && pre.remove(); }, 1100); }, 1500);
    }
  }

  /* ---------- page curtain transitions ---------- */
  var cur = $('.curtain');
  function isInternal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var h = a.getAttribute('href') || '';
    if (!h || h.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(h)) return false;
    if (a.origin !== location.origin) return false;
    if (a.pathname === location.pathname && a.hash) return false;
    return /\.html$|\/$/.test(a.pathname);
  }
  if (cur && !reduce) {
    if (!pre) { cur.classList.add('out'); }
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a');
      if (!isInternal(a)) return;
      e.preventDefault();
      cur.classList.remove('out'); void cur.offsetWidth; cur.classList.add('in');
      setTimeout(function () { location.href = a.href; }, 400);
    });
    var pfSeen = {};
    function prefetch(e) { var a = e.target.closest && e.target.closest('a'); if (!isInternal(a) || pfSeen[a.href]) return; pfSeen[a.href] = 1; var l = doc.createElement('link'); l.rel = 'prefetch'; l.href = a.href; doc.head.appendChild(l); }
    doc.addEventListener('pointerover', prefetch, { passive: true }); doc.addEventListener('touchstart', prefetch, { passive: true });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { cur.classList.remove('in'); cur.classList.add('out'); } });
  }

  /* ---------- header ---------- */
  var top = $('.top'), lastY = 0;
  function onScroll() {
    var y = window.scrollY || 0;
    if (top) {
      top.classList.toggle('solid', y > 30);
      top.classList.toggle('hide', y > 200 && y > lastY && !body.classList.contains('mm-open'));
    }
    lastY = y;
    var pr = $('.progress');
    if (pr) { var h = doc.documentElement.scrollHeight - innerHeight; pr.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')'; }
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  var burger = $('.burger');
  if (burger) burger.addEventListener('click', function () {
    var open = !body.classList.contains('mm-open');
    body.classList.toggle('mm-open', open); burger.setAttribute('aria-expanded', open);
    $$('.mm li').forEach(function (li, i) { li.style.transitionDelay = open ? (0.25 + i * 0.05) + 's' : '0s'; });
    body.style.overflow = open ? 'hidden' : '';
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('mm-open')) burger.click(); });

  /* ---------- clocks ---------- */
  var clockEls = $$('[data-tz]');
  function hm(tz, sec) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined, hour12: false }).format(new Date()); } catch (e) { return '--:--'; } }
  function hourIn(tz) { try { return +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date()); } catch (e) { return 12; } }
  function tick() {
    clockEls.forEach(function (el) {
      var tz = el.getAttribute('data-tz');
      el.textContent = hm(tz, el.hasAttribute('data-sec'));
      var dot = el.parentNode && el.parentNode.querySelector('.dot');
      if (dot) { var h = hourIn(tz); dot.classList.toggle('off', h < 9 || h >= 18); }
    });
  }
  if (clockEls.length) { tick(); setInterval(tick, 1000); }

  /* ---------- reveals ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  $$('.rv,.lines,.imgrv,.route,.chart').forEach(function (el) { if (io && !reduce) io.observe(el); else el.classList.add('in'); });

  /* counters */
  var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, to = +el.getAttribute('data-count'), pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '';
      if (reduce) { el.textContent = pre + to.toLocaleString('en-IN') + suf; return; }
      var t0 = performance.now(), dur = 1800;
      (function step(now) { var p = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 4))); el.textContent = pre + v.toLocaleString('en-IN') + suf; if (p < 1) requestAnimationFrame(step); })(t0);
    });
  }, { threshold: 0.4 }) : null;
  $$('[data-count]').forEach(function (el) { if (cio && !reduce) el.textContent = (el.getAttribute('data-pre') || '') + '0' + (el.getAttribute('data-suf') || ''); cio ? cio.observe(el) : (el.textContent = (el.getAttribute('data-pre') || '') + (+el.getAttribute('data-count')).toLocaleString('en-IN') + (el.getAttribute('data-suf') || '')); });


  /* ---------- background films ---------- */
  function initLocal(f) {
    var v = $('video', f), sec = f.parentNode, btn = $('[data-filmctl]', sec), cap = $('.film-cap', sec), caps = [];
    try { caps = JSON.parse(f.getAttribute('data-caps')) || []; } catch (e) {}
    var conn = navigator.connection || {}, hd = innerWidth >= 1100 && !conn.saveData && !/2g/.test(conn.effectiveType || '');
    var user = false, wantPlay = !reduce, started = false, ci = -1;
    var mob = f.getAttribute('data-mob') && innerWidth < 768 && innerHeight > innerWidth;
    if (mob) { try { caps = JSON.parse(f.getAttribute('data-mcaps')) || caps; } catch (e) {} var pp = $('.film-p', f); if (pp) { pp.removeAttribute('srcset'); pp.src = f.getAttribute('data-mposter'); } }
    function setBtn() { if (!btn) return; var p = !v.paused; sec.classList.toggle('film-paused', !p); btn.setAttribute('aria-label', p ? 'Pause background film' : 'Play background film'); }
    function start() {
      if (started) return; started = true;
      v.src = mob ? f.getAttribute(/(^|-)([23])g$/.test(conn.effectiveType || '') && f.getAttribute('data-mobsd') ? 'data-mobsd' : 'data-mob') : f.getAttribute(hd ? 'data-hd' : 'data-sd'); v.load();
    }
    function play() { start(); var pr = v.play(); if (pr && pr.catch) pr.catch(function () { setBtn(); }); }
    v.addEventListener('playing', function () { f.classList.add('on'); setBtn(); });
    v.addEventListener('pause', setBtn);
    v.addEventListener('timeupdate', function () {
      if (!cap || !caps.length) return; var t = v.currentTime, k = 0;
      for (var i = 0; i < caps.length; i++) if (t >= caps[i][0]) k = i;
      if (k !== ci) { ci = k; cap.classList.remove('in'); setTimeout(function () { $('b', cap).textContent = caps[k][1]; $('em', cap).textContent = caps[k][2]; cap.classList.add('in'); }, ci === 0 && !cap.classList.contains('was') ? 0 : 350); cap.classList.add('was'); }
    });
    if (btn) btn.addEventListener('click', function () { user = true; if (v.paused) { wantPlay = true; play(); } else { wantPlay = false; v.pause(); } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (wantPlay) play(); } else if (started && !v.paused) v.pause(); }); }, { rootMargin: '200px 0px' }).observe(f);
    } else if (wantPlay) play();
    if (reduce) { sec.classList.add('film-paused'); if (btn) btn.setAttribute('aria-label', 'Play background film'); }
  }
  /* real drone footage playlist with crossfades; falls back to the local film */
  function playlist(f, clips, fallback) {
    var sec = f.parentNode, btn = $('[data-filmctl]', sec), cap = $('.film-cap', sec), base = $('video', f), shade = $('.film-shade', f);
    function mk() { var v = doc.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.className = 'clip'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; f.insertBefore(v, shade); return v; }
    var V = [mk(), mk()], cur = -1, okAny = false, paused = false, visible = true, dead = false, fails = 0;
    var box = $('.chaps', sec);
    if (box) { box.style.setProperty('--n', clips.length); box.innerHTML = clips.map(function (c, i) { return '<button class="chap" type="button" role="tab" data-chap="' + i + '"><b>' + c[3] + '</b><small>' + c[4] + '</small><i><u></u></i></button>'; }).join(''); }
    var chs = $$('.chap', sec), jumpTo = -1;
    var GR = { day: 'brightness(1.17) contrast(1.03) saturate(1.16)', dusk: 'brightness(1.1) contrast(1.04) saturate(1.22)', night: 'brightness(1) contrast(1.16) saturate(1.25)' };
    function setChap(i) { chs.forEach(function (c, k) { c.classList.toggle('on', k === i); c.classList.toggle('done', k < i); c.setAttribute('aria-selected', k === i ? 'true' : 'false'); var u = $('u', c); if (u && k !== i) u.style.transform = k < i ? 'scaleX(1)' : 'scaleX(0)'; }); }
    chs.forEach(function (c, k) { c.addEventListener('click', function () { if (dead || cur < 0) return; var nv = V[1 - cur]; jumpTo = k; nv._jump = true; load(nv, k, clips.length); }); });
    function setBtn() { sec.classList.toggle('film-paused', paused); if (btn) btn.setAttribute('aria-label', paused ? 'Play background film' : 'Pause background film'); }
    function setCap(c) { if (!cap) return; cap.classList.remove('in'); setTimeout(function () { $('b', cap).textContent = c[3]; $('em', cap).textContent = c[4]; cap.classList.add('in'); }, 320); }
    function giveUp() { if (dead) return; dead = true; V.forEach(function (v) { v.removeAttribute('src'); v.remove(); }); fallback(); }
    function load(v, i, tries) {
      if (dead) return; if (tries <= 0) { if (!okAny) giveUp(); return; }
      var c = clips[i]; v._i = i; v._ready = false; v._due = false;
      v.onerror = function () { fails++; load(v, (i + 1) % clips.length, tries - 1); };
      v.onloadedmetadata = function () { try { v.currentTime = c[1]; } catch (e) {} };
      v.oncanplay = function () { if (v._ready) return; v._ready = true; if ((cur < 0 || v._jump) && !paused && visible) { v._jump = false; show(v); } };
      v.src = innerWidth < 1100 ? c[0].replace('map-1080', 'map-720').replace('bk-1080', 'bk-720') : c[0]; v.load();
    }
    function show(v) {
      if (dead) return;
      var old = cur >= 0 ? V[cur] : null; cur = V.indexOf(v); v._due = false; v.loop = false;
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.classList.add('on'); if (old) old.classList.remove('on');
      v.style.filter = GR[clips[v._i][6]] || 'none'; sec.setAttribute('data-tone', clips[v._i][6] || 'night'); f.classList.add('on', 'clips'); sec.classList.add('chaps-on'); okAny = true; setCap(clips[v._i]); setChap(v._i); setBtn();
      var nv = V[1 - cur];
      setTimeout(function () { if (old) old.pause(); load(nv, (v._i + 1) % clips.length, clips.length); }, 1500);
    }
    V.forEach(function (v) {
      v.addEventListener('timeupdate', function () {
        if (dead || V[cur] !== v || paused) return;
        var c = clips[v._i], end = Math.min(c[1] + c[2], (v.duration || 1e9) - 0.25);
        if (chs[v._i]) { var u = $('u', chs[v._i]); if (u) u.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (v.currentTime - c[1]) / Math.max(0.1, end - c[1]))).toFixed(3) + ')'; }
        if (v.currentTime >= end - 1.3) v._due = true;
        if (v._due) { var nv = V[1 - cur]; if (nv._ready) show(nv); else if (v.duration && v.currentTime >= v.duration - 0.4) { try { v.currentTime = c[1]; } catch (e) {} } }
      });
    });
    if (btn) btn.addEventListener('click', function () { paused = !paused; var v = V[cur]; if (v) { if (paused) v.pause(); else v.play(); } setBtn(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; var v = V[cur]; if (!v) return; if (visible && !paused) v.play(); else v.pause(); }); }, { rootMargin: '120px 0px' }).observe(f);
    setTimeout(function () { if (!okAny) giveUp(); }, 15000);
    load(V[0], 0, clips.length);
  }
  $$('[data-film]').forEach(function (f) {
    var clips = null; try { clips = JSON.parse(f.getAttribute('data-clips') || 'null'); if (f.getAttribute('data-mclips') && innerWidth < 768 && innerHeight > innerWidth) clips = JSON.parse(f.getAttribute('data-mclips')); } catch (e) {}
    var conn = navigator.connection || {};
    if (clips && clips.length && !reduce && !conn.saveData) playlist(f, clips, function () { initLocal(f); });
    else initLocal(f);
  });

  /* ---------- smooth scrolling (Lenis) ---------- */
  var lenis = null;
  if (window.Lenis && !reduce && fine) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true }); window.__lenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    window.MAPLenis = lenis;
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href'); if (id.length < 2) return; var t; try { t = doc.querySelector(id); } catch (x) { return; } if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: -((top && top.offsetHeight) || 80) - 12, duration: 1.4 }); if (history.pushState) history.pushState(null, '', id);
    });
    new MutationObserver(function () { var lock = body.classList.contains('mm-open') || body.classList.contains('pal-open'); if (lock) lenis.stop(); else lenis.start(); }).observe(body, { attributes: true, attributeFilter: ['class'] });
    $$('.pal ul, .ask-log, .mm, .ask-p').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
  }

  /* ---------- scroll-linked depth: hero drift and image parallax ---------- */
  if (!reduce) {
    var heroIn = $('.hero-film .hero-in'), heroFilm = $('.hero-film .film');
    var pars = $$('.par img, .split .ph img, .feature .ph img, .case-h .ph img, .ph-hero > img');
    var tick2 = false;
    function depth() {
      tick2 = false; var y = scrollY, H = innerHeight;
      if (heroIn && y < H * 1.2) { heroIn.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)'; heroIn.style.opacity = Math.max(0, 1 - y / (H * 0.85)).toFixed(3); if (heroFilm) heroFilm.style.transform = 'scale(' + (1 + y * 0.00012).toFixed(4) + ')'; }
      pars.forEach(function (im) { var r = im.parentNode.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return; var p = (r.top + r.height / 2 - H / 2) / H; im.style.setProperty('--py', (p * -7).toFixed(2) + '%'); });
    }
    addEventListener('scroll', function () { if (!tick2) { tick2 = true; requestAnimationFrame(depth); } }, { passive: true });
    depth();
  }
  /* parallax bands */
  var bands = $$('.band>img');
  if (bands.length && !reduce) {
    var ticking = false;
    addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        bands.forEach(function (img) { var r = img.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; img.style.transform = 'translate3d(0,' + (p * -8).toFixed(2) + '%,0)'; });
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- cursor + magnetic ---------- */
  if (fine && !reduce) {
    var dot = doc.createElement('div'), ring = doc.createElement('div'), lab = doc.createElement('span');
    dot.className = 'cur'; ring.className = 'cur-r'; ring.appendChild(lab); dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    body.appendChild(ring); body.appendChild(dot); root.classList.add('cc');
    var x = -99, y = -99, rx = -99, ry = -99, run = 0, mag = null;
    function loop() { rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)'; run = Math.abs(x - rx) + Math.abs(y - ry) > 0.3 ? requestAnimationFrame(loop) : 0; }
    addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY; dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (!root.classList.contains('cc-on')) { rx = x; ry = y; root.classList.add('cc-on'); }
      if (!run) run = requestAnimationFrame(loop);
      var b = e.target.closest && e.target.closest('.btn');
      if (mag && mag !== b) { mag.style.removeProperty('--mx'); mag.style.removeProperty('--my'); }
      mag = b;
      if (b) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((x - r.left - r.width / 2) * 0.18).toFixed(1) + 'px'); b.style.setProperty('--my', ((y - r.top - r.height / 2) * 0.25).toFixed(1) + 'px'); }
    }, { passive: true });
    addEventListener('mouseover', function (e) {
      var t = e.target; if (!t.closest) return;
      var view = t.closest('[data-cursor]'), txt = t.closest('input,textarea'), link = !view && !txt && t.closest('a,button,select,label,summary,[role=button],canvas');
      root.classList.toggle('cc-view', !!view); root.classList.toggle('cc-text', !!txt); root.classList.toggle('cc-link', !!link);
      if (view) lab.textContent = view.getAttribute('data-cursor');
    });
    doc.addEventListener('mouseleave', function () { root.classList.remove('cc-on'); });
    addEventListener('mousedown', function () { root.classList.add('cc-down'); });
    addEventListener('mouseup', function () { root.classList.remove('cc-down'); });
  }

  /* ---------- command palette ---------- */
  var pal = $('.pal'), pin = pal && $('input', pal), plist = pal && $('ul', pal), idx = window.MAP_INDEX || [], sel = 0;
  function render(q) {
    q = (q || '').toLowerCase().trim();
    var res = idx.filter(function (r) { return !q || (r.t + ' ' + r.k + ' ' + r.c).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
    sel = 0;
    plist.innerHTML = res.map(function (r, i) { return '<li><a href="' + r.u + '"' + (i === 0 ? ' class="act"' : '') + '>' + r.t + '<span>' + r.c + '</span></a></li>'; }).join('') || '<li><a href="contact.html">No match: ask our team<span>Contact</span></a></li>';
  }
  function openPal() { if (!pal) return; pal.classList.add('on'); render(''); pin.value = ''; setTimeout(function () { pin.focus(); }, 30); }
  function closePal() { pal && pal.classList.remove('on'); }
  $$('[data-palette]').forEach(function (b) { b.addEventListener('click', openPal); });
  doc.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal && pal.classList.contains('on') ? closePal() : openPal(); }
    if (!pal || !pal.classList.contains('on')) return;
    var items = $$('a', plist);
    if (e.key === 'Escape') closePal();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach(function (a, i) { a.classList.toggle('act', i === sel); }); items[sel] && items[sel].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && items[sel]) { e.preventDefault(); items[sel].click(); }
  });
  if (pal) { pin.addEventListener('input', function () { render(pin.value); }); pal.addEventListener('click', function (e) { if (e.target === pal) closePal(); }); }

  /* ---------- globes ---------- */
  var nodes = window.MAP_CORRIDORS || [];
  $$('[data-globe]').forEach(function (wrap) {
    var cv = $('canvas', wrap); if (!cv || !window.MAPGlobe) return;
    var g = window.MAPGlobe(cv, { intro: wrap.hasAttribute('data-intro'), nodes: nodes, startLon: +wrap.getAttribute('data-start') || 40, tilt: +wrap.getAttribute('data-tilt') || 18, labels: wrap.getAttribute('data-labels') !== 'off', spin: wrap.hasAttribute('data-still') ? 0 : 0.0009 });
    wrap._globe = g;
  });
  /* thesis steps drive the sticky photograph */
  var tp = $('.thesis .tphoto');
  if (tp && 'IntersectionObserver' in window) {
    var pics = $$('img', tp), tl = $('.tlabel', tp);
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.step').forEach(function (s) { s.classList.toggle('on', s === e.target); });
        var i = +e.target.getAttribute('data-i'), c = nodes[i];
        pics.forEach(function (p, k) { p.classList.toggle('on', k === i); });
        if (c && tl) { tl.querySelector('.tn').textContent = '0' + (i + 1); tl.querySelector('strong').textContent = c.label; tl.querySelector('em').textContent = c.name; }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    $$('.step').forEach(function (s) { sio.observe(s); });
  }

  /* ---------- ledger filters ---------- */
  var led = $('.ledger');
  if (led) {
    var state = { type: 'All', sector: 'All', region: 'All' };
    function apply() {
      var n = 0;
      $$('.tomb', led).forEach(function (t) {
        var ok = (state.type === 'All' || t.dataset.type === state.type) && (state.sector === 'All' || t.dataset.sector === state.sector) && (state.region === 'All' || t.dataset.region.indexOf(state.region) > -1);
        t.classList.toggle('hide', !ok); if (ok) n++;
      });
      var c = $('.filters .count'); if (c) c.textContent = n + ' mandate' + (n === 1 ? '' : 's');
    }
    $$('.filters .chip').forEach(function (ch) { ch.addEventListener('click', function () { $$('.filters .chip').forEach(function (x) { x.setAttribute('aria-pressed', x === ch); }); state.type = ch.dataset.v; apply(); }); });
    $$('.filters select').forEach(function (s) { s.addEventListener('change', function () { state[s.name] = s.value; apply(); }); });
    apply();
  }

  /* ---------- pathfinder ---------- */
  var pf = $('.pf');
  if (pf && window.MAP_PF) {
    var Q = window.MAP_PF.questions, A = {}, qi = 0;
    var qbox = $('.q', pf), out = $('.out .res', pf);
    function showQ() {
      var q = Q[qi];
      var opts = q.opts.filter(function (o) { return !o.when || o.when.indexOf(A.who) > -1; });
      qbox.innerHTML = '<div class="bar"><i style="width:' + ((qi) / Q.length * 100) + '%"></i></div><div class="qn">Question ' + (qi + 1) + ' of ' + Q.length + '</div><h3>' + q.q + '</h3><div class="opts">' +
        opts.map(function (o) { return '<button class="opt" type="button" data-v="' + o.v + '" aria-pressed="' + (A[q.k] === o.v) + '"><span>' + o.t + (o.s ? '<small>' + o.s + '</small>' : '') + '</span><span aria-hidden="true">→</span></button>'; }).join('') +
        '</div><div class="nav2">' + (qi > 0 ? '<button class="back" type="button">← Back</button>' : '<span></span>') + '<span class="coord">Takes about a minute</span></div>';
      $$('.opt', qbox).forEach(function (b) { b.addEventListener('click', function () { A[q.k] = b.dataset.v; if (qi < Q.length - 1) { qi++; showQ(); } else { qi = Q.length; finish(); } }); });
      var bk = $('.back', qbox); if (bk) bk.addEventListener('click', function () { qi--; showQ(); });
    }
    function finish() {
      var r = window.MAP_PF.route(A);
      qbox.innerHTML = '<div class="bar"><i style="width:100%"></i></div><div class="qn">Your route</div><h3>' + r.title + '</h3><p class="lead" style="font-size:1rem">' + r.why + '</p><div class="opts">' + r.services.map(function (s) { return '<a class="opt" href="' + s.u + '"><span>' + s.t + '<small>' + s.d + '</small></span><span aria-hidden="true">→</span></a>'; }).join('') + '</div><div class="nav2"><button class="back" type="button">↺ Start again</button><span></span></div>';
      $('.back', qbox).addEventListener('click', function () { A = {}; qi = 0; showQ(); out.innerHTML = '<p class="empty">Answer five quick questions and your indicative route to capital appears here.</p>'; });
      var q = encodeURIComponent(r.title + ' | ' + Object.keys(A).map(function (k) { return k + ': ' + A[k]; }).join(', '));
      out.innerHTML = '<div class="eyebrow">Indicative route</div><h4>' + r.title + '</h4><ol class="path">' + r.stages.map(function (s, i) { return '<li><i>0' + (i + 1) + '</i><span><b>' + s[0] + '</b>' + s[1] + '</span></li>'; }).join('') + '</ol><p class="fine">Indicative only. Timelines depend on the business, documentation, market conditions and approvals.</p><div class="btns" style="margin-top:20px"><a class="btn gold" href="contact.html?route=' + q + '">Send this route to our team <span class="ar">→</span></a></div>';
      var pg = $('.out [data-globe]', pf); if (pg && pg._globe) { var ci = r.corridor; var c = nodes[ci]; if (c) pg._globe.focus((c.lon + 55.27) / 2 + 8, ci, 20); }
    }
    showQ();
  }

  /* ---------- enquiry (deal room) ---------- */
  var form = $('form.enq');
  if (form) {
    var steps = $$('.fstep', form), si = 0, bars = $$('.stepper span', form);
    var params = new URLSearchParams(location.search);
    if (params.get('route')) { var m = $('textarea[name=message]', form); if (m) m.value = 'Pathfinder route: ' + params.get('route') + '\n\n'; }
    if (params.get('type')) { var ts = $('select[name=type]', form); if (ts) ts.value = params.get('type'); }
    if (params.get('ref')) { var m3 = $('textarea[name=message]', form); if (m3 && !m3.value) m3.value = 'Regarding: ' + params.get('ref').slice(0, 120) + '\n\n'; }
    if (params.get('score')) { var m2 = $('textarea[name=message]', form); if (m2 && !m2.value) m2.value = 'IPO Readiness Scorecard result: ' + params.get('score').replace(/[^0-9]/g, '') + '/100\n\n'; }
    function go(i) { si = i; steps.forEach(function (s, k) { s.classList.toggle('on', k === i); }); bars.forEach(function (b, k) { b.classList.toggle('on', k <= i); }); }
    function valid(step) { var ok = true; $$('[required]', step).forEach(function (f) { if (!f.checkValidity()) { ok = false; f.reportValidity(); } }); return ok; }
    $$('[data-next]', form).forEach(function (b) { b.addEventListener('click', function () { if (valid(steps[si])) go(si + 1); }); });
    $$('[data-prev]', form).forEach(function (b) { b.addEventListener('click', function () { go(si - 1); }); });
    go(0);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (!valid(steps[si])) return;
      var fd = new FormData(form), msg = $('.formmsg', form.parentNode), btn = $('button[type=submit]', form);
      if (fd.get('_honey')) return;
      btn.disabled = true; btn.firstChild.textContent = 'Sending… ';
      var data = {}; fd.forEach(function (v, k) { data[k] = v; });
      fetch('https://formsubmit.co/ajax/' + form.dataset.to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function () { form.style.display = 'none'; msg.innerHTML = '<b>Thank you.</b> Your enquiry has reached our team. We reply to every serious enquiry, usually within two business days.'; msg.classList.add('on'); })
        .catch(function () {
          var body2 = Object.keys(data).filter(function (k) { return k.charAt(0) !== '_'; }).map(function (k) { return k + ': ' + data[k]; }).join('\n');
          location.href = 'mailto:' + form.dataset.to + '?subject=' + encodeURIComponent('Enquiry: ' + (data.type || 'General')) + '&body=' + encodeURIComponent(body2);
          btn.disabled = false; btn.firstChild.textContent = 'Send enquiry ';
        });
    });
  }
  /* newsletter (footer) */
  $$('form.news').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var em = $('input', f).value; if (!em) return;
      fetch('https://formsubmit.co/ajax/' + f.dataset.to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: em, _subject: 'Meridian Notes subscription' }) }).catch(function () {});
      f.innerHTML = '<span style="padding:14px;font-size:.85rem;color:#E6D3A3">Subscribed. Thank you.</span>';
    });
  });

  /* ---------- Meridian Desk: live exchange sessions ---------- */
  var mks = $$('[data-mk]');
  if (mks.length) {
    var WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    function local(tz) {
      try {
        var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
        return { d: WD[p.weekday], m: (+p.hour % 24) * 60 + (+p.minute) };
      } catch (e) { return null; }
    }
    function mins(t) { var a = t.split(':'); return +a[0] * 60 + +a[1]; }
    function dur(x) { var h = Math.floor(x / 60), m = x % 60; return h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : (h ? h + 'h ' : '') + m + 'm'; }
    function desk() {
      mks.forEach(function (row) {
        var c; try { c = JSON.parse(row.getAttribute('data-mk')); } catch (e) { return; }
        var L = local(c.tz); if (!L) return;
        var st = $('.st', row), now = $('.now', row);
        now.style.left = (L.m / 14.4) + '%';
        var trading = c.d.indexOf(L.d) > -1, state = 'closed', txt = '';
        var ss = c.s.map(function (x) { return [mins(x[0]), mins(x[1])]; });
        if (trading) {
          for (var i = 0; i < ss.length; i++) {
            if (L.m >= ss[i][0] && L.m < ss[i][1]) { state = 'open'; txt = 'Open · closes in ' + dur(ss[i][1] - L.m); }
            else if (i > 0 && L.m >= ss[i - 1][1] && L.m < ss[i][0]) { state = 'break'; txt = 'Midday break · resumes in ' + dur(ss[i][0] - L.m); }
          }
        }
        if (state === 'closed') {
          // next session start, scanning up to 8 days ahead
          for (var k = 0; k < 8; k++) {
            var dd = (L.d + k) % 7; if (c.d.indexOf(dd) < 0) continue;
            var start = ss[0][0] + k * 1440;
            if (start > L.m) { txt = 'Closed · opens in ' + dur(start - L.m); break; }
          }
        }
        row.setAttribute('data-state', state);
        st.innerHTML = '<i class="dot"></i><em>' + txt + '</em>';
      });
    }
    desk(); setInterval(desk, 20000);
  }

  /* ---------- text scramble on coordinates and eyebrows ---------- */
  if (false) {
    var GLY = '0123456789°·/\\-_<>ABCDEFHKMNPRSTXZ';
    var scr = $$('.coord, .eyebrow').filter(function (el) { return !el.children.length && el.textContent.trim().length > 3 && !el.closest('.pre, .mm'); });
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; sio.unobserve(e.target);
        var el = e.target, fin = el.textContent, len = fin.length, t0 = 0, D = 700 + len * 12;
        el.style.minWidth = el.offsetWidth + 'px';
        function f(t) {
          if (!t0) t0 = t; var p = Math.min(1, (t - t0) / D), out = '';
          for (var i = 0; i < len; i++) { var ch = fin[i]; out += (ch === ' ' || i / len < p * 1.15 - 0.15) ? ch : GLY[(Math.random() * GLY.length) | 0]; }
          el.textContent = p < 1 ? out : fin; if (p < 1) requestAnimationFrame(f); else el.style.minWidth = '';
        }
        setTimeout(function () { requestAnimationFrame(f); }, 180);
      });
    }, { threshold: 0.6 });
    scr.forEach(function (el) { sio.observe(el); });
  }

  /* ---------- Ask MAP concierge ---------- */
  var ASK = window.MAP_ASK;
  if (ASK && !doc.documentElement.getAttribute('dir')) {
    var wrap = doc.createElement('div'); wrap.className = 'ask';
    wrap.innerHTML = '<button class="ask-b" type="button" aria-expanded="false" aria-controls="askp"><i class="ask-d" aria-hidden="true"></i><span>Ask MAP</span></button>' +
      '<div class="ask-p" id="askp" role="dialog" aria-label="Ask MAP guided assistant"><div class="ask-h"><div><b>Ask MAP</b><small>Guided assistant · points you to the right place</small></div><button type="button" class="ask-x" aria-label="Close">×</button></div>' +
      '<div class="ask-log" aria-live="polite"></div><div class="ask-chips"></div><form class="ask-f"><label class="sr" for="askq">Your question</label><input id="askq" autocomplete="off" placeholder="Ask a question…"><button type="submit" aria-label="Send">→</button></form>' +
      '<p class="ask-n">Automated guidance, not advice. For anything specific, <a href="contact.html">talk to the team</a>.</p></div>';
    body.appendChild(wrap);
    var ab = $('.ask-b', wrap), ap = $('.ask-p', wrap), log = $('.ask-log', wrap), chipsBox = $('.ask-chips', wrap), af = $('.ask-f', wrap), aq = $('#askq', wrap);
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function say(who, html) { if (who === 'me') chipsBox.classList.add('mini'); var d = doc.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; }
    function reply(it) {
      var typing = doc.createElement('div'); typing.className = 'msg bot typing'; typing.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(typing); log.scrollTop = log.scrollHeight;
      setTimeout(function () { typing.remove(); say('bot', '<p>' + it.a + '</p><div class="ask-l">' + it.links.map(function (l) { return '<a href="' + l[1] + '">' + l[0] + ' →</a>'; }).join('') + '</div>'); }, reduce ? 0 : 650);
    }
    function match(q) {
      var s = q.toLowerCase(), best = null, bs = 0;
      ASK.forEach(function (it) { var sc = 0; it.kw.forEach(function (k) { if (s.indexOf(k) > -1) sc += k.length > 4 ? 2 : 1; }); if (sc > bs) { bs = sc; best = it; } });
      return best;
    }
    function chips() { chipsBox.innerHTML = ASK.slice(0, 8).map(function (it) { return '<button type="button" data-ask="' + it.id + '">' + it.chip + '</button>'; }).join(''); }
    var started = false;
    function open(o) {
      wrap.classList.toggle('on', o); ab.setAttribute('aria-expanded', o ? 'true' : 'false');
      if (o && !started) { started = true; say('bot', '<p>Welcome to Meridian Alpha Partners. What would you like to do? Pick a topic or type a question.</p>'); chips(); }
      if (o && fine) setTimeout(function () { aq.focus(); }, 250);
    }
    ab.addEventListener('click', function () { open(!wrap.classList.contains('on')); });
    $('.ask-x', wrap).addEventListener('click', function () { open(false); ab.focus(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('on')) open(false); });
    chipsBox.addEventListener('click', function (e) { var b = e.target.closest('[data-ask]'); if (!b) return; var it = ASK.filter(function (x) { return x.id === b.getAttribute('data-ask'); })[0]; say('me', '<p>' + esc(it.chip) + '</p>'); reply(it); });
    af.addEventListener('submit', function (e) {
      e.preventDefault(); var q = aq.value.trim(); if (!q) return; aq.value = ''; say('me', '<p>' + esc(q) + '</p>');
      var it = match(q);
      if (it) reply(it); else reply({ a: 'I could not match that to a topic. The team can answer it directly, or you can search the whole site.', links: [['Start a conversation', 'contact.html'], ['Capital Lexicon', 'lexicon.html']] });
    });
  }

  /* ---------- v9: statement word fill ---------- */
  $$('[data-stmt]').forEach(function (el) {
    var ws = $$('span', el);
    if (reduce) { ws.forEach(function (w) { w.style.opacity = 1; }); return; }
    function upd() { var r = el.getBoundingClientRect(), H = innerHeight; var p = (H * 0.85 - r.top) / (r.height + H * 0.45); p = Math.max(0, Math.min(1, p)); var n = p * ws.length; ws.forEach(function (w, i) { var o = Math.max(0, Math.min(1, n - i)); w.style.opacity = (0.16 + o * 0.84).toFixed(3); w.style.color = o > 0.98 ? '' : ''; }); }
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  });

  /* ---------- v10: horizontal rails (pinned on desktop, swipe on touch) ---------- */
  $$('.rail-wrap').forEach(function (w) {
    var r = $('[data-rail]', w), bar = $('[data-rail-bar]', w), sec = w.closest('section');
    var mq = matchMedia('(min-width:1000px) and (pointer:fine)');
    var pinned = false, travel = 0, stick = null, x = 0;
    function step() { var c = r.querySelector('.rc'); return c ? c.getBoundingClientRect().width + 20 : 400; }
    function setBar(p) { if (!bar) return; var vis = pinned ? (r.clientWidth / (r.clientWidth + travel)) : (r.clientWidth / r.scrollWidth); var wpc = Math.max(12, vis * 100); bar.style.width = wpc + '%'; bar.style.left = (p * (100 - wpc)) + '%'; }
    function nativeUpd() { var m = r.scrollWidth - r.clientWidth; setBar(m > 0 ? r.scrollLeft / m : 0); }
    function measure() {
      if (!pinned) return;
      r.style.transform = 'none';
      var last = r.lastElementChild; travel = last ? Math.max(0, last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(r).paddingLeft) - r.clientWidth) : 0;
      sec.style.height = (stick.offsetHeight + travel) + 'px';
      pinUpd();
    }
    function prog() { var top = sec.getBoundingClientRect().top; var hdr = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--hdr')) || 80; return travel ? Math.max(0, Math.min(1, (hdr - top) / travel)) : 0; }
    function pinUpd() { if (!pinned) return; var p = prog(); x = -p * travel; r.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; setBar(p); }
    function enablePin() {
      if (pinned || !sec) return; pinned = true;
      stick = doc.createElement('div'); stick.className = 'pin-stick';
      while (sec.firstChild) stick.appendChild(sec.firstChild);
      sec.appendChild(stick); sec.classList.add('pinned-sec'); w.classList.add('pinned');
      measure();
    }
    function disablePin() {
      if (!pinned) return; pinned = false;
      while (stick.firstChild) sec.insertBefore(stick.firstChild, stick); stick.remove(); stick = null;
      sec.classList.remove('pinned-sec'); w.classList.remove('pinned'); sec.style.height = ''; r.style.transform = '';
      nativeUpd();
    }
    function mode() { if (mq.matches && !reduce) enablePin(); else disablePin(); }
    function go(dir) {
      if (pinned) { var p = prog() + dir * (step() / Math.max(1, travel)); p = Math.max(0, Math.min(1, p)); var hdr = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--hdr')) || 80; var y = sec.getBoundingClientRect().top + scrollY - hdr + p * travel; if (window.__lenis) window.__lenis.scrollTo(y, { duration: 0.9 }); else scrollTo({ top: y, behavior: 'smooth' }); }
      else r.scrollBy({ left: dir * step(), behavior: 'smooth' });
    }
    $('[data-rail-prev]', w).addEventListener('click', function () { go(-1); });
    $('[data-rail-next]', w).addEventListener('click', function () { go(1); });
    r.addEventListener('scroll', function () { if (!pinned) nativeUpd(); }, { passive: true });
    addEventListener('scroll', pinUpd, { passive: true });
    addEventListener('resize', function () { mode(); measure(); if (!pinned) nativeUpd(); });
    if (mq.addEventListener) mq.addEventListener('change', mode);
    addEventListener('load', measure);
    // keyboard focus inside a pinned rail: bring the card into view
    r.addEventListener('focusin', function (e) { if (!pinned) return; var c = e.target.closest('.rc'); if (!c) return; var idx = [].indexOf.call(r.children, c); var p = Math.max(0, Math.min(1, (idx * step()) / Math.max(1, travel))); var hdr = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--hdr')) || 80; scrollTo(0, sec.getBoundingClientRect().top + scrollY - hdr + p * travel); });
    mode(); nativeUpd();
  });

  /* ---------- v9: ecosystem constellation ---------- */
  $$('.eco').forEach(function (eco) {
    var box = $('.eco-box', eco), cv = $('.eco-cv', eco), ctx = cv.getContext('2d'), nodes = $$('.eco-n', eco), cards = $$('.eco-c', eco);
    var active = 0, W = 0, H = 0, cx = 0, cy = 0, rx = 0, ry = 0, dpr = Math.min(2, window.devicePixelRatio || 1), pts = [], vis = true, t0 = performance.now();
    function layout() {
      var b = box.getBoundingClientRect(); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cx = W / 2; cy = H / 2; var sm = W < 560; rx = W * (sm ? 0.36 : 0.32); ry = H * (sm ? 0.36 : 0.37);
      pts = nodes.map(function (n) { var a = (+n.getAttribute('data-a')) * Math.PI / 180, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; n.style.left = x + 'px'; n.style.top = y + 'px'; n.classList.toggle('lft', x < cx - 4); return { x: x, y: y }; });
    }
    function curve(a, b, bend) { var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y; return { x: mx - dy * bend, y: my + dx * bend }; }
    function qp(a, c, b, t) { var u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; }
    function draw(now) {
      if (eco.dataset.three) return;
      var t = (now - t0) / 1000; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var C = { x: cx, y: cy };
      // orbits
      ctx.lineWidth = 1;
      [1, 0.62].forEach(function (k, i) { ctx.strokeStyle = 'rgba(201,169,106,' + (i ? 0.1 : 0.18) + ')'; ctx.setLineDash(i ? [2, 6] : []); ctx.beginPath(); ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, Math.PI * 2); ctx.stroke(); });
      ctx.setLineDash([]);
      // glow
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * 0.32); g.addColorStop(0, 'rgba(201,169,106,0.20)'); g.addColorStop(1, 'rgba(201,169,106,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // ring links between neighbours
      pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length], c = curve(p, q, -0.18); ctx.strokeStyle = 'rgba(233,237,244,0.07)'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(c.x, c.y, q.x, q.y); ctx.stroke(); });
      // spokes + particles
      pts.forEach(function (p, i) {
        var on = i === active, c = curve(p, C, i % 2 ? 0.16 : -0.16);
        var gr = ctx.createLinearGradient(p.x, p.y, cx, cy); gr.addColorStop(0, on ? 'rgba(232,203,141,0.9)' : 'rgba(233,237,244,0.16)'); gr.addColorStop(1, on ? 'rgba(232,203,141,0.25)' : 'rgba(233,237,244,0.04)');
        ctx.strokeStyle = gr; ctx.lineWidth = on ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(c.x, c.y, cx, cy); ctx.stroke();
        var n = on ? 7 : 3;
        for (var k = 0; k < n; k++) {
          var tt = ((t * (on ? 0.32 : 0.16) + k / n + i * 0.13) % 1), inward = k % 2 === 0, pos = qp(p, c, C, inward ? tt : 1 - tt);
          var al = Math.sin(tt * Math.PI); ctx.fillStyle = on ? 'rgba(240,214,156,' + (0.95 * al) + ')' : 'rgba(233,237,244,' + (0.5 * al) + ')';
          ctx.beginPath(); ctx.arc(pos.x, pos.y, on ? 2.2 : 1.4, 0, Math.PI * 2); ctx.fill();
        }
      });
      // active ring pulse
      var a = pts[active]; if (a) { var ph = (t % 1.8) / 1.8; ctx.strokeStyle = 'rgba(232,203,141,' + (0.6 * (1 - ph)) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(a.x, a.y, 10 + ph * 26, 0, Math.PI * 2); ctx.stroke(); }
      // core pulse
      var cp = (t % 3) / 3; ctx.strokeStyle = 'rgba(232,203,141,' + (0.35 * (1 - cp)) + ')'; ctx.beginPath(); ctx.arc(cx, cy, 56 + cp * 60, 0, Math.PI * 2); ctx.stroke();
      if (vis && !reduce) requestAnimationFrame(draw);
    }
    function setActive(i) { active = i; eco.dispatchEvent(new CustomEvent('eco:active', { detail: i })); nodes.forEach(function (n, k) { n.classList.toggle('on', k === i); }); cards.forEach(function (c, k) { c.classList.toggle('on', k === i); }); if (reduce) draw(performance.now()); }
    layout(); setActive(0);
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); if (reduce) draw(performance.now()); }).observe(box); else addEventListener('resize', layout);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) setActive(+e.target.getAttribute('data-eco')); }); }, { rootMargin: '-45% 0px -45% 0px' });
      cards.forEach(function (c) { io.observe(c); });
      if (innerWidth < 1000) { io.disconnect(); io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) setActive(+e.target.getAttribute('data-eco')); }); }, { rootMargin: '-58% 0px -30% 0px' }); cards.forEach(function (c) { io.observe(c); }); }
      new IntersectionObserver(function (es) { es.forEach(function (e) { var was = vis; vis = e.isIntersecting; if (vis && !was && !reduce) requestAnimationFrame(draw); }); }).observe(eco);
    }
    nodes.forEach(function (n, k) { n.addEventListener('click', function () { var c = cards[k]; if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); });
    requestAnimationFrame(draw);
    // upgrade to real-time 3D when the section approaches
    if ('IntersectionObserver' in window && !/[?&]no3d/.test(location.search)) {
      var io3 = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; io3.disconnect();
        import('./eco3d.js?v=my1y2jxx').then(function (m) { if (m.mount(eco)) { eco.classList.add('is-3d'); var st = $('.eco-stage', eco); if (st && !$('.eco-hint', st)) { var h = doc.createElement('p'); h.className = 'eco-hint'; h.textContent = (window.MAP_T && window.MAP_T('Drag to turn the network')) || 'Drag to turn the network'; st.appendChild(h); } } }).catch(function () {}); }, { rootMargin: '800px 0px' });
      io3.observe(eco);
    }
  });

  /* ---------- v10: film lightbox ---------- */
  $$('[data-play-film]').forEach(function (b) {
    b.addEventListener('click', function () {
      var mob = innerWidth < 768 && innerHeight > innerWidth;
      var lb = doc.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Film');
      lb.innerHTML = '<button class="lb-x" type="button" aria-label="Close film">×</button><video controls autoplay playsinline preload="auto"></video>';
      var v = $('video', lb); v.src = b.getAttribute(mob ? 'data-play-film-m' : 'data-play-film');
      doc.body.appendChild(lb); requestAnimationFrame(function () { lb.classList.add('on'); });
      if (window.__lenis) window.__lenis.stop();
      function close() { lb.classList.remove('on'); v.pause(); setTimeout(function () { lb.remove(); }, 400); if (window.__lenis) window.__lenis.start(); doc.removeEventListener('keydown', key); b.focus(); }
      function key(e) { if (e.key === 'Escape') close(); }
      $('.lb-x', lb).addEventListener('click', close); lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
      doc.addEventListener('keydown', key); $('.lb-x', lb).focus();
    });
  });

  /* ---------- v10: simple request forms (Client Room) ---------- */
  $$('form.req').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var data = {}; $$('input,select,textarea', f).forEach(function (el) { if (el.name && el.name !== '_honey') data[el.name] = el.value; });
      if ($('[name=_honey]', f).value) return;
      data._subject = 'Client Room access request';
      fetch('https://formsubmit.co/ajax/' + f.dataset.to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) }).catch(function () {});
      f.innerHTML = '<h3 class="d4" style="font-family:var(--serif)">Request received.</h3><p>The mandate lead will confirm your access by email.</p>';
    });
  });

  /* ---------- v12.1: Global markets — one edited film per market (self-hosted) ---------- */
  $$('[data-markets]').forEach(function (stage) {
    var M; try { M = JSON.parse(stage.getAttribute('data-markets')); } catch (e) { return; }
    var sec = stage.closest('.mkts'), tabs = $$('.mk-tab', sec), btn = $('[data-mk-ctl]', sec), poster = $('.mk-poster', stage), shade = $('.mk-shade', stage);
    var elCity = $('[data-mk-city]', sec), elName = $('[data-mk-name]', sec), elEx = $('[data-mk-ex]', sec), elTz = $('[data-mk-tz]', sec), elPlace = $('[data-mk-place]', sec), elTime = $('[data-mk-time]', sec), segs = $('[data-mk-segs]', sec);
    var conn = navigator.connection || {}, noVid = reduce || conn.saveData;
    var small = innerWidth < 1100 || /2g|3g/.test(conn.effectiveType || '');
    function src(m) { return small ? m.film.replace('-1080.', '-720.') : m.film; }
    function mk() { var v = doc.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.className = 'mk-v'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; stage.insertBefore(v, shade); return v; }
    var V = noVid ? [] : [mk(), mk()], cur = -1, mi = 0, started = false, paused = false, visible = false, shotK = -1, want = -1;
    function setMarket(i) {
      mi = i; var m = M[i]; shotK = -1;
      tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); var u = $('u', t); if (u && k !== i) u.style.transform = 'scaleX(0)'; });
      var tb = tabs[i], row = tb && tb.parentNode; if (row && row.scrollWidth > row.clientWidth + 4) { var x = Math.max(0, tb.offsetLeft - (row.clientWidth - tb.offsetWidth) / 2); if (getComputedStyle(row).direction === 'rtl') x = Math.min(0, x - (row.scrollWidth - row.clientWidth)); try { row.scrollTo({ left: x, behavior: 'smooth' }); } catch (e) { row.scrollLeft = x; } }
      sec.classList.add('mk-swap'); setTimeout(function () { if (elCity) elCity.textContent = m.city; if (elName) elName.textContent = m.name; if (elEx) elEx.textContent = m.ex; if (elTz) { elTz.setAttribute('data-tz', m.tz); try { elTz.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: m.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); } catch (e) {} } sec.classList.remove('mk-swap'); }, 280);
      if (segs) segs.innerHTML = m.shots.map(function (c, k) { return '<span data-s="' + k + '"><u></u></span>'; }).join('');
      if (poster && cur < 0) poster.style.backgroundImage = "url('" + m.poster + "')";
      setShot(0, true);
    }
    function setShot(k, now) {
      var m = M[mi]; if (k === shotK || !m.shots[k]) return; shotK = k; var c = m.shots[k];
      sec.setAttribute('data-tone', c[2]);
      if (!elPlace) return; sec.classList.add('mk-shot-out'); setTimeout(function () { elPlace.textContent = c[0]; elTime.textContent = c[1]; sec.classList.remove('mk-shot-out'); }, now ? 0 : 260);
    }
    function progress(t) {
      var m = M[mi], ch = m.chap, k = 0; for (var i = 0; i < ch.length; i++) if (t >= ch[i]) k = i;
      setShot(k);
      if (segs) $$('span', segs).forEach(function (s, j) { var u = $('u', s); if (!u) return; var a = ch[j], b = j + 1 < ch.length ? ch[j + 1] : m.dur; u.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (t - a) / (b - a))).toFixed(3) + ')'; });
      var tb = tabs[mi] && $('u', tabs[mi]); if (tb) tb.style.transform = 'scaleX(' + Math.min(1, t / m.dur).toFixed(3) + ')';
    }
    function load(v, i, g) {
      v._m = i; v._ready = false; v._go = !!g;
      v.oncanplay = function () { if (v._ready) return; v._ready = true; if (v._go) show(v); };
      v.onerror = function () { if (v._go) { v._go = false; setTimeout(function () { go((i + 1) % M.length); }, 400); } };
      v.poster = M[i].poster; v.src = src(M[i]); v.load();
    }
    function show(v) {
      if (paused || !visible) { v._go = true; return; }
      var old = cur >= 0 ? V[cur] : null; cur = V.indexOf(v); v._go = false;
      if (v._m !== mi) setMarket(v._m);
      try { v.currentTime = 0; } catch (e) {}
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.style.transition = 'none'; v.style.transform = 'scale(1)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { v.style.transition = 'opacity 1s var(--ease), transform ' + (M[v._m].dur + 2) + 's linear'; v.style.transform = 'scale(1.06)'; v.classList.add('on'); if (old) old.classList.remove('on'); }); });
      sec.classList.add('mk-live');
      setTimeout(function () { if (old && old !== V[cur]) old.pause(); }, 1100);
    }
    function go(i) {
      if (noVid) { setMarket(i); return; }
      want = i; var nv = cur >= 0 ? V[1 - cur] : V[0];
      if (nv._m === i && nv._ready) { show(nv); return; }
      load(nv, i, true);
    }
    V.forEach(function (v) {
      v.addEventListener('timeupdate', function () {
        if (V[cur] !== v) return; var m = M[v._m], t = v.currentTime;
        progress(t);
        var nv = V[1 - cur], nx = (v._m + 1) % M.length;
        if (t > m.dur * 0.55 && nv._m !== nx) load(nv, nx);          // preload the next market
        if (t >= (v.duration || m.dur) - 0.45 && !paused) { if (nv._m === nx && nv._ready) show(nv); else if (nv._m !== nx) load(nv, nx, true); else nv._go = true; }
      });
      v.addEventListener('ended', function () { if (V[cur] === v && !paused) go((v._m + 1) % M.length); });
    });
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { if (k === mi && cur >= 0) { var v = V[cur]; try { v.currentTime = 0; } catch (e) {} return; } setMarket(k); go(k); }); });
    function setBtn() { sec.classList.toggle('film-paused', paused); if (btn) btn.setAttribute('aria-label', paused ? 'Play market films' : 'Pause market films'); }
    if (btn) btn.addEventListener('click', function () { paused = !paused; var v = V[cur]; if (v) { if (paused) v.pause(); else { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } else if (!paused) V.forEach(function (x) { if (x._go && x._ready) show(x); }); setBtn(); });
    if (noVid && btn) btn.hidden = true;
    setMarket(0);
    function start() { if (started || noVid) return; started = true; go(0); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; if (visible) start(); var v = V[cur]; if (!v) { if (visible) V.forEach(function (x) { if (x._go && x._ready) show(x); }); return; } if (visible && !paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); }); }, { rootMargin: '200px 0px' }).observe(stage);
    else { visible = true; start(); }
    if (noVid) setInterval(function () { if (visible) setMarket((mi + 1) % M.length); }, 7000);
  });

  /* ---------- v13: scroll-led decks and rails. The section holds still while it plays, then the page carries on. ---------- */
  (function () {
    var D = $$('[data-sdeck]'), R = $$('[data-srail]'); if (!D.length && !R.length) return;
    var calm = matchMedia('(prefers-reduced-motion: reduce)'), short = matchMedia('(max-height: 479px)');
    function off() { return calm.matches || short.matches; }
    function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
    var secs = [], raf = 0;
    function pos(s) { var r = s.el.getBoundingClientRect(), d = r.height - s.st.offsetHeight; return { y: -r.top, d: d, p: d > 0 ? -r.top / d : 0, near: r.top < innerHeight * 1.3 && r.bottom > -innerHeight * 0.3 }; }
    function jump(s, p, smooth) { var o = pos(s), top = scrollY - o.y + cl(p, 0, 1) * o.d; if (window.__lenis && smooth !== false) window.__lenis.scrollTo(top, { duration: 0.9 }); else scrollTo({ top: top, behavior: smooth === false || calm.matches ? 'auto' : 'smooth' }); }
    function wake() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick() { raf = 0; var more = false; secs.forEach(function (s) { if (s.off) return; var o = pos(s); if (!o.near) return; if (s.draw(o)) more = true; }); if (more) wake(); }
    // chapter deck: one card at a time, each arriving from the right
    D.forEach(function (el) {
      var st = $('.st', el), b = $$('.sd-list button', el), S = $$('.sd-s', el), bar = $('.pbar i', el), num = $('.pnum', el), n = S.length, cur = -1, x = 0, from = 0, to = 0, t0 = -9e9;
      var ofTxt = (window.MAP_T && window.MAP_T('of')) || 'of';
      function mark(i) { if (i === cur) return; cur = i; b.forEach(function (k, j) { k.setAttribute('aria-selected', j === i ? 'true' : 'false'); k.tabIndex = j === i ? 0 : -1; }); S.forEach(function (k, j) { k.classList.toggle('on', j === i); $$('a', k).forEach(function (a) { a.tabIndex = j === i ? 0 : -1; }); }); if (num) num.textContent = (i + 1) + ' ' + ofTxt + ' ' + n; var L = b[i].parentNode; if (L.scrollWidth > L.clientWidth + 4) { var rtl = getComputedStyle(L).direction === 'rtl', lx = b[i].offsetLeft - 16; if (rtl) lx = Math.min(0, lx - (L.scrollWidth - L.clientWidth)); try { L.scrollTo({ left: lx, behavior: calm.matches ? 'auto' : 'smooth' }); } catch (e) { L.scrollLeft = lx; } } }
      var rtlDir = doc.documentElement.dir === 'rtl' ? -1 : 1;
      function set(v) { S.forEach(function (k, j) { var d = j - v; k.style.transform = 'translate3d(' + (rtlDir * (d > 0 ? Math.min(d, 1) * 100 : Math.max(d, -1) * 24)) + '%,0,0) scale(' + (d < 0 ? 1 + Math.max(d, -1) * 0.04 : 1) + ')'; k.style.visibility = d >= 1 || d <= -1 ? 'hidden' : 'visible'; var im = $('img', k); if (im) im.style.transform = 'translate3d(' + (rtlDir * cl(d, -1, 1) * -12) + '%,0,0) scale(1.18)'; }); }
      var s = { el: el, st: st, draw: function (o) { var want = cl(Math.floor(o.p * n), 0, n - 1), now = performance.now(); if (want !== to) { from = x; to = want; t0 = now; } var q = cl((now - t0) / (680 + 120 * Math.min(3, Math.abs(to - from))), 0, 1); x = from + (to - from) * (1 - Math.pow(1 - q, 3)); set(x); mark(to); if (bar) bar.style.transform = 'scaleX(' + cl(o.p, 0, 1).toFixed(4) + ')'; return q < 1; } };
      function go(i) { if (s.off) { x = to = i; mark(i); set(i); } else jump(s, (i + 0.5) / n); }
      b.forEach(function (k, i) { k.addEventListener('click', function () { go(i); }); k.addEventListener('keydown', function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); var j = (i + d + n) % n; b[j].focus({ preventScroll: true }); go(j); } }); });
      if (!$('.pbar', el) && 0) return;
      s.size = function () { el.classList.toggle('flat', s.off); el.style.height = s.off ? '' : 'calc(' + (n * (innerWidth < 860 ? 58 : 52)) + 'vh + 100svh)'; if (s.off) { x = to = Math.max(0, cur); set(x); } };
      mark(0); set(0); secs.push(s);
    });
    // rails: a row of cards that travels sideways as the page scrolls ("right": cards move left, "left": they move right)
    R.forEach(function (el) {
      var st = $('.st', el), w = $('.sr-w', el), t = $('.sr-trk', el), back = el.getAttribute('data-srail') === 'left', bar = $('.pbar i', el), bt = $$('.gn button', el), Dd = 0, x = null;
      var rtl = doc.documentElement.dir === 'rtl' ? -1 : 1;
      var s = { el: el, st: st, draw: function (o) { var want = (back ? 1 - cl(o.p, 0, 1) : cl(o.p, 0, 1)) * Dd; if (x === null) x = want; x += (want - x) * 0.14; if (Math.abs(want - x) < 0.3) x = want; t.style.transform = 'translate3d(' + (-x * rtl).toFixed(1) + 'px,0,0)'; if (bar) bar.style.transform = 'scaleX(' + (Dd ? (back ? 1 - x / Dd : x / Dd) : 1).toFixed(4) + ')'; return x !== want; } };
      s.size = function () { t.style.transform = ''; w.classList.toggle('free', s.off); el.classList.toggle('flat', s.off); Dd = Math.max(0, t.scrollWidth - w.clientWidth); x = null; el.style.height = s.off ? '' : 'calc(100svh + ' + Math.round(Dd * 1.05) + 'px)'; };
      function step() { var c = t.children[0]; return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || 0) : 300; }
      bt.forEach(function (k, i) { k.addEventListener('click', function () { var d = i ? 1 : -1; if (s.off) w.scrollBy({ left: d * step() * rtl, behavior: calm.matches ? 'auto' : 'smooth' }); else { var o = pos(s); jump(s, cl(o.p, 0, 1) + (back ? -d : d) * step() / Math.max(1, Dd)); } }); });
      t.addEventListener('focusin', function (e) { if (s.off || !e.target.matches(':focus-visible')) return; w.scrollLeft = 0; var c = e.target.closest('.sr-c'), l = c.offsetLeft - (w.clientWidth - c.offsetWidth) / 2, q = cl(l / Math.max(1, Dd), 0, 1); jump(s, back ? 1 - q : q, false); });
      w.addEventListener('scroll', function () { if (!s.off && w.scrollLeft) w.scrollLeft = 0; });
      secs.push(s);
    });
    var W = 0, Hh = 0;
    function size(f) { if (!f && innerWidth === W && Math.abs(innerHeight - Hh) < 130) return; W = innerWidth; Hh = innerHeight; secs.forEach(function (s) { s.off = off(); s.size(); }); wake(); }
    doc.documentElement.classList.add('sc-on'); size(true);
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', function () { size(); }); addEventListener('load', function () { size(true); });
    if (calm.addEventListener) calm.addEventListener('change', function () { size(true); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { size(true); });
    if (window.__lenis && window.__lenis.on) window.__lenis.on('scroll', wake);
  })();

  /* v13.1 MAP mark reveal: scroll scrubs the film */
  (function () {
    var R = doc.querySelector('[data-reveal]'); if (!R) return;
    var v = R.querySelector('video'), beats = R.querySelectorAll('.rv-beats li'), bars = R.querySelectorAll('.rv-bar i');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mob = window.innerWidth < 860 && window.innerHeight > window.innerWidth;
    if (mob) v.poster = v.getAttribute('data-pm');
    if (calm) { R.classList.add('off'); return; }
    var K = [[0, 0], [.16, 1.85], [.23, 1.85], [.27, 2.05], [.38, 3.35], [.44, 3.35], [.47, 3.6], [.57, 4.85], [.62, 4.85], [.65, 5.05], [.88, 7.92], [1, 7.92]];
    var B = [[0, 1.95], [1.95, 3.5], [3.5, 4.95], [4.95, 7.92]];
    var tgt = 0, cur = -1, ready = false, seeking = false, last = -1, src = false;
    function T(p) { for (var i = 1; i < K.length; i++) if (p <= K[i][0]) { var a = K[i - 1], b = K[i], f = (p - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * f; } return 7.92; }
    function load() { if (src) return; src = true; var u = v.getAttribute(mob ? 'data-m' : (window.innerWidth * (window.devicePixelRatio || 1) > 2200 ? 'data-q' : 'data-d'));
      var set = function (x) { v.src = x; v.load(); };
      if (window.fetch && window.URL && URL.createObjectURL) fetch(u).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (bl) { set(URL.createObjectURL(bl)); }).catch(function () { set(u); }); else set(u);
      v.addEventListener('loadeddata', function () { ready = true; var pp = v.play(); if (pp && pp.then) pp.then(function () { v.pause(); }).catch(function () {}); }, { once: true });
      v.addEventListener('seeked', function () { seeking = false; });
    }
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(R);
    function frame() {
      var r = R.getBoundingClientRect(), H = R.offsetHeight - window.innerHeight;
      if (r.bottom > -50 && r.top < window.innerHeight + 50) {
        var p = Math.min(1, Math.max(0, -r.top / (H || 1)));
        R.classList.toggle('go', p > 0.02);
        tgt = T(p);
        var bi = 0; for (var i = 0; i < 4; i++) if (tgt >= B[i][0] - 0.001) bi = i;
        if (bi !== last) { last = bi; beats.forEach(function (li, j) { li.classList.toggle('on', j === bi); li.classList.toggle('past', j < bi); }); }
        bars.forEach(function (b, j) { var f = Math.min(1, Math.max(0, (tgt - B[j][0]) / (Math.min(B[j][1], 7.92) - B[j][0]))); b.style.setProperty('--f', f.toFixed(3)); });
        if (ready && !seeking) { cur = cur < 0 ? tgt : cur + (tgt - cur) * 0.35; if (Math.abs(cur - v.currentTime) > 0.03) { seeking = true; try { v.currentTime = cur; } catch (x) { seeking = false; } } }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
})();
