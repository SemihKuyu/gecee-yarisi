/* 2027 — iki Three.js bölümünün ortak altyapısı.
   • Görünürlük: bölüm ekranın en az %35'ini kaplayınca oynar, çıkınca döngüsü tamamen durur.
   • Aynı anda yalnızca TEK WebGL döngüsü çalışır (iki bölüm de görünüyorsa büyük görünen).
   • WebGL yoksa ya da bağlam kaybolursa bölüm, çizim kalbi (.gl-still) gösterir.
   Ayarlar js/config.js içindedir; burayı düzenlemen gerekmez. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';

export const CFG = window.CONFIG || {};
export const LABELS = CFG.labels || {};
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SMALL = innerWidth < 768;
export const FONT = '"Cormorant Garamond", Georgia, serif';
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

/* Renkler doğrudan sRGB yazılır; dönüşüm katmanı kapalı. */
THREE.ColorManagement.enabled = false;

export const fontsReady = (() => {
  if (!document.fonts) return Promise.resolve();
  const all = Promise.all([document.fonts.load(`italic 500 60px ${FONT}`, 'ELA çığşöü'), document.fonts.load(`italic 600 60px ${FONT}`, 'ELA'), document.fonts.ready]);
  return Promise.race([all, new Promise(r => setTimeout(r, 4000))]).catch(() => {});
})();

/* ───────── Boyama yardımcıları ─────────
   Çiçek resimleri renksiz hazırlanır: kırmızı kanal = ışık/gölge, yeşil kanal = parlayan uçlar.
   Gerçek renk gölgelendiricide verilir; böylece tek tablo bütün renkler için yeter. */
export function petal(x, L, w, curl, l0, l1, tip = 0, alpha = .94) {
  const n = 16, A = [], B = [], at = t => [L * t, curl * L * t * t];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [px, py] = at(t), [qx, qy] = at(t + .02), m = Math.hypot(qx - px, qy - py) || 1, ww = w * Math.pow(Math.sin(Math.PI * Math.pow(t * .985 + .01, .82)), .85);
    A.push([px - (qy - py) / m * ww, py + (qx - px) / m * ww]); B.unshift([px + (qy - py) / m * ww, py - (qx - px) / m * ww]);
  }
  const c = v => Math.round(clamp(v) * 255), g = x.createLinearGradient(0, 0, L, curl * L);
  g.addColorStop(0, `rgba(${c(l0)},0,0,${alpha})`); g.addColorStop(.6, `rgba(${c(lerp(l0, l1, .72))},${c(tip * .15)},0,${alpha})`); g.addColorStop(1, `rgba(${c(l1)},${c(tip)},0,${alpha * .82})`);
  x.beginPath(); A.concat(B).forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.closePath(); x.fillStyle = g; x.fill();
  x.lineWidth = Math.max(.6, w * .13); x.strokeStyle = `rgba(${c(l1 * 1.15 + .06)},${c(tip * .4)},0,.4)`; x.beginPath(); A.forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.stroke();
  x.strokeStyle = `rgba(${c(l0 * .7)},0,0,.35)`; x.beginPath(); for (let i = 1; i < n - 2; i++) { const [X, Y] = at(i / n); i > 1 ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke();
}
export function atlas(cell, cols, rows, painters) {
  const c = newCanvas(cell * cols, cell * rows), x = c.getContext('2d');
  painters.forEach((fn, i) => { x.save(); x.beginPath(); x.rect(i % cols * cell, Math.floor(i / cols) * cell, cell, cell); x.clip(); x.translate((i % cols + .5) * cell, (Math.floor(i / cols) + .5) * cell); fn(x, cell); x.restore(); });
  return tex(c);
}
export function tex(c) { const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }
export function glowTex(stops, n = 128) { const c = newCanvas(n, n), x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, n, n); return tex(c); }

/* Önceden çarpılmış alfa: dokular ve gölgelendiriciler aynı karışımı kullanır. */
export const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true };
export const ADD = { ...PREMUL, blendDst: THREE.OneFactor };

/* Dokulu düzlem (hale, dolunay, yazı): kameraya hep dik durur. */
export function billboard(map, additive = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    ...(additive ? ADD : PREMUL), depthTest: false, uniforms: { uMap: { value: map }, uO: { value: 1 }, uS: { value: new THREE.Vector2(1, 1) }, uR: { value: 0 } },
    vertexShader: 'uniform vec2 uS; uniform float uR; varying vec2 vUv; void main(){ vUv = vec2(uv.x, 1. - uv.y); vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); vec2 q = position.xy * uS; float c = cos(uR), s = sin(uR); p.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uO; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uMap, vUv) * uO; }',
  }));
  m.frustumCulled = false; m.set = (o, w, h = w) => { m.visible = o > .004; m.material.uniforms.uO.value = o; if (w) m.material.uniforms.uS.value.set(w, h); return m; };
  return m;
}

