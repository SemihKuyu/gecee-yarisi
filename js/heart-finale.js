/* 2027 — Bölüm 6: çiçeklerden örülmüş, atan anatomik kalp. Kaydırma, 0–10'luk çizelgeyi ileri ve geri sarar:
   0.0 kalp → 1.0 safir taca dalış → 2.2 örümcek zambağı tüneli → 3.7 uzaktaki mavi halka
   → 4.7 taç açılır, kalp karanlık → 5.7 yukarıdan aşağı aydınlanma → 7.8 lub-dub.
   Kalp atışı ve ipçiklerin salınımı kaydırmadan bağımsız sürer. Ayarlar js/config.js içindedir: heartCaption, heartAutoplay. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';
import { CFG, LABELS, RM, SMALL, TAU, FONT, newCanvas, clamp, lerp, smooth, rng, rgb, petal, atlas, glowTex, PREMUL, ADD, billboard, createScene } from './gl-scene.js';

const $ = s => document.querySelector(s), R = rng(2027);
const { sin, cos, abs, min, max, exp, pow, floor, hypot, sqrt, PI } = Math;
const LOOP = 10, FOV = 34, TANF = Math.tan(FOV / 2 * PI / 180);

if (CFG.heartCaption) $('#heartCaption').textContent = CFG.heartCaption;
if (LABELS.gardenCue) $('#gardenCue').textContent = LABELS.gardenCue;

$('#gardenCue').addEventListener('click', () => $('#garden').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }));

/* ══════════ 1) KALBİN YÜZEYİ (uzaklık alanı) ══════════
   Birim: gövde yaklaşık ±1; y yukarı, z izleyiciye doğru. Her satır yuvarlak bir kapsül: a → b, yarıçaplar, tür. */
const BODY = 0, VIO = 1, TRUNK = 2, PUFF = 3, REDP = 4;
const PR = [
  [-.04, .10, 0, .34, -.80, .06, .60, .15, BODY], [-.48, .16, .10, .02, -.48, .16, .42, .32, BODY], [.46, .10, -.06, .42, -.50, -.02, .41, .26, BODY], [-.64, .30, 0, -.60, .06, 0, .20, .27, BODY],
  [-.50, .36, .02, -.56, .86, 0, .19, .165, VIO],                                                                       // üst toplardamar
  [.40, .22, .34, .60, .56, .30, .23, .235, VIO], [.60, .56, .30, .90, .98, .04, .235, .17, VIO],                       // akciğer atardamarı
  [.16, .62, .06, .42, 1.02, .02, .21, .205, VIO], [.42, 1.02, .02, .74, 1.12, -.10, .205, .15, VIO],                   // aort kemeri
  [.0, .36, .10, .03, 1.04, 0, .25, .205, TRUNK],
  [.80, .42, -.1, 1.04, .58, -.08, .12, .08, REDP], [-.72, .44, -.05, -.90, .60, -.05, .11, .08, REDP],
  [-.60, .98, .04, -.60, .98, .04, .13, .13, PUFF], [1.0, 1.05, .04, 1.0, 1.05, .04, .145, .145, PUFF],
];
let hitPart = 0;
function sdf(x, y, z) {
  let b = 9, best = 9;
  for (let i = 0; i < PR.length; i++) {
    const p = PR[i], dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2], q = dx * dx + dy * dy + dz * dz;
    const t = q ? clamp(((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / q) : 0, ex = x - p[0] - dx * t, ey = y - p[1] - dy * t, ez = z - p[2] - dz * t;
    const d = sqrt(ex * ex + ey * ey + ez * ez) - lerp(p[6], p[7], t), k = p[8] === BODY ? .15 : .05;
    if (d < best) { best = d; hitPart = p[8]; }
    const h = max(k - abs(b - d), 0) / k; b = min(b, d) - h * h * k * .25;
  }
  return b;
}
const grad = (x, y, z) => { const e = .012, a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e), m = hypot(a, b, c) || 1; return [a / m, b / m, c / m]; };
const front = (x, y) => { let z = 1.2; for (let i = 0; i < 40; i++) { const d = sdf(x, y, z); if (d < .004) return z; z -= max(d * .85, .004); if (z < -.8) break; } return null; };
const hash = (i, j, k) => { let h = i * 374761393 + j * 668265263 + k * 2147483647 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), c = (a, b, d) => hash(i + a, j + b, k + d);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const segD = (x, y, pts) => { let m = 9; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], dx = c - a, dy = d - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)); m = min(m, hypot(x - a - dx * t, y - b - dy * t)); } return m; };
const AMBER = [[-.74, -.20], [-.42, -.36], [-.10, -.44], [.20, -.35], [.52, -.22], [.86, .08]];      // karıncığın ortasını saran altın kuşak

/* ══════════ 2) ÇİÇEK RESİMLERİ ══════════ */
const COLS = 4, ROWS = 2;
function blossoms(cell) {
  const lily = k => (x, s) => {
    const S = s * .485; x.rotate(k * .7);
    const h = x.createRadialGradient(0, 0, S * .2, 0, 0, S); h.addColorStop(0, 'rgba(60,0,0,.8)'); h.addColorStop(.55, 'rgba(46,0,0,.42)'); h.addColorStop(1, 'rgba(40,0,0,0)'); x.fillStyle = h; x.fillRect(-S, -S, S * 2, S * 2);
    [[20, .78, 1, .082, .16, .46, .05], [16, .62, .86, .092, .26, .66, .1], [12, .40, .60, .1, .38, .92, .2]].forEach(([n, a, b, w, l0, l1, tip], ring) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i + R() * .55 + ring * .4) / n * TAU); petal(x, S * lerp(a, b, R()), S * w * lerp(.8, 1.25, R()), (R() < .5 ? -1 : 1) * lerp(.12, .42, R()), l0, l1 * lerp(.85, 1.1, R()), tip); x.restore(); } });
    for (let i = 0; i < 11; i++) { const a = (i + R() * .6) / 11 * TAU, r = S * lerp(.5, .93, R()), X = cos(a) * r, Y = sin(a) * r; x.strokeStyle = 'rgba(200,60,0,.6)'; x.lineWidth = s * .004; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(X * .6 - Y * .2, Y * .6 + X * .2, X, Y); x.stroke(); x.fillStyle = 'rgba(255,255,0,.95)'; x.beginPath(); x.ellipse(X, Y, s * .012, s * .006, a, 0, TAU); x.fill(); }
    const g = x.createRadialGradient(0, 0, 0, 0, 0, S * .2); g.addColorStop(0, 'rgba(16,0,0,.85)'); g.addColorStop(1, 'rgba(16,0,0,0)'); x.fillStyle = g; x.fillRect(-S, -S, S * 2, S * 2);
  };
  const pom = k => (x, s) => { const S = s * .47; x.rotate(k); for (let i = 0; i < 74; i++) { const u = i / 74, r = S * (1 - u * .86); x.save(); x.rotate(i * 2.39996); petal(x, r * lerp(.86, 1.02, R()), S * lerp(.085, .055, u), (R() - .5) * .5, lerp(.06, .26, u), lerp(.36, 1, pow(u, .7)), lerp(.03, .24, u)); x.restore(); } };
  const fan = (x, s) => { const S = s * .9; x.translate(0, s * .43); [[11, .16, .5], [8, .3, .95]].forEach(([n, l0, l1], ring) => { for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 - 1; x.save(); x.rotate(-PI / 2 + q * 1.15 * (1 - ring * .3)); petal(x, S * lerp(.7, .98, R()) * (1 - ring * .16) * (1 - abs(q) * .18), S * .04, q * .5 + (R() - .5) * .15, l0, l1 * lerp(.85, 1.1, R()), .2 + ring * .2); x.restore(); } }); };
  const bud = (x, s) => { for (let k = 0; k < 17; k++) { const a = k * 2.39996, r = s * .37 * sqrt(k / 17), S = s * lerp(.12, .085, k / 17); x.save(); x.translate(cos(a) * r, sin(a) * r); x.rotate(R() * TAU); for (let i = 0; i < 9; i++) { x.save(); x.rotate(i / 9 * TAU); petal(x, S * 1.1, S * .24, .2, .25, .95, .25); x.restore(); } x.fillStyle = 'rgba(200,190,0,.8)'; x.beginPath(); x.arc(0, 0, S * .16, 0, TAU); x.fill(); x.restore(); } };
  return atlas(cell, COLS, ROWS, [lily(0), lily(1), lily(2), pom(0), pom(1), fan, bud, lily(3)]);
}

