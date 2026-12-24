# Multi-Muse AI — Chrome Extension & Electron Desktop App

Aplikasi **Multi-Muse AI** tersedia dalam 2 bentuk sekaligus dalam satu repositori:
1. **Chrome Extension (Manifest V3 + Side Panel)** dengan kontrol web otonom ala Antigravity (pemetaan DOM `[data-muse-id]`, klik, isi form, pilih dropdown, scroll, tekan tombol keyboard, scraping, dan mode Auto-Pilot).
2. **Aplikasi Desktop Electron** dengan **Browser Web Terintegrasi** (split-screen: browser di kiri + panel Multi-Muse AI di kanan).

---

## 1. Cara Pasang sebagai Chrome Extension

1. Download ZIP repositori ini (atau `git clone`) ke komputer Anda, lalu ekstrak.
2. Buka `chrome://extensions` di Google Chrome.
3. Aktifkan **Developer mode** (pojok kanan atas).
4. Klik **Load unpacked** dan pilih folder `dist/`.
5. Klik ikon **Multi-Muse AI** di toolbar Chrome untuk membuka **Side Panel**.

---

## 2. Cara Menjalankan Aplikasi Desktop Electron

```bash
npm install
npm run electron
```

Atau build menjadi installer siap pakai:
- **Windows (`.exe`)**: `npm run dist:win`
- **macOS (`.dmg`)**: `npm run dist:mac`
- **Linux (`.AppImage`)**: `npm run dist:linux`

*(Setiap kali ada push ke `main`, GitHub Actions juga otomatis membuild artefak `.exe`, `.dmg`, dan `.AppImage` di tab **Actions** repositori ini.)*

---

## 3. Konfigurasi Awal

1. **Gemini API Key**: Buka tab **Muse Akun**, edit atau tambah akun Muse, lalu masukkan **Gemini API Key** Anda dari Google AI Studio.
2. **Gmail & Google Workspace (Opsional)**: Buka tab **Koneksi**, masukkan **Google OAuth Client ID** (`*.apps.googleusercontent.com`), lalu klik **Hubungkan Google Workspace**.
