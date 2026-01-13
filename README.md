# Dashboard Data Strategis BPS Provinsi Nusa Tenggara Timur

<div align="center">
  <img src="https://upload.wikimedia.org/wikipedia/commons/2/28/Lambang_Badan_Pusat_Statistik_%28BPS%29_Indonesia.svg" alt="BPS Logo" width="120" height="120" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="https://upload.wikimedia.org/wikipedia/commons/2/2d/Lambang_Politeknik_Statistika_STIS.png" alt="STIS Logo" width="120" height="120" />

  <br/><br/>
  <strong>Pembangunan Dashboard Data Strategis</strong><br/>
  <strong>Badan Pusat Statistik Provinsi Nusa Tenggara Timur</strong>
</div>

---

## Anggota Tim Pengembang

<div align="center">

| Nama                  | Peran                     |
|-----------------------|---------------------------|
| Andrian Fajar Fahmi   | Backend Developer         |
| Cahya Rama Vinanza    | Backend Developer         |
| Christiano Teddy Anta | Frontend Developer        |
| Ilham Akbar Tauhid    | Database & Infrastructure |
| Safira Inayah         | Frontend Developer        |
| Yulia Dwi Utari       | Frontend Developer        |

<strong>Kelompok:</strong> 3  \
<strong>Kelas:</strong> 3SI1

</div>

---

## Informasi Program & Institusi

- **Program Studi:** D4 Komputasi Statistik  
- **Institusi:** Politeknik Statistika STIS  
- **Tahun Ajaran:** 2025/2026  
- **Mata Kuliah:** Rekayasa Perangkat Lunak  
- **Dosen Pembimbing:** Nori Wilantika, S.S.T., M.T.I.  
- **Client:** Badan Pusat Statistik Provinsi Nusa Tenggara Timur

---

## Daftar Isi

