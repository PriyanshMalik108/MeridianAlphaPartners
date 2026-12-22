/* Meridian Alpha Partners — Capital Globe.
   A lightweight orthographic dot-globe drawn on canvas 2D: land as dots, the Dubai meridian in gold,
   great-circle corridors with travelling pulses, drag to spin. Pauses off screen; static for reduced motion. */
(function () {
  var D2R = Math.PI / 180;
  function MAPGlobe(canvas, opt) {
    opt = opt || {};
    var ctx = canvas.getContext('2d');
    var land = window.MAP_LAND || new Int16Array(0);
    var n = land.length / 2;
    var LON = new Float32Array(n), CLAT = new Float32Array(n), SLAT = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      LON[i] = land[i * 2] / 10 * D2R;
      var la = land[i * 2 + 1] / 10 * D2R;
      CLAT[i] = Math.cos(la); SLAT[i] = Math.sin(la);
    }
    var hub = opt.hub || { lon: 55.27, lat: 25.19, name: 'Dubai' };
    // real-time day/night: subsolar point (declination from day of year, longitude from UTC time)
    var NIGHT = new Float32Array(n), sunAt = 0;
    function sun() {
      var d = new Date(), start = Date.UTC(d.getUTCFullYear(), 0, 0), doy = (d - start) / 864e5;
      var dec = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10)) * D2R;
      var utcH = d.getUTCHours() + d.getUTCMinutes() / 60;
      var slon = (12 - utcH) * 15 * D2R, sd = Math.sin(dec), cd = Math.cos(dec);
      for (var i = 0; i < n; i++) {
        var c = SLAT[i] * sd + CLAT[i] * cd * Math.cos(LON[i] - slon);
        NIGHT[i] = c < -0.08 ? 1 : c < 0.08 ? (0.08 - c) / 0.16 : 0;
      }
      sunAt = Date.now();
    }
    sun();
    var intro = opt.intro && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0 : 1, introT0 = performance.now();
    var nodes = opt.nodes || [];
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rot = (opt.startLon != null ? opt.startLon : hub.lon - 15) * D2R; // centre longitude
    var tilt = (opt.tilt != null ? opt.tilt : 18) * D2R;                  // view latitude
    var target = null, vel = opt.spin == null ? 0.0009 : opt.spin, dragging = false, lastX = 0, lastY = 0, inertia = 0;
    var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1, running = false, visible = true, raf = 0, t0 = performance.now();
    var showLabels = opt.labels !== false;
    var active = null; // highlighted corridor index

    // arcs: precompute great-circle samples between hub and each node
    function gc(a, b, steps) {
      var la1 = a.lat * D2R, lo1 = a.lon * D2R, la2 = b.lat * D2R, lo2 = b.lon * D2R;
      var p1 = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)];
      var p2 = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
      var dot = p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2];
      var om = Math.acos(Math.max(-1, Math.min(1, dot))), so = Math.sin(om) || 1, out = [];
      for (var s = 0; s <= steps; s++) {
        var f = s / steps, A = Math.sin((1 - f) * om) / so, B = Math.sin(f * om) / so;
        var x = A * p1[0] + B * p2[0], y = A * p1[1] + B * p2[1], z = A * p1[2] + B * p2[2];
        var h = 1 + Math.sin(f * Math.PI) * (0.08 + om * 0.06); // lift
        out.push([x * h, y * h, z * h]);
      }
      return out;
    }
    var arcs = nodes.map(function (nd) { return gc(hub, nd, 64); });

    function size() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
      canvas.width = W; canvas.height = H;
      R = Math.min(W, H) * 0.42; cx = W / 2; cy = H / 2;
    }
    // project a unit-sphere xyz (world) into screen space; returns [sx, sy, depth]
    function projXYZ(x, y, z) {
      // rotate around z by -rot (longitude), then around y by tilt
      var cr = Math.cos(-rot), sr = Math.sin(-rot);
      var x1 = x * cr - y * sr, y1 = x * sr + y * cr, z1 = z;
      var ct = Math.cos(tilt), st = Math.sin(tilt);
      var x2 = x1 * ct + z1 * st, z2 = -x1 * st + z1 * ct;
      // view: depth = x2, screen x = y1, screen y = -z2
      return [cx + y1 * R, cy - z2 * R, x2];
    }
    function projLL(lon, lat) {
      var la = lat * D2R, lo = lon * D2R;
      return projXYZ(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la));
    }

    var gold = '201,169,106', ivory = '233,237,244';
    function draw(now) {
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      if (Date.now() - sunAt > 60000) sun();
      if (intro < 1) { var ip = Math.min(1, (now - introT0) / 1800); intro = 1 - Math.pow(1 - ip, 3); }
      var R0 = R; R = R0 * (0.55 + 0.45 * intro);
      ctx.globalAlpha = Math.min(1, intro * 1.4);
      // atmosphere
      var g = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.25);
      g.addColorStop(0, 'rgba(60,100,170,0.0)'); g.addColorStop(0.35, 'rgba(70,110,180,0.16)'); g.addColorStop(1, 'rgba(70,110,180,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2); ctx.fill();
      // sphere body
      var b = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      b.addColorStop(0, '#16284A'); b.addColorStop(0.7, '#0A1528'); b.addColorStop(1, '#060C19');
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(' + gold + ',0.22)'; ctx.lineWidth = 1 * dpr; ctx.stroke();

      // graticule (faint latitude rings)
      ctx.lineWidth = 0.6 * dpr;
      for (var lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath(); var started = false;
        for (var lo = -180; lo <= 180; lo += 4) {
          var p = projLL(lo, lat);
          if (p[2] > 0) { if (!started) { ctx.moveTo(p[0], p[1]); started = true; } else ctx.lineTo(p[0], p[1]); } else started = false;
        }
        ctx.strokeStyle = 'rgba(' + ivory + ',0.05)'; ctx.stroke();
      }
      // the Meridian through Dubai
      ctx.beginPath(); var st2 = false;
      for (var la2 = -85; la2 <= 85; la2 += 2) {
        var q = projLL(hub.lon, la2);
        if (q[2] > 0) { if (!st2) { ctx.moveTo(q[0], q[1]); st2 = true; } else ctx.lineTo(q[0], q[1]); } else st2 = false;
      }
      ctx.strokeStyle = 'rgba(' + gold + ',0.55)'; ctx.lineWidth = 1.2 * dpr; ctx.stroke();

      // land dots
      var cr = Math.cos(-rot), sr = Math.sin(-rot), ct = Math.cos(tilt), stt = Math.sin(tilt);
      var ds = Math.max(1.2, R / 260) ;
      var buckets = [[], [], [], []], nb = [[], [], [], []];
      for (var i = 0; i < n; i++) {
        var lo2 = LON[i], cl = CLAT[i];
        var x = cl * Math.cos(lo2), y = cl * Math.sin(lo2), z = SLAT[i];
        var x1 = x * cr - y * sr, y1 = x * sr + y * cr;
        var depth = x1 * ct + z * stt;
        if (depth <= 0.02) continue;
        var z2 = -x1 * stt + z * ct;
        var bi = depth > 0.75 ? 3 : depth > 0.5 ? 2 : depth > 0.25 ? 1 : 0;
        if (NIGHT[i] > 0.5) nb[bi].push(cx + y1 * R, cy - z2 * R); else buckets[bi].push(cx + y1 * R, cy - z2 * R);
      }
      var alphas = [0.18, 0.34, 0.52, 0.72];
      for (var k = 0; k < 4; k++) {
        ctx.fillStyle = 'rgba(' + ivory + ',' + alphas[k] + ')';
        var arr = buckets[k], s = ds * (0.75 + k * 0.12);
        for (var j = 0; j < arr.length; j += 2) ctx.fillRect(arr[j] - s / 2, arr[j + 1] - s / 2, s, s);
        ctx.fillStyle = 'rgba(230,190,110,' + (alphas[k] * 1.05) + ')';
        var nr = nb[k];
        for (var j2 = 0; j2 < nr.length; j2 += 2) ctx.fillRect(nr[j2] - s / 2, nr[j2 + 1] - s / 2, s, s);
      }

      // arcs + pulses
      for (var a = 0; a < arcs.length; a++) {
        var pts = arcs[a], on = active == null || active === a;
        ctx.beginPath(); var st3 = false;
        for (var m = 0; m < pts.length; m++) {
          var pp = projXYZ(pts[m][0], pts[m][1], pts[m][2]);
          var vis = pp[2] > -0.05 || Math.hypot(pp[0] - cx, pp[1] - cy) > R;
          if (vis) { if (!st3) { ctx.moveTo(pp[0], pp[1]); st3 = true; } else ctx.lineTo(pp[0], pp[1]); } else st3 = false;
        }
        ctx.strokeStyle = 'rgba(' + gold + ',' + (on ? 0.65 : 0.16) + ')'; ctx.lineWidth = (on && active != null ? 1.8 : 1.1) * dpr; ctx.stroke();
        // pulse
        var ph = ((t * 0.28 + a * 0.17) % 1);
        for (var tr = 0; tr < 6; tr++) {
          var f = ph - tr * 0.012; if (f < 0) continue;
          var idx = Math.floor(f * (pts.length - 1)), P = projXYZ(pts[idx][0], pts[idx][1], pts[idx][2]);
          if (P[2] < -0.05 && Math.hypot(P[0] - cx, P[1] - cy) < R) continue;
          ctx.fillStyle = 'rgba(243,232,203,' + (on ? (0.95 - tr * 0.15) : 0.25) + ')';
          ctx.beginPath(); ctx.arc(P[0], P[1], (2.4 - tr * 0.3) * dpr, 0, Math.PI * 2); ctx.fill();
        }
      }
      // nodes
      ctx.font = (10 * dpr) + 'px Mono, ui-monospace, monospace';
      for (var c = 0; c < nodes.length; c++) {
        var N = projLL(nodes[c].lon, nodes[c].lat);
        if (N[2] <= 0) continue;
        var hl = active === c;
        ctx.fillStyle = 'rgba(' + gold + ',' + (hl ? 1 : 0.85) + ')';
        ctx.beginPath(); ctx.arc(N[0], N[1], (hl ? 3.6 : 2.6) * dpr, 0, Math.PI * 2); ctx.fill();
        var rr = ((t * 0.6 + c * 0.3) % 1);
        ctx.strokeStyle = 'rgba(' + gold + ',' + (0.6 * (1 - rr)) + ')'; ctx.lineWidth = 1 * dpr;
        ctx.beginPath(); ctx.arc(N[0], N[1], (3 + rr * 12) * dpr, 0, Math.PI * 2); ctx.stroke();
        if (showLabels && N[2] > 0.25) {
          ctx.fillStyle = 'rgba(' + ivory + ',' + (hl ? 0.95 : 0.6) + ')';
          ctx.fillText(nodes[c].name.toUpperCase(), N[0] + 8 * dpr, N[1] - 6 * dpr);
        }
      }
      // hub
      var Hh = projLL(hub.lon, hub.lat);
      if (Hh[2] > 0) {
        for (var w = 0; w < 3; w++) {
          var r2 = ((t * 0.5 + w / 3) % 1);
          ctx.strokeStyle = 'rgba(' + gold + ',' + (0.8 * (1 - r2)) + ')'; ctx.lineWidth = 1.2 * dpr;
          ctx.beginPath(); ctx.arc(Hh[0], Hh[1], (4 + r2 * 26) * dpr, 0, Math.PI * 2); ctx.stroke();
        }
        var hg = ctx.createRadialGradient(Hh[0], Hh[1], 0, Hh[0], Hh[1], 14 * dpr);
        hg.addColorStop(0, 'rgba(243,232,203,1)'); hg.addColorStop(1, 'rgba(201,169,106,0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(Hh[0], Hh[1], 14 * dpr, 0, Math.PI * 2); ctx.fill();
        if (showLabels) { ctx.fillStyle = 'rgba(243,232,203,1)'; ctx.font = '600 ' + (11 * dpr) + 'px Mono, monospace'; ctx.fillText('DUBAI', Hh[0] + 10 * dpr, Hh[1] + 16 * dpr); }
      }
      R = R0; ctx.globalAlpha = 1;
    }

    var last = 0;
    function loop(now) {
      raf = 0;
      if (!running) return;
      if (now - last < 15) { raf = requestAnimationFrame(loop); return; }
      last = now;
      if (target != null) {
        var d = ((target - rot + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        rot += d * 0.06; if (Math.abs(d) < 0.002) { rot = target; }
      } else if (!dragging) {
        rot += vel + inertia; inertia *= 0.95;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (running || reduce) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    // interaction
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', function (e) { dragging = true; target = null; lastX = e.clientX; lastY = e.clientY; inertia = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
      var k = 1 / (R / dpr) ; rot -= dx * k; inertia = -dx * k * 0.2;
      tilt = Math.max(-0.2, Math.min(0.9, tilt + dy * k * 0.6));
      if (reduce) draw(performance.now());
    });
    function up() { dragging = false; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

    size(); draw(performance.now());
    var ro = window.ResizeObserver ? new ResizeObserver(function () { size(); draw(performance.now()); }) : null;
    if (ro) ro.observe(canvas);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible && !document.hidden ? start() : stop(); }, { rootMargin: '100px' }).observe(canvas);
    } else start();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : visible && start(); });

    return {
      focus: function (lon, idx, tiltDeg) {
        target = (lon - 8) * D2R; active = idx == null ? null : idx;
        if (tiltDeg != null) tilt = tiltDeg * D2R;
        if (reduce) { rot = target; draw(performance.now()); }
      },
      release: function () { target = null; active = null; },
      redraw: function () { draw(performance.now()); },
    };
  }
  window.MAPGlobe = MAPGlobe;
})();
