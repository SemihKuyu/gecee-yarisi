/* 2027 — Bölüm 7: çiçek bahçesi → kelebekler → dolunay → yaprak portre (~17 sn, sonra canlı kalır).
   0.0 kalp biçimli bahçeye sarmal iniş · 4.5 kelebekler ve dolunay · 7.5 yaprak girdabı portreyi çizer
   12.0 nefes alan dalgalar, konan kelebekler · 14.5 cümle.
   Ayarlar js/config.js içindedir: gardenMode, gardenImage, gardenName, gardenCaption, gardenSubCaption, gardenAutoplay. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';
import { CFG, LABELS, SMALL, TAU, FONT, clamp, lerp, smooth, rng, rgb, newCanvas, petal, atlas, tex, glowTex, PREMUL, ADD, billboard, createScene } from './gl-scene.js';

const $ = s => document.querySelector(s), R = rng(727);
const { sin, cos, abs, min, max, exp, pow, floor, sqrt, PI } = Math, FOV = 42, TANF = Math.tan(FOV / 2 * PI / 180);
/* PORTRE İNCE AYARI: portreyi oluşturan yaprakların, yerlerine oturduklarındaki boy çarpanı.
   1 = eski boy · .70 = %30 daha küçük. Küçüldükçe keskinleşir, .60 altında aralar açılır. */
const PORTRAIT_SCALE = .70;
/* Portredeki yaprak sayısı (masaüstü / mobil): arttıkça ayrıntı artar, telefon daha çok yorulur. */
const PORTRAIT_COUNT = SMALL ? 6400 : 16000;
/* Göz, kaş ve dudak kenarlarının belirginliği: 0 = kapalı · 1 = güçlü. */
const PORTRAIT_DETAIL = .7;
const NAME = String(CFG.gardenName || CFG.heartName || 'ELA').trim() || 'ELA', SUB = String(CFG.gardenSubCaption || '').trim();
if (CFG.gardenCaption != null) $('#gardenCaption').textContent = CFG.gardenCaption;
if (SUB) { $('#gardenSub').textContent = SUB; $('#gardenSub').hidden = false; }
if (LABELS.gardenReplay) $('#gardenReplay').textContent = LABELS.gardenReplay;
if (LABELS.backToTop) $('#gardenTop').textContent = LABELS.backToTop;
$('#gardenStill').textContent = NAME; $('#gardenTop').addEventListener('click', () => $('#topBtn').click());

