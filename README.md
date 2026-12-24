# Multi-Muse AI — Chrome Extension & Multi-Agent Orchestrator

Aplikasi **Chrome Extension (Manifest V3) + Side Panel** untuk menjalankan banyak akun **Muse AI** sekaligus, men-spawn banyak agent paralel dari satu atau beberapa akun Muse, dilengkapi **Skill Library** siap pakai, **Otomasi Tab Chrome**, serta koneksi **Gmail & Google Workspace**.

## Cara Pasang di Google Chrome

1. Download ZIP repositori ini (atau `git clone`) ke komputer Anda, lalu ekstrak jika berbentuk ZIP.
2. Buka `chrome://extensions` di browser Google Chrome.
3. Aktifkan **Developer mode** di pojok kanan atas.
4. Klik **Load unpacked** dan pilih folder `dist/` di dalam proyek ini.
5. Klik ikon **Multi-Muse AI** di toolbar Chrome untuk membuka **Side Panel**.

## Konfigurasi Awal

1. **Gemini API Key**: Buka tab **Muse Akun**, edit atau tambah akun Muse, lalu masukkan **Gemini API Key** Anda dari Google AI Studio.
2. **Gmail & Google Workspace (Opsional)**: Buka tab **Koneksi**, masukkan **Google OAuth Client ID** (`*.apps.googleusercontent.com`), lalu klik **Hubungkan Google Workspace**.

## Pengembangan Lokal

```bash
npm install
npm run build
```