/* ══════════ 3) GÖLGELENDİRİCİLER ══════════ */
const U = { uTime: { value: 0 }, uBeat: { value: 0 }, uTwist: { value: 0 }, uWave: { value: -3 }, uFront: { value: 0 }, uPx: { value: 800 }, uFade: { value: 1 }, uCrown: { value: 1 }, uOpen: { value: 1 }, uCrownFade: { value: 1 } };
/* Kalp atışının ortak biçim değişimi: yuvarlak şişme + hafif burulma + uçtan yukarı toplanma */
const BEAT = `uniform float uTime, uBeat, uTwist;
vec3 beatAt(vec3 p, vec3 n, float w){ p += n * uBeat * w * .052; float a = uTwist * w * (p.y + .9) * .085, c = cos(a), s = sin(a); p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); p.y += uBeat * w * .035 * smoothstep(.2, -1., p.y); return p; }`;
const WAVE = `uniform float uWave, uFront;
vec2 waveAt(float y, float j){ float q = y - uWave + (j - .5) * .42; return vec2(smoothstep(-.12, .5, q), uFront * exp(-pow((q - .12) / .2, 2.))); }`;
const flowerFrag = `uniform sampler2D uMap; varying vec3 vCol; varying vec4 vL; varying vec3 vR; varying float vA, vB;
void main(){ vec2 c = gl_PointCoord - .5; c = vec2(vR.x * c.x - vR.y * c.y, vR.y * c.x + vR.x * c.y); if (max(abs(c.x), abs(c.y)) > .497) discard;
  vec2 cell = vec2(mod(vR.z, ${COLS}.), floor(vR.z / ${COLS}.)); vec4 t = texture2D(uMap, (cell + c + .5) / vec2(${COLS}., ${ROWS}.), vB); if (t.a < .012) discard;
  float l = t.r / t.a, h = t.g / t.a, k = vL.x;
  vec3 col = vCol * (.12 + l * 1.12) * k; col += mix(vCol, vec3(1., .78, .68), .42) * pow(l, 2.4) * k * k * .46; col += vec3(1., .74, .42) * h * k * .6;
  col += vec3(.42, .46, 1.) * vL.y * l * .55; col += vec3(1., .66, .38) * vL.z * (l * .8 + .1); col += vec3(.10, .30, 1.) * vL.w * l * .9;
  gl_FragColor = vec4(min(col, 1.), 1.) * t.a * vA; }`;
const heartVert = `attribute vec3 aN, aCol; attribute vec4 aD; attribute vec2 aS; uniform float uPx, uFade, uCrown; varying vec3 vCol; varying vec4 vL; varying vec3 vR; varying float vA, vB; ${BEAT} ${WAVE}
void main(){ vec3 p = beatAt(position, aN, aS.y); p += aN * sin(uTime * .9 + aD.w * 40.) * .004; vec4 mv = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * aN);
  float key = max(0., dot(n, normalize(vec3(-.46, .52, .72)))), rim = pow(1. - abs(n.z), 2.2) * max(0., n.x * .8 + n.y * .45 + .1); vec2 w = waveAt(position.y, aD.w);
  float pulse = 1. + uBeat * (.10 + .20 * aS.y);
  vL = vec4((.17 + .16 * max(0., n.x) + .98 * pow(key, 1.1)) * aS.x * w.x * pulse, rim * w.x * .9, w.y * .42 * (.3 + key), max(0., aN.y * .75 + .25) * smoothstep(.25, 1.15, p.y) * uCrown);
  vB = 0.; vCol = aCol; float r = aD.z + sin(uTime * .5 + aD.w * 30.) * .05; vR = vec3(cos(r), sin(r), aD.y); vA = uFade * smoothstep(.3, .9, -mv.z);
  gl_PointSize = min(aD.x * uPx / -mv.z, 900.); gl_Position = projectionMatrix * mv; }`;