/* Kalp eğrisi: x ±1, y yaklaşık −1.06…+.93 */
const heartAt = t => [pow(sin(t), 3), (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 16 + .06];

const inside = (x, y) => { let c = false, [px, py] = heartAt(TAU - .001); for (let i = 0; i < 90; i++) { const [qx, qy] = heartAt(i / 90 * TAU); if ((qy > y) !== (py > y) && x < (px - qx) * (y - qy) / (py - qy) + qx) c = !c; px = qx; py = qy; } return c; };

/* ══════════ 1) ÇİÇEK TABLOSU ══════════ */
const COLS = 4, ROWS = 4;
function paint(cell) {
  const ring = (x, n, L, w, curl, l0, l1, tip, off = 0) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i + off + R() * .3) / n * TAU); petal(x, L * lerp(.92, 1.05, R()), w * lerp(.9, 1.1, R()), curl * lerp(.6, 1.3, R()), l0, l1 * lerp(.9, 1.06, R()), tip); x.restore(); } };
  const eye = (x, r, l, h) => { const g = x.createRadialGradient(-r * .2, -r * .2, 0, 0, 0, r); g.addColorStop(0, `rgba(${l},${h},0,1)`); g.addColorStop(.75, `rgba(${l * .7 | 0},${h * .7 | 0},0,1)`); g.addColorStop(1, `rgba(${l * .4 | 0},${h * .3 | 0},0,0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
  const daisy = n => (x, s) => { const S = s * .46; ring(x, n, S, S * .11, .06, .35, .95, .05); ring(x, n - 3, S * .86, S * .10, .06, .45, 1, .08, .5); eye(x, S * .22, 190, 255); };
  const rose = k => (x, s) => { const S = s * .45; x.rotate(k); [[7, 1, .36, .12, .5], [7, .84, .34, .2, .62], [6, .66, .30, .28, .76], [5, .47, .26, .34, .88], [4, .29, .18, .4, 1]].forEach(([n, a, w, l0, l1], i) => { for (let q = 0; q < n; q++) { const A = (q + i * .47) / n * TAU, r = S * a * .5; x.save(); x.rotate(A); x.translate(r * .72, 0); const g = x.createRadialGradient(-r * .5, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${l0 * 160 | 0},0,0,.96)`); g.addColorStop(.72, `rgba(${l1 * 215 | 0},0,0,.96)`); g.addColorStop(.9, `rgba(${l1 * 255 | 0},${20 + i * 10},0,.95)`); g.addColorStop(1, `rgba(${l1 * 235 | 0},0,0,0)`); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r, S * w * 1.5, 0, 0, TAU); x.fill(); x.restore(); } }); };
  const five = (x, s) => { const S = s * .46; for (let i = 0; i < 5; i++) { x.save(); x.rotate(i / 5 * TAU); petal(x, S, S * .37, .04, .4, .95, .04); x.restore(); } for (let i = 0; i < 5; i++) { x.save(); x.rotate((i + .5) / 5 * TAU); petal(x, S * .4, S * .06, 0, .3, .7, .6); x.restore(); } eye(x, S * .13, 230, 255); };
  const mum = (x, s) => { const S = s * .47; for (let i = 0; i < 66; i++) { const u = i / 66; x.save(); x.rotate(i * 2.39996); petal(x, S * (1 - u * .84), S * lerp(.09, .055, u), (R() - .5) * .4, lerp(.1, .34, u), lerp(.5, 1, u), lerp(.03, .2, u)); x.restore(); } };
  const peony = (x, s) => { const S = s * .46; ring(x, 9, S, S * .26, .1, .16, .58, 0); ring(x, 8, S * .78, S * .24, -.1, .24, .74, .02, .4); ring(x, 7, S * .56, S * .2, .14, .32, .9, .06, .2); ring(x, 6, S * .34, S * .13, -.1, .4, 1, .3, .6); };
  const lily = (x, s) => { const S = s * .47; ring(x, 6, S, S * .2, .1, .2, .8, .05); ring(x, 6, S * .85, S * .19, -.08, .3, 1, .08, .5); for (let i = 0; i < 6; i++) { const a = (i + .25) / 6 * TAU; x.strokeStyle = 'rgba(230,140,0,.8)'; x.lineWidth = s * .006; x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(a) * S * .42, sin(a) * S * .42); x.stroke(); x.fillStyle = 'rgba(255,255,0,1)'; x.beginPath(); x.ellipse(cos(a) * S * .44, sin(a) * S * .44, s * .02, s * .009, a + 1.5, 0, TAU); x.fill(); } };
  const cluster = (x, s) => { for (let k = 0; k < 14; k++) { const a = k * 2.39996, r = s * .35 * sqrt(k / 14), S = s * .115; x.save(); x.translate(cos(a) * r, sin(a) * r); x.rotate(R() * TAU); for (let i = 0; i < 5; i++) { x.save(); x.rotate(i / 5 * TAU); petal(x, S, S * .42, 0, .4, 1, .06); x.restore(); } eye(x, S * .2, 220, 255); x.restore(); } };
  const grass = (x, s) => { x.translate(0, s * .46); for (let i = 0; i < 11; i++) { const q = i / 10 * 2 - 1; x.save(); x.rotate(-PI / 2 + q * .62); petal(x, s * lerp(.55, .92, R()) * (1 - abs(q) * .25), s * .022, q * .55, .12, .85, 0); x.restore(); } };
  const leaf = (x, s) => { x.rotate(-.5); x.translate(-s * .44, 0); petal(x, s * .88, s * .2, .02, .55, 1, .1, 1); };                                    // portre yaprağı
  const heartP = (x, s) => { x.scale(s / 100, s / 100); const g = x.createRadialGradient(-8, -10, 3, 0, 0, 44); g.addColorStop(0, 'rgba(255,70,0,1)'); g.addColorStop(.7, 'rgba(205,10,0,1)'); g.addColorStop(1, 'rgba(150,0,0,.9)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(-46, 6, -36, -32, -16, -32); x.bezierCurveTo(-5, -32, 0, -24, 0, -17); x.bezierCurveTo(0, -24, 5, -32, 16, -32); x.bezierCurveTo(36, -32, 46, 6, 0, 38); x.fill(); };
  const round = (x, s) => { const S = s * .45; for (let i = 0; i < 7; i++) { x.save(); x.rotate(i / 7 * TAU + .4); petal(x, S, S * .34, .08, .55, 1, .05, 1); x.restore(); } eye(x, S * .2, 255, 150); };
  const dot = (x, s) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, s * .48); g.addColorStop(0, 'rgba(255,255,0,1)'); g.addColorStop(.2, 'rgba(255,190,0,.7)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.fillRect(-s / 2, -s / 2, s, s); };
  return atlas(cell, COLS, ROWS, [daisy(15), daisy(21), rose(0), rose(.8), five, mum, peony, lily, cluster, grass, leaf, heartP, round, dot, rose(1.7), five]);
}
const C = Object.fromEntries(Object.entries({ white: '#fff6f2', blush: '#ffc9d6', rose: '#f0325c', red: '#e8202c', coral: '#ff7358', gold: '#ffb43a', cream: '#ffe4c4', violet: '#8f4df0', magenta: '#ea3fae', blue: '#3f7bff', cyan: '#52d6ff', grass: '#1d5a44', grass2: '#26456e' }).map(([k, v]) => [k, rgb(v)]));
const FRAG = `uniform sampler2D uMap; uniform float uWhite, uBase; varying vec3 vCol; varying vec3 vR; varying vec4 vL;                    /* vL: ışık, alfa, bulanıklık, uç parıltısı */
void main(){ vec2 c = gl_PointCoord - .5; c = vec2(vR.x * c.x - vR.y * c.y, vR.y * c.x + vR.x * c.y); if (max(abs(c.x), abs(c.y)) > .497) discard;
  vec2 cell = vec2(mod(vR.z, ${COLS}.), floor(vR.z / ${COLS}.)); vec4 t = texture2D(uMap, (cell + c + .5) / vec2(${COLS}., ${ROWS}.), vL.z); if (t.a < .01 && uBase <= 0.) discard; float ta = max(t.a, .001), l = t.r / ta, h = t.g / ta;
  vec3 col = vCol * mix(vec3(1.08, .60, .74), vec3(1.), smoothstep(.15, .85, l)) * (.14 + l * 1.0) * vL.x + mix(vCol, vec3(1.), .55) * pow(l, 3.) * vL.x * uWhite + vec3(1., .80, .42) * h * vL.w; gl_FragColor = vec4(min(col, 1.), 1.) * t.a * vL.y + vec4(min(vCol * vL.x * .66, 1.), 1.) * uBase * smoothstep(.5, .42, length(c)) * (1. - t.a) * vL.y; }`;      // uBase: yaprağın ardındaki loş zemin (yalnızca portrede)
const U = { uTime: { value: 0 }, uPx: { value: 800 }, uMap: { value: null }, uWhite: { value: .34 }, uBase: { value: 0 } };
const attrs = (g, list) => { for (const [k, v, n] of list) g.setAttribute(k, new THREE.BufferAttribute(v, n)); return g; };

/* ══════════ 2) BAHÇE ══════════ */
const HS = 3.5;                                        // kalbin yerdeki yarı genişliği
let garden, gPos, gKey, gOrder, scene, cam, ground, starsM, moon, moonHalo, seeds = [];
function* buildGarden() {
  const nFill = SMALL ? 1180 : 2650, nEdge = SMALL ? 420 : 860, nOut = SMALL ? 270 : 560, list = [];
  const mixC = [C.rose, C.red, C.coral, C.gold, C.violet, C.magenta, C.blue, C.rose, C.cream, C.magenta, C.coral];
  for (let i = 0; i < nEdge; i++) { const t = i / nEdge * TAU, [x, y] = heartAt(t), k = 1 + (R() + R() - 1) * .075; list.push({ x: x * HS * k, z: -y * HS * k, c: R() < .58 ? C.white : C.blush, s: lerp(.17, .31, R()), cell: [0, 1, 4, 8, 6, 12][floor(R() * 6)], h: lerp(.12, .34, R()), l: 1.12, e: 1 }); }
  while (list.length < nEdge + nFill) { const x = R() * 2 - 1, y = R() * 2 - 1.08; if (!inside(x / .95, y / .95)) continue; const patch = floor((sin(x * 5.1 + 1.7) + cos(y * 6.3) + 2) * 2.4 + R() * 3.4) % mixC.length; list.push({ x: x * HS, z: -y * HS, c: mixC[patch], s: lerp(.17, .38, pow(R(), 1.5)), cell: [0, 1, 2, 3, 4, 5, 6, 7, 8, 14, 2, 6][floor(R() * 12)], h: lerp(.05, .42, R() * R()), l: lerp(.72, 1.04, R()), e: 0 }); }
  yield;
  for (let i = 0; i < nOut; i++) { const a = R() * TAU, r = HS * lerp(1.02, 3.1, pow(R(), .8)), x = cos(a) * r, z = sin(a) * r; if (inside(x / HS / 1.08, -z / HS / 1.08)) continue; const flower = R() < .16; list.push({ x, z, c: flower ? C.blush : R() < .6 ? C.grass : C.grass2, s: flower ? lerp(.08, .16, R()) : lerp(.35, .8, R()), cell: flower ? 4 : 9, h: flower ? .15 : .12, l: flower ? .5 : .55, e: 0 }); }
  const N = list.length, col = new Float32Array(N * 3), D = new Float32Array(N * 4), E = new Float32Array(N * 2); gPos = new Float32Array(N * 3);
  list.forEach((o, i) => { gPos.set([o.x, o.h, o.z], i * 3); col.set(o.c, i * 3); D.set([o.s * (SMALL ? 1.28 : 1), o.cell, o.cell === 9 ? 0 : R() * TAU, R()], i * 4); E.set([o.l, o.e], i * 2); if (o.cell !== 9) seeds.push([o.x, o.h, o.z]); });
  gOrder = new Uint32Array(N).map((_, i) => i); gKey = new Float32Array(N);
  const g = attrs(new THREE.BufferGeometry(), [['position', gPos, 3], ['aCol', col, 3], ['aD', D, 4], ['aE', E, 2]]); g.setIndex(new THREE.BufferAttribute(gOrder, 1));
  garden = new THREE.Points(g, new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { ...U, uFade: { value: 1 }, uLift: { value: 0 } }, fragmentShader: FRAG,
    vertexShader: `attribute vec3 aCol; attribute vec4 aD; attribute vec2 aE; uniform float uTime, uPx, uFade, uLift; varying vec3 vCol, vR; varying vec4 vL;
      void main(){ vec3 p = position; float w = sin(uTime * 1.1 + p.x * 1.6 + p.z * 1.1) + .5 * sin(uTime * 2.3 + p.x * 3.1); p.x += w * .022 * (1. + p.y); p.z += w * .012; vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z;
        float tw = .5 + .5 * sin(uTime * (1.3 + aD.w * 2.4) + aD.w * 70.), far = smoothstep(22., 7., d), nearB = smoothstep(1.25, .28, d);
        vCol = aCol; vL = vec4(aE.x * (.70 + .34 * tw) * mix(.55, 1., far) + aE.y * .12, uFade * smoothstep(.10, .45, d) * mix(1., .8, nearB), 4.4 * nearB, (.45 + .75 * tw * tw) * aE.x);
        float r = aD.z + sin(uTime * .7 + aD.w * 30.) * .07; vR = vec3(cos(r), sin(r), aD.y); gl_PointSize = min(aD.x * (1. + nearB * .3) * uPx / max(d, .05), 1000.); gl_Position = projectionMatrix * mv; }` }));
  garden.frustumCulled = false; garden.renderOrder = 3; scene.add(garden);

  ground = new THREE.Mesh(new THREE.CircleGeometry(15, 64), new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: garden.material.uniforms, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uFade; varying vec2 vP; void main(){ float d = length(vP * vec2(1., 1.05)); vec3 c = mix(vec3(.17, .07, .13), vec3(.018, .05, .062), smoothstep(1.6, 5., d)); float a = smoothstep(14.5, 6., d) * uFade; gl_FragColor = vec4(c * a, a); }' }));
  ground.rotation.x = -PI / 2; ground.renderOrder = 2; ground.frustumCulled = false; scene.add(ground);
}
const eye = new THREE.Vector3();
function sortGarden() { const e = eye.copy(cam.position), n = gKey.length; for (let i = 0; i < n; i++) { const x = gPos[i * 3] - e.x, y = gPos[i * 3 + 1] - e.y, z = gPos[i * 3 + 2] - e.z; gKey[i] = x * x + y * y + z * z; } gOrder.sort((a, b) => gKey[b] - gKey[a]); garden.geometry.index.needsUpdate = true; }

