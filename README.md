# Subway Runner 3D

Three.js ile yazılmış, Subway Surfers'tan ilham alan 3D sonsuz koşu oyunu. Tüm modeller, dokular ve sesler kodla üretilir; harici dosya gerekmez.

## Kurulum ve çalıştırma
Gereksinim: Node.js 18+

```bash
npm install
npm run dev        # geliştirme sunucusu: http://localhost:5173 (ağdaki telefondan da açılır)
```

Üretim (Express) sunucusu:
```bash
npm start          # build alır ve http://localhost:3000 adresinde sunar
```

Diğer komutlar: `npm run build`, `npm run preview`.

## Özellikler
- 3 şeritli koşu, zıplama, kayma, rampadan trenlerin üstüne çıkma
- Rastgele ve adil üretilen engeller, sonsuz harita (parça havuzlama ile bellek temizliği)
- Altın, mıknatıs, çift altın, hız güçlendirmeleri
- 5 bölge: Büyük Şehir, Metro İstasyonu, Sanayi Bölgesi, Tünel, Gece Şehri (akıcı geçişler)
- 6 karakter, market (karakter satın alma + güçlendirme süresi geliştirme), görevler, en yüksek skor
- LocalStorage kaydı, ayarlar (ses, grafik kalitesi), otomatik çözünürlük ayarı
- Dokunmatik kaydırma kontrolleri

Kontroller için `docs/CONTROLS.md` dosyasına bak.

## Klasör yapısı
`src/` oyun kodu · `src/ui/` arayüz modülleri · `src/styles/` CSS · `public/` statik dosyalar · `server.js` Express sunucusu.

## Sorun giderme
- Siyah ekran: tarayıcıda WebGL'in açık olduğundan emin ol.
- Yavaşlık: Ayarlar → Grafik kalitesi → Düşük.
