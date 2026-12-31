/* ╔══════════════════════════════════════════════════════════════════════╗
   ║  KONTROL PANELİ — Sitedeki her metin, fotoğraf, video ve müzik       ║
   ║  ayarı bu dosyadadır. Başka hiçbir dosyaya dokunman gerekmez.        ║
   ║                                                                      ║
   ║  Küçük kurallar:                                                     ║
   ║  • Metinleri tırnakların ("...") İÇİNDE değiştir.                    ║
   ║  • Her satırın sonundaki virgülü silme.                              ║
   ║  • Dosya adlarında boşluk ve Türkçe harf kullanma (foto-01.jpg gibi).║
   ║  • Büyük/küçük harf önemlidir: "Foto.JPG" ile "foto.jpg" farklıdır.  ║
   ╚══════════════════════════════════════════════════════════════════════╝ */

const CONFIG = {

  /* ─── 1) GENEL ──────────────────────────────────────────────────────── */

  // Tarayıcı sekmesinde görünen başlık.
  // (WhatsApp önizlemesindeki başlık index.html içindeki "og:title" satırındadır.)
  title: "2027 — Bizim Gecemiz",

  // Açılış ekranında "2027" yazısının altındaki ince cümle.
  openingTeaser: "Senin için küçük bir gece yarısı hikâyesi",

  // Sokaktaki sinemanın ışıklı tabelasında yazan isim (kısa tut: en fazla ~22 harf).
  marqueeText: "Gece Yarısı Sineması",


  /* ─── 2) KARAKTER ───────────────────────────────────────────────────── */

  // "svg"   → kodla çizilen, eklemleri ayrı ayrı hareket eden karakter (önerilen):
  //           şalı ve mantosu rüzgârda uçuşur, kapıları kendi eliyle açar.
  // "image" → aşağıdaki şeffaf PNG kullanılır. Görsel kolunu uzatamaz; dosya yoksa
  //           site kendiliğinden çizim karaktere döner.
  characterMode: "svg",

  // Yalnızca "image" seçiliyken kullanılır: arkadan, TAM BOY, arka planı şeffaf PNG.
  characterImage: "assets/character/karakter.png",

  // Figürün görsel içindeki yeri (0 ile 1 arası; yalnızca görseli değiştirirsen ayarla):
  //   top: başın üstü · bottom: ayak tabanı · center: gövdenin yatay ortası
  characterCrop: { top: 0.10, bottom: 0.94, center: 0.525 },

  // Botlar ayrı ayrı adım atsın mı? Bu kesim şimdiki görsele göre ayarlandı;
  // başka bir görsel koyar ve ayaklar tuhaf görünürse false yap.
  characterSteps: true,

  // Çizim karakterin renkleri ("#rrggbb" biçiminde; PNG'nin renklerini değiştirmez):
  hijabColor: "#a81d2c",        // başörtüsü ve şal (kızıl)
  coatColor: "#f2ede6",         // manto (fildişi beyazı)
  scarfAccentColor: "#7a111d",  // şalın kıvrımları ve kenar işlemesi (koyu kızıl)


  /* ─── 3) SAHNE YAZILARI ─────────────────────────────────────────────── */

  // Göstermek istemediğin bir yazıyı boş bırakabilirsin: ""
  captions: {
    // 1. sahne: karlı sokak (sırayla iki cümle)
    street1: "",
    street2: "Bütün ışıklar sanki tek bir kapıyı gösteriyordu.",

    // 2. sahne: kapılar ve koridor
    doors: "Bazı kapılar yalnızca doğru kişiye açılır.",
    corridor: "İçeride, bizi bekleyen bir hikâye vardı.",
    salon: "Son bir kapı daha… ardında yalnızca ikimiz.",

    // 3. sahne: sinema salonu (perdede film jeneriği gibi görünür)
    hall: "Hazır ol sevgilim... bizim filmimiz hiç bitmeyecek ♾️",

    // 5. sahne: videodan hemen önce
    finale: "Ve şimdi, bizim filmimiz.",
  },


  /* ─── 4) FOTOĞRAFLAR ────────────────────────────────────────────────── */

  // Fotoğraflar assets/photos/ klasöründe, perdeye göre (yatay 1920×1080) hazırlandı.
  // Sırayı değiştirmek için satırların yerini, bir fotoğrafı çıkarmak için satırını sil.
  // Dosyası bulunamayan fotoğrafın yerinde zarif bir yer tutucu kare görünür.
  // Fotoğrafların altında yazı veya tarih gösterilmez.
  //
  //   src     : dosya yolu (zorunlu)
  //   glow    : o fotoğrafta salona yayılan ışığın rengi (boş bırakılabilir)
  //             altın "#f4c26b" · gül "#d9798b" · gece mavisi "#8fa3e8" · şeftali "#e8a06b"
  //   focus   : (isteğe bağlı) perde yatay olduğu için dikey fotoğraflar kırpılır.
  //             Yüz kesiliyorsa "50% 20%" (yukarı) veya "50% 80%" (aşağı) dene.
  //
  // İpucu: Hızlı açılması için her fotoğrafı ~1920 px genişlik ve 500 KB altında tut.
  photos: [
    { src: "assets/photos/foto-03.jpg", glow: "#d9798b" },   // en başta: öpücük
    { src: "assets/photos/foto-01.jpg", glow: "#f4c26b" },
    { src: "assets/photos/foto-02.jpg", glow: "#8fa3e8" },
    { src: "assets/photos/foto-04.jpg", glow: "#e8a06b" },
    { src: "assets/photos/foto-05.jpg", glow: "#f4c26b" },
    { src: "assets/photos/foto-06.jpg", glow: "#d9798b" },
    { src: "assets/photos/foto-07.jpg", glow: "#f4c26b" },
    { src: "assets/photos/foto-08.jpg", glow: "#e8a06b" },
    { src: "assets/photos/foto-09.jpg", glow: "#8fa3e8" },
    { src: "assets/photos/foto-11.jpg", glow: "#e8a06b" },
    { src: "assets/photos/foto-12.jpg", glow: "#d9798b" },
    { src: "assets/photos/foto-13.jpg", glow: "#8fa3e8" },
    { src: "assets/photos/foto-14.jpg", glow: "#f4c26b" },
    { src: "assets/photos/foto-15.jpg", glow: "#e8a06b" },
    { src: "assets/photos/foto-10.jpg", glow: "#f4c26b" },   // en sonda: el ele
  ],

  // Koridorun sağındaki ve solundaki çerçevelerde duran fotoğraflar (dikey, 3:4).
  // Listeyi boş bırakırsan çerçevelerde yukarıdaki sinema fotoğrafları görünür.
  corridorPhotos: [
    "assets/photos/koridor-01.jpg",
    "assets/photos/koridor-02.jpg",
    "assets/photos/koridor-03.jpg",
    "assets/photos/koridor-04.jpg",
    "assets/photos/koridor-05.jpg",
  ],


  /* ─── 5) VİDEO VE MÜZİK ─────────────────────────────────────────────── */

  // Final videosu. MP4 (H.264 + AAC) olmalı; iPhone'da sorunsuz açılan biçim budur.
  // Dosya henüz yoksa perdede şık bir film makarası kartı görünür.
  videoPath: "assets/video/bizim-video.mp4",

  // Arka plan müziği. Dosya yoksa ses düğmesi kendiliğinden gizlenir.
  // Müzik istemiyorsan boş bırak: ""
  audioPath: "assets/audio/muzik.mp3",


  /* ─── 6) KAPANIŞ KARTI ──────────────────────────────────────────────── */

  // Video bittikten sonra görünen altın çerçeveli not.
  closingMessage: "2027'ye birlikte... İyi ki varsın.",

  // Notun altındaki imza. Örnek: "Sonsuz sevgiyle, Ali"
  closingSignature: "Sonsuz sevgiyle",


  // Karttaki "Kısa bir notu aç" düğmesiyle açılan mektup.
  // Yeni satır için \n, boş satır için \n\n yaz. İkisini de "" yaparsan düğme gizlenir.
  letterTitle: "Canım Sevgilim",
  letterBody: "Bu yıl en güzel anlarımın hepsinde sen vardın.\nAslında hayatımı güzelleştiren sen oldun.\n\nGülüşün, bakışın, elimi tutuşun... Hepsi bana evimin neresi olduğunu öğretti.\n\nNice yeni yıllarımıza, daha güzel anılarımıza her zaman yan yana... iyi ki sen, iyi ki biz.",


  /* ─── 7) ATAN ÇİÇEK KALP ────────────────────────────────────────────── */

  // false → sahne kaydırdıkça ilerler, yukarı kaydırınca geri sarar (önerilen).
  // true  → ekrana gelince kendiliğinden, ~10 saniyelik döngüyle oynar.
  heartAutoplay: false,

  // Bu ikisi artık kalpte gösterilmiyor: kalbin üzerinde ve çevresinde hiç yazı yok.
  heartName: "ELA",
  heartPhrases: [],

  // Yalnızca kalbin İÇİNE girince, çiçek tünelinde sırayla beliren yazılar (en fazla 3 tane).
  // Minik çiçeklerden örülür. İstemiyorsan boş bırak: []
  heartInside: ["ELA", "Canım Sevgilim", "Seni çok seviyorum"],

  // Kalbin altındaki cümle.
  heartCaption: "Kalbim isminle atıyor...",

  // Eski sürümden kaldı, artık kullanılmıyor: kalp tamamen kodla çiziliyor.
  // Yayınlarken assets/heart/ klasörünü yüklemene gerek yok.
  heartImage: "assets/heart/kalp-referans.jpeg",


  /* ─── 8) ÇİÇEK BAHÇESİ VE PORTRE ────────────────────────────────────── */

  // En sondaki ~17 saniyelik sahne: kalp biçimli bahçe → kelebekler → dolunay → portre.
  // false yaparsan ilk karede bekler; "Devam Et" düğmesiyle başlar.
  gardenAutoplay: true,

  // Yaprakların gökyüzünde neye dönüşeceği:
  //   "auto"  → fotoğraf varsa portre, yoksa çiçekten kalp ve isim (önerilen)
  //   "photo" → fotoğrafı dener; açılamazsa yine kalp ve isme döner
  //   "name"  → fotoğraf olsa bile kalp ve isim çizilir
  gardenMode: "auto",

  // Portre fotoğrafı. Dosyayı tam bu adla koy; uzantısı .jpg olmalı (.jpeg değil).
  // En iyi sonuç: tek kişi, yüz büyük ve aydınlık, arka plan sade ve koyu, dikey ya da kare.
  gardenImage: "assets/garden/ela.jpg",

  // Fotoğraf yokken yaprakların yazacağı isim (2–6 harf en güzel durur).
  gardenName: "ELA",

  // Portrenin altında beliren cümle ve isteğe bağlı ikinci satır (boş bırakılabilir).
  gardenCaption: "her çiçek beni sana getirdi",
  gardenSubCaption: "",

  /* ─── 9) DÜĞMELER VE KÜÇÜK YAZILAR ──────────────────────────────────── */

  // Genellikle değiştirmen gerekmez.
  labels: {
    openButton: "Sürprizi Aç",
    scrollHint: "Kaydır",
    playButton: "Sesli Oynat",
    fullscreen: "Tam ekran izle",
    moreHint: "Son bir not için kaydır",
    replay: "Videoyu Tekrar İzle",
    backToTop: "Başa Dön",
    letterButton: "Kısa bir notu aç",
    letterClose: "Notu kapat",
    heartCue: "Aşağı kaydırmaya devam et ↓",

    // Çiçek kalp ve bahçe sahnelerinin düğmeleri
    pause: "Duraklat",
    resume: "Devam Et",
    gardenCue: "Sürpriz devam ediyor — aşağı kaydır ↓",
    gardenReplay: "Tekrar Oynat",

    // Fotoğraf veya video henüz eklenmemişken görünenler
    photoWord: "Fotoğraf",
    photoSoon: "Anımız burada parlayacak",
    videoSoon: "Filmimiz makaraya sarılıyor",

    // Sağ kenardaki noktaların üzerine gelince görünen bölüm adları (5 tane olmalı)
    chapters: ["Karlı sokak", "Kapılar", "Salon", "Fotoğraflarımız", "Filmimiz"],
  },
};

// Diğer dosyalar ayarları buradan okur; bu satırı silme.
window.CONFIG = CONFIG;