/* ══════════ 3) GÖKYÜZÜ ══════════ */
const DIR = new THREE.Vector3(0, sin(.62), -cos(.62)), RIGHT = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, cos(.62), sin(.62));       // son bakış yönü ve düzlemi
const HOME = new THREE.Vector3(0, 2.4, 3.2), DIST = 12, CENTER = HOME.clone().addScaledVector(DIR, DIST);
function buildSky() {
  const n = SMALL ? 1800 : 4000, p = new Float32Array(n * 3), j = new Float32Array(n * 2), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = lerp(-.12, 1, R()), a = R() * TAU, r = sqrt(1 - u * u); p.set([cos(a) * r * 45, u * 45, sin(a) * r * 45], i * 3); j.set([R(), pow(R(), 4)], i * 2); c.set(R() < .7 ? [.86, .90, 1] : R() < .6 ? [1, .86, .68] : [.78, .70, 1], i * 3); }
  starsM = new THREE.Points(attrs(new THREE.BufferGeometry(), [['position', p, 3], ['aJ', j, 2], ['aCol', c, 3]]), new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: { ...U, uA: { value: 1 } }, vertexShader: 'attribute vec2 aJ; attribute vec3 aCol; uniform float uTime, uPx; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float tw = .55 + .45 * sin(uTime * (.6 + aJ.x * 2.2) + aJ.x * 90.); vC = aCol * tw * (.30 + .70 * aJ.y + .22 * aJ.x); gl_PointSize = (.10 + .42 * aJ.y + .05 * aJ.x) * uPx / 45. + 1.; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (smoothstep(.55, 0., d) + .25 * smoothstep(1., 0., d)) * uA, 0.); }' }));
  starsM.frustumCulled = false; starsM.renderOrder = 0; scene.add(starsM);

  // dolunay: yumuşak denizler, ince kenar kararması
  const s = 384, c2 = newCanvas(s, s), x = c2.getContext('2d'), h = s / 2; x.beginPath(); x.arc(h, h, h * .97, 0, TAU); x.clip(); const g = x.createRadialGradient(h * .82, h * .8, 0, h, h, h); g.addColorStop(0, '#fffdf2'); g.addColorStop(.65, '#f4ecdc'); g.addColorStop(1, '#cfc7d2'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  [[.60, .56, .34], [.74, .74, .26], [.98, .50, .28], [1.26, .62, .24], [1.36, .84, .20], [1.02, .82, .24], [.52, .96, .30], [.72, 1.16, .20], [1.30, 1.16, .16]].forEach(([a, b, r]) => { for (let k = 0; k < 9; k++) { const X = h * (a + (R() - .5) * .34), Y = h * (b + (R() - .5) * .30), q = x.createRadialGradient(X, Y, 0, X, Y, h * r * lerp(.5, 1.1, R())); q.addColorStop(0, 'rgba(146,142,170,.085)'); q.addColorStop(1, 'rgba(150,146,172,0)'); x.fillStyle = q; x.fillRect(0, 0, s, s); } });
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = h * .9 * sqrt(R()), X = h + cos(a) * r, Y = h + sin(a) * r, q = h * lerp(.015, .05, R()); x.fillStyle = 'rgba(255,255,250,.28)'; x.beginPath(); x.arc(X, Y, q, 0, TAU); x.fill(); x.fillStyle = 'rgba(140,136,160,.22)'; x.beginPath(); x.arc(X + q * .25, Y + q * .25, q * .8, 0, TAU); x.fill(); }
  moonHalo = billboard(glowTex([[0, 'rgba(226,220,255,.75)'], [.16, 'rgba(176,180,255,.38)'], [.42, 'rgba(112,120,235,.12)'], [1, 'rgba(60,60,180,0)']], 256)); moon = billboard(tex(c2), false); moonHalo.renderOrder = 1; moon.renderOrder = 1.5; scene.add(moonHalo, moon);
}

