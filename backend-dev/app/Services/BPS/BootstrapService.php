<?php

namespace App\Services\BPS;

use App\Models\ApiBpsConfig;
use App\Models\Indikator;
use App\Models\Periode;
use App\Models\Wilayah;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class BootstrapService
{
    /**
     * Bootstrap wilayah NTT dari config
     *
     * @return array Statistics of bootstrap process
     */
    public function bootstrapWilayahNTT(): array
    {
        $wilayahConfig = config('bps.ntt_wilayah', []);
        $created = 0;
        $skipped = 0;
        $errors = [];

        DB::beginTransaction();

        try {
            // First pass: create all wilayah without parent reference
            $wilayahMap = [];

            foreach ($wilayahConfig as $wilayahData) {
                // Check if already exists
                $existing = Wilayah::where('kode_bps', $wilayahData['kode_bps'])->first();

                if ($existing) {
                    $wilayahMap[$wilayahData['kode_bps']] = $existing;
                    $skipped++;
                    continue;
                }

                // Create wilayah
                $wilayah = Wilayah::create([
                    'kode_bps' => $wilayahData['kode_bps'],
                    'nama' => $wilayahData['nama'],
                    'tipe' => $wilayahData['tipe'],
                    'parent_id' => null, // Will be set in second pass
                    'metadata_json' => null,
                ]);

                $wilayahMap[$wilayahData['kode_bps']] = $wilayah;
                $created++;

                Log::info("Wilayah created: {$wilayah->nama} ({$wilayah->kode_bps})");
            }

            // Second pass: update parent relationships
            foreach ($wilayahConfig as $wilayahData) {
                if ($wilayahData['parent_kode']) {
                    $wilayah = $wilayahMap[$wilayahData['kode_bps']] ?? null;
                    $parent = $wilayahMap[$wilayahData['parent_kode']] ?? null;

                    if ($wilayah && $parent) {
                        $wilayah->update(['parent_id' => $parent->id]);
                    }
                }
            }

            DB::commit();

            return [
                'success' => true,
                'created' => $created,
                'skipped' => $skipped,
                'total' => count($wilayahConfig),
                'errors' => $errors,
            ];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Bootstrap wilayah failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return [
                'success' => false,
                'created' => 0,
                'skipped' => 0,
                'total' => count($wilayahConfig),
                'errors' => [$e->getMessage()],
            ];
        }
    }

    /**
     * Bootstrap core indikator dari config
     *
     * @return array Statistics of bootstrap process
     */
    public function bootstrapCoreIndikator(): array
    {
        $indikatorConfig = config('bps.core_indikator', []);
        $created = 0;
        $skipped = 0;
        $errors = [];

        DB::beginTransaction();

        try {
            foreach ($indikatorConfig as $indikatorData) {
                // Check if already exists
                $existing = Indikator::where('kode', $indikatorData['kode'])->first();

                if ($existing) {
                    $skipped++;
                    continue;
                }

                // Create indikator
                $indikator = Indikator::create([
                    'kode' => $indikatorData['kode'],
                    'nama' => $indikatorData['nama'],
                    'kategori' => $indikatorData['kategori'],
                    'deskripsi' => $indikatorData['deskripsi'],
                    'satuan' => $indikatorData['satuan'],
                    'api_var_id' => $indikatorData['api_var_id'],
                    'api_domain' => $indikatorData['api_domain'],
                    'api_endpoint_template' => $indikatorData['api_endpoint_template'],
                    'has_vervar' => $indikatorData['has_vervar'],
                    'vervar_config' => $indikatorData['vervar_config'],
                    'update_frequency' => $indikatorData['update_frequency'],
                    'is_active' => true,
                ]);

                // Create API BPS Config untuk indikator ini
                ApiBpsConfig::create([
                    'indikator_id' => $indikator->id,
                    'api_url_template' => $indikatorData['api_endpoint_template'],
                    'api_parameters' => [
                        'domain' => $indikatorData['api_domain'],
                        'var' => $indikatorData['api_var_id'],
                    ],
                    'response_mapping' => null,
                    'vervar_mapping' => $indikatorData['vervar_config'],
                    'is_active' => true,
                ]);

                $created++;

                Log::info("Indikator created: {$indikator->nama} ({$indikator->kode})");
            }

            DB::commit();

            return [
                'success' => true,
                'created' => $created,
                'skipped' => $skipped,
                'total' => count($indikatorConfig),
                'errors' => $errors,
            ];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Bootstrap indikator failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return [
                'success' => false,
                'created' => 0,
                'skipped' => 0,
                'total' => count($indikatorConfig),
                'errors' => [$e->getMessage()],
            ];
        }
    }

    /**
     * Bootstrap periode range (bulanan, triwulanan, tahunan)
     *
     * @param int $startYear
     * @param int $endYear
     * @return array Statistics of bootstrap process
     */
    public function bootstrapPeriodeRange(int $startYear, int $endYear): array
    {
        $created = 0;
        $skipped = 0;
        $errors = [];

        DB::beginTransaction();

        try {
            for ($tahun = $startYear; $tahun <= $endYear; $tahun++) {
                // Create periode bulanan (1-12)
                for ($bulan = 1; $bulan <= 12; $bulan++) {
                    $sortOrder = Periode::generateSortOrder('bulanan', $tahun, $bulan);
                    $label = $this->getBulanName($bulan);

                    $existing = Periode::where('tipe', 'bulanan')
                        ->where('tahun', $tahun)
                        ->where('bulan', $bulan)
                        ->first();

                    if (!$existing) {
                        Periode::create([
                            'tipe' => 'bulanan',
                            'tahun' => $tahun,
                            'bulan' => $bulan,
                            'triwulan' => null,
                            'label' => $label,
                            'sort_order' => $sortOrder,
                        ]);
                        $created++;
                    } else {
                        $skipped++;
                    }
                }

                // Create periode triwulanan (1-4)
                for ($triwulan = 1; $triwulan <= 4; $triwulan++) {
                    $sortOrder = Periode::generateSortOrder('triwulanan', $tahun, null, $triwulan);
                    $label = "Triwulan {$triwulan}";

                    $existing = Periode::where('tipe', 'triwulanan')
                        ->where('tahun', $tahun)
                        ->where('triwulan', $triwulan)
                        ->first();

                    if (!$existing) {
                        Periode::create([
                            'tipe' => 'triwulanan',
                            'tahun' => $tahun,
                            'bulan' => null,
                            'triwulan' => $triwulan,
                            'label' => $label,
                            'sort_order' => $sortOrder,
                        ]);
                        $created++;
                    } else {
                        $skipped++;
                    }
                }

                // Create periode tahunan
                $sortOrder = Periode::generateSortOrder('tahunan', $tahun);
                $label = (string) $tahun;

                $existing = Periode::where('tipe', 'tahunan')
                    ->where('tahun', $tahun)
                    ->first();

                if (!$existing) {
                    Periode::create([
                        'tipe' => 'tahunan',
                        'tahun' => $tahun,
                        'bulan' => null,
                        'triwulan' => null,
                        'label' => $label,
                        'sort_order' => $sortOrder,
                    ]);
                    $created++;
                } else {
                    $skipped++;
                }
            }

            DB::commit();

            return [
                'success' => true,
                'created' => $created,
                'skipped' => $skipped,
                'year_range' => "{$startYear}-{$endYear}",
                'errors' => $errors,
            ];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Bootstrap periode failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return [
                'success' => false,
                'created' => 0,
                'skipped' => 0,
                'year_range' => "{$startYear}-{$endYear}",
                'errors' => [$e->getMessage()],
            ];
        }
    }

    /**
     * Verify bootstrap status
     *
     * @return array
     */
    public function verifyBootstrap(): array
    {
        return [
            'wilayah' => [
                'total' => Wilayah::count(),
                'provinsi' => Wilayah::provinsi()->count(),
                'kabupaten_kota' => Wilayah::kabupatenKota()->count(),
                'is_bootstrapped' => Wilayah::count() > 0,
            ],
            'indikator' => [
                'total' => Indikator::count(),
                'active' => Indikator::active()->count(),
                'with_vervar' => Indikator::hasVervar()->count(),
                'is_bootstrapped' => Indikator::count() > 0,
            ],
            'periode' => [
                'total' => Periode::count(),
                'bulanan' => Periode::bulanan()->count(),
                'triwulanan' => Periode::triwulanan()->count(),
                'tahunan' => Periode::tahunan()->count(),
                'is_bootstrapped' => Periode::count() > 0,
            ],
            'is_fully_bootstrapped' => Wilayah::count() > 0 && Indikator::count() > 0 && Periode::count() > 0,
        ];
    }

    /**
     * Bootstrap all (wilayah + indikator + periode)
     *
     * @param int $periodeStartYear
     * @param int $periodeEndYear
     * @return array
     */
    public function bootstrapAll(int $periodeStartYear = 2020, int $periodeEndYear = 2025): array
    {
        $results = [
            'wilayah' => $this->bootstrapWilayahNTT(),
            'indikator' => $this->bootstrapCoreIndikator(),
            'periode' => $this->bootstrapPeriodeRange($periodeStartYear, $periodeEndYear),
        ];

        $allSuccess = $results['wilayah']['success']
            && $results['indikator']['success']
            && $results['periode']['success'];

        return [
            'success' => $allSuccess,
            'results' => $results,
            'summary' => [
                'wilayah_created' => $results['wilayah']['created'],
                'indikator_created' => $results['indikator']['created'],
                'periode_created' => $results['periode']['created'],
                'total_created' => $results['wilayah']['created']
                    + $results['indikator']['created']
                    + $results['periode']['created'],
            ],
        ];
    }

    /**
     * Get nama bulan dalam Bahasa Indonesia
     *
     * @param int $bulan
     * @return string
     */
    private function getBulanName(int $bulan): string
    {
        $names = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ];

        return $names[$bulan] ?? "Bulan {$bulan}";
    }
}