/* ══════════ 4) KALP BULUTU ══════════ */
const HUE = { wine: rgb('#8f1020'), ruby: rgb('#c81426'), crimson: rgb('#ea2430'), sun: rgb('#ff4a38'), plum: rgb('#5a2190'), violet: rgb('#8a3cc4'), magenta: rgb('#c844a8'), lilac: rgb('#c08cf0'), amber: rgb('#ff8a2e'), gold: rgb('#ffb45e'), white: rgb('#e9ecf8'), coral: rgb('#ee5a50') };
let group, main, over, pos, depthKey, order;
const points = (data, idx, map, vert, uni, extra = {}) => {
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of data) g.setAttribute(k, new THREE.BufferAttribute(v, n)); if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { ...uni, uMap: { value: map } }, vertexShader: vert, fragmentShader: flowerFrag, ...extra })); m.frustumCulled = false; return m;
};
function* buildHeart(map) {
  const want = SMALL ? 2500 : 5900, rmin = SMALL ? .034 : .0215, grid = new Map(), key = (x, y, z) => (floor(x / rmin) * 73856093) ^ (floor(y / rmin) * 19349663) ^ (floor(z / rmin) * 83492791), pts = [];
  for (let tries = 0; pts.length < want && tries < want * 9; tries++) {
    if (tries % 1500 === 1499) yield;
    const p = PR[R() < .6 ? floor(R() * 4) : 4 + floor(R() * (PR.length - 4))], t = R(), th = R() * TAU, u = R() * 2 - 1, s = sqrt(1 - u * u), r = lerp(p[6], p[7], t) * 1.05;
    let x = lerp(p[0], p[3], t) + r * s * cos(th), y = lerp(p[1], p[4], t) + r * u, z = lerp(p[2], p[5], t) + r * s * abs(sin(th)) * (R() < .82 ? 1 : -.6), g;
    for (let k = 0; k < 3; k++) { const d = sdf(x, y, z); g = grad(x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    if (abs(sdf(x, y, z)) > .02 || g[2] < -.45) continue; const part = hitPart; let nearby = false;
    for (let i = -1; i < 2 && !nearby; i++) for (let j = -1; j < 2 && !nearby; j++) for (let k = -1; k < 2 && !nearby; k++) { const c = grid.get(key(x + i * rmin, y + j * rmin, z + k * rmin)); if (c) for (const o of c) if (hypot(o.x - x, o.y - y, o.z - z) < rmin) { nearby = true; break; } }
    if (nearby) continue; const o = { x, y, z, n: g, part }, kk = key(x, y, z); if (grid.has(kk)) grid.get(kk).push(o); else grid.set(kk, [o]); pts.push(o);
  }
  yield;
  const N = pts.length, col = new Float32Array(N * 3), nrm = new Float32Array(N * 3), D = new Float32Array(N * 4), S = new Float32Array(N * 2), big = SMALL ? 1.32 : 1; pos = new Float32Array(N * 3);
  const heroes = [], hs = SMALL ? .1 : .078; pts.forEach(o => { if (o.n[2] < 0) return; const r = hs * lerp(.8, 1.35, noise(o.x * 4 + 3, o.y * 4, o.z * 4)); if (heroes.some(h => abs(h.x - o.x) < r && hypot(h.x - o.x, h.y - o.y, h.z - o.z) < r)) return; o.hero = true; heroes.push(o); });
  pts.forEach((o, i) => {
    const [nx, ny, nz] = o.n, r = R(), clump = noise(o.x * 7 + 9, o.y * 7, o.z * 7), broad = noise(o.x * 2.8, o.y * 2.8 + 5, o.z * 2.8), ao = clamp(sdf(o.x + nx * .16, o.y + ny * .16, o.z + nz * .16) / .15, .1);
    let sh = lerp(.32, 1.08, ao) * lerp(.46, 1.22, smooth(.26, .74, clump)), size = lerp(.095, .15, pow(R(), 1.5)) * lerp(.85, 1.25, clump), c, cell;
    if (o.part === BODY) {
      const band = segD(o.x, o.y, AMBER) + (clump - .5) * .05, far = smooth(.5, .98, o.x);
      if (nz > .1 && band < .062 && r < .62 && broad > .24) { c = r < .26 ? HUE.gold : HUE.amber; sh = sh * .95 + .16; size *= .84; }
      else { c = o.y < -.62 ? (r < .5 ? HUE.wine : HUE.ruby) : r < .20 ? HUE.wine : r < .52 ? HUE.ruby : r < .86 ? HUE.crimson : HUE.sun; if (R() < far * .5) { c = HUE.plum; sh *= .8; } sh *= lerp(1, .74, smooth(-.5, -1, o.y)); }
    } else if (o.part === VIO) { c = r < .30 ? HUE.plum : r < .66 ? HUE.violet : r < .84 ? HUE.magenta : HUE.lilac; sh *= 1.12; }
    else if (o.part === TRUNK) { c = r < .3 ? HUE.coral : r < .62 ? HUE.magenta : r < .82 ? HUE.violet : HUE.crimson; sh *= lerp(1, .6, smooth(.75, 1.05, o.y)); }
    else if (o.part === PUFF) { c = HUE.white; size *= .8; sh = sh * .75 + .38; }
    else { c = r < .5 ? HUE.coral : HUE.ruby; size *= .85; }
    const rimSide = abs(nz) < .34;
    if (o.part === PUFF) cell = r < .6 ? 6 : 3; else if (o.hero) cell = [0, 1, 3, 4, 3, 4][floor(R() * 6)]; else cell = rimSide && R() < .55 ? 5 : [0, 1, 2, 7][floor(R() * 4)];
    if (o.hero) { size = lerp(.13, .20, R()) * (o.part === PUFF ? .7 : 1); sh = sh * 1.18 + .08; } else sh *= .62;
    const lift = (clump - .4) * .06 + (o.hero ? .028 : 0), j = lerp(.86, 1.12, R());
    pos.set([o.x + nx * lift, o.y + ny * lift, o.z + nz * lift], i * 3); nrm.set(o.n, i * 3); col.set(c.map(v => v * j), i * 3);
    D.set([size * big, cell, cell === 5 ? Math.atan2(nx, ny) * -1 + (R() - .5) * .5 : R() * TAU, R()], i * 4); S.set([clamp(sh, .03, 1.3), o.part === BODY ? smooth(.7, -.1, o.y) : .14], i * 2);
  });
  yield;
  order = new Uint32Array(N).map((_, i) => i); depthKey = new Float32Array(N);
  const data = [['position', pos, 3], ['aN', nrm, 3], ['aCol', col, 3], ['aD', D, 4], ['aS', S, 2]];
  main = points(data, order, map, heartVert, U); main.renderOrder = 1; group.add(main);

  /* damarlar: yüzeye sarılan, ışıklı kızıl ve kobalt atardamarlar (gerçek 3B borular) */
  const V = [
    [0, [[-.02, -.10], [-.13, -.30], [-.20, -.48], [-.10, -.62], [.06, -.70], [.18, -.80]]], [1, [[-.17, -.42], [-.19, -.58], [-.06, -.68], [.12, -.70], [.25, -.70]]],
    [0, [[.58, -.12], [.60, -.32], [.52, -.46], [.52, -.60], [.42, -.74], [.37, -.88]]], [1, [[.48, -.24], [.56, -.42], [.50, -.58], [.45, -.70]]],
    [1, [[-.70, .10], [-.74, -.10], [-.64, -.30], [-.52, -.46], [-.40, -.58]]], [0, [[-.66, .22], [-.50, .24], [-.34, .20], [-.18, .24], [-.04, .16]]],
    [0, [[.88, .30], [.90, .12], [.80, -.04], [.72, -.18]]], [1, [[.22, -.28], [.27, -.48], [.33, -.64], [.31, -.84]]], [0, [[-.36, -.02], [-.42, -.18], [-.36, -.32], [-.28, -.42]]], [1, [[.30, .20], [.26, .04], [.32, -.10], [.40, -.18]]],
  ];
  const vm = [0, 1].map(k => new THREE.ShaderMaterial({ ...PREMUL, depthTest: true, depthWrite: true, uniforms: { ...U, uA: { value: new THREE.Color(k ? '#1a2fc8' : '#b40c1c') }, uB: { value: new THREE.Color(k ? '#7fb2ff' : '#ff6a58') } },
    vertexShader: `uniform float uFade; varying vec3 vN; varying vec3 vP; varying float vLit, vF; ${BEAT} ${WAVE} void main(){ float w = smoothstep(.7, -.1, position.y); vec3 p = beatAt(position, normalize(position + vec3(0., .2, .25)), w); vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vP = -mv.xyz; vec2 q = waveAt(position.y, .5); vLit = q.x; vF = q.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uBeat, uFade; varying vec3 vN, vP; varying float vLit, vF; void main(){ vec3 n = normalize(vN); float d = max(0., dot(n, normalize(vec3(-.4, .55, .75)))), sp = pow(max(0., dot(reflect(-normalize(vec3(-.4, .55, .75)), n), normalize(vP))), 14.); vec3 c = uA * (.22 + d * .85) + uB * (sp * .75 + uBeat * .42 * d + pow(1. - abs(n.z), 2.) * .3); gl_FragColor = vec4((c * vLit + vec3(1., .6, .35) * vF * .5) * uFade, uFade * (.25 + .75 * vLit)); }` }));
  const veinPts = [];
  V.forEach(([hue, p]) => {
    const flat = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(34), on = [];
    for (const q of flat) { const z = front(q.x, q.y); if (z !== null) on.push(new THREE.Vector3(q.x, q.y, z + .055)); } if (on.length < 6) return;
    veinPts.push(...on); const curve = new THREE.CatmullRomCurve3(on), g = new THREE.TubeGeometry(curve, 60, hue ? .0135 : .019, 7), a = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i <= 60; i++) { const k = 1 - .62 * i / 60, c = curve.getPointAt(i / 60); for (let j = 0; j < 8; j++) { const q = i * 8 + j; a.setXYZ(q, lerp(c.x, a.getX(q), k), lerp(c.y, a.getY(q), k), lerp(c.z, a.getZ(q), k)); } } n.needsUpdate = true;
    const m = new THREE.Mesh(g, vm[hue]); m.renderOrder = 2; m.frustumCulled = false; group.add(m);
  });
  yield;
  /* damarların ve tacın dibinin üzerine binen birkaç çiçek: her şey tek bir örgü gibi görünür */
  const top = []; for (let i = 0; i < N; i++) { const o = pts[i]; if (o.n[2] < .1) continue; if (o.part === TRUNK && o.y > .80 && o.y < 1.06 && o.z > 0) { if (R() < .6) top.push(i); } else if (!o.hero && R() < .035 && veinPts.some(v => hypot(v.x - o.x, v.y - o.y, v.z - o.z) < .055)) top.push(i); }
  over = points(data, new Uint32Array(top), map, heartVert, { ...U, uFade: { value: 1 } }); over.renderOrder = 7; group.add(over);
}
const eye = new THREE.Vector3(), inv = new THREE.Matrix4();
function sortHeart(cam) {
  inv.copy(group.matrixWorld).invert(); eye.copy(cam.position).applyMatrix4(inv); const n = depthKey.length;
  for (let i = 0; i < n; i++) { const x = pos[i * 3] - eye.x, y = pos[i * 3 + 1] - eye.y, z = pos[i * 3 + 2] - eye.z; depthKey[i] = x * x + y * y + z * z; }
  order.sort((a, b) => depthKey[b] - depthKey[a]); main.geometry.index.needsUpdate = true;
}

/* ══════════ 5) SAFİR TAÇ ══════════ */
const CROWN = [.03, 1.14, 0], CS = .82;
function buildCrown(uni, target) {
  const g = new THREE.Group(), rows = [];
  [[14, .115, .16, .56, .02, .062], [20, .13, .32, .50, .16, .072], [26, .15, .46, .50, .34, .08], [24, .16, .54, .40, .50, .088], [18, .16, .46, .26, .52, .088]].forEach(([n, r0, len, up, dr, w], ring) => { for (let i = 0; i < n; i++) rows.push([(i + R() * .5) / n * TAU + ring * .4, r0, len * lerp(.84, 1.14, R()), up * lerp(.86, 1.16, R()), dr * lerp(.82, 1.2, R()), w * lerp(.85, 1.2, R()), (R() - .5) * .5, ring, R()]); });
  const plane = new THREE.PlaneGeometry(1, 1, 6, 16), ig = new THREE.InstancedBufferGeometry(); ig.index = plane.index; ig.setAttribute('position', plane.attributes.position); ig.instanceCount = rows.length;
  ig.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(0, 4))), 4)); ig.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(4, 8))), 4)); ig.setAttribute('aJ', new THREE.InstancedBufferAttribute(new Float32Array(rows.map(r => r[8])), 1));
  const pet = new THREE.Mesh(ig, new THREE.ShaderMaterial({
    ...PREMUL, depthTest: true, depthWrite: true, side: THREE.DoubleSide, uniforms: uni,
    vertexShader: `attribute vec4 aA, aB; attribute float aJ; uniform float uTime, uBeat, uOpen; varying float vU, vV, vJ, vRing; varying vec3 vN, vP;
      vec3 at(float u, float v){ float op = mix(.30, 1., uOpen), br = 1. + uBeat * .03 + sin(uTime * .9 + aJ * 6.3) * .014, rr = aA.y + aA.z * u * br * op, dr = aB.x * mix(.2, 1., uOpen), h = aA.w * mix(1.18, 1., uOpen) * u - dr * u * u + sin(u * 7. + aJ * 9.) * .010;
        float w = aB.y * pow(max(0., sin(3.14159 * pow(clamp(u, .02, 1.), .7))), .7) * (1. + .13 * sin(u * 13. + aJ * 20.)) * smoothstep(1., .93, u), sd = v * w + aB.z * u * u * .16, c = cos(aA.x), s = sin(aA.x); h += v * v * w * .5 - abs(v) * w * .08;
        return vec3(c * rr - s * sd, h, s * rr + c * sd); }
      void main(){ vU = position.y + .5; vV = position.x * 2.; vJ = aJ; vRing = aB.w; vec3 p = at(vU, vV), a = at(min(vU + .03, 1.03), vV) - p, b = at(vU, vV + .08) - at(vU, vV - .08); vN = normalize(normalMatrix * normalize(cross(b, a) + vec3(0., 1e-5, 0.))); vec4 mv = modelViewMatrix * vec4(p, 1.); vP = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uCrownFade, uBeat, uTime; varying float vU, vV, vJ, vRing; varying vec3 vN, vP;
      void main(){ vec3 n = normalize(vN), v = normalize(vP); if (dot(n, v) < 0.) n = -n; float f = 1. - abs(dot(n, v)), d = max(0., dot(n, normalize(vec3(-.35, .6, .7)))), out3 = smoothstep(1.5, 3.5, vRing);
        vec3 deep = vec3(.010, .030, .26), mid = mix(vec3(.035, .20, .95), vec3(.030, .11, .78), out3), tip = mix(vec3(.42, .86, 1.), vec3(.20, .52, 1.), out3);
        vec3 c = mix(deep, mid, smoothstep(.02, .5, vU)); c = mix(c, tip, smoothstep(.52, 1., vU) * (.55 + .45 * vJ)); c *= .42 + d * .8;
        float veins = pow(.5 + .5 * cos(vV * 15. + sin(vU * 9.) * .8), 9.), rib = exp(-abs(vV) * 9.); c += tip * (veins * .10 + rib * .22) * smoothstep(0., .5, vU); c += vec3(.30, .72, 1.) * pow(f, 2.2) * .55 * smoothstep(.05, .5, vU); c += tip * smoothstep(.78, 1., abs(vV)) * .28 * smoothstep(.1, .6, vU);
        c *= 1. + uBeat * .14; float a = uCrownFade * mix(1., .90, vU); gl_FragColor = vec4(min(c, 1.) * a, a); }` }));
  pet.frustumCulled = false; pet.renderOrder = 4; g.add(pet);

  /* taç boğazı: içi zifiri karanlık boru */
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(.14, .10, 1.5, 28, 1, true), new THREE.ShaderMaterial({ ...PREMUL, depthTest: true, depthWrite: true, side: THREE.BackSide, uniforms: uni, vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uCrownFade; varying float vY; void main(){ gl_FragColor = vec4(vec3(.012, .03, .22) * smoothstep(.45, .75, vY) * uCrownFade, uCrownFade); }' }));
  throat.position.y = -.66; throat.renderOrder = 3; g.add(throat); const plug = new THREE.Mesh(new THREE.CircleGeometry(.11, 24), new THREE.ShaderMaterial({ ...PREMUL, uniforms: uni, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uCrownFade; void main(){ gl_FragColor = vec4(0., 0., 0., uCrownFade); }' })); plug.rotation.x = -PI / 2; plug.position.y = -1.4; plug.renderOrder = 3; g.add(plug); g.throat = [throat, plug];

  /* altın uçlu ince ipçikler */
  const nf = SMALL ? 54 : 96, fa = new Float32Array(nf * 4), fj = new Float32Array(nf); for (let i = 0; i < nf; i++) { const e = pow(R(), .7); fa.set([i * 2.39996 + R() * .4, lerp(.055, .125, R()), .08 + e * .74, 1.0 - .46 * e * e - R() * .34], i * 4); fj[i] = R(); }
  const FIL = `attribute vec4 aF; attribute float aJ; uniform float uTime, uBeat, uOpen; vec3 fil(float u){ float sw = sin(uTime * .8 + aJ * 9.) * .035 + sin(uTime * 1.7 + aJ * 23.) * .012 + uBeat * .035 * sin(aJ * 50.), a = aF.x + sw * u, r = mix(aF.y, aF.z * mix(.35, 1., uOpen), u * u * (1.4 - .4 * u)), h = aF.w * mix(.62, 1., uOpen) * (1. + uBeat * .02) * sin(u * 1.45) / .9927; return vec3(cos(a) * r + sw * u * .5, h - .06, sin(a) * r); }`;
  const strip = new THREE.PlaneGeometry(1, 1, 1, 14), fg = new THREE.InstancedBufferGeometry(); fg.index = strip.index; fg.setAttribute('position', strip.attributes.position); fg.setAttribute('aF', new THREE.InstancedBufferAttribute(fa, 4)); fg.setAttribute('aJ', new THREE.InstancedBufferAttribute(fj, 1)); fg.instanceCount = nf;
  const fil = new THREE.Mesh(fg, new THREE.ShaderMaterial({ ...PREMUL, depthTest: true, side: THREE.DoubleSide, uniforms: uni, vertexShader: `${FIL} varying float vU, vV, vN; void main(){ vU = position.y + .5; vV = position.x * 2.; vec4 a = modelViewMatrix * vec4(fil(vU), 1.), b = modelViewMatrix * vec4(fil(vU + .04), 1.); vec2 d = b.xy / -b.z - a.xy / -a.z; d = length(d) > 1e-6 ? normalize(d) : vec2(0., 1.); a.xy += vec2(-d.y, d.x) * vV * mix(.0055, .0036, vU); vN = smoothstep(.26, .72, -a.z); gl_Position = projectionMatrix * a; }`, fragmentShader: 'uniform float uCrownFade; varying float vU, vV, vN; void main(){ float a = (1. - vV * vV * .6) * uCrownFade * .92 * vN; gl_FragColor = vec4(mix(vec3(.05, .16, .75), vec3(.55, .90, 1.), vU) * a, a); }' }));
  fil.frustumCulled = false; fil.renderOrder = 5; g.add(fil);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nf * 3), 3)); tg.setAttribute('aF', new THREE.BufferAttribute(fa, 4)); tg.setAttribute('aJ', new THREE.BufferAttribute(fj, 1));
  const tips = new THREE.Points(tg, new THREE.ShaderMaterial({ ...PREMUL, depthTest: true, uniforms: uni, vertexShader: `${FIL} uniform float uPx; varying float vJ; void main(){ vJ = aJ; vec4 mv = modelViewMatrix * vec4(fil(1.), 1.); gl_PointSize = min(.062 * uPx / -mv.z, 260.); gl_Position = projectionMatrix * mv; }`, fragmentShader: 'uniform float uCrownFade, uBeat; varying float vJ; void main(){ vec2 c = gl_PointCoord - .5; float a = vJ * 6.; c = vec2(cos(a) * c.x - sin(a) * c.y, sin(a) * c.x + cos(a) * c.y); float r = length(c * vec2(1., 2.1)), body = smoothstep(.21, .15, r), halo = exp(-dot(c, c) * 26.) * (.34 + uBeat * .2); vec3 col = mix(vec3(.86, .48, .14), vec3(1., .90, .62), smoothstep(.16, 0., length(c * vec2(1., 2.1) + vec2(.03, .05)))); gl_FragColor = vec4(col * body + vec3(1., .62, .24) * halo * (1. - body), body) * uCrownFade; }' }));
  tips.frustumCulled = false; tips.renderOrder = 6; g.add(tips); target.add(g); return g;
}

/* ══════════ 6) ÖRÜMCEK ZAMBAĞI TÜNELİ ══════════ */
const T = { uTime: U.uTime, uPx: U.uPx, uFade: { value: 0 }, uCam: { value: 0 }, uTurn: { value: 0 } }, RU = { uTime: U.uTime, uPx: U.uPx, uBeat: { value: 0 }, uOpen: { value: .55 }, uCrownFade: { value: 0 } };
const FAR = 30, NEAR_D = 2.0;
let tunnel, sceneT, ring, petalsIn;
function buildTunnel(map) {
  sceneT = new THREE.Scene(); sceneT.fog = new THREE.FogExp2(0x050207, .19);       // yoğunluk gölgelendiricide kullanılır
  const n = SMALL ? 620 : 1150, p = new Float32Array(n * 3), c = new Float32Array(n * 3), D = new Float32Array(n * 4), S = new Float32Array(n * 2), list = [];
  for (let i = 0; i < n; i++) { const u = i / n, white = R() < .24, front2 = R() < .16; list.push({ z: -u * (FAR + 1) + 1.2, a: i * 2.39996 + R() * .8, r: front2 ? lerp(.72, .95, R()) : lerp(1.0, 1.75, R()), c: white ? HUE.white : [HUE.wine, HUE.ruby, HUE.crimson, HUE.crimson][floor(R() * 4)], s: front2 ? lerp(.36, .6, R()) : lerp(.65, 1.25, R()), l: white ? 1.0 : 1.05, cell: R() < .72 ? [0, 1, 2, 7][floor(R() * 4)] : 5 }); }
  list.sort((a, b) => a.z - b.z).forEach((o, i) => { p.set([o.r, o.a, o.z], i * 3); c.set(o.c, i * 3); D.set([o.s, o.cell, R() * TAU, R()], i * 4); S.set([o.l * lerp(.5, 1.15, R()), 0], i * 2); });
  tunnel = points([['position', p, 3], ['aCol', c, 3], ['aD', D, 4], ['aS', S, 2]], null, map, `attribute vec3 aCol; attribute vec4 aD; attribute vec2 aS; uniform float uTime, uPx, uFade, uTurn, uDen; varying vec3 vCol; varying vec4 vL; varying vec3 vR; varying float vA, vB;
    void main(){ float a = position.y + uTurn + position.z * .07 + sin(uTime * .5 + aD.w * 20.) * .03; vec3 q = vec3(cos(a) * position.x, sin(a) * position.x, position.z); vec4 mv = modelViewMatrix * vec4(q, 1.); float d = -mv.z, fog = exp(-pow(d * uDen, 2.)); vB = 4.2 * smoothstep(2.1, .45, d);
      float side = .45 + .75 * max(0., dot(vec2(cos(a), sin(a)), vec2(.45, -.75))) + .35 * max(0., -cos(a)); vL = vec4(aS.x * fog * side, 0., 0., fog * .10); vCol = aCol; float r = aD.z + uTime * (aD.w - .5) * .35; vR = vec3(cos(r), sin(r), aD.y);
      vA = uFade * smoothstep(.12, .75, d) * smoothstep(.02, .35, fog); gl_PointSize = min(aD.x * uPx / max(d, .05), 1000.); gl_Position = projectionMatrix * mv; }`, { ...T, uDen: { value: sceneT.fog.density } });
  sceneT.add(tunnel); ring = buildCrown(RU, sceneT); ring.scale.setScalar(CS); ring.rotation.x = PI / 2; ring.position.z = -FAR;
}

/* ══════════ 6b) KALBİN İÇİNDEKİ YAZILAR ══════════
   Yalnızca tünelde görünür. Minik çiçekler karanlıkta toplanıp yazıyı kurar; kamera içinden geçerken dağılır.
   Her şey kameraya uzaklıktan hesaplanır, bu yüzden geri kaydırınca aynı yoldan geri döner. */
const INSIDE = (Array.isArray(CFG.heartInside) ? CFG.heartInside : []).map(s => String(s).trim()).filter(Boolean).slice(0, 3), THREE_WORDS = INSIDE.length > 2, words = [];
const INSIDE_Z = THREE_WORDS ? [-10, -17, -23.5] : [-11, -20.5], INSIDE_T = THREE_WORDS ? [[2.36, 2.56], [2.84, 3.09], [3.34, 3.62]] : [[2.42, 2.68], [3.05, 3.40]];      // yazıların derinliği · okundukları zaman aralıkları
function buildInside(map) {
  INSIDE.forEach((str, k) => {
    // uzun cümle iki dengeli satıra bölünür
    const parts = str.split(/\s+/); let lines = [str];
    if (str.length > 10 && parts.length > 1) { let best = 1e9; for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' '), m = max(a.length, b.length); if (m < best) { best = m; lines = [a, b]; } } }
    const F = 200, m = newCanvas(4, 4).getContext('2d'); m.font = `italic 600 ${F}px ${FONT}`; const tw = max(...lines.map(l => m.measureText(l).width)), W = Math.ceil(tw + 80), LH = F * .92, H = Math.ceil(LH * lines.length + 90), c = newCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
    x.font = m.font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.lineJoin = 'round'; lines.forEach((l, i) => { const y = H / 2 + (i - (lines.length - 1) / 2) * LH; x.fillText(l, W / 2, y); x.strokeText(l, W / 2, y); });
    const d = x.getImageData(0, 0, W, H).data, wide = lines.length > 1 ? 1.34 : 1.12, u = wide / tw, rows = [], gap = (lines.length > 1 ? .0074 : .0125) * (SMALL ? 1.08 : 1), grid = new Map(), want = (lines.length > 1 ? 3600 : 1900) * (SMALL ? .8 : 1), petalS = lines.length > 1 ? .0245 : .044;
    // yazının altında ve yanlarında, onu taşıyan zambak çelengi (önce çizilir)
    const gn = SMALL ? 22 : 34, hh = H * u / 2; for (let i = 0; i < gn; i++) { const q = i / (gn - 1) * 2 - 1, white = R() < .3; rows.push([q * wide * .60 + (R() - .5) * .05, -hh * (lines.length > 1 ? .90 : .74) - .10 * (1 - q * q) + (R() - .5) * .05, -.05 - R() * .1, ...(white ? HUE.white : [HUE.ruby, HUE.crimson, HUE.wine][floor(R() * 3)]), lerp(.10, .21, R()) * (1 - abs(q) * .35), [0, 1, 2, 7, 5][floor(R() * 5)], R() * TAU, R(), .82, 0]); }
    for (let g = 0; rows.length < want && g < want * 40; g++) {
      const i = R() * W, j = R() * H; if (d[((j | 0) * W + (i | 0)) * 4 + 3] < 140) continue; const X = (i - W / 2) * u, Y = (H / 2 - j) * u, key = floor(X / gap) * 7919 + floor(Y / gap); if (grid.has(key)) continue; grid.set(key, 1);
      const r = R(), col = r < .46 ? [1, .92, .86] : r < .76 ? [1, .74, .76] : r < .90 ? [1, .80, .52] : [.98, .42, .48]; rows.push([X, Y, (R() - .5) * .035, ...col, petalS * lerp(.72, 1.25, R()), [6, 3, 4, 0][floor(R() * 4)], R() * TAU, R(), lerp(1.0, 1.9, R()), 1]);
    }
    const n = rows.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), D = new Float32Array(n * 4), S = new Float32Array(n * 2); rows.forEach((o, i) => { P.set(o.slice(0, 3), i * 3); C.set(o.slice(3, 6), i * 3); D.set(o.slice(6, 10), i * 4); S.set(o.slice(10, 12), i * 2); });
    const w = points([['position', P, 3], ['aCol', C, 3], ['aD', D, 4], ['aS', S, 2]], null, map, `attribute vec3 aCol; attribute vec4 aD; attribute vec2 aS; uniform float uTime, uPx, uFade, uS; varying vec3 vCol; varying vec4 vL; varying vec3 vR; varying float vA, vB;
      void main(){ float d0 = -(modelViewMatrix * vec4(0., 0., 0., 1.)).z, j = aD.w, k = fract(j * 57.3), away = smoothstep(6.6 - k * .8, 9.6 - k * 1.2, d0), open = 1. - smoothstep(.45, 2.0 - k * .5, d0); float a = j * 6.2832 + away * 2.4; vec2 dir = vec2(cos(a), sin(a)); vec3 p = position; p.xy *= uS; p.xy += dir * (away * (.18 + .42 * k) + open * (.10 + .55 * k)) + normalize(p.xy + dir * .05) * open * .35; p.z += (away * .9 - open * .4) * (k - .5);
        p.xy += vec2(sin(uTime * .9 + j * 40.), cos(uTime * .8 + j * 31.)) * .0022; vec4 mv = modelViewMatrix * vec4(p, 1.); float d = -mv.z, fog = exp(-pow(d * .135, 2.)), tw = .5 + .5 * sin(uTime * (1. + k * 1.8) + j * 70.);
        vB = 3.6 * (1. - smoothstep(.35, 1.1, d)); vCol = aCol; vL = vec4(aS.x * mix(fog, .40 + .30 * fog, aS.y) * (.92 + .16 * tw), 0., 0., 0.); float r = aD.z + sin(uTime * .5 + j * 30.) * .12 + (away + open) * 2.; vR = vec3(cos(r), sin(r), aD.y);
        vA = uFade * smoothstep(.16, .8, d) * (1. - open * .55) * (1. - away * .55) * smoothstep(.03, .22, fog); gl_PointSize = min(aD.x * mix(1., uS, .9) * uPx / max(d, .05), 700.); gl_Position = projectionMatrix * mv; }`, { uTime: U.uTime, uPx: U.uPx, uFade: T.uFade, uS: { value: 1 } });
    w.position.z = INSIDE_Z[k]; w.renderOrder = 9; sceneT.add(w); words.push(w);
  });
}
/* Yazıların okunduğu aralıklarda kaydırma yavaşlar: hız eğrisi yumuşaktır, çizelgenin sırası değişmez. */
const WARP = (() => {
  const n = 1000, tau = new Float32Array(n + 1), slow = INSIDE_T.slice(0, INSIDE.length); let sum = 0;
  for (let i = 1; i <= n; i++) { const t = (i - .5) / n * LOOP; let v = 1; for (const [a, b] of slow) v -= .86 * smooth(a - .13, a + .02, t) * (1 - smooth(b - .02, b + .13, t)); sum += LOOP / n / v; tau[i] = sum; }
  return { total: sum, at(p) { const q = clamp(p) * sum; let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; if (tau[m] <= q) a = m; else b = m; } return (a + (q - tau[a]) / (tau[b] - tau[a] || 1)) / n * LOOP; } };
})();