/* ══════════ 4) PORTRE NOKTALARI ══════════ */
let cloud, frameW = 1, frameH = 1, picked = 'name';
/* Fotoğrafı yapraklara çevirir. Başaramazsa (dosya yok, file://, bozuk görsel) null döner. */
async function samplePhoto(count) {
  if (CFG.gardenMode === 'name' || !CFG.gardenImage) return null;
  try {
    const im = new Image(); im.decoding = 'async'; await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = CFG.gardenImage; });
    const ar = clamp(im.naturalWidth / im.naturalHeight, .62, 1.12), rows = Math.round(sqrt(count / ar)), cols = Math.round(rows * ar), k = 2, w = cols * k, h = rows * k, c = newCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    // kare dışına taşan kısım kırpılır; dikeyde yüz için üst kısım korunur
    const s = max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - iw) / 2, (h - ih) * .28, iw, ih);
    const d = x.getImageData(0, 0, w, h).data, L = [], px = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { let r = 0, g = 0, b = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const q = ((j * k + v) * w + i * k + u) * 4; r += d[q]; g += d[q + 1]; b += d[q + 2]; } const n = k * k * 255; r /= n; g /= n; b /= n; const l = .3 * r + .59 * g + .11 * b; L.push(l); px.push([r, g, b, l]); }
    const so = L.slice().sort((a, b) => a - b), lo = so[floor(so.length * .02)], hi = max(so[floor(so.length * .985)], lo + .12), out = [];
    px.forEach(([r, g, b, l], q) => {
      const i = q % cols, j = floor(q / cols), X = (i + .5) / cols * 2 - 1, Y = 1 - (j + .5) / rows * 2, n = clamp((l - lo) / (hi - lo)), m = pow(n, .80), near = (() => { let a = 0, c = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const I = i + u, J = j + v; if (I >= 0 && J >= 0 && I < cols && J < rows) { a += L[J * cols + I]; c++; } } return a / c; })(), lum = clamp(m + (smooth(.12, .88, m) - m) * .45 + clamp((l - near) / (hi - lo), -.22, .22) * PORTRAIT_DETAIL);       // orta tonları kaldır, karşıtlığı artır
      const edge = pow(abs(X), 3.2) + pow(abs(Y), 3.2), keep = 1 - smooth(.62, 1.25, edge + (R() - .5) * .5); if (keep < R() * .9) return;
      const f = (.045 + .87 * lum) / max(l, .05), sat = 1.24, rgbv = [r, g, b].map(v => clamp((l + (v - l) * sat) * f)); out.push({ x: X + ((j % 2 ? .5 : -.5) + (R() - .5) * .3) / cols, y: Y + (R() - .5) * .3 / rows, c: rgbv, l: lum, s: lerp(1.25, 1.75, pow(lum, .8)) * lerp(.86, 1.16, R()), a: lerp(.62, 1, lum) * keep, o: 0 });
    });
    out.ar = ar; out.cell = 2 / rows; return out;
  } catch (e) { return null; }
}
/* Fotoğraf yoksa: çiçekten kalp + el yazısı isim. */
function sampleName(count) {
  const W = 720, H = 640, c = newCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }), out = []; let f = 300; x.font = `italic 600 ${f}px ${FONT}`; f = min(300, f * 400 / x.measureText(NAME).width); x.font = `italic 600 ${f}px ${FONT}`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(NAME, W / 2, H * .455); const d = x.getImageData(0, 0, W, H).data, near = (i, j) => { for (const [a, b] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [8, 8], [-8, -8]]) { const q = ((clamp(j + b, 0, H - 1) | 0) * W + (clamp(i + a, 0, W - 1) | 0)) * 4 + 3; if (d[q] > 60) return true; } return false; };
  const nT = count * .42 | 0, nE = count * .34 | 0, nF = count - nT - nE, toX = i => (i / W * 2 - 1) * W / H, toY = j => 1 - j / H * 2;
  for (let k = 0, g = 0; k < nT && g < count * 60; g++) { const i = R() * W, j = R() * H; if (d[((j | 0) * W + (i | 0)) * 4 + 3] < 130) continue; k++; const q = R(); out.push({ x: toX(i), y: toY(j), c: q < .40 ? C.white : q < .78 ? C.cream : C.blush, l: lerp(.72, 1, R()), s: lerp(.66, 1.08, R()), a: 1, o: .55 }); }
  const pal = [C.rose, C.red, C.magenta, C.coral, C.violet, C.rose, C.blush, C.gold, C.blue];
  for (let k = 0; k < nE; k++) { const [X, Y] = heartAt(k / nE * TAU + R() * .02), q = 1 + (R() + R() + R() - 1.5) * .085; out.push({ x: X * .98 * q, y: Y * .93 * q + .02, c: R() < .2 ? C.white : pal[floor(R() * 7)], l: .9, s: lerp(1.1, 2.3, pow(R(), 1.6)), a: 1, o: 0 }); }
  for (let k = 0, g = 0; k < nF && g < nF * 40; g++) { const X = R() * 2 - 1, Y = R() * 2 - 1.08; if (!inside(X / .97, Y / .97)) continue; const u = X * .96, v = Y * .91 + .02; if (near((u * H / W + 1) / 2 * W, (1 - v) / 2 * H)) continue; k++; const e = smooth(.95, .72, inside(X / .78, Y / .78) ? 1 : .7); out.push({ x: u, y: v, c: pal[floor(R() * pal.length)], l: lerp(.34, .72, e) * lerp(.8, 1.15, R()), s: lerp(1.0, 2.1, pow(R(), 1.4)), a: lerp(.72, .95, e), o: .25 }); }
  out.ar = 1; out.cell = 2 / 88; return out;
}
function makeCloud(pts) {
  const n = pts.length, target = new Float32Array(n * 3), start = new Float32Array(n * 3), col = new Float32Array(n * 3), D = new Float32Array(n * 4), E = new Float32Array(n * 4);
  for (let i = n - 1; i > 0; i--) { const j = floor(R() * (i + 1));[pts[i], pts[j]] = [pts[j], pts[i]]; }
  const photo = picked === 'photo'; pts.forEach((o, i) => {
    const s = seeds[floor(R() * seeds.length)]; start.set([s[0], s[1], s[2]], i * 3); target.set([o.x * (photo ? pts.ar : 1), o.y, (R() - .5) * .04], i * 3); col.set(o.c, i * 3);
    const cell = photo ? (R() < .08 ? 10 : R() < .80 ? 12 : 3) : o.s > 1.05 && o.l > .6 ? [2, 3, 4, 6, 14, 5, 12][floor(R() * 7)] : R() < .6 ? 10 : 12, wave = clamp(.10 + .52 * ((1 - o.y) * .30 + abs(o.x) * .22) + o.o * .30 + R() * .20, 0, .64);
    D.set([o.s * pts.cell * (photo ? 1.16 : 1.35), cell, R() * TAU, R()], i * 4); E.set([o.l, o.a, wave, R()], i * 4);
  });
  const g = attrs(new THREE.BufferGeometry(), [['position', target, 3], ['aStart', start, 3], ['aCol', col, 3], ['aD', D, 4], ['aE', E, 4]]);
  cloud = new THREE.Points(g, new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { ...U, uWhite: { value: photo ? .03 : .30 }, uBase: { value: 0 }, uForm: { value: 0 }, uScale: { value: 3 }, uC: { value: CENTER.clone() }, uRt: { value: RIGHT }, uUp: { value: UP }, uDir: { value: DIR }, uAlive: { value: 0 }, uTouch: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, -9, 0)) } }, fragmentShader: FRAG,
    vertexShader: `attribute vec3 aStart, aCol; attribute vec4 aD, aE; uniform float uTime, uPx, uForm, uScale, uAlive; uniform vec3 uC, uRt, uUp, uDir; uniform vec4 uTouch[5]; varying vec3 vCol, vR; varying vec4 vL;
      void main(){ float j = aD.w, q = clamp((uForm - aE.z) / .36, 0., 1.), lift = clamp(uForm / (.10 + aE.w * .22), 0., 1.), e2 = q * q * (3. - 2. * q), e1 = lift * lift * (3. - 2. * lift); vec2 t = position.xy;
        float r1 = sin(t.y * 3.1 - uTime * 1.05 + t.x * 1.3), r2 = sin(t.x * 4.3 + uTime * .74 - t.y * 1.9), rip = (r1 + r2 * .7) * uAlive, spark = 0.; for (int i = 0; i < 5; i++) { float age = uTime - uTouch[i].z, d = length(t - uTouch[i].xy); spark += uTouch[i].w * exp(-pow((d - age * .34) / .055, 2.)) * exp(-age * 1.5) * step(0., age); }
        vec3 goal = uC + (uRt * (t.x + r2 * .0045 * uAlive) + uUp * (t.y + r1 * .0055 * uAlive)) * uScale + uDir * (position.z - rip * .022 - spark * .08) * uScale;
        float sw = j * 6.2832 + uForm * (5.2 + 3.4 * aE.w), rad = uScale * mix(1.75, .45, e2) * (.45 + .75 * aE.w), hh = (fract(j * 7.31) * 2. - 1.) * uScale * .95; vec3 vort = uC + uRt * cos(sw) * rad + uDir * sin(sw) * rad * .75 + uUp * (hh + sin(sw * .5) * uScale * .22);
        vec3 p = mix(mix(aStart, vort, e1) + uUp * sin(e1 * 3.14159) * .8, goal, e2); vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z, fly = 1. - e2, tw = .5 + .5 * sin(uTime * (1.1 + j * 2.) + j * 80.);
        float nearB = smoothstep(2.6, .6, d); vCol = mix(mix(aCol, vec3(1., .55, .72), .35 * step(aE.x, .35)), aCol, e2); float light = mix(max(aE.x, .75), 1., e2);
        vL = vec4(light * (.98 + rip * .055 + spark * .9 + (tw - .5) * .10) * mix(.85, 1.06, e2) * (aE.x < 2. ? mix(1., mix(.42 + .66 * aE.x, 1., ${photo ? '1.' : '0.'}), e2) : 1.), mix(.95, aE.y, e2) * smoothstep(0., .06, uForm) * smoothstep(.3, 1.2, d), 3.6 * nearB, mix(.25, ${photo ? '.04' : '.10'}, e2) + spark * .8);
        float r = aD.z + uTime * (j - .5) * 2.4 * fly + sin(uTime * .8 + j * 40.) * .10; vR = vec3(cos(r), sin(r), aD.y); gl_PointSize = clamp((aD.x * uScale * mix(1.5, ${(photo ? PORTRAIT_SCALE : 1).toFixed(3)}, e2)) * (1. + spark * .35) * uPx / max(d, .1), 1., 600.); gl_Position = projectionMatrix * mv; }` }));
  cloud.frustumCulled = false; cloud.renderOrder = 5; scene.add(cloud);
}