/* ───────── Tek etkin döngü hakemi ───────── */
const scenes = [];
let current = null;
function arbitrate() {
  const ok = scenes.filter(s => s.ratio >= .35 && s.ready && !s.lost && !document.hidden);
  let best = null; for (const s of ok) if (!best || s.ratio > best.ratio + (best === current ? .04 : 0)) best = s;
  if (best === current) return; const old = current; current = best; if (old) old.stop(); if (best) best.start();
}
document.addEventListener('visibilitychange', arbitrate);

/* ───────── Bölüm ─────────
   build*(ctx) : hazırlık; her yield'de tarayıcıya nefes verir
   resize(ctx) : yerleşim · frame(t, dt, ctx) : tek kare · wrap(t) : zaman sarması
   drive()     : verilirse sahne zamanı buradan gelir (kaydırma); saat (ctx.clock) yine kendi akar */
export function createScene({ id, autoplay = true, still = 0, clear, build, resize, frame, wrap = t => t, drive = null, pauseBtn, replayBtn, onState }) {
  const el = document.getElementById(id), canvas = el && el.querySelector('canvas'); if (!canvas) return null;
  const ctx = { el, canvas, W: 0, H: 0, dpr: 1, ui: 0, clock: 0 }, me = { ratio: 0, ready: false, lost: false, stop, start };
  let renderer, raf = 0, last = 0, t = RM ? still : 0, paused = RM || !autoplay, job = null, near = false, quality = 1, slow = 0;

  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (_) { el.classList.add('no-gl'); el.querySelectorAll('.gl-actions button').forEach(b => { if (b === pauseBtn || b === replayBtn) b.hidden = true; }); return null; }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(clear, 1); ctx.renderer = renderer;

  const label = () => { if (pauseBtn) { pauseBtn.textContent = paused ? LABELS.resume || 'Devam Et' : LABELS.pause || 'Duraklat'; pauseBtn.setAttribute('aria-pressed', String(paused)); } };
  function layout() {
    const r = el.getBoundingClientRect(); if (!me.ready || !r.width || !r.height) return; ctx.W = r.width; ctx.H = r.height;
    ctx.dpr = Math.min(window.devicePixelRatio || 1, 2) * quality; renderer.setPixelRatio(ctx.dpr); renderer.setSize(r.width, r.height, false);
    const ui = el.querySelector('.gl-ui'), u = ui.getBoundingClientRect(); ctx.ui = u.width > r.width * .6 ? r.bottom - u.top : 0;      // alttaki yazı alanı
    resize(ctx); if (me.ready) draw(0);
  }
  function draw(dt) { if (drive) t = drive(); ctx.clock += dt; renderer.clear(); frame(t, dt, ctx); if (onState) onState(t, ctx); }
  function tick(now) {
    raf = requestAnimationFrame(tick); const ms = last ? now - last : 16; last = now; const dt = Math.min(ms / 1000, .05);
    if (!paused) { if (!drive) t = wrap(t + dt); draw(dt); }
    slow = lerp(slow, ms > 42 ? 1 : 0, .02); if (slow > .75 && quality > .6) { quality *= .82; slow = 0; layout(); }                      // zorlanan cihazda çözünürlüğü kademeli düşür
  }
  function start() { if (raf) return; last = 0; draw(0); if (!paused) raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function setPaused(p) { paused = p; label(); if (current === me) { stop(); start(); } }
  function seek(v) { t = wrap(v); if (me.ready) draw(0); }

  /* hazırlık: yaklaşınca, boş anlarda parça parça */
  function prepare() {
    if (me.ready || job) return; job = build(ctx);
    const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 220 }) : f => setTimeout(f, 16);
    const step = () => { let r; try { r = job.next(); } catch (e) { console.warn('[2027] sahne hazırlanamadı:', e); el.classList.remove('hush'); return; }
      if (!r.done) return me.ratio > 0 ? setTimeout(step, 0) : idle(step);
      me.ready = true; layout(); el.classList.add('live'); arbitrate(); };
    fontsReady.then(step);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) { near = true; prepare(); } }, { rootMargin: '170% 0px' }).observe(el);
  new IntersectionObserver(es => { const e = es[es.length - 1], was = me.ratio; me.ratio = e.isIntersecting ? e.intersectionRatio : 0; if (!was && me.ratio && me.ready && current !== me) draw(0); arbitrate(); }, { threshold: [0, .1, .2, .35, .45, .55, .65, .8, 1] }).observe(el);
  let rt = 0; new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (Math.abs(r.width - ctx.W) < 1 && Math.abs(r.height - ctx.H) < 1) return; clearTimeout(rt); rt = setTimeout(layout, Math.abs(r.width - ctx.W) < 1 ? 160 : 30); }).observe(el);

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); me.lost = true; el.classList.remove('live', 'hush'); arbitrate(); });
  canvas.addEventListener('webglcontextrestored', () => { me.lost = false; if (me.ready) { layout(); el.classList.add('live'); } arbitrate(); });

  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  if (replayBtn) replayBtn.addEventListener('click', () => { t = 0; ctx.clock = 0; setPaused(false); });
  label(); scenes.push(me);
  const api = { seek, pause: () => setPaused(true), play: () => setPaused(false), get time() { return t; }, get running() { return !!raf; }, get ready() { return me.ready; }, ctx };
  el.glScene = api; return api;
}

export { THREE };