/* ══════════ 7) SAHNE ══════════ */
let scene, cam, camT, crown, aura, blue, dust, sortIn = 0, heroD = 7, heroT = .52;
function* build() {
  scene = new THREE.Scene(); group = new THREE.Group(); scene.add(group); cam = new THREE.PerspectiveCamera(FOV, 1, .02, 60); camT = new THREE.PerspectiveCamera(FOV, 1, .05, 60);
  const map = blossoms(SMALL ? 256 : 384); yield;
  aura = billboard(glowTex([[0, 'rgba(190,30,48,.55)'], [.4, 'rgba(120,14,40,.22)'], [1, 'rgba(60,4,30,0)']], 256)); aura.position.set(.02, -.1, -.6); aura.renderOrder = 0; scene.add(aura);
  blue = billboard(glowTex([[0, 'rgba(70,130,255,.6)'], [.35, 'rgba(30,60,220,.22)'], [1, 'rgba(10,20,120,0)']], 256)); blue.position.set(CROWN[0], CROWN[1] + .3, -.3); blue.renderOrder = 0; scene.add(blue);
  yield* buildHeart(map); crown = buildCrown(U, group); crown.position.set(...CROWN); crown.scale.setScalar(CS); yield;
  // boğazın içinde gölgede bekleyen kızıl yapraklar
  const n = 46, p = new Float32Array(n * 3), c = new Float32Array(n * 3), nn = new Float32Array(n * 3), D = new Float32Array(n * 4), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = R() * TAU, y = CROWN[1] - .22 - (1 - i / n) * .95; p.set([CROWN[0] + cos(a) * .115, y, sin(a) * .115], i * 3); c.set(R() < .8 ? HUE.ruby : HUE.white, i * 3); nn.set([-cos(a) * .3, .95, -sin(a) * .3], i * 3); D.set([lerp(.09, .16, R()), [0, 1, 2, 5][floor(R() * 4)], R() * TAU, R()], i * 4); S.set([.26, 0], i * 2); }
  petalsIn = points([['position', p, 3], ['aN', nn, 3], ['aCol', c, 3], ['aD', D, 4], ['aS', S, 2]], null, map, heartVert, { ...U, uFade: { value: 0 }, uWave: { value: -9 }, uFront: { value: 0 }, uCrown: { value: 0 } }); petalsIn.renderOrder = 6; group.add(petalsIn);
  // havada asılı ışık tozları
  const m = SMALL ? 60 : 130, dp = new Float32Array(m * 3), dj = new Float32Array(m); for (let i = 0; i < m; i++) { dp.set([(R() - .5) * 4.6, R() * 3.6, (R() - .5) * 2.6], i * 3); dj[i] = R(); } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aJ', new THREE.BufferAttribute(dj, 1));
  dust = new THREE.Points(dg, new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: { ...U, uFade: { value: 0 } }, vertexShader: 'attribute float aJ; uniform float uTime, uPx; varying float vT; void main(){ vec3 p = position; p.y = mod(p.y + uTime * (.03 + aJ * .06), 3.6) - 1.4; p.x += sin(uTime * .4 + aJ * 30.) * .12; vec4 mv = modelViewMatrix * vec4(p, 1.); vT = (.45 + .55 * sin(uTime * 1.6 + aJ * 60.)) * smoothstep(-1.4, -.9, p.y) * smoothstep(2.2, 1.6, p.y); gl_PointSize = (.02 + aJ * .035) * uPx / -mv.z; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uFade; varying float vT; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .72, .52) * exp(-d * d * 26.) * vT * uFade, 0.); }' })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust); yield;
  buildTunnel(map); yield; buildInside(map);
}
function resize({ W, H, dpr, ui, renderer }) {
  const a = W / H; cam.aspect = camT.aspect = a; U.uPx.value = H * dpr / (2 * TANF); cam.updateProjectionMatrix(); camT.updateProjectionMatrix();
  const room = clamp((H - ui) / H, .6, 1); heroD = max(3.16 / room, 2.56 / a) / (2 * TANF); heroT = .49; T.shift = ui * .5; words.forEach(w => { w.material.uniforms.uS.value = clamp(a / .78, .60, 1); });

}