/* ══════════ 5) KELEBEKLER ══════════ */
let flies, bugs = [];
function buildButterflies() {
  const n = SMALL ? 140 : 310, s = 192, c = newCanvas(s, s), x = c.getContext('2d');          // tek kanat çifti (sağ yarı): kök solda, ışıklı zar + koyu damarlar
  const wing = (p, g0, g1) => { const g = x.createRadialGradient(0, s * .5, 4, 0, s * .5, s); g.addColorStop(0, g0); g.addColorStop(1, g1); x.fillStyle = g; x.beginPath(); x.moveTo(2, s * .5); p(); x.closePath(); x.fill(); x.lineWidth = 7; x.strokeStyle = 'rgba(22,0,0,.72)'; x.stroke(); };
  wing(() => { x.bezierCurveTo(s * .22, s * .08, s * .62, s * .0, s * .93, s * .07); x.bezierCurveTo(s * 1.0, s * .22, s * .82, s * .44, s * .56, s * .52); x.bezierCurveTo(s * .34, s * .57, s * .14, s * .55, 2, s * .5); }, 'rgba(255,90,0,.95)', 'rgba(190,0,0,.86)');
  wing(() => { x.bezierCurveTo(s * .20, s * .52, s * .56, s * .52, s * .68, s * .66); x.bezierCurveTo(s * .76, s * .82, s * .56, s * .98, s * .40, s * .93); x.bezierCurveTo(s * .22, s * .87, s * .08, s * .68, 2, s * .5); }, 'rgba(255,110,0,.95)', 'rgba(215,0,0,.84)');
  x.strokeStyle = 'rgba(40,0,0,.5)'; x.lineWidth = 2; for (const [a, b] of [[.86, .12], [.84, .24], [.72, .38], [.52, .47], [.62, .66], [.58, .84], [.40, .90], [.24, .78]]) { x.beginPath(); x.moveTo(3, s * .5); x.quadraticCurveTo(s * a * .5, s * lerp(.5, b, .35), s * a, s * b); x.stroke(); }
  for (const [a, b, r] of [[.80, .14, .026], [.83, .22, .020], [.76, .31, .017], [.60, .80, .022], [.50, .88, .018]]) { x.fillStyle = 'rgba(255,255,0,.95)'; x.beginPath(); x.arc(s * a, s * b, s * r, 0, TAU); x.fill(); }
  const g = new THREE.BufferGeometry(), v = [], uv = [], sd = [], q = (S) => { [[0, -.5], [1, -.5], [1, .5], [0, -.5], [1, .5], [0, .5]].forEach(([a, b]) => { v.push(a * S, 0, b); uv.push(a, b + .5); sd.push(S); }); }; q(1); q(-1);        // katlanan iki kanat; gövde z ekseni boyunca, −z ileri
  attrs(g, [['position', new Float32Array(v), 3], ['uv', new Float32Array(uv), 2], ['aSide', new Float32Array(sd), 1]]); const ph = new Float32Array(n * 2); g.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 2));
  flies = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...PREMUL, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, side: THREE.DoubleSide, uniforms: { ...U, uMap: { value: tex(c) } },
    vertexShader: 'attribute float aSide; attribute vec2 aPh; varying vec2 vUv; varying vec3 vC; varying float vS, vA; void main(){ vUv = uv; float f = sin(aPh.x) * .5 + .5, a = mix(-.28, 1.38, f); vec3 p = vec3(position.x * cos(a), abs(position.x) * sin(a), position.z + abs(position.x) * .10); vC = instanceColor; vS = .72 + .42 * cos(a); vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.); vA = aPh.y * smoothstep(.12, .6, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying vec3 vC; varying float vS, vA; void main(){ vec4 t = texture2D(uMap, vUv); if (t.a < .02) discard; float l = t.r / t.a, h = t.g / t.a; vec3 hue = mix(mix(vC, vec3(1.), .30), mix(vC, vC.brg, .20), smoothstep(.05, .95, vUv.x)); vec3 c = hue * (.10 + l * 1.0) * vS + mix(vC, vec3(1.), .7) * h * .7; float body = smoothstep(.07, .02, vUv.x) * smoothstep(.36, .30, abs(vUv.y - .52)); c = mix(c, vec3(.10, .07, .10), body); gl_FragColor = vec4(min(c, 1.) * t.a * vA * mix(.86, 1., body), t.a * vA * mix(.58, .9, body)); }' }), n);
  flies.instanceMatrix.setUsage(THREE.DynamicDrawUsage); flies.frustumCulled = false; flies.renderOrder = 6; const pal = ['#4fd8ff', '#2f6bff', '#2fd89a', '#ee48b8', '#ff7a5c', '#ffc24a', '#8f7bff'].map(h => new THREE.Color(h)), keep = SMALL ? 30 : 58;
  for (let i = 0; i < n; i++) {
    flies.setColorAt(i, pal[i % pal.length]); const s = seeds[floor(R() * seeds.length)], near = R() < .45;
    bugs.push({ a: R() * TAU, j: R(), k: R(), s, size: lerp(.085, .17, R()), t0: 4.15 + pow(R(), .8) * 2.0 + (near ? 0 : .2), life: lerp(2.6, 4.2, R()), stay: i < keep, orbit: lerp(1.12, 1.75, R()), sp: lerp(.16, .34, R()) * (R() < .5 ? -1 : 1), tilt: (R() - .5) * .9, lane: near ? lerp(.35, 1.1, R()) : lerp(1.1, 4.4, R()), ph: R() * 9, p: new THREE.Vector3(), o: new THREE.Vector3(), lit: 0, touch: i < keep && i % 3 === 0, cyc: lerp(9, 15, R()), done: -1 });
  }
  scene.add(flies);
}
const M = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), NX = new THREE.Vector3(), NY = new THREE.Vector3(), NZ = new THREE.Vector3(), V4 = new THREE.Vector3();
let touchI = 0;
/* Kelebeğin t anındaki yeri. Dönen değer: konmuşluk 0–1 */
function bugAt(b, t, time, out) {
  const u = clamp((t - b.t0) / b.life), e = u * u * (3 - 2 * u), sc = shape.scale, wob = sin(time * 2.1 + b.ph) * .10 + sin(time * 3.7 + b.ph * 2) * .05;
  // bahçeden, kameranın yanından göğe
  const sx = b.s[0] * .55 + cos(b.a) * b.lane * sin(PI * min(1, u * 1.4)) * 1.1; V1.set(sx + wob, b.s[1] + .1, b.s[2] * .4 + 1.0); V1.y += e * (9 + b.k * 6) + wob; V1.z -= e * e * (9 + b.j * 5); V1.x += sin(e * 5 + b.ph) * (.5 + b.k * .9) + (b.j - .5) * e * 7;
  if (!b.stay) { out.copy(V1); return 0; }
  // portrenin çevresinde yörünge
  const th = b.a + time * b.sp, R1 = b.orbit * sc, ox = cos(th) * R1 * (shape.w * .55 + .5), sy = sin(th + b.tilt), oy0 = sy * R1 * (sy < 0 ? .62 : .92), in0 = Math.hypot(cos(th) * R1 * (shape.w * .55 + .5) / (shape.w * sc), oy0 / sc), push = in0 < 1 ? lerp(1 / max(in0, .2), 1, smooth(-.25, -.6, oy0 / sc)) : 1,      // yüzün önünden geçme: içeride kalan yörünge dışa itilir
    oy = oy0 * push + wob * .6, oz = sin(th * 1.3 + b.ph) * sc * .30; let rest = 0; V2.copy(shape.c).addScaledVector(RIGHT, ox * push).addScaledVector(UP, oy).addScaledVector(DIR, oz - .3);
  if (b.touch && t > 12.4) { const q = ((t - 12.4 + b.ph * 1.7) % b.cyc) / b.cyc, n = floor((t - 12.4 + b.ph * 1.7) / b.cyc); rest = smooth(.32, .46, q) * (1 - smooth(.62, .76, q)); if (rest > 0) { const g = b.a * 3 + n * 2.4, ex = cos(g) * shape.w * .86, ey = sin(g) * .84; V3.copy(shape.c).addScaledVector(RIGHT, ex * sc).addScaledVector(UP, ey * sc).addScaledVector(DIR, -.06); V2.lerp(V3, rest); if (rest > .97 && b.done !== n) { b.done = n; cloud.material.uniforms.uTouch.value[touchI++ % 5].set(ex, ey, U.uTime.value, 1); } } }
  out.lerpVectors(V1, V2, smooth(.45, 1, u)); return rest;
}
function moveBugs(t, time) {
  const on = t > 4.05; flies.visible = on; if (!on) return; const ph = flies.geometry.attributes.aPh;
  bugs.forEach((b, i) => {
    const age = t - b.t0; let a = smooth(0, .25, age); if (!b.stay) a *= 1 - smooth(b.life * .72, b.life, age); if (a <= .002) { M.makeScale(0, 0, 0); flies.setMatrixAt(i, M); ph.setXY(i, 0, 0); return; }
    const rest = bugAt(b, t, time, b.p); bugAt(b, t - .05, time - .05, b.o); NZ.subVectors(b.o, b.p); if (NZ.lengthSq() < 1e-7) NZ.set(0, -1, .2); NZ.normalize();
    // sırt yönü: uçarken biraz kameraya, konunca tamamen kameraya döner
    NY.copy(cam.position).sub(b.p).normalize(); if (rest > 0) NZ.lerp(V4.copy(UP).negate(), rest).normalize(); NY.addScaledVector(NZ, -NY.dot(NZ)); if (NY.lengthSq() < 1e-4) NY.set(0, 1, 0); NY.normalize(); NX.crossVectors(NY, NZ).normalize();
    const s = b.size * (b.stay ? lerp(1, shape.scale * .50, smooth(.4, 1, age / b.life)) : 1) * (SMALL ? 1.15 : 1); M.makeBasis(NX, NY, NZ); M.scale(V4.set(s, s, s * 1.15)); M.setPosition(b.p); flies.setMatrixAt(i, M);
    ph.setXY(i, time * lerp(lerp(13, 19, b.k), 2.2, rest) * 1 + b.ph * 7, a);
  });
  flies.instanceMatrix.needsUpdate = true; ph.needsUpdate = true;
}

