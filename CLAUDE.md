# Yılbaşı 2027 — Yayına Hazır Animasyonlu Web Sitesi

## Mimari & Sınırlar
- Saf HTML5 + CSS3 + Vanilla JS (ES6) + GSAP 3 + ScrollTrigger (jsDelivr CDN). Framework, React, npm veya build aracı KULLANMA.
- Tüm dosya yolları görecelidir (`assets/...`). Doğrudan Netlify/Cloudflare Pages/GitHub Pages üzerinde çalışacak.
- Token kuralı: Görsel veya `.mp4` dosyalarının ikili içeriğini okuma; yalnızca dosya adlarını ve boyutlarını listele.
- Performans: Sadece `transform` ve `opacity` anime et, `prefers-reduced-motion` desteği ekle.
- Gizlilik: `<meta name="robots" content="noindex, nofollow">` ekle.
- Tüm metin, fotoğraf listesi, video/müzik yolu ve ayarlar tek yerde (`js/config.js`) olacak.