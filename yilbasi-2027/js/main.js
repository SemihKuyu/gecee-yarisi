/* 2027 — hikâye motoru.
   Akış: kaydırma → tek GSAP zaman çizelgesi → S (durum) → render() → transform/opacity.
   Ayarların tamamı js/config.js içindedir; burayı düzenlemen gerekmez. */
(() => {
  'use strict';

  const C = window.CONFIG || {};
  const CAP = C.captions || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const stage = $('#stage');

  /* Tekrarlanabilir rastgelelik: şehir her açılışta aynı görünür. */
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ══════════ 1) METİNLER ══════════ */
  if (C.title) document.title = C.title;
  if (C.openingTeaser) $('#gateTeaser').textContent = C.openingTeaser;
  if (C.marqueeText) {
    const m = $('#marquee');
    m.textContent = C.marqueeText.toLocaleUpperCase('tr');
    if (m.textContent.length > 20) { m.setAttribute('textLength', 600); m.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  }
  $$('.cap').forEach(el => { el.textContent = CAP[el.dataset.cap] || ''; });
  $('#screenTitle span').textContent = CAP.hall || '2027';
  $('#finaleCap').textContent = CAP.finale || '';
  $('#closingMessage').textContent = C.closingMessage || '';
  $('#closingSignature').textContent = C.closingSignature || '';
  const LB = C.labels || {};
  Object.entries({ openButton: '#openBtn span', scrollHint: '#hint span', playButton: '.bp-pill b', fullscreen: '#cFull b', moreHint: '#moreHint', replay: '#againBtn span', backToTop: '#topBtn', videoSoon: '.ve-title', letterButton: '#letterBtn span', heartCue: '#heartCue' }).forEach(([k, s]) => { if (LB[k]) $(s).textContent = LB[k]; });
  $('#letterTitle').textContent = C.letterTitle || ''; $('#letterBody').textContent = C.letterBody || '';
  if (!C.letterTitle && !C.letterBody) $('#letterBtn').hidden = true;
  if (LB.letterClose) $('#letterClose').setAttribute('aria-label', LB.letterClose);
  $('.ve-text code').textContent = C.videoPath || 'assets/video/bizim-video.mp4';

  /* ══════════ 2) KODLA ÇİZİLEN DEKOR ══════════ */
  function skyline(seed, o) {
    const r = rng(seed);
    let x = 0, d = `M0 ${o.h}`, snow = '', win = '', extra = '';
    while (x < o.w) {
      const bw = lerp(o.bw[0], o.bw[1], r()), bh = lerp(o.min, o.max, Math.pow(r(), 1.4)), y = o.h - bh, kind = r();
      if (kind < .3) { const p = bw * .3; d += `V${y}L${x + bw / 2} ${y - p}L${x + bw} ${y}`; snow += `M${x - 3} ${y + 3}L${x + bw / 2} ${y - p - 5}L${x + bw + 3} ${y + 3}L${x + bw / 2} ${y - p + 5}Z`; }
      else {
        d += `V${y}H${x + bw}`; snow += `M${x} ${y + 4}q${bw * .25} -9 ${bw * .5} -6t${bw * .5} 3v4H${x}Z`;
        if (kind > .72) extra += `M${x + bw * .2} ${y}v${-bh * .1}h${bw * .16}v${bh * .1}Z`;
        else if (kind > .55) extra += `M${x + bw * .5} ${y}l2 ${-bh * .22}l2 ${bh * .22}Z`;
      }
      const cols = Math.max(2, Math.floor(bw / o.win[2])), gap = bw / cols;
      for (let cy = y + o.win[3] * .7; cy < o.h - o.win[3]; cy += o.win[3])
        for (let c = 0; c < cols; c++) if (r() < o.lit)
          win += `<rect x="${(x + gap * (c + .5) - o.win[0] / 2).toFixed(1)}" y="${cy.toFixed(1)}" width="${o.win[0]}" height="${o.win[1]}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`;
      x += bw;
    }
    d += `V${o.h}Z`;
    const id = 'sk' + seed;
    return `<svg viewBox="0 0 ${o.w} ${o.h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.top}"/><stop offset="1" stop-color="${o.bottom}"/></linearGradient></defs><path d="${extra}" fill="${o.top}"/><path d="${d}" fill="url(#${id})"/><path d="${snow}" fill="${o.snow}"/><g fill="#ffc774">${win}</g></svg>`;
  }

  (function buildScenery() {
    // yıldızlar
    const r = rng(27); let s = '';
    for (let g = 0; g < 3; g++) { s += '<g class="tw">'; for (let i = 0; i < 46; i++) { const y = Math.pow(r(), 1.5) * 100; s += `<circle cx="${(r() * 100).toFixed(2)}%" cy="${y.toFixed(2)}%" r="${(.5 + r() * r() * 1.5).toFixed(2)}" fill="${r() > .75 ? '#ffe3b5' : '#dfe5ff'}" opacity="${(1 - y / 130).toFixed(2)}"/>`; } s += '</g>'; }
    $('#stars').innerHTML = `<svg aria-hidden="true">${s}</svg>`;

    $('#farCity').innerHTML = skyline(5, { w: 1700, h: 270, min: 60, max: 235, bw: [44, 100], win: [3, 5, 13, 17], lit: .1, top: '#2a2b52', bottom: '#4b3c67', snow: 'rgba(190,195,235,.28)' });
    $('#midCity').innerHTML = skyline(11, { w: 1700, h: 190, min: 40, max: 165, bw: [70, 150], win: [5, 8, 21, 25], lit: .17, top: '#171a35', bottom: '#28264a', snow: 'rgba(196,204,245,.5)' });
    const wing = seed => skyline(seed, { w: 1000, h: 500, min: 215, max: 400, bw: [130, 215], win: [22, 33, 48, 62], lit: .24, top: '#111226', bottom: '#1f1a30', snow: '#a9b4e0' });
    $('#wingL').innerHTML = wing(42); $('#wingR').innerHTML = wing(77);

    // cephe: yelpaze + ampuller
    let rays = ''; for (let i = 1; i < 14; i++) { const a = Math.PI * i / 14; rays += `<path d="M${500 - Math.cos(a) * 60} ${318 - Math.sin(a) * 50}L${500 - Math.cos(a) * 262} ${318 - Math.sin(a) * 222}"/>`; }
    $('#fanRays').innerHTML = rays;
    const bulbs = [[], []]; let k = 0;
    const bulb = (x, y, z = 13) => bulbs[k++ % 2].push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${z}" fill="url(#gBulb)"/>`);
    for (let x = 160; x <= 840; x += 34) bulb(x, 325);
    for (let x = 160; x <= 840; x += 34) bulb(x, 399);
    for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26; bulb(500 - Math.cos(a) * 292, 318 - Math.sin(a) * 248, 15); }
    $('#bulbsA').innerHTML = bulbs[0].join(''); $('#bulbsB').innerHTML = bulbs[1].join('');

    // kapı kanatları
    const door = (num, side) => {
      const hx = side === 'l' ? 164 : 16;
      return `<svg viewBox="0 0 190 440" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dw${side}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a100d"/><stop offset=".5" stop-color="#5b2a1a"/><stop offset="1" stop-color="#331410"/></linearGradient></defs>
      <rect width="190" height="440" fill="url(#dw${side})"/><rect x="4" y="4" width="182" height="432" fill="none" stroke="url(#gBrass)" stroke-width="6"/>
      <path d="M22 210V92C22 46 52 26 95 26s73 20 73 66v118Z" fill="#3a1610" stroke="#c89545" stroke-width="3"/><path d="M32 200V96C32 54 58 37 95 37s63 17 63 59v104Z" fill="#6b1b28" opacity=".55"/>
      <g stroke="#d9a553" stroke-opacity=".35" stroke-width="1.500" fill="none"><path d="M95 200V37M95 200L38 84M95 200L152 84M95 200L58 50M95 200L132 50"/></g>
      <text x="95" y="158" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-weight="700" font-size="104" fill="#2a0c0c" dx="2" dy="3">${num}</text><text x="95" y="158" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-weight="700" font-size="104" fill="url(#gGold)">${num}</text>
      <rect x="24" y="300" width="142" height="112" fill="#3a1610" stroke="#c89545" stroke-width="3"/><path d="M95 312l58 44-58 44-58-44Z" fill="none" stroke="#d9a553" stroke-opacity=".55" stroke-width="2"/>
      <rect x="${hx}" y="172" width="10" height="112" rx="5" fill="url(#gGold)"/><circle cx="${hx + 5}" cy="172" r="7" fill="#f4c26b"/><circle cx="${hx + 5}" cy="284" r="7" fill="#b8883e"/></svg>`;
    };
    $('#doors .dl .front').innerHTML = door('20', 'l'); $('#doors .dr .front').innerHTML = door('27', 'r');

    // SALON kapısı: kapitone kadife kanatlar, pirinç itme kolları, ışıklı levha
    const padded = side => {
      const hx = side === 'l' ? 149 : 19; let tuft = '', pins = '';
      for (let y = 24; y < 344; y += 40) for (let x = 0; x < 5; x++) { const px = 14 + x * 38 + ((y - 24) / 40 % 2 ? 19 : 0); if (px > 14 && px < 168) pins += `<circle cx="${px}" cy="${y}" r="2.600" fill="#e2b566"/><circle cx="${px - .8}" cy="${y - .8}" r="1" fill="#fff0c8"/>`; tuft += `M${px} ${y}q12 16 19 40M${px} ${y}q-12 16-19 40`; }
      return `<svg viewBox="0 0 180 400" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pv${side}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d0811"/><stop offset=".5" stop-color="#74192b"/><stop offset="1" stop-color="#3a0b16"/></linearGradient><linearGradient id="ps${side}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8f" stop-opacity=".22"/><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><clipPath id="pc${side}"><path d="M14 14h152v322H14Z"/></clipPath></defs>
      <rect width="180" height="400" fill="#2a0d0b"/><rect x="12" y="12" width="156" height="326" fill="url(#pv${side})"/><g clip-path="url(#pc${side})"><path d="${tuft}" fill="none" stroke="#1e040b" stroke-opacity=".75" stroke-width="3"/><path d="${tuft}" transform="translate(1.500 2)" fill="none" stroke="#e08a86" stroke-opacity=".26" stroke-width="1.300"/>${pins}</g><rect x="12" y="12" width="156" height="326" fill="url(#ps${side})"/>
      <rect x="3" y="3" width="174" height="394" fill="none" stroke="url(#gBrass)" stroke-width="6"/><rect x="12" y="12" width="156" height="326" fill="none" stroke="#c89545" stroke-width="2.500"/><rect x="12" y="348" width="156" height="40" fill="url(#gBrass)"/><path d="M18 354h144" stroke="#fff0c8" stroke-opacity=".5"/>
      <rect x="${hx - 6}" y="140" width="24" height="150" rx="4" fill="#4a2a12" stroke="#c89545" stroke-width="1.500"/><rect x="${hx + 1}" y="150" width="10" height="130" rx="5" fill="url(#gGold)"/><circle cx="${hx + 6}" cy="150" r="7" fill="#f4c26b"/><circle cx="${hx + 6}" cy="280" r="7" fill="#b8883e"/></svg>`;
    };
    $('#doors2 .dl .front').innerHTML = padded('l'); $('#doors2 .dr .front').innerHTML = padded('r');
    const sconce = x => `<ellipse cx="${x}" cy="300" rx="120" ry="170" fill="url(#swG)"/><path d="M${x - 5} 318h10v46l-5 10-5-10Z" fill="#c89545"/><path d="M${x - 17} 272h34l-8 48h-18Z" fill="#fff0c9"/>`;
    $('#salonWall').innerHTML = `<svg viewBox="0 0 660 620" aria-hidden="true"><defs><linearGradient id="swW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b060c"/><stop offset=".45" stop-color="#4d1422"/><stop offset="1" stop-color="#2b0c14"/></linearGradient><radialGradient id="swG"><stop offset="0" stop-color="#ffd98f" stop-opacity=".7"/><stop offset=".3" stop-color="#ffb65c" stop-opacity=".28"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient></defs>
      <path fill="url(#swW)" fill-rule="evenodd" d="M0 0H660V620H0ZM150 220H510V620H150Z"/><path fill="#1d0b0b" d="M0 436H128V620H0ZM532 436H660V620H532Z"/><path fill="#b8883e" d="M0 430H128V438H0ZM532 430H660V438H532Z"/><path fill="none" stroke="#7a5422" stroke-width="2.500" d="M16 458h96v140H16ZM548 458h96v140h-96Z"/>
      ${sconce(64)}${sconce(596)}
      <path fill="url(#gBrass)" fill-rule="evenodd" d="M124 194H536V620H510V220H150V620H124Z"/><path fill="none" stroke="#3a1b10" stroke-width="3" d="M137 620V207H523V620"/><path fill="url(#gBrass)" d="M108 194 122 174H538L552 194Z"/><path d="M122 176H538" stroke="#fff0c8" stroke-opacity=".6" stroke-width="2"/>
      <ellipse cx="330" cy="126" rx="230" ry="96" fill="url(#swG)" class="plaque-glow"/><path fill="#1d060c" stroke="url(#gBrass)" stroke-width="6" d="M214 92H446L464 108V146L446 162H214L196 146V108Z"/><path fill="none" stroke="#f4c26b" stroke-opacity=".45" stroke-width="1.500" d="M220 101H440L455 113V141L440 153H220L205 141V113Z"/>
      <text x="337" y="145" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-weight="700" font-size="50" letter-spacing="14" fill="url(#gGold)">SALON</text><path fill="#f4c26b" d="M330 58c2 13 7 18 20 20-13 2-18 7-20 20-2-13-7-18-20-20 13-2 18-7 20-20Z"/></svg><i class="fog"></i>`;

    // koridor duvarları: aplikler ve küçük çerçeveler
    const art = ['M0-18c4 12 6 14 18 18-12 4-14 6-18 18-4-12-6-14-18-18 12-4 14-6 18-18Z', 'M0 14c-24-16-22-34-9-34 5 0 8 4 9 7 1-3 4-7 9-7 13 0 15 18-9 34Z', 'M6-18a18 18 0 1 0 0 36 14 18 0 0 1 0-36Z', 'M-22 14L-6-10 4 2 12-8 24 14Z'];
    let w = `<svg viewBox="0 0 2100 420" preserveAspectRatio="none"><defs><linearGradient id="wp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0a12"/><stop offset=".4" stop-color="#5a1826"/><stop offset="1" stop-color="#3a0f1a"/></linearGradient><radialGradient id="sg"><stop offset="0" stop-color="#ffd98f" stop-opacity=".85"/><stop offset=".3" stop-color="#ffb65c" stop-opacity=".36"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient>
      <pattern id="dam" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M25 5c8 10 8 16 0 24-8-8-8-14 0-24ZM0 30c6 8 6 12 0 18M50 30c-6 8-6 12 0 18" fill="none" stroke="#c98f4a" stroke-opacity=".17" stroke-width="1.500"/></pattern></defs>
      <rect width="2100" height="420" fill="url(#wp)"/><rect width="2100" height="300" fill="url(#dam)"/><rect y="296" width="2100" height="124" fill="#1f0d0c"/><rect y="292" width="2100" height="7" fill="#b8883e"/><rect y="406" width="2100" height="14" fill="#7a5422"/><rect width="2100" height="12" fill="#8a6330"/>`;
    for (let i = 0; i < 14; i++) w += `<rect x="${i * 150 + 14}" y="312" width="122" height="82" fill="none" stroke="#7a5422" stroke-width="2.500"/>`;
    for (let i = 0; i < 7; i++) {
      const cx = i * 300 + 215;
      w += `<rect x="${cx - 60}" y="92" width="120" height="152" fill="#120608" stroke="#c89545" stroke-width="7"/><rect x="${cx - 48}" y="104" width="96" height="128" fill="${['#232850', '#4c1a2a', '#2c2348', '#3a2a2a'][i % 4]}"/><path transform="translate(${cx} 168) scale(1.150)" d="${art[i % 4]}" fill="#f0c883" opacity=".85"/><image class="poster" data-i="${i}" x="${cx - 48}" y="104" width="96" height="128" preserveAspectRatio="xMidYMid slice" opacity="0"/><path d="M${cx - 34} 78h68l10 12h-88Z" fill="#d9a553"/><path d="M${cx - 40} 90h80l24 150h-128Z" fill="#ffdf9f" opacity=".09"/>`;
      const sx = i * 300 + 65;
      w += `<ellipse cx="${sx}" cy="150" rx="150" ry="165" fill="url(#sg)"/><path d="M${sx - 5} 160h10v44l-5 9-5-9Z" fill="#c89545"/><path d="M${sx - 17} 120h34l-8 42h-18Z" fill="#fff0c9"/>`;
    }
    w += '</svg>'; $('.wl').innerHTML = w; $('.wr').innerHTML = w;

    // lambalar
    const lampSvg = `<svg viewBox="0 0 120 420"><g fill="#0b0c17" stroke="#c98f4a" stroke-opacity=".45" stroke-width="1"><path d="M55 112h10l3 250H52Z"/><path d="M46 362h28l8 34H38Z"/><path d="M30 396h60v18H30Z"/><path d="M48 180h24v8H48zM50 300h20v7H50z"/><path d="M36 128c10-10 38-10 48 0l-4 6c-10-7-30-7-40 0Z"/><path d="M40 112l-10-62h60l-10 62Z" fill="none" stroke="#0b0c17" stroke-width="5"/><path d="M24 50h72L74 24H46Z"/><path d="M56 24V8h8v16Z"/></g><path d="M42 108l-8-54h52l-8 54Z" fill="#ffe0a0"/><path d="M53 104l-3-46h20l-3 46Z" fill="#fff8e2"/><path d="M60 52v58" stroke="#0b0c17" stroke-width="2"/><path d="M22 49c10-9 18-24 26-28 8-3 18-3 25 0 8 5 16 19 25 28Z" fill="#cdd6fb"/><path d="M28 398c14-8 48-8 64 0v5H28Z" fill="#aab5e2"/></svg>`;
    const defs = [[4.2, 1], [4.7, -1], [6.5, 1], [6.9, -1], [8.9, 1], [8.9, -1]];
    $('#lamps').innerHTML = defs.slice().reverse().map(([d, side]) => `<div class="lamp" data-d="${d}" data-side="${side}"><div class="pool"></div><div class="wet"></div><div class="halo"></div>${lampSvg}</div>`).join('');

    // koltuklar
    const seatDefs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="seatG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b1a2a"/><stop offset=".35" stop-color="#430f1b"/><stop offset="1" stop-color="#140408"/></linearGradient><linearGradient id="seatI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f1320"/><stop offset="1" stop-color="#1a050a"/></linearGradient>
      <symbol id="seat" viewBox="0 0 120 130" overflow="visible"><path d="M-6 130V84c0-12 14-14 16-4v50ZM126 130V84c0-12-14-14-16-4v50Z" fill="#2b120c" stroke="#8a6330" stroke-width="1.500"/><path d="M7 130V46C7 16 26 5 60 5s53 11 53 41v84Z" fill="url(#seatG)"/><path d="M18 130V52c0-22 14-34 42-34s42 12 42 34v78Z" fill="url(#seatI)"/><path d="M45 20c-3 34-4 70-4 110M75 20c3 34 4 70 4 110" stroke="#1e060c" stroke-opacity=".6" stroke-width="2" fill="none"/><path d="M9 48C9 18 27 7 60 7s51 11 51 41" fill="none" stroke="#e8a184" stroke-opacity=".55" stroke-width="2"/></symbol></defs></svg>`;
    stage.insertAdjacentHTML('beforeend', seatDefs);
    $('#rows').innerHTML = [0, 1, 2, 3].map(() => '<div class="row"><div class="rl"></div><div class="rr"></div></div>').join('');
    $('#aisle').innerHTML = [1, 2, 3, 4].flatMap(i => [-1, 1].map(s => `<i style="top:${i * 21}%;transform:translateX(${s * (16 + i * 11)}px) scale(${.45 + i * .2})"></i>`)).join('');
  })();

  // n koltukluk kavisli sıra; dir: -1 sola, +1 sağa uzanır
  function seatRow(n, dir, w, curve, off) {
    let s = ''; for (let i = 0; i < n; i++) { const k = i + off; s += `<use href="#seat" x="${dir > 0 ? i * 120 : (n - 1 - i) * 120}" y="${(-k * k * curve).toFixed(1)}" width="120" height="130"/>`; }
    return `<svg viewBox="0 0 ${n * 120} 130" width="${n * w}" height="${w * 130 / 120}">${s}</svg>`;
  }

  /* ══════════ 3) FOTOĞRAFLAR ══════════ */
  const GLOWS = ['#f4c26b', '#d9798b', '#8fa3e8', '#e8a06b'];
  const PH = [
    { caption: 'Buraya, her şeyin başladığı an gelecek.', art: '<path d="M50 16c3 22 12 31 34 34-22 3-31 12-34 34-3-22-12-31-34-34 22-3 31-12 34-34Z"/><circle cx="22" cy="24" r="2"/><circle cx="80" cy="78" r="2"/>' },
    { caption: 'Buraya, en çok güldüğümüz gün.', art: '<path d="M50 82C14 58 16 26 36 26c8 0 12 6 14 11 2-5 6-11 14-11 20 0 22 32-14 56Z"/><path d="M50 72C27 55 28 36 38 35"/>' },
    { caption: 'Buraya, birlikte gördüğümüz bir gökyüzü.', art: '<path d="M60 18a33 33 0 1 0 22 48 27 27 0 0 1-22-48Z"/><path d="M76 26v10M71 31h10"/>' },
    { caption: 'Ve buraya, henüz yaşamadığımız bir an.', art: '<path d="M50 50C36 32 14 34 14 50s22 18 36 0 36-16 36 0-22 18-36 0Z"/>' },
  ];
  const userPhotos = (Array.isArray(C.photos) ? C.photos : []).filter(p => p && p.src);
  const isEmpty = !userPhotos.length;
  const photos = isEmpty ? PH.map(p => ({ caption: p.caption, date: '' })) : userPhotos;
  const N = photos.length;
  const slides = photos.map((p, i) => {
    const el = document.createElement('div'); el.className = 'slide';
    const hue = p.glow && CSS.supports('color', p.glow) ? p.glow : GLOWS[i % GLOWS.length];
    const placeholder = () => {
      const a = PH[i % PH.length].art;
      el.innerHTML = `<div class="ph" style="background:radial-gradient(75% 90% at 50% 38%, ${hue}45, transparent 70%),linear-gradient(150deg,#5a1624,#24070d 70%)"><svg viewBox="0 0 100 100" aria-hidden="true">${a}</svg><b>${String(i + 1).padStart(2, '0')}. ${LB.photoWord || 'Fotoğraf'}</b><small>${LB.photoSoon || ''}</small></div>`;
      return el.firstChild;
    };
    const slide = { el, media: null, src: p.src, load: null };
    if (p.src) {
      const img = new Image(); img.alt = p.caption || `${i + 1}. fotoğrafımız`; img.decoding = 'async';
      if (p.focus) img.style.objectPosition = p.focus;
      img.onerror = () => { slide.media = placeholder(); dirty = true; };
      slide.media = img; el.append(img);
      slide.load = () => { slide.load = null; img.src = p.src; };
    } else slide.media = placeholder();
    $('#slides').append(el);

    slide.glow = document.createElement('i');
    slide.glow.style.background = `radial-gradient(closest-side, ${hue}66, ${hue}22 48%, transparent)`;
    $('#glows').append(slide.glow);


    return slide;
  });

  // koridor afişleri: aynı fotoğraflar, hafif ve loş (yalnızca hikâye başlayınca yüklenir)
  const posters = (Array.isArray(C.corridorPhotos) ? C.corridorPhotos : []).filter(Boolean); if (!posters.length) posters.push(...userPhotos.map(p => p.src));
  let postersIn = !posters.length;
  function loadPosters() {
    postersIn = true;
    [$$('.wl .poster'), $$('.wr .poster')].forEach((set, side) => set.forEach((im, i) => { im.addEventListener('load', () => im.setAttribute('opacity', '.94')); im.setAttribute('href', posters[(i * 2 + side) % posters.length]); }));
  }

  /* ══════════ 4) KARAKTER ══════════ */
  const char = $('#char'), rig = $('#rig');
  /* Görsel karakter: PNG düzgün yüklenirse çizim karakterin yerine geçer, yüklenmezse çizim kalır.
     Botlar manto eteğinin altından ayrı katmanlar olarak kesilir; böylece tek görsel gerçekten adım atar. */
  let ci = null;
  if (C.characterMode === 'image' && C.characterImage) {
    const probe = new Image();
    probe.onload = () => {
      const m = Object.assign({ top: .1, bottom: .94, center: .525 }, C.characterCrop), hI = .9185 / (m.bottom - m.top), wI = hI * probe.naturalWidth / probe.naturalHeight;
      const box = document.createElement('div'); box.className = 'ci';
      box.style.cssText = `height:${hI * 100}%;top:${(.963 - m.bottom * hI) * 100}%;width:${wI / .4815 * 100}%;left:${(.515 - m.center * wI / .4815) * 100}%`;
      const img = cls => `<img class="${cls}" src="${probe.src}" alt="">`, steps = C.characterSteps !== false;
      // y: etek çizgisi; soldaki küçük girinti, profilden görünen yüz payını gizler
      const hem = '100% 81%,60% 81%,59% 79.500%,56% 80.100%,53% 80.600%,48% 81.600%,42.700% 82.100%,30% 82.400%,0 82.400%', noFace = '0 22.800%,42.300% 22.800%,43% 21.700%,41.700% 19.200%,40.900% 17.200%,40.300% 15.200%,0 15.200%';
      const clip = steps ? `clip-path:polygon(0 0,100% 0,${hem},${noFace})` : '';
      box.innerHTML = (steps ? `<div class="ci-boot" style="clip-path:polygon(30% 80%,49.300% 80%,49.300% 100%,30% 100%)">${img('night')}</div><div class="ci-boot" style="clip-path:polygon(49.300% 79%,70% 79%,70% 100%,49.300% 100%)">${img('night')}</div>` : '')
        + `<div class="ci-body"><div style="${clip}">${img('night')}${img('warm')}${img('cine')}</div></div>`;
      char.append(box); rig.style.display = 'none';
      ci = { body: $('.ci-body', box), boots: $$('.ci-boot', box), warm: $('.warm', box), cine: $('.cine', box) }; dirty = true;
    };
    probe.src = C.characterImage;
  }
  /* Kumaş ikizleri: .dim gece gölgesi, .lit kapıdan vuran altın ışık. Renk değil yalnızca opaklık değişir. */
  const twin = (el, cls, fill) => { const c = el.cloneNode(); c.removeAttribute('id'); c.setAttribute('class', cls); if (fill) c.setAttribute('fill', fill); (el._tw = el._tw || []).push(c); return c; };
  const setD = (el, d) => { el.setAttribute('d', d); if (el._tw) for (const c of el._tw) c.setAttribute('d', d); };
  const rims = $$('.rim', rig), rims2 = rims.map(p => { const c = twin(p, 'rim2'); p.after(c); return c; });      // amber kontur → perde ışığı konturu
  const dims = [], lits = [];
  $$('.fab', rig).forEach(p => { const d = twin(p, 'dim', '#17101f'); dims.push(d); if (p.classList.contains('coat')) { const l = twin(p, 'lit', 'url(#cLit)'); lits.push(l); p.after(d, l); } else p.after(d); });
  const J = {}; ['Body', 'Torso', 'Head', 'ArmL', 'ForeL', 'ArmR', 'ForeR', 'LegL', 'CalfL', 'FootL', 'LegR', 'CalfR', 'FootR', 'Bow'].forEach(n => { J[n] = $('#r' + n); });
  const Q = {}; ['skIn', 'skL', 'skR', 'skShade', 'skFold', 'skEdge', 'skRim', 'drape', 'drFold', 'drLight', 'drEdge', 'drRim'].forEach(n => { Q[n] = $('#' + n); });
  const strips = {}; ['tailA', 'tailB', 'tailC', 'beltA', 'beltB'].forEach(n => { const g = $('#' + n); strips[n] = { body: $('.t-body', g), fold: $('.t-fold', g), fringe: $('.t-fringe', g), rim: $('.t-rim', g) }; });

  // config.js'teki renklerden gölge ve ışık tonları üretir
  const mix = (hex, to, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(hex.substr(i, 2), 16), parseInt(to.substr(i, 2), 16), k)).toString(16).padStart(2, '0')).join('');
  const tint = (id, hex, tones) => $$(`#${id} stop`, rig).forEach((s, i) => { const [to, k] = tones[i]; s.setAttribute('stop-color', mix(hex, to, k)); });
  const HEX = /^#[0-9a-f]{6}$/i, INK = '#12060f', WARM = '#ffb56b';
  const hijab = [C.hijabColor, C.scarfColor, '#a81d2c'].find(c => HEX.test(c || '')), coat = HEX.test(C.coatColor || '') ? C.coatColor : '#f2ede6', deep = HEX.test(C.scarfAccentColor || '') ? C.scarfAccentColor : '#7a111d';
  tint('cScarf', hijab, [[deep, .85], ['#e0303c', .12], [WARM, .26]]); tint('cScarfD', hijab, [[deep, .6], [INK, .5]]); tint('cVeil', hijab, [[WARM, .32], ['#d42a38', .2], [deep, .95]]);
  // açık renk mantoda gölgeler mürekkep yerine mor-gri gece tonuna iner; kumaş kirli görünmez
  const lum = [1, 3, 5].reduce((a, i) => a + parseInt(coat.substr(i, 2), 16), 0) / 765, SH = lum > .6 ? '#454168' : INK, kS = lum > .6 ? 1 : .9;
  tint('cCoat', coat, [[SH, .66 * kS], [SH, .3 * kS], [SH, .06], ['#ffc88a', .3]]); tint('cSkirtL', coat, [[SH, .72 * kS], [SH, .36 * kS], [SH, .22 * kS]]); tint('cSkirtR', coat, [[SH, .3 * kS], [SH, .1 * kS], ['#ffc88a', .3]]);
  tint('cInner', coat, [[SH, .8 * kS], ['#1b1830', .86]]); tint('cSleeve', coat, [[SH, .5 * kS], [SH, .14 * kS], ['#ffc88a', .26]]); tint('cSleeveF', coat, [[SH, .74 * kS], [SH, .3 * kS]]);
  tint('cGlove', deep, [[INK, .45], [WARM, .22]]);
  $$('.accent', rig).forEach(p => { p.style.stroke = mix(deep, INK, .15); });

  const X0 = v => v.toFixed(1), turn = (n, x, y, a) => J[n].setAttribute('transform', `translate(${X0(x)} ${X0(y)}) rotate(${a.toFixed(2)})`);
  const rot = (n, a, x, y) => J[n].setAttribute('transform', `rotate(${a.toFixed(2)} ${x} ${y})`);
  const RAD = Math.PI / 180;

  function leg(phi, st, sit) {
    const th = -8.5 * Math.sin(phi) * st * (1 - sit) - 70 * sit;
    const kn = (3 + 32 * Math.pow(Math.max(0, Math.cos(phi + .35)), 1.35)) * st * (1 - sit) + 78 * sit;
    const roll = 13 * Math.max(0, Math.sin(phi - 2.5)) * st * (1 - sit);                   // topuktan parmak ucuna yuvarlanma
    return { th, kn, ft: -(th + kn) * .62 * (1 - sit) + roll, x: -(104 * Math.sin(th * RAD) + 108 * Math.sin((th + kn) * RAD)) * (1 - sit), y: 104 * Math.cos(th * RAD) + 108 * Math.cos((th + kn) * RAD) };
  }

  /* Uçuşan kumaş şeridi: kökten uca ilerleyen dalgayla bükülen omurga → dolgu, kıvrım, saçak, kontur. */
  const thru = (p, head) => { let d = head + X0(p[0][0]) + ' ' + X0(p[0][1]); for (let i = 1; i < p.length - 1; i++) d += `Q${X0(p[i][0])} ${X0(p[i][1])} ${X0((p[i][0] + p[i + 1][0]) / 2)} ${X0((p[i][1] + p[i + 1][1]) / 2)}`; const e = p[p.length - 1]; return d + `L${X0(e[0])} ${X0(e[1])}`; };
  function strip(name, t, o) {
    const n = 8, st = o.len / n, A = [], B = [], M1 = [], M2 = []; let x = o.x, y = o.y, dx = 0, dy = 1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = (o.a + o.bend * u + Math.sin(t * o.v - u * 3.3 + o.ph) * o.amp * (.2 + u) + Math.sin(t * o.v * 1.83 - u * 5.4 + o.ph * 2.3) * o.amp * .34 * u) * RAD;
      dx = -Math.sin(a); dy = Math.cos(a); const w = lerp(o.w0, o.w1, Math.pow(u, .75)) * .5 * (1 + .13 * Math.sin(t * o.v * 1.2 - u * 6 + o.ph)), sh = (Math.sin(t * o.v - u * 4 + o.ph + 1) * .3) * w;
      A.push([x - dy * w, y + dx * w]); B.push([x + dy * w, y - dx * w]); M1.push([x - dy * (w * -.3 + sh), y + dx * (w * -.3 + sh)]); M2.push([x - dy * (w * .42 + sh * .6), y + dx * (w * .42 + sh * .6)]);
      if (i < n) { x += dx * st; y += dy * st; }
    }
    const S1 = strips[name], a = A[n], b = B[n]; b[0] += dx * o.w1 * .28; b[1] += dy * o.w1 * .28;            // verev uç
    setD(S1.body, thru(A, 'M') + thru(B.slice().reverse(), 'L') + 'Z'); setD(S1.fold, thru(M1, 'M') + thru(M2, 'M'));
    if (S1.fringe) { let f = ''; for (let k = 0; k <= 7; k++) { const q = k / 7, fx = lerp(a[0], b[0], q), fy = lerp(a[1], b[1], q); f += `M${X0(fx)} ${X0(fy)}l${X0(dx * 9 + Math.sin(t * 2 + k) * 1.2)} ${X0(dy * 9)}`; } setD(S1.fringe, f); }
    if (S1.rim) setD(S1.rim, thru(B, 'M'));
  }

  /* Görünen adım fazı: kaydırmayı izler ama adım hızı sınırlıdır; hızlı kaydırınca bacaklar
     telaşlanmaz. Birikmiş tam turlar atlanır (yürüyüş döngüsel olduğu için fark edilmez). */
  let walkShown = 0, walkSpeed = 0, gust = 0, lastY = 0, windT = 0;   // gust: kaydırma hızının kumaşa yumuşatılmış etkisi
  const MAX_STEP = .72;                     // saniyede en fazla tur (1 tur = 2 adım)
  function follow(dt) {
    const vy = dt ? clamp((scrollY - lastY) / dt / 2600, -1, 1) : 0; lastY = scrollY; if (!RM) gust += (vy - gust) * Math.min(1, dt * 3.2);
    windT += dt * (1 + Math.abs(gust) * .9);
    let d = S.walk - walkShown; if (RM) { walkShown = S.walk; return; }
    while (Math.abs(d) > 1) { walkShown += Math.sign(d); d = S.walk - walkShown; }
    const v = clamp(d * 7, -MAX_STEP, MAX_STEP) * dt; walkShown += Math.abs(v) > Math.abs(d) ? d : v; walkSpeed = dt ? v / dt : 0;
  }

  /* Kapı kolunun ekrandaki yeri; el, kanat açılırken de kolu izler. */
  const SWING = 100, UP = 60, FO = 64;
  function grip(n) {
    const D = DOORS[n], s = REF / Math.max(.08, D.at - S.z), a = (n === 1 ? S.door : S.door2) * SWING * RAD, q = 1.7 / (1.7 + D.r * Math.sin(a)), yo = D.h * .55;
    return [L.W / 2 + (D.hw - D.r * Math.cos(a)) * q * L.fw * s, L.hz + (L.g / L.fw - D.h + yo + (D.y - yo) * q) * L.fw * s];
  }

  /* Tüm eklemler kaydırmaya bağlı tek bir faz değerinden hesaplanır: ileri/geri aynı yol. Rüzgâr ise hiç durmaz. */
  function pose(time) {
    const phi = walkShown * Math.PI * 2, st = S.stride, sit = S.sit, sn = Math.sin(phi), up = 1 - sit;
    const wind = RM ? 0 : 1, breeze = lerp(1, .32, S.indoor) * wind, t = windT, G = gust * wind;
    if (ci) {
      const lift = Math.abs(Math.cos(phi)) * .55 * st;
      ci.body.style.transform = `translateY(${(-lift + S.settle * .3).toFixed(3)}%) rotate(${(sn * .75 * st - S.settle * .8 + Math.sin(time * 1.1) * .12 * breeze).toFixed(3)}deg) skewX(${(Math.sin(phi * 2 - .6) * .55 * st + G * .5).toFixed(3)}deg)`;
      ci.boots.forEach((b, i) => { const a = phi + (i ? 0 : Math.PI), l = Math.max(0, Math.sin(a)) * st; b.style.transform = `translate(${(Math.cos(a) * .25 * st).toFixed(3)}%,${(-l * 2.5).toFixed(3)}%) scale(${(1 - l * .05).toFixed(4)})`; });
      return;
    }
    const n = leg(phi, st, sit), f = leg(phi + Math.PI, st, sit), breath = Math.sin(time * 1.25) * wind;
    const dy = (212 - Math.max(n.y, f.y)) * up, dx = sn * 2.4 * st * up;                     // basan ayak hep yerde kalır; kalça hafifçe salınır
    J.Body.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
    rot('LegR', n.th, 149, 284); rot('CalfR', n.kn, 149, 384); rot('FootR', n.ft, 150, 490);
    rot('LegL', f.th, 121, 284); rot('CalfL', f.kn, 121, 384); rot('FootL', f.ft, 122, 490);
    const ta = (sn * 1.1 * st + .9 * st) * up + S.arm * 3.4 - S.settle * 3 - sit;           // uzanırken gövde kapıya eğilir
    rot('Torso', ta, 135, 284);

    /* arkadan yırtmaçlı etek: ayakları örtecek kadar açılır, yırtmaç adımla ve rüzgârla aralanır */
    const flow = (Math.sin(t * 1.35) * 2.6 * breeze + Math.sin(phi * 2) * 2.2 * st - G * 5) * up, flut = Math.sin(t * 2.1 + 1) * 2.2 * breeze;
    const hl = Math.min(80, 121 + .85 * Math.min(n.x, f.x) - 23) - 3 * st - 5 * breeze + flow * 1.3, hr = Math.max(190, 150 + .85 * Math.max(n.x, f.x) + 24) + flow * .7;
    const mid = (hl + hr) / 2 + flow * .8, gap = (4 + 7 * st * Math.abs(sn) + 4.5 * breeze * (1 + Math.sin(t * 1.1 + .6))) * up, sl = mid - gap, sr = mid + gap * .85;
    const eL = `C99 262 ${X0(hl + 13)} 366 ${X0(hl)} 447`, eR = `C171 262 ${X0(hr - 11)} 366 ${X0(hr)} 446`;
    setD(Q.skL, `M103 204${eL}Q${X0((hl * 2 + sl) / 3)} ${X0(462 + flut)} ${X0((hl + sl) / 2)} 460T${X0(sl)} 463C${X0(sl + 2)} 404 ${X0(mid - 1)} 350 135 300L138 204Z`);
    setD(Q.skR, `M167 204${eR}Q${X0((hr * 2 + sr) / 3)} ${X0(463 - flut)} ${X0((hr + sr) / 2)} 461T${X0(sr)} 464C${X0(sr - 1)} 404 ${X0(mid + 2)} 350 135.500 300L131 204Z`);
    setD(Q.skIn, `M112 240L${X0(hl + 12)} 440Q${X0(mid)} 458 ${X0(hr - 12)} 440L158 240Z`); setD(Q.skShade, `M103 204${eL}Q${X0(mid)} 478 ${X0(hr)} 446C${X0(hr - 11)} 366 171 262 167 204Z`);
    setD(Q.skRim, `M167 206${eR}`); setD(Q.skEdge, `M135.500 300C${X0(mid + 2)} 350 ${X0(sr - 1)} 404 ${X0(sr)} 462M${X0(hl + 2)} 440Q${X0((hl + sl) / 2)} 456 ${X0(sl)} 456M${X0(sr)} 457Q${X0((hr + sr) / 2)} 455 ${X0(hr - 1)} 439`);
    setD(Q.skFold, [.13, .31, .67, .86].map((q, i) => { const a = 107 + q * 56, b = lerp(hl, hr, q) + flow * (i % 2 ? .7 : -.4); return `M${X0(a)} 222C${X0(a)} 290 ${X0(b - (q - .5) * 8)} 366 ${X0(b)} ${i % 3 ? 456 : 452}`; }).join(''));

    /* kollar */
    const free = up * st; turn('ArmL', 98, 136, -sn * 15 * free + 7 + sit * 6 + breath * .5); turn('ForeL', 0, 58, -5 - 9 * Math.max(0, sn) * st - S.arm * 16);
    let r1 = sn * 16 * free - 7 - sit * 8 - breath * .5, r2 = 5 + 10 * Math.max(0, -sn) * st + sit * 26, wr = 0;
    if (S.arm > 0) {                                                                       // iki kemikli ters kinematik: el tam pirinç kola oturur
      const [sx, sy] = grip(S.z < 12 ? 1 : 2), u = A.u || 1, ra = -ta * RAD;
      let gx = 130 + (sx - A.tx - 130 * A.e) / u - dx - 135, gy = 520 + (sy - A.ty - 520 * A.e) / u - dy - 284; [gx, gy] = [gx * Math.cos(ra) - gy * Math.sin(ra) + 135 - 173, gx * Math.sin(ra) + gy * Math.cos(ra) + 284 - 136];
      const d = clamp(Math.hypot(gx, gy), 34, UP + FO - 3), base = Math.atan2(-gx, gy), al = Math.acos((UP * UP + d * d - FO * FO) / (2 * UP * d)), ga = Math.acos((UP * UP + FO * FO - d * d) / (2 * UP * FO)), k = S.arm;
      r1 = lerp(r1, (base + al) / RAD, k); r2 = lerp(r2, -180 + ga / RAD, k); wr = k;
    }
    turn('ArmR', 173, 136, r1); turn('ForeR', 0, 58, r2);

    rot('Head', (-1.1 * st + Math.sin(phi * 2) * .8 * st - sn * .8 * st) * up + S.settle * 2.6 - sit * 1.4 + wr * 2.2 + breath * .5 + G * 1.5, 137, 106);
    rot('Bow', Math.sin(t * 1.6) * 3 * breeze + Math.sin(phi * 2 - .8) * 3 * st + G * 6, 137, 206);

    /* omuz örtüsü: etek ucu rüzgârla dalgalanır */
    const w = k => Math.sin(t * 1.5 - k) * 3.2 * breeze + Math.sin(phi * 2 - k * .8) * 1.6 * st - G * 3.5, a = w(0), b = w(1), c = w(2), e = w(3), hem = `${X0(80 + a)} 158 ${X0(90 + a)} 177 ${X0(107 + b)} 190C${X0(119 + b)} 200 ${X0(131 + c)} 209 ${X0(142 + c)} 205C${X0(159 + c)} 197 ${X0(179 + e)} 177 ${X0(187 + e * .7)} 153`;
    setD(Q.drape, `M107 102C94 112 86 122 ${X0(83 + a * .5)} 139C${hem}C191 139 184 120 169 104Z`); setD(Q.drEdge, `M${X0(83.5 + a * .5)} 135C${hem}`);
    setD(Q.drFold, `M110 112C98 128 ${X0(93 + a)} 146 ${X0(98 + b)} 178M124 116C114 138 ${X0(113 + b)} 162 ${X0(121 + b)} 194M142 118C141 146 ${X0(143 + c)} 172 ${X0(143 + c)} 199M160 114C167 134 ${X0(168 + e)} 156 ${X0(161 + e)} 184`);
    setD(Q.drLight, `M133 118C129 142 ${X0(130 + c)} 166 ${X0(132 + c)} 192M168 114C178 130 ${X0(180 + e)} 144 ${X0(176 + e)} 164`); setD(Q.drRim, `M168 105C184 119 191 138 ${X0(187 + e * .7)} 152C${X0(182 + e)} 168 ${X0(172 + e)} 182 ${X0(158 + c)} 194`);

    /* şalın üç ucu ve kemerin iki kurdelesi */
    const lift = 26 * breeze + 6 * st + Math.abs(G) * 26 - G * 10, amp = 7 * breeze + 3.2 * st + Math.abs(G) * 9, sway = Math.sin(phi * 2 - 1) * 3 * st;
    strip('tailA', t, { x: 108, y: 122, len: 158 - sit * 60, a: 10 + lift * .9 + sway, bend: 16 * breeze + lift * .5, amp: amp * 1.25, ph: 0, v: 1.7, w0: 20, w1: 31 });
    strip('tailC', t, { x: 100, y: 128, len: 112 - sit * 40, a: 14 + lift * 1.35 + sway, bend: 20 * breeze + lift * .4, amp: amp * 1.6, ph: 2.1, v: 2.05, w0: 14, w1: 21 });
    strip('tailB', t, { x: 150, y: 116, len: 176 - sit * 70, a: 3 + lift * .2 + sway * .7, bend: 4 + lift * .36, amp: amp * .7, ph: 1.2, v: 1.45, w0: 17, w1: 27 });
    strip('beltA', t, { x: 134, y: 208, len: 92, a: 6 + lift * .5 + sway, bend: 8 * breeze, amp: amp * 1.1, ph: .6, v: 1.9, w0: 8, w1: 12 });
    strip('beltB', t, { x: 141, y: 208, len: 78, a: -9 + lift * .45 + sway, bend: 5 * breeze, amp: amp * 1.15, ph: 1.9, v: 1.75, w0: 8, w1: 11 });
  }

  /* ══════════ 5) DURUM + YERLEŞİM ══════════ */
  const S = { z: 0, cs: 1.85, cx: -.2, walk: 0, stride: 0, arm: 0, side: 0, door: 0, door2: 0, indoor: 0, hall: 0, seatPos: 0, sit: 0, settle: 0, beam: .35, title: 0, screen: 0, p: 0, video: 0, expand: 0 };
  const REF = 6, FACADE = 10, COR_LEN = 14, COR_END = FACADE + COR_LEN;   // sahne derinliği birimleri
  const HALL_D = 3.2, SIDE = -.05;             // salonun kapı ardındaki derinliği · kola uzanırken yana kayma
  const DOORS = { 1: { at: FACADE, hw: .19, h: .44, r: .169, y: .212 }, 2: { at: COR_END, hw: .18, h: .4, r: .155, y: .205 } };   // hw/h: açıklık · r/y: kolun menteşeye ve üste uzaklığı (× fw)
  const L = {};
  const PSEG = Math.max(20, N * 4.8);       // fotoğraf bölümünün süresi: her fotoğrafa ~65vh kaydırma payı
  const X = PSEG - 20, TOTAL = 111 + X;
  const px = v => v.toFixed(2) + 'px';
  let dirty = true;

  function layout() {
    const r = stage.getBoundingClientRect();
    const W = L.W = r.width, H = L.H = r.height; if (!W || !H) return;
    const portrait = L.portrait = W / H < 1.12;
    root.classList.toggle('portrait', portrait); root.classList.toggle('landscape', !portrait);
    L.fw = Math.min(H * .78, W * 1.35); L.hz = H * .56; L.g = H * .2; L.f = L.fw * 1.33; L.K = L.f / REF;

    // perdenin salondaki (dinlenme) dikdörtgeni
    L.rw = portrait ? W * .9 : Math.min(W * .62, H * .53 * 16 / 9); L.rh = L.rw * 9 / 16;
    L.rx = (W - L.rw) / 2; L.ry = portrait ? H * .26 : H * .085;
    // büyümüş (son) dikdörtgeni: yatayda ekranı doldurur, dikeyde tam genişlik 16:9 (asla kırpma yok)
    const ar = W / H, cover = !portrait && ar > 1.57 && ar < 2;
    root.classList.toggle('fit-cover', cover);
    if (cover) { L.sw = W; L.sh = H; } else { L.sw = Math.min(W, H * 16 / 9); L.sh = L.sw * 9 / 16; }
    L.fx = (W - L.sw) / 2; L.fy = portrait ? (H * .44 - L.sh / 2) : (H - L.sh) / 2;

    // karakter: oturduğunda başı daima perde ve alt yazının altında kalır
    L.person = L.fw * .342; L.cxk = Math.min(1, (W * .5 - L.person * .46) / (L.fw * .37));   // dar ekranda kenardan taşmasın
    L.hallP = Math.min(H * .62, W * 1.25);
    L.eh = Math.max(L.person * 1.85, L.hallP) * 540 / 496; L.u = L.hallP / 496;
    L.headY = Math.max(H * .735, L.ry + L.rh * 1.035 + H * .014 + (H < 460 ? 24 : 64));
    L.seat = 134 * L.u; L.seatTop = L.headY + 112 * L.u;

    const v = { W, H, fw: L.fw, hz: L.hz, g: L.g, f: L.f, rx: L.rx, ry: L.ry, rw: L.rw, rh: L.rh, sw: L.sw, sh: L.sh, fy: L.fy, eh: L.eh, seat: L.seat, st: L.seatTop,
      cw: L.fw * .66, ch: L.fw * .62, cl: COR_LEN * L.K, z0: L.f - FACADE * L.K, z1: L.f - COR_END * L.K };
    for (const k in v) stage.style.setProperty('--' + k, px(v[k]));

    // koltuk sıraları
    const base = clamp(H * .062, 30, 58), n = Math.ceil(W / 2 / base) + 1;
    $$('.row').forEach((row, i) => {
      const w = base * (1 + i * .33), gap = 14 + i * 11;
      row.style.top = (H * [.79, .835, .888, .955][i]) + 'px'; row.dataset.o = [.42, .56, .72, .86][i];
      $('.rl', row).style.left = -gap + 'px'; $('.rr', row).style.left = gap + 'px';
      const c = Math.min(n, 16); $('.rl', row).innerHTML = seatRow(c, -1, w, .5, 0); $('.rr', row).innerHTML = seatRow(c, 1, w, .5, 0);
    });
    const m = Math.ceil(W / 2 / L.seat) + 2;
    $('.fs-l').innerHTML = seatRow(m, -1, L.seat, 2.6, 1); $('.fs-r').innerHTML = seatRow(m, 1, L.seat, 2.6, 1); $('.fs-c').innerHTML = seatRow(1, 1, L.seat, 0, 0);
    sizeCanvas(); dirty = true;
  }

  /* ══════════ 6) TEK TUVAL: kar → projektör tozu ══════════ */
  const cv = $('#fx'), ctx = cv.getContext('2d');
  const sprite = stops => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
  const SNOW = sprite([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(236,241,255,.85)'], [1, 'rgba(210,222,255,0)']]);
  const DUST = sprite([[0, 'rgba(255,244,214,1)'], [.25, 'rgba(255,214,138,.7)'], [1, 'rgba(255,180,90,0)']]);
  let parts = [], lastZ = 0;
  let cW = 0, cH = 0;
  function sizeCanvas() {
    const d = Math.min(devicePixelRatio || 1, 2), free = cv.parentNode !== stage;
    cW = free ? cv.parentNode.clientWidth : L.W; cH = free ? cv.parentNode.clientHeight : L.H;
    cv.width = Math.round(cW * d); cv.height = Math.round(cH * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    const want = innerWidth < 768 ? 90 : 190;
    while (parts.length < want) parts.push({ x: Math.random(), y: Math.random(), d: .15 + Math.pow(Math.random(), 1.8) * .85, a: Math.random() * 6.28, s: .6 + Math.random() * .8 });
    parts.length = want;
  }
  /* Kapanış kartında ve mektupta yükselen minik kalpler (aynı tuval, ev sahibi değişir). */
  const heartSprite = (col, light) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(24, 22, 2, 32, 32, 32); g.addColorStop(0, light); g.addColorStop(.55, col); g.addColorStop(1, col); x.fillStyle = g; x.shadowColor = col; x.shadowBlur = 8; x.beginPath(); x.moveTo(32, 52); x.bezierCurveTo(4, 34, 8, 12, 21, 12); x.bezierCurveTo(28, 12, 31, 18, 32, 22); x.bezierCurveTo(33, 18, 36, 12, 43, 12); x.bezierCurveTo(56, 12, 60, 34, 32, 52); x.fill(); return c; };
  const HEARTS = [heartSprite('#d93848', '#f47d84'), heartSprite('#f09ea8', '#ffdfe0'), heartSprite('#f4c26b', '#fff0c8')];
  const hearts = []; let heartT = 0;
  function host(el, before) { if (cv.parentNode === el) return; el.insertBefore(cv, before); cv.classList.toggle('free', el !== stage); hearts.length = 0; sizeCanvas(); }
  function drawHearts(time, dt) {
    ctx.clearRect(0, 0, cW, cH); const small = innerWidth < 768, max = small ? 16 : 34, R = Math.random;
    const born = t => ({ x: R() < .7 ? (R() < .5 ? R() * .3 : .7 + R() * .3) : R(), y: 1.04, v: .035 + R() * .045, a: R() * 6.28, w: .5 + R() * .7, s: (small ? 9 : 10) + R() * R() * 17, k: R() < .5 ? 0 : R() < .62 ? 1 : 2, life: 9 + R() * 6, t });
    if (!hearts.length) for (let i = 0; i < max * .7; i++) { const h = born(0); h.t = R() * h.life; h.y -= h.v * h.t; hearts.push(h); }
    if ((heartT += dt) > (small ? .75 : .36)) { heartT = 0; if (hearts.length < max) hearts.push(born(0)); }
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i]; h.t += dt; h.y -= h.v * dt; const q = h.t / h.life; if (q >= 1 || h.y < -.05) { hearts.splice(i, 1); continue; }
      const x = h.x * cW + Math.sin(time * h.w + h.a) * 22, y = h.y * cH, z = h.s * (1 + .09 * Math.sin(time * 2.6 + h.a));
      ctx.globalAlpha = Math.min(1, q * 7) * Math.pow(1 - q, .8) * .8; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * h.w * .8 + h.a) * .22); ctx.drawImage(HEARTS[h.k], -z / 2, -z / 2, z, z); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  /* Nefes buharı, adımların ardındaki altın iz, kapıdan taşan kıvılcımlar (aynı tuvalde). */
  const magic = []; let breathT = 0, trailT = 0, doorT = 0;
  const spawn = o => { if (magic.length < (L.W < 768 ? 90 : 170)) magic.push(Object.assign({ t: 0, a: Math.random() * 6.28 }, o)); };
  function drawMagic(time, dt, fade) {
    const { W, H } = L, R = Math.random, visible = char._on !== false, out = 1 - S.indoor;
    if (visible && out > .5 && (breathT += dt) > 2.9) {
      breathT = 0; for (let i = 0; i < 7; i++) spawn({ kind: 0, x: A.x + 44 * A.k, y: A.y - 436 * A.k, vx: (16 + R() * 24) * A.k, vy: -(5 + R() * 13) * A.k, life: 1.5 + R() * .9, s: (18 + R() * 16) * A.k, wait: i * .06 });
    }
    if (visible && S.seatPos < .6 && Math.abs(walkSpeed) > .08 && S.stride > .3 && (trailT += dt) > .055) {
      trailT = 0; spawn({ kind: 1, x: A.x + (R() * 110 - 60) * A.k, y: A.y - R() * 60 * A.k, vx: (R() - .6) * 22, vy: -(10 + R() * 26), life: 1.1 + R() * 1.3, s: 3 + R() * 6 });
    }
    const dn = S.z < 12 ? 1 : 2, dq = dn === 1 ? S.door : S.door2;
    if (dq > .04 && dq < .995 && DOORS[dn].at - S.z > 2 && (doorT += dt) > (dn === 1 ? .022 : .04)) {
      doorT = 0; const s = REF / (DOORS[dn].at - S.z), w = L.fw * .19 * s * dq, h = L.fw * .4 * s, side = R() * 2 - 1;
      spawn({ kind: 1, x: W / 2 + side * w, y: L.hz + L.g * s - R() * h, vx: side * (50 + R() * 130), vy: -(R() * 60 - 14), life: 1.3 + R() * 1.5, s: 4 + R() * 9 });
    }
    for (let i = magic.length - 1; i >= 0; i--) {
      const p = magic[i]; if (p.wait > 0) { p.wait -= dt; continue; }
      p.t += dt; const q = p.t / p.life; if (q >= 1) { magic.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * .9; if (p.kind) p.vy += 9 * dt;
      const z = p.kind ? p.s : p.s * (1 + q * 2.2), env = Math.sin(Math.PI * Math.pow(q, .6));
      ctx.globalAlpha = fade * env * (p.kind ? .55 + .45 * Math.sin(time * 9 + p.a) : .13);
      ctx.drawImage(p.kind ? DUST : SNOW, p.x - z / 2, p.y - z / 2, z, z);
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(time, dt) {
    const { W, H } = L, m = S.indoor, fade = 1 - smooth(.55, 1, S.expand);
    ctx.clearRect(0, 0, W, H); if (fade <= 0) { lastZ = S.z; return; }
    if (!RM) drawMagic(time, dt, fade);
    const dz = clamp(S.z - lastZ, -.4, .4); lastZ = S.z;
    const step = RM ? 0 : dt;
    for (const p of parts) {
      const snowV = (.05 + p.d * .13) * p.s, dustV = -.008 * p.s;
      p.y += lerp(snowV, dustV, m) * step;
      p.x += lerp(Math.sin(time * .7 + p.a) * .016 * p.d - .008, Math.sin(time * .25 + p.a) * .008, m) * step;
      // kamera ilerledikçe taneler ufuk noktasından dışa açılır
      const push = RM ? 0 : dz * p.d * .22; p.x += (p.x - .5) * push; p.y += (p.y - .52) * push;
      if (m > .5 && (p.y > 1.04 || p.y < -.05 || p.x > 1.04 || p.x < -.04)) { p.x = Math.random(); p.y = Math.random(); }
      if (p.y > 1.04) { p.y = -.04; p.x = Math.random(); } else if (p.y < -.05) { p.y = 1.02; p.x = Math.random(); }
      if (p.x > 1.04) p.x = -.03; else if (p.x < -.04) p.x = 1.03;
      const x = p.x * W, y = p.y * H;
      if (m < 1) { const z = 2.5 + p.d * p.d * 15; ctx.globalAlpha = (1 - m) * (p.d > .85 ? .42 : .35 + p.d * .6) * fade; ctx.drawImage(SNOW, x - z / 2, y - z / 2, z, z); }
      if (m > 0) {
        const cone = lerp(.55, clamp(1 - Math.abs(p.x - .5) / (.1 + p.y * .5)), S.beam), z = 2.5 + p.d * 7;
        ctx.globalAlpha = m * fade * (.12 + .75 * cone) * (.55 + .45 * Math.sin(time * p.s + p.a)); ctx.drawImage(DUST, x - z / 2, y - z / 2, z, z);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ══════════ 7) RENDER: durum → ekran ══════════ */
  const A = { x: 0, y: 0, k: 1 };           // karakterin ekrandaki yeri (efektler buradan doğar)
  const E = {}; Object.entries({ moon: '#moon', far: '#farCity', mid: '#midCity', sky: '#sky', ground: '#ground', cob: '#cobbles', fac: '#facadePlane', doorP: '#doorPlane', dl: '#doors .dl', dr: '#doors .dr', bloom: '#doorPlane .door-bloom', spill: '#doorPlane .light-spill', rays: '#doorPlane .door-rays', doorP2: '#door2Plane', dl2: '#doors2 .dl', dr2: '#doors2 .dr', bloom2: '#door2Plane .door-bloom', spill2: '#door2Plane .light-spill', rays2: '#door2Plane .door-rays', fog: '#salonWall .fog', salon: '#salon', salonIn: '#salonInner', portal: '#portal', inner: '#portalInner', cor: '#corridor', hall: '#hall', beam: '#beam', glows: '#glows', aisle: '#aisle', dark: '#dark', screen: '#screen', frame: '.screen-frame', title: '#screenTitle', video: '#videoWrap', front: '#front', fl: '.fs-l', fr: '.fs-r', fc: '.fs-c', shadow: '.char-shadow', lamps: '#lamps', slides: '#slides', mist: '#mist', leak: '#leak' }).forEach(([k, s]) => { E[k] = $(s); });
  const lamps = $$('.lamp').map(el => ({ el, d: +el.dataset.d, side: +el.dataset.side }));
  const rows = $$('.row').map(el => ({ el, l: $('.rl', el), r: $('.rr', el) }));
  const show = (el, on) => { if (el._on !== on) { el._on = on; el.style.visibility = on ? 'visible' : 'hidden'; } };
  const tf = (el, t) => { el.style.transform = t; };
  const op = (el, o) => { el.style.opacity = o.toFixed(3); };

  function render() {
    const { W, H, fw, hz, g, K } = L, ex = S.expand;

    /* — sokak: tek noktalı perspektif, ölçek = REF / uzaklık — */
    const dist = FACADE - S.z, s = dist > .08 ? REF / dist : 99;
    const half = fw * .19 * s, dTop = hz + (g - fw * .44) * s, dBot = hz + g * s;
    const through = half > W / 2 && dTop < 0 && dBot > H;         // kapı çerçevesi görüş alanını tamamen aştı mı?
    const street = !through;
    [E.sky, E.ground, E.fac, E.far, E.mid, E.lamps, E.mist].forEach(e => show(e, street));
    show(E.doorP, street && S.z < 9.6);
    if (!street) lamps.forEach(l => show(l.el, false));          // görünür çocuklar gizli ebeveyni ezer
    if (street) {
      const t = S.z / 10;
      op(E.mist, 1 - smooth(6.4, 8.2, S.z));
      tf(E.moon, `translateY(${px(t * H * .02)})`);
      tf(E.far, `scale(${(1 + t * .14).toFixed(4)})`); tf(E.mid, `scale(${(1 + t * .4).toFixed(4)})`);
      tf(E.cob, `translate3d(0,${px(g)},${px(L.f - 10.5 * K)}) rotateX(90deg) translateY(${px((S.z * K) % (fw * .096) - fw * .096)})`);
      tf(E.fac, `scale(${s.toFixed(4)})`); tf(E.doorP, `scale(${s.toFixed(4)})`);
      const a = S.door * SWING; tf(E.dl, `rotateY(${a.toFixed(2)}deg)`); tf(E.dr, `rotateY(${(-a).toFixed(2)}deg)`);
      op(E.bloom, S.door * .55); op(E.spill, S.door); op(E.rays, S.door * .8 * (1 - smooth(6.5, 8.5, S.z)));
      for (const l of lamps) {
        const dd = l.d - S.z, on = dd > .75; show(l.el, on);
        if (on) { const q = REF / dd; tf(l.el, `translateX(${px(l.side * fw * .6 * q)}) scale(${q.toFixed(4)})`); op(l.el, smooth(.75, 1.5, dd)); }
      }
    }

    /* — koridor portalı: ölçeklenen pencere + ters ölçekli içerik (kırpma yalnızca transform ile) — */
    const dist2 = COR_END - S.z, s2 = dist2 > .08 ? REF / dist2 : 99, half2 = fw * .18 * s2, top2 = hz + (g - fw * .4) * s2, bot2 = hz + g * s2;
    const inside = half2 > W / 2 && top2 < 0 && bot2 > H;                       // SALON kapısının içinden tamamen geçildi mi?
    const pane = (el, inner, full, h, t0, b0) => {
      const l = clamp(W / 2 - h, 0, W), r = clamp(W / 2 + h, 0, W), t = clamp(t0, 0, H), b = clamp(b0, 0, H), sx = full ? 1 : (r - l) / W, sy = full ? 1 : (b - t) / H, ox = full ? 0 : l, oy = full ? 0 : t;
      tf(el, `translate(${ox}px,${oy}px) scale(${sx},${sy})`); tf(inner, `scale(${1 / sx},${1 / sy}) translate(${-ox}px,${-oy}px)`);
    };
    const corOn = S.door > 0 && !inside; show(E.portal, corOn); show(E.doorP2, corOn);
    if (corOn) {
      pane(E.portal, E.inner, through, half, dTop, dBot); tf(E.cor, `translateZ(${px(S.z * K)})`);
      const a = S.door2 * SWING; tf(E.doorP2, `scale(${s2.toFixed(4)})`); tf(E.dl2, `rotateY(${a.toFixed(2)}deg)`); tf(E.dr2, `rotateY(${(-a).toFixed(2)}deg)`);
      op(E.fog, smooth(3.5, 16, dist2) * .66); op(E.bloom2, S.door2 * .42 * smooth(.8, 4, dist2)); op(E.spill2, S.door2 * .7); op(E.rays2, S.door2 * .55 * smooth(.8, 2.6, dist2));
    }

    /* — salon: SALON kapısının ardında, aynı perspektifte gerçek mekân — */
    const hallOn = S.door2 > 0 || inside, hs = HALL_D / (HALL_D + Math.max(0, dist2)); show(E.salon, hallOn); op(E.salon, hallOn ? 1 : 0);
    if (hallOn) pane(E.salon, E.salonIn, inside, half2, top2, bot2);
    show(E.hall, hallOn && ex < 1); show(E.front, S.hall > 0 && ex < 1);
    if (hallOn) {
      tf(E.hall, `scale(${hs.toFixed(4)})`);
      op(E.beam, S.beam * lerp(.62, .4, S.screen)); op(E.aisle, 1 - ex);
      rows.forEach((r, i) => { op(r.el, r.el.dataset.o * (1 - ex)); const d = ex * W * (.1 + i * .08); tf(r.l, `translateX(${px(-d)})`); tf(r.r, `translateX(${px(d)})`); });
      const e2 = Math.min(1, ex * 1.7), fo = S.hall * (1 - e2), rise = (1 - S.seatPos) * H * .3;
      op(E.fl, fo); op(E.fr, fo); op(E.fc, fo);
      tf(E.fl, `translate(${px(-e2 * W * .42)},${px(rise + e2 * H * .1)}) scale(${1 + e2 * .25})`); tf(E.fr, `translate(${px(e2 * W * .42)},${px(rise + e2 * H * .1)}) scale(${1 + e2 * .25})`);
      tf(E.fc, `translateY(${px(rise + e2 * H * .34 + S.settle * 3)})`);
    }
    op(E.dark, smooth(0, .8, ex));

    /* — perde: dinlenme dikdörtgeninden son dikdörtgene kesin dönüşüm — */
    show(E.screen, hallOn);
    if (hallOn) {
      const rw = L.rw * hs, rx = W / 2 - rw / 2, ry = hz + (L.ry - hz) * hs, rh = L.rh * hs;
      const w = lerp(rw, L.sw, ex), h = lerp(rh, L.sh, ex), x = lerp(rx, L.fx, ex), y = lerp(ry, L.fy, ex);
      tf(E.screen, `translate3d(${px(x)},${px(y)},0) scale(${(w / L.sw).toFixed(5)},${(h / L.sh).toFixed(5)})`);
      op(E.screen, 1); op(E.frame, 1 - smooth(.35, .9, ex)); op(E.title, S.title);
      op(E.video, S.video); show(E.video, S.video > 0);
    }

    /* — fotoğraflar — */
    const p = S.p, hw = .17;
    slides.forEach((sl, i) => {
      if (sl.load && opened && Math.abs(i - p) < 2.6) sl.load();
      const inn = i === 0 ? smooth(0, .22, p) : smooth(i - hw, i + hw, p), gone = i < N - 1 && p > i + 1 + hw, on = inn > 0 && !gone && S.video < 1;
      show(sl.el, on); op(sl.el, on ? inn : 0);
      if (on) tf(sl.media, `scale(${RM ? 1 : (1.02 + .075 * clamp((p - i + .2) / 1.4)).toFixed(4)})`);
      const out = i < N - 1 ? 1 - smooth(i + 1 - hw, i + 1 + hw, p) : 1;
      op(sl.glow, inn * out * .8);

    });
    // kareler değişirken perdeden geçen sıcak ışık sızıntısı
    const near = Math.round(p), lk = !RM && near > 0 && near < N ? clamp((p - near) / .3, -1, 1) : 1, la = (1 - Math.abs(lk)) * .6;
    op(E.leak, la); if (la > 0) tf(E.leak, `translateX(${(20 + lk * 85).toFixed(1)}%)`);

    if (!postersIn && opened && S.z > 1.5) loadPosters();

    /* — karakter — */
    const cOut = Math.min(1, ex * 1.7), on = cOut < 1; show(char, on);
    if (on) {
      const cw = L.eh * .4815, k = S.seatPos, ground = L.eh * .963, base0 = L.person / (L.eh * 496 / 540), hk = L.hallP / (L.eh * 496 / 540);
      const sc = Math.exp(lerp(Math.log(S.cs * base0), Math.log(hk), k)) * (1 + cOut * .12);
      const y0 = hz + g * S.cs, y1 = L.headY + L.hallP - (1 - S.sit) * L.hallP * .2 + S.settle * 5;
      const x = W / 2 + (S.cx * L.cxk + S.side) * fw * S.cs * (1 - k), y = lerp(y0, y1, k) + cOut * H * .34;
      tf(char, `translate3d(${px(x - cw * .515)},${px(y - ground)},0) scale(${sc.toFixed(4)})`); op(char, 1 - cOut);
      Object.assign(A, { x: x - cw * .515 + cw / 2, y, k: sc * L.eh / 540, tx: x - cw * .515, ty: y - ground, e: L.eh / 540, u: sc * L.eh / 540 });
      const sw = Math.abs(Math.sin(walkShown * Math.PI * 2)) * S.stride; op(E.shadow, lerp(.95, .75, S.indoor) * (1 - S.sit) * (1 - sw * .16)); tf(E.shadow, `scale(${(.9 + sw * .16).toFixed(3)},${(1 - sw * .1).toFixed(3)})`);
    }
  }

  const paint = (list, o) => { const v = o.toFixed(2); if (list._o === v) return; list._o = v; for (const el of list) el.style.opacity = v; };
  /* Her karede: rüzgâr, perde titreşimi, kontur ışığı. */
  function ambient(time) {
    if (char._on !== false) {
      pose(time);
      const flick = RM ? 1 : .88 + .07 * Math.sin(time * 7.3) + .05 * Math.sin(time * 17.1);
      const scr = S.screen * flick, amb = lerp(1, .55, S.indoor) * (1 - S.screen * .75);
      if (ci) {
        // sokak lambalarının ve kapının sıcak ışığı → salonun karanlığı + perde ışığı
        const lampN = lamps.reduce((m, l) => Math.max(m, 1 - Math.abs(l.d - S.z - 2.1) / 1.2), 0), cine = S.hall * (.8 + .2 * scr);
        ci.warm.style.opacity = (clamp(lampN * .45 * (1 - S.indoor) + S.door * .55 + S.indoor * .15) * (.94 + .06 * flick)).toFixed(3); ci.cine.style.opacity = cine.toFixed(3);
        show(ci.warm, +ci.warm.style.opacity > 0); show(ci.cine, cine > 0);
      } else { // kapıdan taşan altın ışık ve gece gölgesi kumaşın üzerinde yumuşakça yer değiştirir
        const lampN = lamps.reduce((m, l) => Math.max(m, 1 - Math.abs(l.d - S.z - 2.1) / 1.2), 0) * (1 - S.indoor), gate2 = Math.max(S.door * (1 - smooth(7, 10, S.z)), S.door2 * .8 * (1 - S.hall)), dim = (.2 + .1 * S.indoor + .3 * S.hall) * (1 - gate2 * .55) * (1 - lampN * .4) * (1 - scr * .25);
        paint(rims, amb * .8 + gate2 * .2); paint(rims2, scr * .8); paint(dims, dim); paint(lits, gate2 * .85 + lampN * .22); }
      E.glows.style.opacity = (scr * (1 - S.expand)).toFixed(3);
    }
  }

  /* ══════════ 8) SES ══════════ */
  const bgm = $('#bgm'), soundBtn = $('#soundBtn'), video = $('#video');
  const MUSIC_VOL = .55;
  let musicOK = false, musicMuted = false, ducked = false, opened = false;
  bgm.volume = 0;
  if (C.audioPath) {
    bgm.addEventListener('loadedmetadata', () => { musicOK = true; soundBtn.hidden = false; });
    bgm.addEventListener('error', () => { musicOK = false; soundBtn.hidden = true; });
    bgm.src = C.audioPath;
  }
  function music() {                       // müziğin olması gereken hâline yumuşakça geçer
    if (!C.audioPath || !opened) return;
    const on = !musicMuted && !ducked;
    if (on && bgm.paused) bgm.play().catch(() => {});
    gsap.to(bgm, { volume: on ? MUSIC_VOL : 0, duration: on ? 2.4 : .9, ease: 'sine.inOut', overwrite: true, onComplete: () => { if (!on) bgm.pause(); } });
    soundBtn.classList.toggle('muted', musicMuted); soundBtn.setAttribute('aria-pressed', String(musicMuted));
    soundBtn.setAttribute('aria-label', musicMuted ? 'Müziği aç' : 'Müziği kapat');
  }
  soundBtn.addEventListener('click', () => { musicMuted = !musicMuted; music(); });

  /* ══════════ 9) FİNAL VİDEOSU ══════════ */
  const cinema = $('#cinema'), cPlay = $('#cPlay'), cMute = $('#cMute'), cSeek = $('#cSeek');
  let videoOK = false, finaleOn = false, seeking = false, idleT = 0, priming = false;
  const noVideo = () => { videoOK = false; stage.classList.add('no-video'); $('#againBtn').hidden = true; };
  if (C.videoPath) {
    // 4:3 ya da dikey film kırpılmaz, tamamı görünür (film-narrow)
    video.addEventListener('loadedmetadata', () => { videoOK = true; stage.classList.toggle('film-narrow', video.videoWidth / video.videoHeight < 1.6); stage.classList.remove('no-video'); $('#againBtn').hidden = false; });
    video.addEventListener('error', noVideo);
    video.src = C.videoPath;
  } else noVideo();
  const duck = () => { const d = videoOK && !priming && !video.paused && !video.ended && !video.muted; if (d !== ducked) { ducked = d; music(); } };
  const wake = () => { cinema.classList.remove('idle'); clearTimeout(idleT); if (!video.paused) idleT = setTimeout(() => cinema.classList.add('idle'), 2600); };
  function syncVideo() {
    const playing = !video.paused && !priming;
    cPlay.classList.toggle('playing', playing); cPlay.setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat');
    cMute.classList.toggle('muted', video.muted); cMute.setAttribute('aria-label', video.muted ? 'Videonun sesini aç' : 'Videonun sesini kapat');
    if (playing) cinema.classList.add('started');
    duck(); wake();
  }
  ['play', 'playing', 'pause', 'volumechange', 'ended'].forEach(e => video.addEventListener(e, syncVideo));
  function playVideo(fromStart) {
    if (!videoOK) return; priming = false; video.muted = false; if (fromStart || video.ended) video.currentTime = 0;
    video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
  }
  const togglePlay = () => { if (video.paused) playVideo(); else video.pause(); };
  const progressVideo = () => { if (!video.duration) return; const r = video.currentTime / video.duration; if (!seeking) cSeek.value = r * 1000; cSeek.style.setProperty('--p', cSeek.value / 10 + '%'); };
  video.addEventListener('timeupdate', progressVideo);
  cSeek.addEventListener('input', () => { seeking = true; cSeek.style.setProperty('--p', cSeek.value / 10 + '%'); if (video.duration) video.currentTime = cSeek.value / 1000 * video.duration; wake(); });
  cSeek.addEventListener('change', () => { seeking = false; });
  $('#bigPlay').addEventListener('click', e => { playVideo(true); e.currentTarget.blur(); });
  cPlay.addEventListener('click', togglePlay);
  $('#cRestart').addEventListener('click', () => playVideo(true));
  cMute.addEventListener('click', () => { video.muted = !video.muted; });
  $('#cFull').addEventListener('click', () => {
    if (video.paused) playVideo();
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitEnterFullscreen) { try { video.webkitEnterFullscreen(); } catch (_) {} }
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
  });
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  video.addEventListener('ended', () => {
    const go = () => $('#closing').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
    if (document.fullscreenElement) document.exitFullscreen().then(() => setTimeout(go, 350), go); else setTimeout(go, 500);
  });
  stage.addEventListener('pointermove', () => { if (finaleOn) wake(); }, { passive: true });
  stage.addEventListener('pointerdown', () => { if (finaleOn) wake(); }, { passive: true });

  function setFinale(on) {
    if (on === finaleOn) return; finaleOn = on; cinema.classList.toggle('on', on);
    if (!on && !video.paused && !priming) video.pause();
  }

  /* ══════════ 10) ZAMAN ÇİZELGESİ ══════════ */
  if (!window.gsap || !window.ScrollTrigger) {
    $('#gateNote').textContent = 'Hikâye yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.'; $('#openBtn').hidden = true; layout(); return;
  }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const story = $('#story');
  const PACE = 13.5;                        // bir zaman biriminin kaydırma uzunluğu (büyüdükçe hikâye yavaşlar)
  story.style.height = `${TOTAL * PACE + 100}vh`; story.style.height = `${TOTAL * PACE + 100}svh`;

  const tl = gsap.timeline({
    defaults: { ease: 'none' }, onUpdate: () => { dirty = true; },
    scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: RM ? .2 : .7, invalidateOnRefresh: true },
  });
  // mv(alan, başlangıç, bitiş, t0, t1): açık başlangıç değerleri ileri/geri sarmayı kesin kılar
  const mv = (k, a, b, t0, t1, ease = 'none') => tl.fromTo(S, { [k]: a }, { [k]: b, duration: t1 - t0, ease, immediateRender: false }, t0);
  const cap = (name, t0, t1) => {
    const el = $(`[data-cap="${name}"]`); if (!el.textContent) return;
    tl.fromTo(el, { autoAlpha: 0, y: RM ? 0 : 18 }, { autoAlpha: 1, y: 0, duration: 1.8, ease: 'sine.out', immediateRender: false }, t0);
    tl.fromTo(el, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: RM ? 0 : -14, duration: 1.5, ease: 'sine.in', immediateRender: false }, t1 - 1.5);
  };
  gsap.set('#hint', { autoAlpha: 0 });

  if (!RM) {
    // Sahne 1 — sokakta yürüyüş
    mv('stride', 0, 1, 0, 1.6, 'sine.out'); mv('walk', 0, 4, 0, 27.5, 'sine.inOut'); mv('z', 0, 5.55, 0, 27.5, 'sine.inOut');
    mv('cs', 1.85, 1.48, 0, 27.5, 'sine.inOut'); mv('cx', -.2, 0, 0, 27.5, 'sine.inOut'); mv('side', 0, SIDE, 16, 27.5, 'sine.inOut'); mv('stride', 1, 0, 25.4, 27.3, 'sine.inOut');
    // Sahne 2A — 2027 kapısı: durur, eğilir, sağ eliyle kola uzanır ve iter
    mv('arm', 0, 1, 26.6, 29.2, 'sine.inOut'); mv('door', 0, 1, 29.2, 35.6, 'power2.inOut'); mv('z', 5.55, 6.1, 29, 35, 'sine.inOut'); mv('arm', 1, 0, 32.4, 34.8, 'sine.inOut');
    mv('stride', 0, 1, 34.6, 36.4, 'sine.out'); mv('side', SIDE, 0, 34.8, 39, 'sine.inOut'); mv('walk', 4, 8.5, 34.8, 50, 'none'); mv('z', 6.1, 9.5, 35, 40, 'sine.in'); mv('z', 9.5, 19.55, 40, 49.8, 'sine.out');
    mv('cs', 1.48, 1.3, 35, 41.5, 'sine.inOut'); mv('indoor', 0, 1, 37, 43.5, 'sine.inOut');
    // Sahne 2B — SALON kapısı: ikinci kez durur, elini kola koyar, iki kanadı iter
    mv('cs', 1.3, 1.48, 42.5, 49.8, 'sine.inOut'); mv('side', 0, SIDE, 43.5, 49.8, 'sine.inOut'); mv('stride', 1, 0, 47.8, 49.8, 'sine.inOut');
    mv('arm', 0, 1, 49.4, 52, 'sine.inOut'); mv('door2', 0, 1, 52, 58.2, 'power2.inOut'); mv('z', 19.55, 20.1, 51.8, 57.6, 'sine.inOut'); mv('arm', 1, 0, 55, 57.4, 'sine.inOut');
    // Sahne 3 — salona süzülüş ve oturuş
    mv('stride', 0, 1, 57.2, 58.8, 'sine.out'); mv('walk', 8.5, 11, 57.4, 67, 'none'); mv('side', SIDE, 0, 57.6, 62, 'sine.inOut'); mv('z', 20.1, 24, 57.6, 66, 'sine.inOut');
    mv('hall', 0, 1, 62, 64.6, 'sine.inOut'); mv('seatPos', 0, 1, 60, 67, 'sine.inOut'); mv('stride', 1, 0, 65.6, 67.2, 'sine.inOut');
    mv('beam', .35, 1, 60, 68, 'sine.inOut'); mv('sit', 0, 1, 67.2, 72, 'power2.inOut'); mv('settle', 0, 1, 71, 72.4, 'sine.out'); mv('settle', 1, 0, 72.4, 74.4, 'sine.inOut');
  } else {
    // Azaltılmış hareket: durağan kareler, karartmayla geçiş
    const black = $('#blackout');
    const cut = (t, to) => { tl.fromTo(black, { opacity: 0 }, { opacity: 1, duration: 1.6, immediateRender: false }, t - 1.6); Object.keys(to).forEach(k => tl.set(S, { [k]: to[k] }, t)); tl.fromTo(black, { opacity: 1 }, { opacity: 0, duration: 1.6, immediateRender: false }, t + .1); };
    Object.assign(S, { z: 3.2, cs: 1.7, cx: -.12 });
    cut(26, { z: 5.8, cs: 1.48, cx: 0, side: SIDE, door: .5, arm: 1 }); cut(38, { z: 14, door: 1, arm: 0, side: 0, indoor: 1, cs: 1.3 });
    cut(50, { z: 19.8, cs: 1.48, side: SIDE, door2: .5, arm: 1, beam: .6 }); cut(61, { z: 24, door2: 1, arm: 0, side: 0, hall: 1, seatPos: 1, sit: 1, beam: 1 });
  }
  mv('screen', 0, 1, 67, 70.5, 'sine.inOut'); mv('title', 0, 1, 67.4, 69, 'sine.inOut');
  // Sahne 4 — fotoğraflar (geri sayım yok: oturur oturmaz ilk kare)
  mv('p', 0, N, 75, 75 + PSEG, 'none'); mv('title', 1, 0, 76, 76.6);
  // Sahne 5 — perde büyür
  mv('video', 0, 1, 94.6 + X, 97 + X, 'sine.inOut');
  if (!RM) mv('expand', 0, 1, 95.6 + X, 105 + X, 'power2.inOut');
  else { tl.fromTo('#blackout', { opacity: 0 }, { opacity: 1, duration: 1.4, immediateRender: false }, 97 + X); tl.set(S, { expand: 1 }, 98.5 + X); tl.fromTo('#blackout', { opacity: 1 }, { opacity: 0, duration: 1.4, immediateRender: false }, 98.6 + X); }

  cap('street1', 1.6, 12.5); cap('street2', 13.5, 25.5); cap('doors', 28.2, 37); cap('corridor', 40, 48); cap('salon', 50.6, 59.5);
  tl.set({}, {}, TOTAL);

  /* ══════════ 11) GEZİNME ══════════ */
  const chapters = [['Karlı sokak', 0, 0], ['Kapılar', 26, 30.5], ['Salon', 60, 71], ['Fotoğraflarımız', 75, 75.4 + PSEG / N * .4], ['Filmimiz', 95 + X, 108 + X]];
  const dots = $('#dots');
  const yAt = t => story.offsetTop + (story.offsetHeight - innerHeight) * t / TOTAL;
  const goTo = t => window.scrollTo({ top: yAt(t), behavior: RM ? 'auto' : 'smooth' });
  chapters.forEach(([def, , jump], i) => { const name = (LB.chapters || [])[i] || def; const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', name); const s = document.createElement('span'); s.textContent = name; b.append(s); b.addEventListener('click', () => goTo(jump)); dots.append(b); });
  const dotEls = $$('button', dots), bar = $('#progress i');
  let curDot = -1, hintOn = false, closingIn = false, closingSeen = false, beyond = false, reading = false;
  function chrome() {
    const t = tl.time(); let c = 0; chapters.forEach((ch, i) => { if (t >= ch[1] - .01) c = i; });
    if (c !== curDot) { curDot = c; dotEls.forEach((d, i) => { d.classList.toggle('on', i === c); if (i === c) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); }); }
    const h = opened && t < .7; if (h !== hintOn) { hintOn = h; gsap.to('#hint', { autoAlpha: h ? 1 : 0, duration: h ? 1.2 : .4, overwrite: true }); }
    setFinale(S.expand > .97 && !closingIn);
  }
  const onScroll = () => {
    const past = opened && scrollY > story.offsetHeight + $('#closing').offsetHeight - 4;      // son iki bölümdeyiz: buradaki her şey uyur
    if (past !== beyond) { beyond = past; closingIn = past || closingIn; dots.classList.toggle('on', opened && !closingIn && scrollY < story.offsetHeight - innerHeight * .4); dirty = true; }
    bar.style.transform = `scaleX(${clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight))})`; };
  addEventListener('scroll', onScroll, { passive: true });

  const closing = $('#closing'), vignette = $('#vignette');
  new IntersectionObserver(es => { for (const e of es) {
    if (e.intersectionRatio > .3) $('.card').classList.add('in');
    closingSeen = e.isIntersecting && opened && !RM; closingIn = beyond || e.intersectionRatio > .55 || e.boundingClientRect.top < -8;
    if (!reading) { if (e.intersectionRatio > .12 && !RM) host(closing, $('.card')); else if (!closingSeen) host(stage, vignette); }
    dots.classList.toggle('on', opened && !closingIn); dirty = true;
  } }, { threshold: [0, .13, .3, .56, .8, 1] }).observe(closing);
  $('#heartCue').addEventListener('click', () => { const h = $('#heart'); window.scrollTo({ top: h.getBoundingClientRect().top + scrollY, behavior: RM ? 'auto' : 'smooth' }); });

  // mektup: Esc, kapat düğmesi veya boşluğa dokunma ile kapanır; odak geri döner
  const letter = $('#letter'), paper = $('.letter-paper'), others = ['#story', '#closing', '#heart', '#garden', '#dots', '#soundBtn'].map(s => $(s));
  function setLetter(on) {
    if (on === reading) return; reading = on; root.classList.toggle('reading', on); others.forEach(o => { o.inert = on; });
    if (on) { letter.hidden = false; void letter.offsetWidth; letter.classList.add('on'); paper.scrollTop = 0; if (!RM) host(letter, paper); $('#letterClose').focus({ preventScroll: true }); }
    else { letter.classList.remove('on'); $('#letterBtn').focus({ preventScroll: true }); setTimeout(() => { if (reading) return; letter.hidden = true; if (!RM) { if (closingSeen) host(closing, $('.card')); else host(stage, vignette); } }, 460); }
  }
  $('#letterBtn').addEventListener('click', () => setLetter(true)); $('#letterClose').addEventListener('click', () => setLetter(false)); $('.letter-back').addEventListener('click', () => setLetter(false));
  addEventListener('keydown', e => { if (!reading) return; if (e.key === 'Escape') { e.preventDefault(); setLetter(false); } else if (e.key === 'Tab') { e.preventDefault(); $('#letterClose').focus(); } });
  $('#againBtn').addEventListener('click', () => {
    // oynatma, dokunuş izni kaybolmasın diye hemen başlatılır; perde zaten büyümüş durumdadır
    goTo(108 + X); playVideo(true);
  });
  $('#topBtn').addEventListener('click', () => { if (videoOK) { video.pause(); video.currentTime = 0; } cinema.classList.remove('started'); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });

  addEventListener('keydown', e => {
    if (!opened || reading || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target.tagName;
    if (e.code === 'Space' && finaleOn && videoOK && tag !== 'BUTTON') { e.preventDefault(); togglePlay(); }
    else if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') { if (finaleOn && videoOK && cinema.classList.contains('started')) video.muted = !video.muted; else if (musicOK) soundBtn.click(); }
  });

  /* ══════════ 12) AÇILIŞ ══════════ */
  const gate = $('#gate'), sparks = $('#gateSparks');
  for (let i = 0; i < 26; i++) { const s = document.createElement('i'), z = 3 + Math.random() * 7; s.style.cssText = `left:${Math.random() * 100}%;top:${20 + Math.random() * 80}%;width:${z}px;height:${z}px;--dx:${(Math.random() * 90 - 45).toFixed(0)}px;animation-duration:${7 + Math.random() * 9}s;animation-delay:${-Math.random() * 14}s`; sparks.append(s); }

  $('#openBtn').addEventListener('click', () => {
    if (opened) return; opened = true;
    music();                                                          // dokunuş içinde: ses kilidi açılır
    if (C.videoPath) {                                                // iOS: videoyu sessizce hazırla
      priming = true; video.muted = true;
      const done = () => { if (!priming) return; video.pause(); try { video.currentTime = 0; } catch (_) {} video.muted = false; priming = false; };
      const pr = video.play(); if (pr && pr.then) pr.then(done, () => { video.muted = false; priming = false; });
    }
    scrollTo(0, 0); root.classList.remove('locked'); story.inert = false; $('#closing').inert = false; $('#heart').inert = false; $('#garden').inert = false;
    dots.classList.add('on'); ScrollTrigger.refresh(); dirty = true;
    const D = RM ? .01 : 1;
    gsap.timeline({ onComplete: () => gate.remove() })
      .to('.gate-content', { opacity: 0, y: -24 * D, duration: .9 * D, ease: 'sine.in' })
      .to('.gate-glow, #gateSparks', { opacity: 0, duration: 1 * D }, '<')
      .to('.gate-left', { xPercent: -103, duration: 2.3 * D, ease: 'power2.inOut' }, .55 * D)
      .to('.gate-right', { xPercent: 103, duration: 2.3 * D, ease: 'power2.inOut' }, '<');
  });

  /* ══════════ 13) DÖNGÜ ══════════ */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  let rt = 0;
  new ResizeObserver(() => {
    const r = stage.getBoundingClientRect(), dw = Math.abs(r.width - L.W), dh = Math.abs(r.height - L.H);
    if (!dw && !dh) return; clearTimeout(rt);
    // mobil adres çubuğu: yalnızca yükseklik azıcık değişirse biraz bekle
    if (dw < 1 && dh < 140) rt = setTimeout(layout, 220); else { layout(); rt = setTimeout(() => ScrollTrigger.refresh(), 200); }
  }).observe(stage);
  layout();

  gsap.ticker.add((time, dtMs) => {
    if (!opened && !dirty) return;
    if (dirty) { dirty = false; if (!beyond) render(); chrome(); }
    const dt = Math.min(dtMs / 1000, .05);
    if (cv.parentNode !== stage) { if (reading || closingSeen) drawHearts(time, dt); return; }
    if (closingIn) return;
    follow(dt); ambient(time); drawParticles(time, dt);
  });
})();
