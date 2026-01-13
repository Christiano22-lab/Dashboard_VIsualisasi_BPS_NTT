# 🔧 Backend — Dashboard Data Strategis BPS NTT

<div align="center">

**Laravel 12.x REST API Backend**  
**untuk Dashboard Data Strategis BPS Provinsi Nusa Tenggara Timur**

</div>

---

## 📋 Daftar Isi

- [Deskripsi](#deskripsi)
- [Teknologi & Requirements](#teknologi--requirements)
- [Quick Start](#quick-start)
- [Instalasi Lengkap](#instalasi-lengkap)
- [Konfigurasi](#konfigurasi)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [BPS API Integration](#bps-api-integration)
- [Authentication](#authentication)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Struktur Folder](#struktur-folder)

---

## 📝 Deskripsi

Backend adalah REST API yang dibangun dengan **Laravel 12.x** untuk mendukung Dashboard Data Strategis BPS NTT. Backend bertanggung jawab untuk:

- ✅ Integrasi dengan API BPS (Badan Pusat Statistik)
- ✅ Sinkronisasi data real-time
- ✅ Penyimpanan & retrieval data
- ✅ Authentication & authorization
- ✅ Manajemen admin & logging
- ✅ Export data
- ✅ Feedback management

---

## 💻 Teknologi & Requirements

### Framework & Runtime
- **PHP:** >= 8.2
- **Laravel:** 12.x
- **Composer:** >= 2.0
- **Node.js:** >= 16.x (untuk npm tasks)

### Database
- **MySQL** 5.7+ atau **PostgreSQL** 10+ atau **SQLite** 3
- Recommended: **MySQL 8.0+**

### Key Dependencies
- `laravel/framework` ^12.0
- `laravel/sanctum` ^4.2 (API authentication)
- `laravel/tinker` ^2.10.1 (REPL)
- `guzzlehttp/guzzle` (HTTP client, untuk BPS API)
- PHPUnit untuk testing

### Development Dependencies
- `phpunit/phpunit` ^11.5
- `mockery/mockery` ^1.6
- `laravel/pail` ^1.2 (logging viewer)
- `laravel/pint` ^1.24 (code formatting)

---

## 🚀 Quick Start

```bash
# 1. Clone & navigate
git clone https://gitlab.com/[org]/dashboard-bps-ntt.git
cd dashboard-bps-ntt/backend-dev

# 2. Setup environment
Copy-Item .env.example .env
# Edit .env dengan teks editor favorit Anda
notepad .env

# 3. Install dependencies
composer install

# 4. Generate key
php artisan key:generate

# 5. Migrate database
php artisan migrate

# 6. Start server
php artisan serve

# Server berjalan di: http://localhost:8000
```

---

## 📦 Instalasi Lengkap

### Langkah 1: Clone Repository

```bash
git clone https://gitlab.com/[org]/dashboard-bps-ntt.git
cd dashboard-bps-ntt/backend-dev
```

### Langkah 2: Persiapan File Environment

```powershell
# Copy file environment template
Copy-Item .env.example .env

# Buka file untuk edit (gunakan editor favorit)
notepad .env
```

### Langkah 3: Konfigurasi Database

Edit `.env` dan sesuaikan database configuration:

**Untuk MySQL:**
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=dashboard_bps_ntt
DB_USERNAME=root
DB_PASSWORD=your_password
```

**Untuk PostgreSQL:**
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=dashboard_bps_ntt
DB_USERNAME=postgres
DB_PASSWORD=your_password
```

**Untuk SQLite:**
```env
DB_CONNECTION=sqlite
DB_DATABASE=database/database.sqlite
```

Jika menggunakan SQLite, buat file database:
```bash
touch database/database.sqlite
```

### Langkah 4: Konfigurasi BPS API

Edit `.env` dan tambahkan:

```env
# BPS API Configuration (WAJIB)
BPS_API_KEY=your_api_key_from_webapi_bps_go_id
BPS_API_BASE_URL=https://webapi.bps.go.id/v1/api
BPS_DEFAULT_DOMAIN=5300
BPS_API_TIMEOUT=30

# (Opsional)
BPS_RETRY_ATTEMPTS=3
BPS_CACHE_TTL=3600
```

**Mendapatkan API Key BPS:**

1. Kunjungi https://webapi.bps.go.id/
2. Daftar akun baru (jika belum punya)
3. Verify email Anda
4. Login ke dashboard
5. Buat API Key baru di menu "API Key"
6. Copy API Key dan masukkan ke `.env`

### Langkah 5: Install Dependencies

```bash
composer install
```

Ini akan install semua PHP packages yang dibutuhkan.

### Langkah 6: Generate Application Key

```bash
php artisan key:generate
```

Perintah ini akan generate encryption key untuk aplikasi.

### Langkah 7: Migrate Database

```bash
# Run all migrations
php artisan migrate

# Atau dengan force (untuk production)
php artisan migrate --force

# Jika perlu rollback
php artisan migrate:rollback
```

Ini akan membuat 7 tabel utama di database:

| Tabel | Deskripsi |
|-------|-----------|
| `wilayah` | Master data wilayah NTT (23 wilayah) |
| `periode` | Master periode waktu (bulanan, tahunan) |
| `indikator` | Master indikator statistik (7 core indikator) |
| `kategori_dimensi` | Dimensi/kategori data breakdown |
| `api_bps_config` | Konfigurasi API per indikator |
| `api_sync_logs` | Log history sinkronisasi |
| `observasi_data` | Data observasi utama (transaksional) |

Plus 3 tabel framework:
- `personal_access_tokens` (Sanctum)
- `sessions` (Session handling)
- `cache` (Cache table)

### Langkah 8: Bootstrap Initial Data

Jalankan bootstrap untuk populate master data:

```bash
# Option 1: Bootstrap via Artisan (jika implemented)
php artisan bootstrap:all

# Option 2: Bootstrap via API (recommended)
curl -X POST http://localhost:8000/api/admin/bootstrap/all \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json" \
  -d '{"periode_start_year":2020,"periode_end_year":2025}'
```

**Bootstrap akan membuat:**
- 23 wilayah NTT (kabupaten/kota)
- 7 indikator core
- ~252 periode (2020-2025)
- Konfigurasi API untuk setiap indikator

### Langkah 9: Test API Connection

```bash
# Test koneksi ke BPS API
curl -X GET http://localhost:8000/api/admin/sync/test-api \
  -H "Authorization: Bearer {your_token}"
```

**Expected Response (Success):**
```json
{
  "success": true,
  "message": "Koneksi ke BPS API berhasil",
  "data": {
    "status": "connected",
    "api_base_url": "https://webapi.bps.go.id/v1/api",
    "api_key_configured": true
  }
}
```

### Langkah 10: Jalankan Development Server

```bash
php artisan serve

# Atau dengan custom port
php artisan serve --port=8001

# Server berjalan di: http://localhost:8000
```

---

## ⚙️ Konfigurasi

### Konfigurasi Utama (`config/bps.php`)

File `config/bps.php` berisi konfigurasi indikator core:

```php
return [
    'core_indikators' => [
        [
            'kode' => 'inflasi-mtom',
            'nama' => 'Inflasi Bulanan',
            'api_var_id' => 1521,
            'has_vervar' => false,
            'kategori' => 'inflasi'
        ],
        [
            'kode' => 'ntp',
            'nama' => 'Nilai Tukar Petani',
            'api_var_id' => 1487,
            'has_vervar' => true,
            'kategori' => 'pertanian'
        ],
        // ... indikator lainnya
    ]
];
```

### Environment Variables (`config/app.php`)

```env
APP_NAME=Dashboard BPS NTT
APP_ENV=local                    # local, staging, production
APP_DEBUG=true                   # Set false in production
APP_URL=http://localhost:8000

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=dashboard_bps_ntt

# BPS API
BPS_API_KEY=your_key_here
BPS_API_BASE_URL=https://webapi.bps.go.id/v1/api
```

---

## 🗄️ Database Schema

### Entity Relationship Diagram

```
┌─────────────────┐
│   indikator     │1──────────┐
└─────────────────┘           │*
      │1                  ┌──────────────────┐
      │                   │ api_bps_config   │
      │                   └──────────────────┘
      │
      │*
┌─────────────────────────────────────────┐
│       observasi_data                    │
│  (Unique: indikator, wilayah, periode)  │
│  (Unique: +kategori_dimensi, vervar)    │
└──────┬──────────────────────────────────┘
       │*           │*            │*
       │            │             │
  ┌────▼─────┐ ┌──▼──────┐ ┌────▼──────┐
  │ wilayah   │ │ periode │ │kategori_  │
  │           │ │         │ │ dimensi   │
  └───────────┘ └─────────┘ └───────────┘
       │1            │1            │1
       │             │             │
  Master data untuk setiap dimensi
```

### Tabel Utama

#### `indikator` - Master Indikator
```sql
CREATE TABLE indikator (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  kode VARCHAR(50) UNIQUE,           -- slug/code (ntp, inflasi-mtom, dll)
  nama VARCHAR(255),                 -- Display name
  api_var_id INT,                    -- Variable ID di BPS API
  api_vervar_ids JSON,               -- Vervar IDs (jika ada breakdown)
  has_vervar BOOLEAN DEFAULT false,  -- Ada breakdown dimensional?
  kategori VARCHAR(50),              -- Kategori (inflasi, pertanian, dll)
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

**Sample Data:**
```
| id | kode | nama | api_var_id | has_vervar | kategori |
|----|------|------|------------|------------|----------|
| 1  | inflasi-mtom | Inflasi Bulanan | 1521 | false | inflasi |
| 2  | ntp | Nilai Tukar Petani | 1487 | true | pertanian |
| 3  | tpak | TPAK Tahunan | 1830 | false | ketenagakerjaan |
```

#### `observasi_data` - Data Utama
```sql
CREATE TABLE observasi_data (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,      -- FK to indikator
  wilayah_id BIGINT NOT NULL,        -- FK to wilayah
  periode_id BIGINT NOT NULL,        -- FK to periode
  kategori_dimensi_id BIGINT,        -- FK to kategori_dimensi (nullable)
  vervar_value VARCHAR(100),         -- Vervar value (nullable)
  nilai DECIMAL(15,4),               -- Nilai data
  satuan VARCHAR(50),
  updated_at TIMESTAMP,
  created_at TIMESTAMP,
  
  -- Constraint: tidak ada duplikat
  UNIQUE KEY unique_observasi 
    (indikator_id, wilayah_id, periode_id, kategori_dimensi_id, vervar_value)
);
```

**Upsert Logic:**
Ketika sync, jika record sudah ada (berdasarkan unique key), maka UPDATE. Jika belum ada, INSERT.

#### `periode` - Master Periode
```sql
CREATE TABLE periode (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tipe ENUM('bulanan', 'tahunan', 'triwulanan'),
  tahun INT,
  bulan INT NULLABLE,                -- 1-12 untuk bulanan
  triwulan INT NULLABLE,             -- 1-4 untuk triwulanan
  label VARCHAR(100),                -- Display label
  urutan INT,                        -- For sorting
  created_at TIMESTAMP
);
```

**Sample:**
```
Bulanan: 2025-01 (Januari 2025)
Bulanan: 2025-02 (Februari 2025)
Tahunan: 2025 (Tahun 2025)
```

#### `wilayah` - Master Wilayah
```sql
CREATE TABLE wilayah (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  kode VARCHAR(20) UNIQUE,           -- BPS code (e.g., 5300)
  nama VARCHAR(100),
  tipe VARCHAR(20),                  -- Provinsi, Kabupaten, Kota
  level INT,                         -- 1: Provinsi, 2: Kabupaten/Kota
  created_at TIMESTAMP
);
```

**23 Wilayah NTT:**
- 1 Provinsi (Nusa Tenggara Timur - 5300)
- 22 Kabupaten/Kota

#### `kategori_dimensi` - Dimensi Data
```sql
CREATE TABLE kategori_dimensi (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,
  label VARCHAR(100),                -- Display label
  api_vervar_id INT,
  api_vervar_label VARCHAR(255),
  urutan INT,
  created_at TIMESTAMP
);
```

**Contoh:** Untuk NTP dengan vervar_id 1, 2, 3:
```
| id | indikator_id | label | api_vervar_id |
|----|--------------|-------|---------------|
| 1  | 2 | Indeks Diterima | 1 |
| 2  | 2 | Indeks Dibayar | 2 |
| 3  | 2 | NTP | 3 |
```

#### `api_sync_logs` - Sync History
```sql
CREATE TABLE api_sync_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,
  tahun INT,
  status ENUM('running', 'success', 'failed'),
  error_message TEXT NULLABLE,
  records_synced INT DEFAULT 0,
  duration_seconds INT NULLABLE,
  response_data LONGTEXT NULLABLE,    -- Raw API response
  started_at TIMESTAMP,
  completed_at TIMESTAMP NULLABLE,
  created_at TIMESTAMP
);
```

---

## 🔌 API Endpoints

### Base URL
```
http://localhost:8000/api
```

### Authentication

#### Login (Get Token)
```http
POST /login
Content-Type: application/json

{
  "email": "admin@bps-ntt.go.id",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "abc123...",
  "user": {
    "id": 1,
    "name": "Admin",
    "email": "admin@bps-ntt.go.id"
  }
}
```

**Gunakan token di header:**
```http
Authorization: Bearer abc123...
```

### Public Data Endpoints

#### Get Data by Indikator
```http
GET /data/{kodeIndikator}?tahun=2025&wilayah_kode=5300&vervar=3

Query Parameters:
  - tahun: Tahun data (required)
  - wilayah_kode: Kode wilayah BPS (optional, default: 5300)
  - vervar: Vervar ID (optional)
```

**Response:**
```json
{
  "success": true,
  "message": "Data berhasil diambil",
  "data": [
    {
      "id": 1,
      "nilai": 101.6,
      "satuan": "Indeks",
      "periode": {
        "tipe": "bulanan",
        "tahun": 2025,
        "bulan": 1,
        "label": "Januari 2025"
      }
    }
  ]
}
```

#### Get Time Series (untuk Charting)
```http
GET /data/{kodeIndikator}/time-series?wilayah_kode=5300&vervar=3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "title": "NTP 2025",
    "labels": ["Jan", "Feb", "Mar"],
    "values": [101.6, 101.43, 100.35],
    "datasets": [
      {
        "label": "NTP",
        "data": [101.6, 101.43, 100.35],
        "color": "#003D7A"
      }
    ]
  }
}
```

#### Get Latest Data
```http
GET /data/{kodeIndikator}/latest
```

### Admin Endpoints (Protected)

#### Bootstrap Data
```http
POST /admin/bootstrap/all
Authorization: Bearer {token}
Content-Type: application/json

{
  "periode_start_year": 2020,
  "periode_end_year": 2025
}
```

#### Sync dari BPS API
```http
POST /admin/sync/indikator/{id}?tahun=2025&vervar=3
Authorization: Bearer {token}
```

#### Get Sync Logs
```http
GET /admin/sync/logs?status=success&indikator_id=1
Authorization: Bearer {token}
```

#### Get Sync Log Detail
```http
GET /admin/sync/logs/{logId}
Authorization: Bearer {token}
```

#### Test API Connection
```http
GET /admin/sync/test-api
Authorization: Bearer {token}
```

---

## 🔄 BPS API Integration

### Bagaimana Data Disinkronisasi?

#### Flow Diagram

```
┌──────────────────────────────────────────────┐
│ 1. Admin trigger sync (manual atau schedule)  │
└────────────────┬─────────────────────────────┘
                 │
         ┌───────▼──────────┐
         │ Create Sync Log  │ (status: running)
         └───────┬──────────┘
                 │
         ┌───────▼─────────────────────┐
         │ Fetch dari BPS API           │
         │ - BpsApiService::fetch()     │
         │ - Retry 3x jika gagal        │
         │ - Timeout: 30 detik          │
         └───────┬─────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │ Parse Response               │
         │ - BpsDataParserService       │
         │ - Decode datacontent keys    │
         │ - Extract metadata           │
         └───────┬──────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │ Process Data                 │
         │ - Get/create periode         │
         │ - Get/create kategori        │
         │ - Prepare records            │
         └───────┬──────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │ Bulk Upsert                  │
         │ - observasi_data             │
         │ - Handle duplicates (UPDATE) │
         └───────┬──────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │ Update Sync Log              │
         │ - status: success/failed     │
         │ - records_synced count       │
         │ - duration                   │
         └──────────────────────────────┘
```

### Datacontent Key Decoding

BPS API mengembalikan data dalam format:

```json
{
  "datacontent": {
    "3148701251": 101.6,
    "3148701252": 101.43
  }
}
```

Key format: `{vervar}{var}{tahun}{periode}`

**Contoh:** `"3148701251"` dipecah menjadi:
- **Vervar:** `3` → Indeks NTP
- **Var:** `1487` → Variable ID NTP
- **Tahun:** `0125` → 2025 (format BPS)
- **Periode:** `1` → Januari

**Parsing Logic:**
```php
// Di BpsDataParserService::decodeDatacontentKey()
$vervar = substr($key, 0, 1);           // "3"
$var = substr($key, 1, 4);              // "1487"
$tahun = substr($key, 5, 4);            // "0125"
$periode = substr($key, 9);             // "1"
```

### Tahun Conversion

BPS menggunakan format tahun khusus:

| Format | Tahun | Rumus |
|--------|-------|-------|
| Masehi | 2025 | - |
| BPS | 125 | Masehi - 1900 |

**Conversion Functions:**
```php
BpsApiService::convertTahunToBps(2025);      // 125
BpsApiService::convertTahunToMasehi(125);    // 2025
```

---

## 🔐 Authentication

### Token-Based (Sanctum)

Backend menggunakan **Laravel Sanctum** untuk API authentication:

```php
// Middleware untuk protected routes
Route::middleware('auth:sanctum')->group(function() {
    Route::post('/admin/sync/{id}', ...);
});
```

### Login Flow

```
1. POST /login dengan email & password
   ↓
2. Server validate credentials
   ↓
3. Generate token & return
   ↓
4. Client simpan token di localStorage/sessionStorage
   ↓
5. Kirim token di setiap request di header:
   Authorization: Bearer {token}
```

### Test dengan cURL

```bash
# 1. Login
curl -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bps-ntt.go.id",
    "password": "admin123"
  }'

# 2. Gunakan token untuk protected endpoint
curl -X GET http://localhost:8000/api/admin/sync/test-api \
  -H "Authorization: Bearer abc123..."
```

---

## 🧪 Testing

### Run Tests

```bash
# Jalankan semua tests
php artisan test

# Jalankan test spesifik
php artisan test tests/Feature/SyncControllerTest.php

# Dengan output verbose
php artisan test --verbose
```

### Test Checklist Manual

#### ✅ Database Connection
```bash
php artisan db
```

#### ✅ BPS API Connection
```http
GET /api/admin/sync/test-api
```

#### ✅ Bootstrap
```http
POST /api/admin/bootstrap/all
```

#### ✅ Sync Indikator
```http
POST /api/admin/sync/indikator/1?tahun=2025
```

#### ✅ Get Data
```http
GET /api/data/ntp?tahun=2025
```

---

## 🐛 Troubleshooting

### ❌ Error: "No application encryption key has been specified"

**Cause:** Application key belum di-generate

**Solution:**
```bash
php artisan key:generate
```

### ❌ Error: "Connection refused" ke database

**Cause:** Database belum running atau konfigurasi salah

**Solution:**
```bash
# Check .env database configuration
notepad .env

# Ensure database server running (MySQL/PostgreSQL)
# Create database if not exists
```

### ❌ Error: "BPS API Key tidak ditemukan"

**Cause:** `BPS_API_KEY` tidak di-set di `.env`

**Solution:**
```bash
# Edit .env dan tambahkan BPS_API_KEY
BPS_API_KEY=your_key_from_webapi_bps_go_id

# Clear config cache
php artisan config:clear
```

### ❌ Error: "CORS error" dari frontend

**Cause:** CORS belum di-enable di backend

**Solution:**
Pastikan CORS middleware aktif di `config/cors.php`:

```php
'allowed_origins' => ['http://localhost:3000', 'http://localhost:8000'],
'allowed_methods' => ['*'],
'allowed_headers' => ['*'],
```

### ❌ Error: "Unique constraint violation" saat sync

**Cause:** Duplicate data (seharusnya di-handle by upsert)

**Solution:**
```bash
# Check unique key di observasi_data table
php artisan tinker
> DB::select('SHOW KEYS FROM observasi_data');

# Atau clear data tertentu
DB::table('observasi_data')->where('indikator_id', 1)->delete();
```

### ❌ Port 8000 sudah digunakan

**Cause:** Aplikasi lain menggunakan port 8000

**Solution:**
```bash
php artisan serve --port=8001
```

### Debug Mode

Enable detailed logging:

```env
LOG_LEVEL=debug
```

Log files:
- **Main:** `storage/logs/laravel.log`
- **Check error:** `tail -f storage/logs/laravel.log`

---

## 📁 Struktur Folder

```
backend-dev/
├── app/
│   ├── Console/
│   │   └── Commands/              # Artisan commands
│   ├── Exceptions/
│   │   └── BpsApiException.php
│   ├── Http/
│   │   ├── Controllers/           # API Controllers
│   │   │   ├── AuthController.php
│   │   │   ├── DataController.php
│   │   │   ├── SyncController.php
│   │   │   └── ...
│   │   └── Requests/              # Form validation
│   ├── Models/                    # Eloquent Models
│   │   ├── Indikator.php
│   │   ├── ObservasiData.php
│   │   ├── Periode.php
│   │   ├── Wilayah.php
│   │   ├── User.php
│   │   └── ...
│   ├── Services/                  # Business Logic
│   │   ├── BPS/
│   │   │   ├── BpsApiService.php
│   │   │   ├── BpsDataParserService.php
│   │   │   ├── DataSyncService.php
│   │   │   └── BootstrapService.php
│   │   └── ...
│   └── Providers/
│       └── AppServiceProvider.php
│
├── config/                        # Configuration
│   ├── app.php
│   ├── database.php
│   ├── bps.php                    # BPS Configuration
│   ├── cors.php
│   └── ...
│
├── database/
│   ├── migrations/                # Schema migrations
│   │   ├── 2025_11_16_...create_admin_table.php
│   │   ├── 2025_11_18_...create_wilayah_table.php
│   │   └── ...
│   ├── seeders/                   # Data seeders
│   │   ├── AdminSeeder.php
│   │   └── DatabaseSeeder.php
│   └── factories/
│       └── UserFactory.php
│
├── docs/
│   └── README_BPS_INTEGRATION.md  # BPS Integration Guide
│
├── routes/
│   ├── api.php                    # API routes
│   ├── web.php                    # Web routes
│   └── console.php
│
├── storage/
│   ├── app/
│   ├── framework/
│   └── logs/                      # Application logs
│
├── tests/
│   ├── Feature/                   # Feature tests
│   ├── Unit/                      # Unit tests
│   └── TestCase.php
│
├── public/
│   └── index.php                  # Entry point
│
├── bootstrap/
│   ├── app.php
│   ├── providers.php
│   └── cache/
│
├── .env.example                   # Environment template
├── .gitignore
├── composer.json
├── composer.lock
├── artisan
├── phpunit.xml
├── vite.config.js
└── README.md                      # This file
```

---

## 📝 Catatan Penting

### Security

- ⚠️ **Jangan commit `.env`** yang berisi API key
- ⚠️ **Jangan share API key** ke publik
- ⚠️ **Validate input** di semua endpoints
- ⚠️ **Gunakan HTTPS** di production
- ⚠️ **Sanitize output** untuk prevent XSS

### Development

- 💡 Gunakan `php artisan tinker` untuk debugging
- 💡 Enable query logging dengan `DB::enableQueryLog()`
- 💡 Test endpoints dengan Postman/Insomnia
- 💡 Monitor logs dengan `php artisan pail`

### Performance

- ⚡ Implement caching untuk data BPS
- ⚡ Use database indexing pada frequently queried columns
- ⚡ Optimize queries dengan `eager loading`
- ⚡ Monitor API response time

---

## 📚 Referensi & Resources

- **Laravel Documentation:** https://laravel.com/docs/12.x
- **Laravel Sanctum:** https://laravel.com/docs/12.x/sanctum
- **BPS API:** https://webapi.bps.go.id/
- **BPS Metadata:** https://sirusa.web.bps.go.id/metadata/

---

## 📞 Support

Untuk pertanyaan atau issues:

1. Cek dokumentasi di `docs/README_BPS_INTEGRATION.md`
2. Buka Browser Console untuk error messages
3. Check `storage/logs/laravel.log` untuk server errors
4. Report issue di repository project

---

<div align="center">

**Backend Dashboard BPS NTT — Built with Laravel 12.x** 🚀

*Terakhir diupdate: November 2025*

</div>
# Backend — Dashboard Data Strategis BPS NTT

<div align="center">

**Laravel 12.x REST API Backend**  
**untuk Dashboard Data Strategis BPS Provinsi Nusa Tenggara Timur**

</div>

---

## Daftar Isi
- [Deskripsi](#deskripsi)
- [Teknologi & Requirements](#teknologi--requirements)
- [Quick Start](#quick-start)
- [Instalasi Lengkap](#instalasi-lengkap)
- [Konfigurasi](#konfigurasi)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [BPS API Integration](#bps-api-integration)
- [Authentication](#authentication)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Struktur Folder](#struktur-folder)
- [Catatan Penting](#catatan-penting)
- [Referensi & Resources](#referensi--resources)
- [Support](#support)

---

## Deskripsi

Backend adalah REST API yang dibangun dengan **Laravel 12.x** untuk mendukung Dashboard Data Strategis BPS NTT. Backend bertanggung jawab untuk:
- Integrasi dengan API BPS (Badan Pusat Statistik)
- Sinkronisasi data real-time
- Penyimpanan dan retrieval data
- Authentication dan authorization
- Manajemen admin dan logging
- Export data
- Feedback management

---

## Teknologi & Requirements

### Framework & Runtime
- **PHP:** >= 8.2
- **Laravel:** 12.x
- **Composer:** >= 2.0
- **Node.js:** >= 16.x (untuk npm tasks)

### Database
- **MySQL** 5.7+ atau **PostgreSQL** 10+ atau **SQLite** 3  
  Rekomendasi: **MySQL 8.0+**

### Key Dependencies
- `laravel/framework` ^12.0
- `laravel/sanctum` ^4.2 (API authentication)
- `laravel/tinker` ^2.10.1 (REPL)
- `guzzlehttp/guzzle` (HTTP client, untuk BPS API)
- PHPUnit untuk testing

### Development Dependencies
- `phpunit/phpunit` ^11.5
- `mockery/mockery` ^1.6
- `laravel/pail` ^1.2 (logging viewer)
- `laravel/pint` ^1.24 (code formatting)

---

## Quick Start

```bash
# 1. Clone & navigate
git clone https://gitlab.com/[org]/dashboard-bps-ntt.git
cd dashboard-bps-ntt/backend-dev

# 2. Setup environment
Copy-Item .env.example .env
# Edit .env dengan teks editor favorit Anda
notepad .env

# 3. Install dependencies
composer install

# 4. Generate key
php artisan key:generate

# 5. Migrate database
php artisan migrate

# 6. Start server
php artisan serve

# Server berjalan di: http://localhost:8000
```

---

## Instalasi Lengkap

### Langkah 1: Clone Repository

```bash
git clone https://gitlab.com/[org]/dashboard-bps-ntt.git
cd dashboard-bps-ntt/backend-dev
```

### Langkah 2: Persiapan File Environment

```powershell
# Copy file environment template
Copy-Item .env.example .env

# Buka file untuk edit (gunakan editor favorit)
notepad .env
```

### Langkah 3: Konfigurasi Database

Edit `.env` dan sesuaikan database configuration:

**Untuk MySQL:**
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=dashboard_bps_ntt
DB_USERNAME=root
DB_PASSWORD=your_password
```

**Untuk PostgreSQL:**
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=dashboard_bps_ntt
DB_USERNAME=postgres
DB_PASSWORD=your_password
```

**Untuk SQLite:**
```env
DB_CONNECTION=sqlite
DB_DATABASE=database/database.sqlite
```

Jika menggunakan SQLite, buat file database:
```bash
touch database/database.sqlite
```

### Langkah 4: Konfigurasi BPS API

Edit `.env` dan tambahkan:

```env
# BPS API Configuration (WAJIB)
BPS_API_KEY=your_api_key_from_webapi_bps_go_id
BPS_API_BASE_URL=https://webapi.bps.go.id/v1/api
BPS_DEFAULT_DOMAIN=5300
BPS_API_TIMEOUT=30

# (Opsional)
BPS_RETRY_ATTEMPTS=3
BPS_CACHE_TTL=3600
```

**Mendapatkan API Key BPS:**
1. Kunjungi https://webapi.bps.go.id/
2. Daftar akun baru (jika belum punya)
3. Verifikasi email Anda
4. Login ke dashboard
5. Buat API Key baru di menu "API Key"
6. Copy API Key dan masukkan ke `.env`

### Langkah 5: Install Dependencies

```bash
composer install
```

### Langkah 6: Generate Application Key

```bash
php artisan key:generate
```

### Langkah 7: Migrate Database

```bash
# Run all migrations
php artisan migrate

# Atau dengan force (untuk production)
php artisan migrate --force

# Jika perlu rollback
php artisan migrate:rollback
```

Ini akan membuat 7 tabel utama di database:

| Tabel | Deskripsi |
|-------|-----------|
| `wilayah` | Master data wilayah NTT (23 wilayah) |
| `periode` | Master periode waktu (bulanan, tahunan) |
| `indikator` | Master indikator statistik (7 core indikator) |
| `kategori_dimensi` | Dimensi/kategori data breakdown |
| `api_bps_config` | Konfigurasi API per indikator |
| `api_sync_logs` | Log history sinkronisasi |
| `observasi_data` | Data observasi utama (transaksional) |

Plus 3 tabel framework:
- `personal_access_tokens` (Sanctum)
- `sessions` (Session handling)
- `cache` (Cache table)

### Langkah 8: Bootstrap Initial Data

Jalankan bootstrap untuk populate master data:

```bash
# Option 1: Bootstrap via Artisan (jika implemented)
php artisan bootstrap:all

# Option 2: Bootstrap via API (recommended)
curl -X POST http://localhost:8000/api/admin/bootstrap/all \
  -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json" \
  -d '{"periode_start_year":2020,"periode_end_year":2025}'
```

**Bootstrap akan membuat:**
- 23 wilayah NTT (kabupaten/kota)
- 7 indikator core
- ±252 periode (2020-2025)
- Konfigurasi API untuk setiap indikator

### Langkah 9: Test API Connection

```bash
# Test koneksi ke BPS API
curl -X GET http://localhost:8000/api/admin/sync/test-api \
  -H "Authorization: Bearer {your_token}"
```

**Expected Response (Success):**
```json
{
  "success": true,
  "message": "Koneksi ke BPS API berhasil",
  "data": {
    "status": "connected",
    "api_base_url": "https://webapi.bps.go.id/v1/api",
    "api_key_configured": true
  }
}
```

### Langkah 10: Jalankan Development Server

```bash
php artisan serve

# Atau dengan custom port
php artisan serve --port=8001

# Server berjalan di: http://localhost:8000
```

---

## Konfigurasi

### Konfigurasi Utama (`config/bps.php`)

File `config/bps.php` berisi konfigurasi indikator core:

```php
return [
    'core_indikators' => [
        [
            'kode' => 'inflasi-mtom',
            'nama' => 'Inflasi Bulanan',
            'api_var_id' => 1521,
            'has_vervar' => false,
            'kategori' => 'inflasi'
        ],
        [
            'kode' => 'ntp',
            'nama' => 'Nilai Tukar Petani',
            'api_var_id' => 1487,
            'has_vervar' => true,
            'kategori' => 'pertanian'
        ],
        // ... indikator lainnya
    ]
];
```

### Environment Variables (`config/app.php`)

```env
APP_NAME=Dashboard BPS NTT
APP_ENV=local                    # local, staging, production
APP_DEBUG=true                   # Set false in production
APP_URL=http://localhost:8000

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=dashboard_bps_ntt

# BPS API
BPS_API_KEY=your_key_here
BPS_API_BASE_URL=https://webapi.bps.go.id/v1/api
```

---

## Database Schema

### Entity Relationship Diagram

```
[ERD digram placeholder - lihat erd_render.mmd untuk detail visual]
```

### Tabel Utama

#### `indikator` - Master Indikator
```sql
CREATE TABLE indikator (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  kode VARCHAR(50) UNIQUE,
  nama VARCHAR(255),
  api_var_id INT,
  api_vervar_ids JSON,
  has_vervar BOOLEAN DEFAULT false,
  kategori VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

**Sample Data:**
```
| id | kode | nama | api_var_id | has_vervar | kategori |
|----|------|------|------------|------------|----------|
| 1  | inflasi-mtom | Inflasi Bulanan | 1521 | false | inflasi |
| 2  | ntp | Nilai Tukar Petani | 1487 | true | pertanian |
| 3  | tpak | TPAK Tahunan | 1830 | false | ketenagakerjaan |
```

#### `observasi_data` - Data Utama
```sql
CREATE TABLE observasi_data (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,
  wilayah_id BIGINT NOT NULL,
  periode_id BIGINT NOT NULL,
  kategori_dimensi_id BIGINT,
  vervar_value VARCHAR(100),
  nilai DECIMAL(15,4),
  satuan VARCHAR(50),
  updated_at TIMESTAMP,
  created_at TIMESTAMP,

  UNIQUE KEY unique_observasi 
    (indikator_id, wilayah_id, periode_id, kategori_dimensi_id, vervar_value)
);
```

**Upsert Logic:** jika record sudah ada (berdasarkan unique key) lakukan UPDATE, jika belum INSERT.

#### `periode` - Master Periode
```sql
CREATE TABLE periode (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tipe ENUM('bulanan', 'tahunan', 'triwulanan'),
  tahun INT,
  bulan INT NULL,
  triwulan INT NULL,
  label VARCHAR(100),
  urutan INT,
  created_at TIMESTAMP
);
```

**Sample:**
```
Bulanan: 2025-01 (Januari 2025)
Bulanan: 2025-02 (Februari 2025)
Tahunan: 2025 (Tahun 2025)
```

#### `wilayah` - Master Wilayah
```sql
CREATE TABLE wilayah (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  kode VARCHAR(20) UNIQUE,
  nama VARCHAR(100),
  tipe VARCHAR(20),
  level INT,
  created_at TIMESTAMP
);
```

**23 Wilayah NTT:**
- 1 Provinsi (Nusa Tenggara Timur - 5300)
- 22 Kabupaten/Kota

#### `kategori_dimensi` - Dimensi Data
```sql
CREATE TABLE kategori_dimensi (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,
  label VARCHAR(100),
  api_vervar_id INT,
  api_vervar_label VARCHAR(255),
  urutan INT,
  created_at TIMESTAMP
);
```

**Contoh:** Untuk NTP dengan vervar_id 1, 2, 3:
```
| id | indikator_id | label | api_vervar_id |
|----|--------------|-------|---------------|
| 1  | 2 | Indeks Diterima | 1 |
| 2  | 2 | Indeks Dibayar | 2 |
| 3  | 2 | NTP | 3 |
```

#### `api_sync_logs` - Sync History
```sql
CREATE TABLE api_sync_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  indikator_id BIGINT NOT NULL,
  tahun INT,
  status ENUM('running', 'success', 'failed'),
  error_message TEXT NULL,
  records_synced INT DEFAULT 0,
  duration_seconds INT NULL,
  response_data LONGTEXT NULL,
  started_at TIMESTAMP,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP
);
```

---

## API Endpoints

### Base URL
```
http://localhost:8000/api
```

### Authentication

#### Login (Get Token)
```http
POST /login
Content-Type: application/json

{
  "email": "admin@bps-ntt.go.id",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "abc123...",
  "user": {
    "id": 1,
    "name": "Admin",
    "email": "admin@bps-ntt.go.id"
  }
}
```

**Gunakan token di header:**
```http
Authorization: Bearer abc123...
```

### Public Data Endpoints

#### Get Data by Indikator
```http
GET /data/{kodeIndikator}?tahun=2025&wilayah_kode=5300&vervar=3
```

Query Parameters:
- `tahun`: Tahun data (required)
- `wilayah_kode`: Kode wilayah BPS (optional, default: 5300)
- `vervar`: Vervar ID (optional)

**Response:**
```json
{
  "success": true,
  "message": "Data berhasil diambil",
  "data": [
    {
      "id": 1,
      "nilai": 101.6,
      "satuan": "Indeks",
      "periode": {
        "tipe": "bulanan",
        "tahun": 2025,
        "bulan": 1,
        "label": "Januari 2025"
      }
    }
  ]
}
```

#### Get Time Series (untuk Charting)
```http
GET /data/{kodeIndikator}/time-series?wilayah_kode=5300&vervar=3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "title": "NTP 2025",
    "labels": ["Jan", "Feb", "Mar"],
    "values": [101.6, 101.43, 100.35],
    "datasets": [
      {
        "label": "NTP",
        "data": [101.6, 101.43, 100.35],
        "color": "#003D7A"
      }
    ]
  }
}
```

#### Get Latest Data
```http
GET /data/{kodeIndikator}/latest
```

### Admin Endpoints (Protected)

#### Bootstrap Data
```http
POST /admin/bootstrap/all
Authorization: Bearer {token}
Content-Type: application/json

{
  "periode_start_year": 2020,
  "periode_end_year": 2025
}
```

#### Sync dari BPS API
```http
POST /admin/sync/indikator/{id}?tahun=2025&vervar=3
Authorization: Bearer {token}
```

#### Get Sync Logs
```http
GET /admin/sync/logs?status=success&indikator_id=1
Authorization: Bearer {token}
```

#### Get Sync Log Detail
```http
GET /admin/sync/logs/{logId}
Authorization: Bearer {token}
```

#### Test API Connection
```http
GET /admin/sync/test-api
Authorization: Bearer {token}
```

---

## BPS API Integration

### Bagaimana Data Disinkronisasi?

Flow singkat:
1. Admin trigger sync (manual atau terjadwal) lalu create sync log (status running).
2. `BpsApiService::fetch()` melakukan fetch ke BPS API dengan retry dan timeout 30 detik.
3. `BpsDataParserService` mem-parse response, decode `datacontent`, dan ekstrak metadata.
4. Data diproses: create/get periode, kategori dimensi, dan siapkan records.
5. Bulk upsert ke `observasi_data`, handle duplicate dengan UPDATE.
6. Sync log di-update ke `success/failed` dengan `records_synced` dan `duration`.

### Datacontent Key Decoding

BPS API mengembalikan data seperti:

```json
{
  "datacontent": {
    "3148701251": 101.6,
    "3148701252": 101.43
  }
}
```

Key format: `{vervar}{var}{tahun}{periode}`

**Contoh:** `"3148701251"` dipecah menjadi:
- Vervar: `3`
- Var: `1487`
- Tahun: `0125` (BPS format)
- Periode: `1` (Januari)

Parsing logic:
```php
$vervar = substr($key, 0, 1);
$var = substr($key, 1, 4);
$tahun = substr($key, 5, 4);
$periode = substr($key, 9);
```

### Tahun Conversion

BPS menggunakan format tahun khusus:

| Format | Tahun | Rumus |
|--------|-------|-------|
| Masehi | 2025 | - |
| BPS | 125 | Masehi - 1900 |

**Conversion Functions:**
```php
BpsApiService::convertTahunToBps(2025);      // 125
BpsApiService::convertTahunToMasehi(125);    // 2025
```

---

## Authentication

### Token-Based (Sanctum)

Backend menggunakan **Laravel Sanctum** untuk API authentication:

```php
Route::middleware('auth:sanctum')->group(function() {
    Route::post('/admin/sync/{id}', ...);
});
```

### Login Flow

1. `POST /login` dengan email dan password.  
2. Server validasi kredensial.  
3. Generate token dan return.  
4. Client simpan token di localStorage/sessionStorage.  
5. Kirim token di setiap request dengan header `Authorization: Bearer {token}`.

### Test dengan cURL

```bash
# 1. Login
curl -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bps-ntt.go.id",
    "password": "admin123"
  }'

# 2. Gunakan token untuk protected endpoint
curl -X GET http://localhost:8000/api/admin/sync/test-api \
  -H "Authorization: Bearer abc123..."
```

---

## Testing

### Run Tests

```bash
# Jalankan semua tests
php artisan test

# Jalankan test spesifik
php artisan test tests/Feature/SyncControllerTest.php

# Dengan output verbose
php artisan test --verbose
```

### Test Checklist Manual
- Database Connection: `php artisan db`
- BPS API Connection: `GET /api/admin/sync/test-api`
- Bootstrap: `POST /api/admin/bootstrap/all`
- Sync Indikator: `POST /api/admin/sync/indikator/1?tahun=2025`
- Get Data: `GET /api/data/ntp?tahun=2025`

---

## Troubleshooting

### Error: "No application encryption key has been specified"
**Cause:** Application key belum di-generate  
**Solution:**
```bash
php artisan key:generate
```

### Error: "Connection refused" ke database
**Cause:** Database belum running atau konfigurasi salah  
**Solution:**
```bash
# Check .env database configuration
notepad .env

# Ensure database server running (MySQL/PostgreSQL)
# Create database if not exists
```

### Error: "BPS API Key tidak ditemukan"
**Cause:** `BPS_API_KEY` tidak di-set di `.env`  
**Solution:**
```bash
# Edit .env dan tambahkan BPS_API_KEY
BPS_API_KEY=your_key_from_webapi_bps_go_id

# Clear config cache
php artisan config:clear
```

### Error: "CORS error" dari frontend
**Cause:** CORS belum di-enable di backend  
**Solution:** pastikan CORS middleware aktif di `config/cors.php`:
```php
'allowed_origins' => ['http://localhost:3000', 'http://localhost:8000'],
'allowed_methods' => ['*'],
'allowed_headers' => ['*'],
```

### Error: "Unique constraint violation" saat sync
**Cause:** Duplicate data (seharusnya di-handle by upsert)  
**Solution:**
```bash
# Check unique key di observasi_data table
php artisan tinker
> DB::select('SHOW KEYS FROM observasi_data');

# Atau clear data tertentu
DB::table('observasi_data')->where('indikator_id', 1)->delete();
```

### Error: Port 8000 sudah digunakan
**Cause:** Aplikasi lain menggunakan port 8000  
**Solution:**
```bash
php artisan serve --port=8001
```

### Debug Mode
Enable detailed logging:
```env
LOG_LEVEL=debug
```

Log files:
- Main: `storage/logs/laravel.log`
- Check error: `tail -f storage/logs/laravel.log`

---

## Struktur Folder

```
backend-dev/
├── app/
│   ├── Console/
│   │   └── Commands/
│   ├── Exceptions/
│   │   └── BpsApiException.php
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── AuthController.php
│   │   │   ├── DataController.php
│   │   │   └── SyncController.php
│   │   └── Requests/
│   ├── Models/
│   │   ├── Indikator.php
│   │   ├── ObservasiData.php
│   │   ├── Periode.php
│   │   ├── Wilayah.php
│   │   └── User.php
│   ├── Services/
│   │   └── BPS/
│   │       ├── BpsApiService.php
│   │       ├── BpsDataParserService.php
│   │       ├── DataSyncService.php
│   │       └── BootstrapService.php
│   └── Providers/
│       └── AppServiceProvider.php
├── config/
│   ├── app.php
│   ├── database.php
│   ├── bps.php
│   ├── cors.php
│   └── ...
├── database/
│   ├── migrations/
│   │   ├── 2025_11_16_...create_admin_table.php
│   │   ├── 2025_11_18_...create_wilayah_table.php
│   │   └── ...
│   ├── seeders/
│   │   ├── AdminSeeder.php
│   │   └── DatabaseSeeder.php
│   └── factories/
│       └── UserFactory.php
├── docs/
│   └── README_BPS_INTEGRATION.md
├── routes/
│   ├── api.php
│   ├── web.php
│   └── console.php
├── storage/
│   └── logs/
├── tests/
│   ├── Feature/
│   ├── Unit/
│   └── TestCase.php
├── public/
│   └── index.php
├── bootstrap/
│   ├── app.php
│   ├── providers.php
│   └── cache/
├── .env.example
├── .gitignore
├── composer.json
├── composer.lock
├── artisan
├── phpunit.xml
├── vite.config.js
└── README.md
```

---

## Catatan Penting

### Security
- Jangan commit `.env` yang berisi API key
- Jangan share API key ke publik
- Validate input di semua endpoints
- Gunakan HTTPS di production
- Sanitasi output untuk mencegah XSS

### Development
- Gunakan `php artisan tinker` untuk debugging
- Enable query logging dengan `DB::enableQueryLog()`
- Test endpoints dengan Postman/Insomnia
- Monitor logs dengan `php artisan pail`

### Performance
- Implement caching untuk data BPS
- Tambahkan indexing pada kolom yang sering di-query
- Optimize queries dengan eager loading
- Monitor API response time

---

## Referensi & Resources

- **Laravel Documentation:** https://laravel.com/docs/12.x
- **Laravel Sanctum:** https://laravel.com/docs/12.x/sanctum
- **BPS API:** https://webapi.bps.go.id/
- **BPS Metadata:** https://sirusa.web.bps.go.id/metadata/

---

## Support

Untuk pertanyaan atau issues:
1. Cek dokumentasi di `docs/README_BPS_INTEGRATION.md`
2. Buka Browser Console untuk error messages
3. Cek `storage/logs/laravel.log` untuk server errors
4. Laporkan issue di repository project

---

<div align="center">

**Backend Dashboard BPS NTT — Built with Laravel 12.x**

*Terakhir diupdate: November 2025*

</div>
