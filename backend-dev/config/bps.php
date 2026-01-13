<?php

return [

    /*
    |--------------------------------------------------------------------------
    | BPS API Configuration
    |--------------------------------------------------------------------------
    |
    | Konfigurasi untuk integrasi dengan API BPS (Badan Pusat Statistik)
    |
    */

    'api_key' => env('BPS_API_KEY', ''),

    'api_base_url' => env('BPS_API_BASE_URL', 'https://webapi.bps.go.id/v1/api'),

    'default_domain' => env('BPS_DEFAULT_DOMAIN', '5300'), // 5300 = NTT

    'timeout' => env('BPS_API_TIMEOUT', 30), // seconds

    'retry_times' => 3,

    'retry_delay_ms' => 1000, // milliseconds

    'rate_limit_per_minute' => 60,

    /*
    |--------------------------------------------------------------------------
    | Wilayah NTT - Reference Data
    |--------------------------------------------------------------------------
    |
    | Data wilayah Provinsi Nusa Tenggara Timur dan kabupaten/kota di dalamnya
    | Source: Kode BPS resmi
    |
    */

    'ntt_wilayah' => [
        // Provinsi
        [
            'kode_bps' => '5300',
            'nama' => 'Nusa Tenggara Timur',
            'tipe' => 'provinsi',
            'parent_kode' => null,
        ],

        // Kabupaten/Kota
        [
            'kode_bps' => '5301',
            'nama' => 'Sumba Barat',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5302',
            'nama' => 'Sumba Timur',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5303',
            'nama' => 'Kupang',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5304',
            'nama' => 'Timor Tengah Selatan',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5305',
            'nama' => 'Timor Tengah Utara',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5306',
            'nama' => 'Belu',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5307',
            'nama' => 'Alor',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5308',
            'nama' => 'Lembata',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5309',
            'nama' => 'Flores Timur',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5310',
            'nama' => 'Sikka',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5311',
            'nama' => 'Ende',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5312',
            'nama' => 'Ngada',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5313',
            'nama' => 'Manggarai',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5314',
            'nama' => 'Rote Ndao',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5315',
            'nama' => 'Manggarai Barat',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5316',
            'nama' => 'Sumba Tengah',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5317',
            'nama' => 'Sumba Barat Daya',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5318',
            'nama' => 'Nagekeo',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5319',
            'nama' => 'Manggarai Timur',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5320',
            'nama' => 'Sabu Raijua',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5321',
            'nama' => 'Malaka',
            'tipe' => 'kabupaten',
            'parent_kode' => '5300',
        ],
        [
            'kode_bps' => '5371',
            'nama' => 'Kota Kupang',
            'tipe' => 'kota',
            'parent_kode' => '5300',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Core Indikator - Reference Data
    |--------------------------------------------------------------------------
    |
    | Indikator strategis yang akan di-bootstrap
    | Konfigurasi berdasarkan dokumentasi API BPS
    |
    */

    'core_indikator' => [
        // INFLASI
        [
            'kode' => 'inflasi-mtom',
            'nama' => 'Inflasi M-to-M',
            'kategori' => 'inflasi',
            'deskripsi' => 'Inflasi bulanan (perubahan IHK bulan ini terhadap bulan lalu)',
            'satuan' => '%',
            'api_var_id' => '1521',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Waingapu'],
                ['id' => '2', 'label' => 'Kab. Timor Tengah Selatan'],
                ['id' => '3', 'label' => 'Maumere'],
                ['id' => '4', 'label' => 'Kab. Ngada'],
                ['id' => '5', 'label' => 'Kota Kupang'],
                ['id' => '6', 'label' => 'Provinsi Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'bulanan',
        ],
        [
            'kode' => 'inflasi-yoy',
            'nama' => 'Inflasi Y-on-Y',
            'kategori' => 'inflasi',
            'deskripsi' => 'Inflasi tahunan (perubahan IHK bulan ini terhadap bulan yang sama tahun lalu)',
            'satuan' => '%',
            'api_var_id' => '1793',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Waingapu'],
                ['id' => '2', 'label' => 'Kab. Timor Tengah Selatan'],
                ['id' => '3', 'label' => 'Maumere'],
                ['id' => '4', 'label' => 'Kab. Ngada'],
                ['id' => '5', 'label' => 'Kota Kupang'],
                ['id' => '6', 'label' => 'Provinsi Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'bulanan',
        ],

        // NILAI TUKAR PETANI (NTP)
        [
            'kode' => 'ntp',
            'nama' => 'Nilai Tukar Petani (NTP) Per Bulan (2018=100)',
            'kategori' => 'ntp',
            'deskripsi' => 'Nilai Tukar Petani dengan breakdown Indeks yang Diterima, Indeks yang Dibayar, dan NTP',
            'satuan' => 'Indeks',
            'api_var_id' => '1487',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/vervar/{vervar}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Indeks yang Diterima (It)'],
                ['id' => '2', 'label' => 'Indeks yang Dibayar (Ib)'],
                ['id' => '3', 'label' => 'Nilai Tukar Petani (NTP)'],
            ],
            'update_frequency' => 'bulanan',
        ],

        // PERTUMBUHAN EKONOMI
        [
            'kode' => 'pertumbuhan-ekonomi-qtoq',
            'nama' => 'Pertumbuhan Ekonomi q-to-q',
            'kategori' => 'ekonomi',
            'deskripsi' => 'Pertumbuhan ekonomi (PDRB) triwulanan',
            'satuan' => '%',
            'api_var_id' => '1775',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
            ],
            'update_frequency' => 'triwulanan',
        ],

        [
            'kode' => 'pertumbuhan-ekonomi-yoy',
            'nama' => 'Pertumbuhan Ekonomi Y-on-Y',
            'kategori' => 'ekonomi',
            'deskripsi' => 'Pertumbuhan ekonomi (PDRB) triwulanan',
            'satuan' => '%',
            'api_var_id' => '1776',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
            ],
            'update_frequency' => 'triwulanan',
        ],

        // KEMISKINAN
        [
            'kode' => 'persentase-penduduk-miskin',
            'nama' => 'Persentase Penduduk Miskin Menurut Kabupaten/Kota',
            'kategori' => 'kemiskinan',
            'deskripsi' => 'Persentase penduduk miskin',
            'satuan' => '%',
            'api_var_id' => '584',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
                ['id' => '23', 'label' => 'Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'tahunan',
        ],

        // IPM
        [
            'kode' => 'ipm',
            'nama' => 'Indeks Pembangunan Manusia (IPM) Menurut Kabupaten/Kota (UHH hasil Long Form SP2020)',
            'kategori' => 'ipm',
            'deskripsi' => 'Indeks Pembangunan Manusia',
            'satuan' => 'Indeks',
            'api_var_id' => '1511',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
                ['id' => '23', 'label' => 'Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'tahunan',
        ],

        [
            'kode' => 'uhh',
            'nama' => 'Umur Harapan Hidup saat Lahir (UHH) Menurut Kabupaten/Kota (hasil Long Form SP2020)',
            'kategori' => 'ipm',
            'deskripsi' => 'Umur Harapan Hidup saat Lahir hasil Sensus Penduduk 2020',
            'satuan' => 'Indeks',
            'api_var_id' => '1512',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
                ['id' => '23', 'label' => 'Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'tahunan',
        ],

        // KETENAGAKERJAAN
        [
            'kode' => 'tpak',
            'nama' => 'Tingkat Partisipasi Angkatan Kerja (TPAK) Menurut Kabupaten/Kota',
            'kategori' => 'ketenagakerjaan',
            'deskripsi' => 'Tingkat Partisipasi Angkatan Kerja',
            'satuan' => '%',
            'api_var_id' => '538',
            'api_domain' => '5300',
            'api_endpoint_template' => '/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}',
            'has_vervar' => true,
            'vervar_config' => [
                ['id' => '1', 'label' => 'Sumba Barat'],
                ['id' => '2', 'label' => 'Sumba Timur'],
                ['id' => '3', 'label' => 'Kupang'],
                ['id' => '4', 'label' => 'Timor Tengah Selatan'],
                ['id' => '5', 'label' => 'Timor Tengah Utara'],
                ['id' => '6', 'label' => 'Belu'],
                ['id' => '7', 'label' => 'Alor'],
                ['id' => '8', 'label' => 'Lembata'],
                ['id' => '9', 'label' => 'Flores Timur'],
                ['id' => '10', 'label' => 'Sikka'],
                ['id' => '11', 'label' => 'Ende'],
                ['id' => '12', 'label' => 'Ngada'],
                ['id' => '13', 'label' => 'Manggarai'],
                ['id' => '14', 'label' => 'Rote Ndao'],
                ['id' => '15', 'label' => 'Manggarai Barat'],
                ['id' => '16', 'label' => 'Sumba Tengah'],
                ['id' => '17', 'label' => 'Sumba Barat Daya'],
                ['id' => '18', 'label' => 'Nagekeo'],
                ['id' => '19', 'label' => 'Manggarai Timur'],
                ['id' => '20', 'label' => 'Sabu Raijua'],
                ['id' => '21', 'label' => 'Malaka'],
                ['id' => '22', 'label' => 'Kota Kupang'],
                ['id' => '23', 'label' => 'Nusa Tenggara Timur'],
            ],
            'update_frequency' => 'tahunan',
        ],
    ],

];
