# JIM Survey Mapping v1.0
PWA Survey & Pemetaan Lapangan offline untuk Android, tablet dan laptop. **Create by JIM**

## Cara deploy ke GitHub Pages
1. Buat repo baru bernama `JIM-Survey-Mapping` (Public).
2. Upload semua file: `index.html`, `app.js`, `style.css`, `manifest.json`, `service-worker.js`, `icon.svg`, `README.md`.
3. Buka **Settings > Pages > Branch: main > / (root) > Save**.
4. Tunggu 1–2 menit, lalu akses `https://username.github.io/JIM-Survey-Mapping/`.
5. Jika nama repo berbeda, ganti `start_url`, `scope` dan `id` di `manifest.json` menjadi `/NAMA-REPO/`.
6. Di Chrome Android: menu ⋮ > **Tambahkan ke layar utama / Install app**. Buka sekali saat online agar semua file ter-cache, lalu aplikasi jalan offline.

## Catatan
- Basemap yang pernah dibuka tersimpan otomatis untuk offline. Zoom/geser area kerja saat online sebelum ke lapangan.
- Format Zona UTM: `50S` (selatan) atau `50N` (utara).
- PDF georeferensi (Geospatial PDF dengan GPTS) ditempel otomatis; PDF biasa dikalibrasi dengan 2 titik kontrol.
- Data, peta PDF, dan gambar tema tersimpan di IndexedDB. Lisensi tersimpan di LocalStorage.
- Update aplikasi: naikkan versi `C='jim-app-v1'` di `service-worker.js`.