/* ══════════ 6) KURULUM + YERLEŞİM ══════════ */
const shape = { c: CENTER.clone(), scale: 3, w: 1 };
let tl, S;
function* build() {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(FOV, 1, .05, 120); U.uMap.value = paint(SMALL ? 192 : 256); yield; buildSky(); yield; yield* buildGarden(); yield;
  const count = SMALL ? 3600 : 7600; let pts, ready = false; samplePhoto(PORTRAIT_COUNT).then(p => { pts = p; ready = true; }); const t0 = performance.now(); while (!ready && performance.now() - t0 < 9000) yield;
  picked = pts && pts.length > count * .3 ? 'photo' : 'name'; if (picked === 'name') pts = sampleName(count); $('#garden').dataset.shape = picked; yield; makeCloud(pts); frameW = picked === 'photo' ? pts.ar : 1.02; yield; buildButterflies(); yield;

  /* Zaman çizelgesi: GSAP yalnızca durumu yürütür; saat bölümün kendi döngüsünden gelir. */
  S = { spin: 0, tilt: 0, form: 0, alive: 0, moon: 0, fade: 1, word: 0 };
  if (window.gsap) {
    tl = window.gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.to(S, { spin: 1, duration: 4.6, ease: 'sine.inOut' }, 0).to(S, { tilt: 1, duration: 3.5, ease: 'sine.inOut' }, 4.4).to(S, { moon: 1, duration: 2.2, ease: 'sine.out' }, 5.2).to(S, { fade: 0, duration: 1.6, ease: 'sine.in' }, 6.4)
      .to(S, { form: 1, duration: 4.9, ease: 'sine.inOut' }, 7.1).to(S, { alive: 1, duration: 2, ease: 'sine.inOut' }, 11.4).to(S, { word: 1, duration: .01 }, 14.5).to({}, { duration: .01 }, 17);
  }
}
function resize({ W, H, dpr, ui }) {
  const a = W / H; cam.aspect = a; U.uPx.value = H * dpr / (2 * TANF); cam.updateProjectionMatrix(); const full = 2 * DIST * TANF, room = clamp((H - ui) / H, .55, 1);
  // portre: yazıların üstünde kalan alana, her iki ekranda da çerçevenin içinde
  shape.w = frameW; shape.scale = min(full * room * .5 * .88, full * a * .5 * .90 / frameW); shape.c.copy(CENTER).addScaledVector(UP, full * (1 - room) * .5 - full * .005);
  if (cloud) { const u = cloud.material.uniforms; u.uScale.value = shape.scale; u.uC.value.copy(shape.c); }
  const mx = min(full * a * .5 * (a < 1 ? .60 : .74), shape.scale * frameW * 1.62), my = a < 1 ? full * .5 * .82 : full * .5 * .60, size = a < 1 ? 1.1 : 1.75; moon.position.copy(CENTER).addScaledVector(DIR, 6).addScaledVector(RIGHT, mx * 1.5).addScaledVector(UP, my * 1.5); moonHalo.position.copy(moon.position); moon.userData.s = size * 1.35; layoutA = a;
}
let layoutA = 1, sortIn = 0; const look = new THREE.Vector3(), LOW = new THREE.Vector3(), eyeA = new THREE.Vector3();
function frame(t, dt, { renderer, clock, H, W }) {
  const time = clock + 5; U.uTime.value = time; if (tl) tl.time(min(t, 17)); else Object.assign(S, { spin: smooth(0, 4.6, t), tilt: smooth(4.4, 7.9, t), form: smooth(7.1, 12, t), alive: smooth(11.4, 13.4, t), moon: smooth(5.2, 7.4, t), fade: 1 - smooth(6.4, 8, t), word: t >= 14.5 ? 1 : 0 });
  /* sarmal iniş: yukarıdan kalbin bütünü → çiçeklerin arasına */
  const far = max(1, 1.12 / layoutA), e = S.spin, th = lerp(-.42, 2.05, e) * (1 - S.tilt) + 2.05 * 0, r = lerp(4.6 * far, 1.35, pow(e, .85)), hgt = lerp(9.6 * far, .62, 1 - pow(1 - e, 1.25)); eyeA.set(sin(th) * r, hgt, cos(th) * r + .1); LOW.set(0, .22, lerp(.15, -.35, e));
  const k = S.tilt, lift = k * k * (3 - 2 * k); cam.position.lerpVectors(eyeA, HOME, lift); look.copy(LOW).sub(eyeA).normalize().lerp(DIR, smooth(0, .92, k)).normalize(); const idle = smooth(9, 13, t); cam.position.x += sin(time * .22) * .22 * idle; cam.position.y += sin(time * .17) * .10 * idle;
  cam.up.set(0, 1, 0); if (idle > 0) look.addScaledVector(RIGHT, -sin(time * .22) * .22 * idle / DIST).normalize(); look.add(cam.position); cam.lookAt(look); cam.updateMatrixWorld();

  garden.material.uniforms.uFade.value = S.fade; garden.visible = ground.visible = S.fade > .003; if (garden.visible && (sortIn-- <= 0 || !dt)) { sortIn = SMALL ? 5 : 3; sortGarden(); }
  starsM.material.uniforms.uA.value = lerp(.55, 1, k); moon.set(S.moon, moon.userData.s); moonHalo.set(S.moon * (.62 + .05 * sin(time * .7)), moon.userData.s * 4.6);
  const u = cloud.material.uniforms; u.uForm.value = S.form; u.uAlive.value = S.alive; u.uBase.value = picked === 'photo' ? .85 * smooth(.72, 1, S.form) : 0; cloud.visible = S.form > 0; moveBugs(t, time);
  $('#garden').classList.toggle('hush', !S.word); renderer.render(scene, cam);
}

const made = createScene({ id: 'garden', autoplay: CFG.gardenAutoplay !== false, still: 17, clear: 0x03030a, build, resize, frame, wrap: t => t, pauseBtn: $('#gardenPause'), replayBtn: $('#gardenReplay') });
if (made) $('#garden').classList.add('hush');          // cümle, portre tamamlanınca belirir