/* Yumuşak, yuvarlak lub-dub: keskin sıçrama yok. */
const lump = (x, r) => x <= 0 ? 0 : pow(x / r, 1.7) * exp(1.7 * (1 - x / r)), PERIOD = 1.1;
const beatOf = x => x < 0 ? 0 : lump(x, .135) + .52 * lump(x - .31, .125);
/* Atış gerçek saatle sürer (kaydırma dursa da); kaydırma yalnızca gücünü belirler: kalp aydınlıkken tam, dalışta ve karanlıkta yok. */
const beat = (t, time) => beatOf(time % PERIOD) * (t < 3 ? 1 - smooth(1, 1.9, t) : smooth(7.2, 7.9, t));
const easeIO = (t, p = 2) => t < .5 ? pow(2 * t, p) / 2 : 1 - pow(2 - 2 * t, p) / 2;
const tgt = new THREE.Vector3();
function aim(phi, yaw, d, x, y, z, shift, W, H) {
  tgt.set(x, y, z); cam.position.set(x + d * cos(phi) * sin(yaw), y + d * sin(phi), z + d * cos(phi) * cos(yaw)); cam.up.set(-sin(phi) * sin(yaw), cos(phi), -sin(phi) * cos(yaw)); cam.lookAt(tgt); cam.setViewOffset(W, H, 0, shift, W, H); cam.updateMatrixWorld();
}

