# RupiahPintar (v3) - WebAR Edukasi Uang & Dompet Suara SLB

## Yang diperbaiki di v3
- **Spinner AR tidak berhenti**: UI loading bawaan MindAR dimatikan dan diganti spinner sendiri di dalam kotak AR.
  Ada batas waktu 20 detik. Jika `targets.mind` tidak ada, rusak, atau versinya beda, spinner berhenti dan muncul pesan yang jelas.
- **Tombol Scan QR & input nama tidak bisa diklik**: overlay MindAR dipasang di seluruh layar (`<body>`) dan menutupi semua tombol. Overlay itu sekarang dimatikan.
- Library (A-Frame 1.4.2, MindAR 1.2.5, html5-qrcode 2.3.8) sekarang ada di folder `vendor/`, tidak bergantung CDN.
- Fitur input nama, Scan QR, Simulasi QR, dan Top Up orang tua tetap jalan walau `targets.mind` belum ada.

## Cara membuat targets.mind yang benar
1. Buka MindAR Image Compiler: https://hiukim.github.io/mind-ar-js-doc/tools/compile
2. Masukkan **15 foto uang dengan urutan persis** seperti di `config.js` (indeks 0 = Rp1.000 emisi 2016, 1 = Rp1.000 emisi 2022, ..., 14 = Rp100.000 emisi 2022).
3. Klik Start, tunggu, lalu Download. Ganti nama file menjadi `targets.mind` (huruf kecil semua).
4. Taruh di `assets/targets.mind`.

Setelah kamera aktif, aplikasi akan memberi tahu jika jumlah gambar di `targets.mind` bukan 15.

## Cara update di GitHub Pages
1. Ekstrak ZIP ini.
2. Masukkan `targets.mind` ke folder `assets/`.
3. Unggah **seluruh isi** folder `RupiahPintar` (termasuk folder `vendor/`) ke repositori, lalu commit.
4. Tunggu sekitar 1 menit, lalu buka halaman dengan refresh paksa (atau mode samaran) agar file lama tidak terpakai dari cache.