- [Deskripsi Proyek](#deskripsi-proyek)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Prasyarat Instalasi](#prasyarat-instalasi)
- [Instalasi & Setup](#instalasi--setup)
- [Struktur Proyek](#struktur-proyek)
- [Fitur Utama](#fitur-utama)
- [Panduan Penggunaan](#panduan-penggunaan)
- [Dokumentasi API](#dokumentasi-api)
- [Troubleshooting](#troubleshooting)
- [Kontribusi & Support](#kontribusi--support)
- [Catatan Penting](#catatan-penting)
- [Lisensi](#lisensi)
- [Kontak & Informasi](#kontak--informasi)

---

## Deskripsi Proyek

Dashboard Data Strategis BPS Provinsi Nusa Tenggara Timur adalah aplikasi web modern untuk memvisualisasikan dan menganalisis data statistik strategis dari Badan Pusat Statistik.

### Tujuan Proyek

- Menyediakan dashboard interaktif untuk visualisasi data statistik NTT  
- Mengintegrasikan API BPS dengan dashboard  
- Menawarkan antarmuka yang mudah digunakan untuk analisis data  
- Memudahkan ekspor data dalam format CSV/Excel/PNG  
- Menyediakan sistem admin untuk manajemen data

### Cakupan Data

- Inflasi Bulanan  
- Nilai Tukar Petani (NTP)  
- TPAK (Tingkat Partisipasi Angkatan Kerja)  
- TPT (Tingkat Pengangguran Terbuka)  
- Komposisi Tenaga Kerja  
- Indikator ekonomi lainnya

---

## Teknologi yang Digunakan

### Backend

- **Framework:** Laravel 12.x  
- **Bahasa:** PHP 8.2+  
- **Database:** MySQL / PostgreSQL / SQLite  
- **Integrasi API:** Guzzle HTTP Client  
- **Autentikasi:** Laravel Sanctum  
- **Cache:** Redis (opsional)

### Frontend

- **Framework UI:** React 18.2  
- **Build Tool:** Vite 5.0  
- **Routing:** React Router DOM 6.14  
- **Bahasa:** JavaScript (ES6+) / JSX  
- **CSS Framework:** Tailwind CSS 3.4  
- **Library Visualisasi:** D3.js v7, Chart.js v4  
- **State Management:** React Context API  
- **HTTP Client:** Axios (via service layer)  
- **Library Tambahan:** @heroicons/react, xlsx, html2canvas, swiper, rc-slider

### Infrastruktur & Tools

- **Version Control:** Git / GitLab  
- **Environment:** Windows / Linux / macOS  
- **Package Manager:** npm / Composer

---

## Prasyarat Instalasi

### Backend

- PHP >= 8.2  
- Composer >= 2.0  
- MySQL/PostgreSQL/SQLite  
- Git  
- Ekstensi PHP: OpenSSL, PDO, Mbstring, Tokenizer, XML, Ctype, JSON, BCMath

### Frontend

- Node.js >= 16.x (disarankan 18.x atau 20.x)  
- npm >= 8.x  
- Git  
- Browser modern (ES6+): Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

### Persiapan Khusus

1. Dapatkan API Key BPS dari https://webapi.bps.go.id/  
2. Simpan API Key dengan aman  
3. Catat domain kode untuk NTT: `5300`

---

## Instalasi & Setup

### Opsi 1: Setup Lengkap (Backend + Frontend)

1) Clone repository

```powershell
git clone https://git.stis.ac.id/222312979/dashboard-bps-ntt.git
```

2) Setup Backend

```powershell
cd backend-dev

# Copy environment file
Copy-Item .env.example .env

# Edit .env dan sesuaikan konfigurasi
notepad .env
```

Konfigurasi dasar `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=dashboard_bps_ntt
DB_USERNAME=root
DB_PASSWORD=

BPS_API_KEY=your_api_key_here
BPS_API_BASE_URL=https://webapi.bps.go.id/v1/api
BPS_DEFAULT_DOMAIN=5300
BPS_API_TIMEOUT=30

APP_NAME="Dashboard BPS NTT"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000
```

Lanjutkan instalasi:

```powershell
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed      # opsional
php artisan artisan-command:bootstrap-all
```

3) Setup Frontend

```powershell
cd ../frontend
npm install
Copy-Item .env.example .env   # opsional
# Edit .env jika perlu (default sudah untuk development)
# VITE_API_BASE_URL=http://localhost:8000
# VITE_APP_NAME=Dashboard BPS NTT
npm run dev
```

4) Jalankan Backend (terminal terpisah)

```powershell
cd backend-dev
php artisan serve --port=8000
```

5) Verifikasi

- http://localhost:3000 (beranda SPA)
- http://localhost:3000/beranda
- http://localhost:3000/visualisasi
- http://localhost:3000/login
- http://localhost:8000/api

---

### Opsi 2: Setup Backend Saja

```powershell
cd backend-dev
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

Akses: http://localhost:8000/api

---

### Opsi 3: Setup Frontend Saja

```powershell
cd frontend
npm install
Copy-Item .env.example .env   # opsional
npm run dev
```

Akses: http://localhost:3000 (gunakan mock data jika backend tidak tersedia).

---

## Struktur Proyek

```text
dashboard-bps-ntt/
+-- README.md
+-- backend-dev/                 # Laravel app
�   +-- app/                     # Controllers, Models, Services, Requests
�   +-- config/                  # app.php, database.php, bps.php
�   +-- database/                # migrations, seeders, factories
�   +-- routes/                  # api.php, web.php, console.php
�   +-- docs/                    # README_BPS_INTEGRATION.md
�   +-- tests/
�   +-- storage/
�   +-- public/
�   +-- .env.example
�   +-- composer.json
�   +-- README.md
+-- frontend/                   # React app
�   +-- public/                 # assets, images, icons, geo, favicon
�   +-- src/                    # components, pages, services, context, hooks, utils, css
�   +-- index.html
�   +-- vite.config.js
�   +-- tailwind.config.js
�   +-- postcss.config.cjs
�   +-- package.json
�   +-- .env.example
�   +-- README.md
+-- .gitignore
```

---

## Fitur Utama

### Aplikasi Single Page (SPA)
- Navigasi tanpa page refresh dengan React Router
- Hot Module Replacement (HMR) untuk development
- Responsive design untuk berbagai perangkat
- Animasi dan transisi halus

### Dashboard Beranda
- Visualisasi 5 chart utama (Line, Multi-line, Bar, Pie, Choropleth Map)
- Pencarian dan filter chart berdasarkan kategori
- KPI cards menampilkan statistik utama
- Swiper carousel untuk preview chart
- Export data ke CSV/Excel/PNG

### Visualisasi Detail
- Chart interaktif dengan D3.js dan Chart.js
- Zoom, pan, hover tooltips
- Filter range tahun dan wilayah
- Toggle data series on/off
- Multi-select dropdown filter
- Download modal untuk berbagai format

### Admin Dashboard (Protected Routes)
- Autentikasi dengan JWT token
- Protected routes menggunakan `ProtectedRoute`
- Sinkronisasi data real-time dari API BPS
- Log history sinkronisasi
- Manajemen indikator, data, konfigurasi, akun admin, aktivitas user, dan feedback

### Feedback System
- Form feedback dengan validasi real-time
- Notifikasi toast untuk sukses/error
- Dashboard feedback analytics untuk admin
- Pencarian dan filter feedback

### API Integration
- Sync real-time dari BPS API dengan retry dan timeout handling
- Axios interceptors untuk auth token
- Service layer architecture dengan mock data mode

### State Management & Performance
- React Context API untuk global state (autentikasi)
- Custom hooks untuk reusable logic
- Code splitting dan lazy loading
- Optimized bundle dengan Vite dan tree shaking

---

## Panduan Penggunaan

### Akses Beranda
1. Buka http://localhost:3000 atau http://localhost:3000/beranda
2. Lihat hero section dan KPI cards
3. Gunakan search bar untuk mencari visualisasi
4. Scroll untuk preview chart di carousel
5. Klik card chart untuk detail
6. Navigasi via header tanpa page refresh

### Lihat Detail Visualisasi
1. Klik salah satu chart card atau buka http://localhost:3000/visualisasi
2. Gunakan filter sidebar: range tahun, wilayah, tipe chart
3. Chart diperbarui real-time; hover untuk tooltips
4. Klik "Download" untuk modal export (CSV, Excel, PNG)
5. Lihat tabel data di bawah chart

### Admin Login
1. Buka http://localhost:3000/login
2. Masukkan kredensial (contoh) `admin` / `password123`
3. Setelah login, akan diarahkan ke dashboard admin (token disimpan di localStorage)

### Update Data dari API

**Via Admin Dashboard:**
1. Login, buka menu "Kelola Data"
2. Klik "Update Semua Data dari BPS API"
3. Sistem fetch semua indikator, update database, dan refresh tampilan

**Via API Endpoint (cURL/Postman):**

```bash
# Test API connection
GET http://localhost:8000/api/admin/sync/test-api
Authorization: Bearer {token}

# Sync data untuk indikator tertentu
POST http://localhost:8000/api/admin/sync/indikator/1?tahun=2025
Authorization: Bearer {token}

# Get sync logs
GET http://localhost:8000/api/admin/sync/logs
Authorization: Bearer {token}
```

### Submit Feedback
1. Buka http://localhost:3000/feedback
2. Isi form (nama, email, instansi opsional, pesan minimal 10 karakter)
3. Klik "Kirim Feedback"; loading dan toast akan muncul
4. Form otomatis reset setelah sukses

---

## Dokumentasi API

### Base URL

```text
http://localhost:8000/api
```

### Authentication

Gunakan Bearer token dari login endpoint:

```http
POST /login
{
  "email": "admin@bps-ntt.go.id",
  "password": "password123"
}
```

### Public Endpoints

**Get Chart Data**

```http
GET /data/{kodeIndikator}?tahun=2025&wilayah_kode=5300&vervar=3
```

**Get Time Series**

```http
GET /data/{kodeIndikator}/time-series?wilayah_kode=5300
```

### Admin Endpoints

**Sinkronisasi Data**

```http
POST /admin/sync/indikator/{id}?tahun=2025
Authorization: Bearer {token}
```

**Get Sync Logs**

```http
GET /admin/sync/logs?status=success
Authorization: Bearer {token}
```

Dokumentasi lengkap tersedia di `backend-dev/README.md` dan `backend-dev/docs/README_BPS_INTEGRATION.md`.

---

## Troubleshooting

### Frontend (React/Vite)
- Halaman blank: cek console, validasi routes di `src/App.jsx`, restart dev server (`npm run dev`).
- Failed to fetch dynamically imported module: hapus folder `dist`, jalankan `npm run build`, hard refresh browser.
- Tailwind tidak bekerja: cek `tailwind.config.js` content paths, restart dev server, bersihkan cache `node_modules/.vite`.
- Chart tidak muncul: pastikan D3/Chart.js ter-import, data format benar, `ref` container tidak null, cek dependencies `useEffect`.
- API gagal: pastikan backend jalan di `:8000`, proxy di `vite.config.js` benar, restart Vite.
- CORS error: tambahkan origin frontend di `backend-dev/config/cors.php`, lalu `php artisan config:clear`.
- Port 3000 dipakai: ganti port di `vite.config.js` atau hentikan proses lain.

### Backend (Laravel)
- "BPS API Key tidak ditemukan": set `BPS_API_KEY` di `.env`, jalankan `php artisan config:clear`.
- Database connection error: pastikan DB jalan dan konfigurasi `.env` sesuai.
- Koneksi ke BPS API gagal: uji manual dengan curl ke endpoint BPS, cek `storage/logs/laravel.log`.
- Port 8000 dipakai: jalankan `php artisan serve --port=8001`.

---

## Kontribusi & Support

1. Fork repository
2. Buat branch fitur: `git checkout -b feature/nama-fitur`
3. Commit: `git commit -m "Add: deskripsi fitur"`
4. Push: `git push origin feature/nama-fitur`
5. Buat Pull Request

Guidelines: ikuti coding standards, tambahkan komentar pada logic kompleks, update dokumentasi, pastikan tidak ada console error/warning.

Jika menemukan masalah: cek dokumentasi, lihat bagian Troubleshooting, lalu buat issue dengan deskripsi, langkah reproduce, info sistem, dan screenshot jika perlu.

---

## Catatan Penting

### Development Mode

**Frontend (React + Vite):** `.env`, API URL `http://localhost:8000` (via proxy), HMR aktif, source maps untuk debugging.  
**Backend (Laravel):** `.env`, mock data mode tersedia di `src/services/config.js`, default SQLite untuk development, bisa diganti MySQL/PostgreSQL.

### Security Best Practices

- Jangan commit file `.env` atau API key
- Gunakan HTTPS di production
- Validasi & sanitasi input di frontend dan backend
- Gunakan environment variables untuk data sensitif
- Set secure headers di web server
- Implementasikan rate limiting untuk API

### Production Deployment (ringkas)

**Backend:** set `.env.production`, `APP_ENV=production`, `APP_DEBUG=false`, jalankan `php artisan migrate --force`, cache config/route/view, setup SSL dan backup database.  
**Frontend:** buat `.env.production`, jalankan `npm run build` di `frontend`, deploy folder `dist/` (Vercel/Netlify/self-hosted), dan pastikan routing SPA di server (`try_files $uri $uri/ /index.html`).

---

## Lisensi

Proyek ini dibuat untuk keperluan resmi **Badan Pusat Statistik Provinsi Nusa Tenggara Timur** dalam konteks mata kuliah **Rekayasa Perangkat Lunak** di Politeknik Statistika STIS.

---

## Kontak & Informasi

- **Institusi Pendidikan:** Politeknik Statistika STIS, Program Studi D4 Komputasi Statistik, Tahun Ajaran 2025/2026
- **Client:** Badan Pusat Statistik Provinsi Nusa Tenggara Timur � https://ntt.bps.go.id/
- **Dosen Pembimbing:** Nori Wilantika, S.S.T., M.T.I.

<div align="center">

---

## Selamat Menggunakan Dashboard Data Strategis BPS NTT!

**Teknologi Stack:** Laravel 12 + PHP 8.2 + MySQL | React 18 + Vite 5 + Tailwind CSS 3.4 | D3.js 7 + Chart.js 4 | React Router 6 | React Context API

---

### Dokumentasi Lengkap

- [Frontend Documentation](./frontend/README.md)
- [Backend Documentation](./backend-dev/README.md)
- [BPS API Integration Guide](./backend-dev/docs/README_BPS_INTEGRATION.md)

### Quick Links

- Frontend Development: http://localhost:3000
- Backend API: http://localhost:8000/api
- Admin Dashboard: http://localhost:3000/login
- API Documentation: http://localhost:8000/docs (jika tersedia)

*Terakhir diupdate: Desember 2025 � Versi 2.0.0 (React Migration)*

</div>