function frame(t, dt, c) {
  const { renderer, W, H, clock } = c, time = clock + 3, tt = t < 3 ? t + LOOP : t;
  const b = RM ? 0 : beat(t, time), hero = smooth(4.72, 5.75, t) + (t < 2.4 ? 1 : 0), yawH = -.13 + .26 * smooth(5.2, 11.4, tt) + sin((tt - 5.2) * .5) * .03;
  U.uTime.value = time; U.uBeat.value = b; U.uTwist.value = RM ? 0 : beat(t, time - .06);

  const heartOn = t < 2.5 || t > 4.5, tunnelOn = t > 1.98 && t < 4.82;
  if (heartOn) {
    const e = clamp((t - .95) / 1.32), back = easeIO(clamp((t - 4.62) / 1.18), 2.2), dive = t < 3;
    let phi, yaw, d, k;
    if (dive) { const q = smooth(.0, .60, e); k = smooth(.04, .62, e); phi = lerp(.07, PI / 2, q); yaw = yawH + smooth(.1, 1, e) * .55; d = heroD * pow(.055 / heroD, pow(smooth(0, 1, e * .985 + .0), 1.25)); }
    else { k = 1 - back; phi = lerp(PI / 2, .07, easeIO(clamp((t - 4.66) / 1.1), 2)); yaw = yawH + (1 - back) * -.5; d = lerp(NEAR_D, heroD, back); }
    const cy = dive ? lerp(CROWN[1] + .30, CROWN[1] - .32, smooth(.62, 1, e)) : CROWN[1] + .02, br = sin(tt * .7) * .02;
    aim(phi + br * (1 - k), yaw, d * (1 + br * .4 * (1 - k)), lerp(.02, CROWN[0], k), lerp(heroT, cy, k), 0, T.shift * (1 - k), W, H);

    const p = clamp((t - 5.55) / 2.25), lit = dive ? 1 : smooth(5.6, 7.7, t); U.uWave.value = dive || t >= 7.8 ? -3 : lerp(1.75, -1.75, easeIO(p, 1.5)); U.uFront.value = dive ? 0 : smooth(5.6, 6, t) * (1 - smooth(7.3, 7.8, t));
    const out = dive ? 1 - smooth(2.12, 2.42, t) : smooth(4.56, 4.8, t); U.uFade.value = dive ? out : smooth(4.9, 5.5, t); U.uCrownFade.value = out; U.uOpen.value = dive ? 1 : lerp(.55, 1, smooth(4.72, 5.72, t)); U.uCrown.value = .75 + b * .3;
    over.material.uniforms.uFade.value = U.uFade.value * (1 - smooth(.18, .5, phi)); over.visible = phi < .5;
    crown.throat.forEach(m => { m.visible = phi > .72; });
    petalsIn.material.uniforms.uFade.value = dive ? smooth(1.55, 1.95, t) * out : 0; petalsIn.visible = dive && t > 1.5;
    aura.set((lit * (.62 + b * .30)) * (1 - k) * out, 5.4); blue.set((.42 + b * .1) * out * (1 - k * .8), 2.7); dust.material.uniforms.uFade.value = (1 - k) * out * (.25 + .75 * lit);
    if (sortIn-- <= 0 || !dt) { sortIn = SMALL ? 5 : 3; sortHeart(cam); }

    renderer.render(scene, cam);
  }
  if (tunnelOn) {
    const q = clamp((t - 2.1) / 2.56), s = lerp(q, 1 - pow(1 - q, 1.7), .75), z = -(FAR - NEAR_D) * s, a = smooth(1.98, 2.42, t) * (1 - smooth(4.58, 4.8, t));
    camT.position.set(sin(t * 1.9) * .10 * (1 - q), cos(t * 1.5) * .07 * (1 - q), z); camT.rotation.set(0, 0, sin(t * .9) * .06 * (1 - q)); camT.updateMatrixWorld();
    T.uFade.value = a; T.uTurn.value = (t - 2) * .32; const seen = THREE_WORDS ? smooth(3.66, 4.06, t) : smooth(3.45, 4.0, t); RU.uCrownFade.value = seen * (1 - smooth(4.6, 4.8, t)); RU.uOpen.value = .55; ring.visible = seen > 0; ring.rotation.z = 0;
    renderer.render(sceneT, camT);
    // uzaktaki halkanın mavi ışığı
  }
}

/* Kaydırma: bölüm ekrana sabitlenir, ilerleme 0 → 1 doğrudan çizelgeye (0 → 10) bağlanır.
   Azaltılmış harekette sabitleme yoktur; aydınlık kalp durağan görünür. */
const SCRUB = CFG.heartAutoplay !== true && !RM && !!(window.gsap && window.ScrollTrigger), play = { p: 0 };
const made = createScene({ id: 'heart', still: 9.3, clear: 0x060208, build, resize, frame, wrap: t => t % LOOP, drive: SCRUB ? () => WARP.at(play.p) : null });
if (made && SCRUB) {
  const { gsap, ScrollTrigger } = window; gsap.registerPlugin(ScrollTrigger);
  gsap.fromTo(play, { p: 0 }, { p: 1, ease: 'none', scrollTrigger: { trigger: '#heart', start: 'top top', end: `+=${Math.round(WARP.total * 33)}%`, pin: true, pinSpacing: true, scrub: .65, invalidateOnRefresh: true } });
}
