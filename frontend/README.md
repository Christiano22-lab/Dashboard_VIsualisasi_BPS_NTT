# Frontend — Dashboard Data Strategis BPS NTT

<div align="center">
  <strong>React.js • Vite • Tailwind CSS • D3.js • Chart.js</strong><br/>
  Aplikasi Single Page untuk visualisasi data strategis BPS NTT
</div>

---

## Daftar Isi

- [Deskripsi](#deskripsi)
- [Teknologi & Requirements](#teknologi--requirements)
- [Quick Start](#quick-start)
- [Instalasi Lengkap](#instalasi-lengkap)
- [Struktur Proyek](#struktur-proyek)
- [Arsitektur Aplikasi](#arsitektur-aplikasi)
- [Integrasi API](#integrasi-api)
- [Fitur-Fitur](#fitur-fitur)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Build & Deployment](#build--deployment)
- [Best Practices](#best-practices)
- [Catatan Penting](#catatan-penting)
- [Support & Resources](#support--resources)

---

## Deskripsi

Frontend adalah aplikasi **Single Page Application (SPA)** berbasis **React.js, Vite, dan Tailwind CSS**. Visualisasi data dilakukan dengan **D3.js** dan **Chart.js** serta terintegrasi dengan backend API Laravel.

Fitur singkat: routing tanpa reload, filter dan pencarian real-time, export data (CSV/Excel/PNG), admin dashboard dengan protected routes, dan feedback system.

---

## Teknologi & Requirements

### Stack Utama
- React 18.2
- Vite 5.0
- React Router DOM 6.14
- Tailwind CSS 3.4
- D3.js v7 dan Chart.js v4

### Library Tambahan
- @heroicons/react, react-icons
- xlsx, html2canvas
- swiper, rc-slider

### Tools & Build
- Node.js >= 16.x (disarankan 18.x/20.x)
- npm >= 8.x
- Vite Dev Server (HMR)
- PostCSS & Autoprefixer

### Browser Support
Chrome 90+, Firefox 88+, Safari 14+, Edge 90+, browser modern ES6+.

---

## Quick Start

```bash
# 1. Masuk ke folder frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Jalankan development server (HMR)
npm run dev

# Aplikasi: http://localhost:3000
```

Verifikasi: buka beranda, cek console, dan coba navigasi ke Visualisasi/Feedback/Login.

---

## Instalasi Lengkap

1. Masuk ke direktori:

   ```bash
   cd dashboard-bps-ntt/frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Konfigurasi environment (opsional):

   ```bash
   cp .env.example .env
   ```

   Contoh isi `.env`:

   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_APP_NAME=Dashboard BPS NTT
   ```

4. Jalankan dev server:

   ```bash
   npm run dev
   ```

5. Pastikan backend Laravel berjalan di `http://localhost:8000` (Vite sudah mem-proxy `/api`).

---

## Struktur Proyek

```text
frontend/
+-- public/                 # Static assets (images, icons, geo, favicon)
+-- src/
¦   +-- components/         # UI components (Header, Footer, ProtectedRoute, layouts, chart wrappers, sliders, dropdowns, modals)
¦   +-- pages/              # Halaman: Beranda, Visualisasi, Feedback, Login, Admin + sub-pages
¦   +-- services/           # API client & service layer
¦   +-- context/            # React Context providers (Auth)
¦   +-- hooks/              # Custom hooks (toast, auth, feedback, admin, activity)
¦   +-- lib/                # D3 chart utilities
¦   +-- utils/              # Helpers (analytics, download, icon provider)
¦   +-- css/                # Tailwind input/output
¦   +-- main.jsx            # Entry point
¦   +-- App.jsx             # Routing utama
¦   +-- index.css           # Global styles
+-- index.html
+-- vite.config.js
+-- tailwind.config.js
+-- postcss.config.cjs
+-- package.json
+-- .env.example
```

---

## Arsitektur Aplikasi

- **Routing:** `App.jsx` menggunakan React Router; public pages (`/`, `/beranda`, `/visualisasi`, `/feedback`) dan protected admin routes via `ProtectedRoute`.
- **State & Auth:** `AuthContext` menyimpan user/token; token disuntikkan ke request melalui interceptors.
- **Layout:** `PublicLayout` untuk halaman publik, layout admin terpisah di folder `pages/admin`.
- **Service Layer:** `src/services/api.js` sebagai base Axios client; services spesifik (auth, indikator, dashboard, feedback, admin, activity, manualData, dsb.) memanggil endpoint backend.
- **Visualisasi:** `D3Chart.jsx`, `ChartJSWrapper.jsx`, dan helper `lib/d3-charts.js` merender chart interaktif dengan opsi zoom/pan/tooltip.
- **UI Utilities:** `YearRangeSlider`, `MultiSelectDropdown`, `DownloadModal`, dan `ToastContainer` mendukung filter, export, dan notifikasi.

### Alur Sederhana
1. User membuka http://localhost:3000 ? Vite menyajikan `index.html` dan `main.jsx` mem-bootstrap React.  
2. Router menentukan halaman; jika admin route, `ProtectedRoute` mengecek token dari `AuthContext`.  
3. Komponen memanggil service layer ? Axios proxy `/api` ke backend Laravel ? response diparse dan state diperbarui ? UI rerender.

---

## Integrasi API

`src/services/config.js`:

```javascript
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  TIMEOUT: 30000,
  USE_MOCK_DATA: false
}
```

`src/services/api.js` (ringkas):

```javascript
import axios from 'axios'
import { API_CONFIG } from './config'

const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: { 'Content-Type': 'application/json' }
})

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default apiClient
```

Services tersedia: `auth`, `indikator`, `dashboardService`, `feedbackService`, `adminService`, `activityService`, `manualDataService`, `bulkUploadService`, `observasiDataService`, `masterDataService`, `visualizationConfigService`, dan lainnya.

---

## Fitur-Fitur

- **SPA & Navigasi:** tanpa page refresh, HMR saat development.
- **Visualisasi:** Line/Multi-line/Bar/Pie/Choropleth dengan D3.js & Chart.js, zoom/pan/tooltip, filter range tahun & wilayah, toggle data series, multi-select dropdown.
- **Beranda:** KPI cards, carousel preview chart, pencarian/filter kategori, export CSV/Excel/PNG.
- **Admin Dashboard:** autentikasi JWT, sinkronisasi data dari API BPS, log sinkronisasi, manajemen indikator/data/akun/aktivitas/feedback.
- **Feedback System:** form validasi real-time, toast notification, dashboard analitik feedback.
- **Export & Download:** modal download untuk CSV, Excel, PNG (html2canvas/xlsx).
- **Performance:** lazy loading, code splitting, tree shaking, caching, dan Context API untuk state global.

---

## Development

- Jalankan frontend: `npm run dev` (default port 3000).  
- Jalankan backend: `php artisan serve --port=8000` pada terminal terpisah.  
- Endpoint penting saat dev: `/`, `/beranda`, `/visualisasi`, `/feedback`, `/login`, `/admin/*`.  
- Token auth disimpan di `localStorage` dan dibaca oleh interceptors.

---

## Troubleshooting

- **Blank page/white screen:** cek console, pastikan routing di `App.jsx`, restart `npm run dev`.
- **Failed to fetch dynamically imported module:** hapus `dist`, `npm run build`, hard refresh browser.
- **Tailwind tidak bekerja:** verifikasi path di `tailwind.config.js`, restart dev server, hapus cache `node_modules/.vite`.
- **API calls gagal / Network Error:** backend harus berjalan di `:8000`, proxy `/api` di `vite.config.js` aktif, restart Vite.
- **CORS error:** tambah origin frontend di `backend-dev/config/cors.php`, `php artisan config:clear`.
- **401 Unauthorized:** token kadaluarsa ? `localStorage.removeItem('token')` lalu login ulang.
- **Charts tidak render:** pastikan D3 import, format data benar, `ref` tidak null, dependencies `useEffect` sesuai.
- **Port 3000 dipakai:** ubah `server.port` di `vite.config.js` atau hentikan proses lain.
- **HMR tidak bekerja:** restart dev server; jika WSL/Docker, aktifkan `watch.usePolling` di `vite.config.js`.

---

## Build & Deployment

### Production Build

```bash
# Set environment produksi
VITE_API_BASE_URL=https://api.bps-ntt.go.id
VITE_APP_NAME=Dashboard BPS NTT

# Build
npm run build

# Preview lokal
npm run preview  # http://localhost:4173
```

Output berada di folder `dist/` (HTML + assets hashed).

### Hosting

- **Vercel:** root `./frontend`, build `npm run build`, output `dist/` (opsional `vercel.json` dengan rewrite ke `/index.html`).
- **Netlify:** `netlify.toml` dengan command `npm run build` dan publish `dist/`, redirect `/* -> /index.html`.
- **GitHub Pages:** gunakan `gh-pages`, set `base` di `vite.config.js`, script `npm run deploy`.
- **Self-hosted (Nginx/Apache):** copy `dist/`, atur rewrite SPA ke `index.html`, aktifkan gzip dan cache untuk assets.

---

## Best Practices

- **React:** gunakan functional components + hooks, kelola dependency `useEffect`, pakai key unik pada list, hindari mutasi state langsung, gunakan `useCallback/useMemo` jika perlu.
- **Performance:** code splitting (`React.lazy`), debounce input pencarian/filter, virtualisasi list panjang, optimasi gambar (compress/lazy load), analisis bundle setelah build.
- **State Management:** gunakan state lokal dulu, Context seperlunya, hindari prop drilling berlebihan.
- **Accessibility:** HTML semantik, ARIA label, dukungan keyboard, fokus untuk modal, kontras warna cukup.
- **Styling (Tailwind):** konsisten dengan utilitas dan responsive prefix (`sm: md: lg:`), ekstrak pola berulang jadi komponen, gunakan scale bawaan untuk spacing/warna.

---

## Catatan Penting

- `.env` (dev) dan `.env.production` (prod) mengatur `VITE_API_BASE_URL`, `VITE_APP_NAME`, dan opsi analitik.
- HMR aktif saat dev; source maps tersedia untuk debugging. Di production, bundle sudah di-minify dan tanpa source maps.
- Untuk mock data, set `USE_MOCK_DATA` di `src/services/config.js` jika backend belum siap.
- Pastikan HTTPS di production dan hindari mixed content.

---

## Support & Resources

- Dokumentasi utama proyek: `../README.md`
- Backend README: `../backend-dev/README.md`
- Panduan integrasi BPS API: `../backend-dev/docs/README_BPS_INTEGRATION.md`
- Referensi eksternal: React, Vite, Tailwind CSS, D3.js, Chart.js, React Router, BPS API.

<div align="center">

---

## Frontend Dashboard BPS NTT

**Tech Stack:** React 18 • Vite 5 • Tailwind CSS 3.4 • D3.js 7 • Chart.js 4 • React Router 6

*Terakhir diupdate: Desember 2025*

</div>
