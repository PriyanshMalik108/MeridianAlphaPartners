// MAP ecosystem — real-time 3D capital network (three.js). Loaded lazily by site.js.
import * as THREE from './three.module.min.js?v=my1oy6m8';

const GOLD = new THREE.Color('#E3C68C');
const GOLD_D = new THREE.Color('#B8925A');
const IVORY = new THREE.Color('#E9EDF4');

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,240,210,.55)'); r.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function mount(eco) {
  const box = eco.querySelector('.eco-box');
  const nodesEl = [...eco.querySelectorAll('.eco-n')];
  const core = eco.querySelector('.eco-core');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  const touch = matchMedia('(pointer: coarse)').matches || innerWidth < 1000;
  try { renderer = new THREE.WebGLRenderer({ antialias: !touch || (devicePixelRatio || 1) < 2, alpha: true, powerPreference: touch ? 'default' : 'high-performance' }); } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  eco.dataset.three = '1';
  const old = box.querySelector('.eco-cv'); if (old) old.style.display = 'none';
  renderer.setPixelRatio(Math.min(touch ? 1.5 : 1.75, devicePixelRatio || 1));
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); eco.dataset.three = ''; eco.classList.remove('is-3d'); renderer.domElement.style.display = 'none'; if (old) old.style.display = ''; });
  renderer.domElement.className = 'eco-gl';
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x071226, 10, 22);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const glow = glowTexture();
  const N = nodesEl.length, R = 3.7;

  // data floor: radial field of points
  {
    const pts = [], col = [];
    for (let r = 0.9; r < 6.2; r += 0.28) {
      const n = Math.floor(r * 18);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r * 0.37;
        pts.push(Math.cos(a) * r, -0.02, Math.sin(a) * r);
        const k = Math.max(0, 1 - r / 6.2) * 0.55;
        col.push(0.55 * k + 0.1, 0.62 * k + 0.12, 0.78 * k + 0.16);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.028, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })));
  }
  // orbits
  const ring = (r, op, dash) => {
    const c = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2).getPoints(200).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const g = new THREE.BufferGeometry().setFromPoints(c);
    const m = dash ? new THREE.LineDashedMaterial({ color: GOLD, transparent: true, opacity: op, dashSize: 0.08, gapSize: 0.16 }) : new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: op });
    const l = new THREE.LineLoop(g, m); if (dash) l.computeLineDistances(); scene.add(l); return l;
  };
  ring(R, 0.32); ring(R * 0.58, 0.18, true); ring(R * 1.32, 0.08, true);

  // core
  const coreGroup = new THREE.Group(); scene.add(coreGroup);
  const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: 0.55 }));
  coreGroup.add(ico);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 32), new THREE.MeshBasicMaterial({ color: 0x0b1b36 }));
  coreGroup.add(inner);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: GOLD, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  coreGlow.scale.set(3.2, 3.2, 1); coreGroup.add(coreGlow);
  coreGroup.position.y = 1.15;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 8), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5 }));
  stem.position.y = 0.575; scene.add(stem);

  // nodes, pillars, arcs, particles
  const nodes = nodesEl.map((el, i) => {
    const a = (+el.dataset.a) * Math.PI / 180;
    const p = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
    const h = 0.55 + ((i * 37) % 5) * 0.18;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), new THREE.MeshBasicMaterial({ color: IVORY, transparent: true, opacity: 0.16 }));
    pillar.position.set(p.x, h / 2, p.z); scene.add(pillar);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(pillar.geometry), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.35 }));
    edges.position.copy(pillar.position); scene.add(edges);
    const top = new THREE.Vector3(p.x, h, p.z);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 20), new THREE.MeshBasicMaterial({ color: IVORY }));
    dot.position.copy(top); scene.add(dot);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: GOLD, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(top); halo.scale.set(1.1, 1.1, 1); scene.add(halo);
    const mid = top.clone().lerp(coreGroup.position, 0.5); mid.y += 1.1;
    const curve = new THREE.QuadraticBezierCurve3(top.clone(), mid, coreGroup.position.clone());
    const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)), new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.14 }));
    scene.add(arc);
    const K = 9, pos = new Float32Array(K * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ size: 0.07, map: glow, color: IVORY, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
    const parts = new THREE.Points(pg, pm); scene.add(parts);
    return { el, top, pillar, edges, dot, halo, arc, curve, parts, pos, K, h };
  });
  // neighbour links on the ring
  nodes.forEach((n, i) => {
    const m = nodes[(i + 1) % N], c = n.top.clone().lerp(m.top, 0.5).multiplyScalar(1.08); c.y = Math.max(n.top.y, m.top.y) + 0.3;
    const cv = new THREE.QuadraticBezierCurve3(n.top, c, m.top);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(40)), new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.07 })));
  });

  let active = 0, W = 1, H = 1, vis = true, mx = 0, my = 0, tmx = 0, tmy = 0, prog = 0;
  const tmp = new THREE.Vector3();
  function size() {
    const b = box.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height);
    renderer.setSize(W, H, false); renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
    cam.aspect = W / H; cam.fov = W < 560 ? 44 : 34; cam.updateProjectionMatrix();
  }
  size();
  new ResizeObserver(size).observe(box);
  box.addEventListener('pointermove', (e) => { const b = box.getBoundingClientRect(); tmx = (e.clientX - b.left) / b.width - 0.5; tmy = (e.clientY - b.top) / b.height - 0.5; });
  box.addEventListener('pointerleave', () => { tmx = tmy = 0; });
  let spin = 0, tspin = 0, dragX = null;
  box.style.touchAction = 'pan-y';
  box.addEventListener('pointerdown', (e) => { dragX = e.clientX; });
  addEventListener('pointermove', (e) => { if (dragX === null) return; tspin += (e.clientX - dragX) / Math.max(200, box.clientWidth) * 3.2; dragX = e.clientX; }, { passive: true });
  addEventListener('pointerup', () => { dragX = null; }); addEventListener('pointercancel', () => { dragX = null; });
  eco.addEventListener('eco:active', (e) => { active = e.detail; });
  const act = nodesEl.findIndex((n) => n.classList.contains('on')); if (act >= 0) active = act;

  function project(v) { tmp.copy(v).project(cam); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H, tmp.z]; }
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    const r = eco.getBoundingClientRect(); prog = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
    spin += (tspin - spin) * 0.08;
    const ang = t * (reduce ? 0.025 : 0.06) + prog * 1.2 + mx * 0.6 + spin;
    const asp = W / H, dist = W < 700 ? 10.5 : (asp < 0.9 ? 19 : asp < 1.3 ? 15.5 : 15), el = (asp < 1.3 ? 6.4 : 5.2) + my * 1.4 - prog * 0.8;
    cam.position.set(Math.sin(ang) * dist, el, Math.cos(ang) * dist);
    cam.lookAt(0, 0.7, 0);
    ico.rotation.y = t * 0.25; ico.rotation.x = t * 0.12;
    coreGlow.material.opacity = 0.45 + Math.sin(t * 1.6) * 0.1;
    nodes.forEach((n, i) => {
      const on = i === active;
      const k = on ? 1 : 0;
      n.arc.material.opacity += ((on ? 0.85 : 0.13) - n.arc.material.opacity) * 0.08;
      n.arc.material.color.lerp(on ? GOLD : IVORY, 0.08);
      n.halo.material.opacity += ((on ? 0.9 : 0) - n.halo.material.opacity) * 0.08;
      n.pillar.material.opacity += ((on ? 0.38 : 0.14) - n.pillar.material.opacity) * 0.08;
      n.pillar.material.color.lerp(on ? GOLD_D : IVORY, 0.08);
      n.edges.material.opacity += ((on ? 0.9 : 0.3) - n.edges.material.opacity) * 0.08;
      n.dot.material.color.lerp(on ? GOLD : IVORY, 0.1);
      n.parts.material.color.lerp(on ? GOLD : IVORY, 0.1);
      n.parts.material.opacity = on ? 0.95 : 0.45;
      const sp = on ? 0.34 : 0.16;
      for (let j = 0; j < n.K; j++) {
        let u = (t * sp + j / n.K + i * 0.11) % 1; if (j % 2) u = 1 - u;
        n.curve.getPoint(u, tmp); n.pos[j * 3] = tmp.x; n.pos[j * 3 + 1] = tmp.y; n.pos[j * 3 + 2] = tmp.z;
      }
      n.parts.geometry.attributes.position.needsUpdate = true;
      const [x, y, z] = project(n.top);
      n.el.style.left = x + 'px'; n.el.style.top = y + 'px';
      n.el.classList.toggle('lft', x < W / 2 - 4); n.el.style.opacity = z > 1 ? 0 : 1;
      n.el.style.zIndex = String(Math.round((1 - z) * 1000));
      void k;
    });
    if (core) { const [cx, cy] = project(coreGroup.position); core.style.left = cx + 'px'; core.style.top = (cy + (W < 560 ? 30 : 62)) + 'px'; }
    renderer.render(scene, cam);
    if (vis) requestAnimationFrame(frame);
  }
  new IntersectionObserver((es) => es.forEach((e) => { const was = vis; vis = e.isIntersecting; if (vis && !was) requestAnimationFrame(frame); }), { rootMargin: '100px' }).observe(eco);
  requestAnimationFrame(frame);
  return true;
}
