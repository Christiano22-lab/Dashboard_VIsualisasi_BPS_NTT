<?php

namespace App\Services;

use App\Models\Indikator;
use App\Models\Wilayah;
use App\Models\Periode;
use App\Models\ObservasiData;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Illuminate\Support\Facades\DB;

class BulkUploadService
{
    protected ManualDataService $manualDataService;

    public function __construct(ManualDataService $manualDataService)
    {
        $this->manualDataService = $manualDataService;
    }

    /**
     * Parse uploaded file and validate records
     *
     * @param UploadedFile $file
     * @return array
     */
    public function parseFile(UploadedFile $file): array
    {
        // Load file using PHPSpreadsheet
        $spreadsheet = IOFactory::load($file->getPathname());
        $worksheet = $spreadsheet->getActiveSheet();
        $rows = $worksheet->toArray();

        // Skip header row
        $header = array_shift($rows);

        $records = [];
        $errors = [];

        foreach ($rows as $index => $row) {
            $rowNum = $index + 2; // Account for header + 0-index

            // Skip empty rows
            if (empty(array_filter($row))) {
                continue;
            }

            // Convert array to associative array using header
            $rowData = array_combine($header, $row);

            try {
                $record = $this->validateAndTransformRow($rowData, $rowNum);
                $records[] = $record;
            } catch (\Exception $e) {
                $errors[] = [
                    'row' => $rowNum,
                    'message' => $e->getMessage(),
                ];
            }
        }

        return [
            'valid' => $records,
            'errors' => $errors,
            'stats' => [
                'total' => count($rows),
                'valid' => count($records),
                'invalid' => count($errors),
            ],
        ];
    }

    /**
     * Validate and transform a single row
     *
     * @param array $row
     * @param int $rowNum
     * @return array
     * @throws \Exception
     */
    protected function validateAndTransformRow(array $row, int $rowNum): array
    {
        // Validate required fields
        if (empty($row['indikator_kode'])) {
            throw new \Exception('Kode indikator tidak boleh kosong');
        }

        if (empty($row['wilayah_kode'])) {
            throw new \Exception('Kode wilayah tidak boleh kosong');
        }

        if (empty($row['tahun'])) {
            throw new \Exception('Tahun tidak boleh kosong');
        }

        if (!isset($row['nilai']) || $row['nilai'] === '') {
            throw new \Exception('Nilai tidak boleh kosong');
        }

        // Resolve indikator
        $indikator = Indikator::where('kode', $row['indikator_kode'])->first();
        if (!$indikator) {
            throw new \Exception("Indikator '{$row['indikator_kode']}' tidak ditemukan");
        }

        // Resolve wilayah
        $wilayah = Wilayah::where('kode_bps', $row['wilayah_kode'])->first();
        if (!$wilayah) {
            throw new \Exception("Wilayah '{$row['wilayah_kode']}' tidak ditemukan");
        }

        // Get or create periode
        $periode = $this->resolveOrCreatePeriode($row);
        if (!$periode) {
            throw new \Exception('Gagal membuat/menemukan periode');
        }

        // Validate vervar if indicator has_vervar
        if ($indikator->has_vervar && empty($row['vervar_value'])) {
            throw new \Exception("Vervar diperlukan untuk indikator '{$indikator->nama}'");
        }

        return [
            'indikator_id' => $indikator->id,
            'indikator_nama' => $indikator->nama,
            'wilayah_id' => $wilayah->id,
            'wilayah_nama' => $wilayah->nama,
            'periode_id' => $periode->id,
            'periode_label' => $periode->label,
            'vervar_value' => $row['vervar_value'] ?? null,
            'nilai' => (float) $row['nilai'],
            'satuan' => $row['satuan'] ?? $indikator->satuan,
            'notes' => $row['notes'] ?? null,
        ];
    }

    /**
     * Resolve or create periode from row data
     *
     * @param array $row
     * @return Periode|null
     */
    protected function resolveOrCreatePeriode(array $row): ?Periode
    {
        $tahun = (int) $row['tahun'];
        $bulan = !empty($row['bulan']) ? (int) $row['bulan'] : null;
        $triwulan = !empty($row['triwulan']) ? (int) $row['triwulan'] : null;

        // Determine tipe
        if ($bulan) {
            $tipe = 'bulanan';
            $label = date('F', mktime(0, 0, 0, $bulan, 1)) . ' ' . $tahun;
        } elseif ($triwulan) {
            $tipe = 'triwulanan';
            $label = "Triwulan {$triwulan} {$tahun}";
        } else {
            $tipe = 'tahunan';
            $label = (string) $tahun;
        }

        // Get or create periode
        return Periode::firstOrCreate(
            [
                'tipe' => $tipe,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'triwulan' => $triwulan,
            ],
            [
                'label' => $label,
                'sort_order' => $this->calculateSortOrder($tahun, $bulan, $triwulan),
            ]
        );
    }

    /**
     * Calculate sort order for periode
     *
     * @param int $tahun
     * @param int|null $bulan
     * @param int|null $triwulan
     * @return int
     */
    protected function calculateSortOrder(int $tahun, ?int $bulan, ?int $triwulan): int
    {
        $base = $tahun * 100;

        if ($bulan) {
            return $base + $bulan;
        } elseif ($triwulan) {
            return $base + ($triwulan * 3);
        }

        return $base;
    }

    /**
     * Import records to database
     *
     * @param array $records
     * @param int $adminId
     * @return array
     */
    public function importRecords(array $records, int $adminId): array
    {
        $successCount = 0;
        $failedCount = 0;
        $errors = [];

        DB::beginTransaction();

        try {
            foreach ($records as $index => $record) {
                try {
                    // Use ManualDataService to create data
                    // But override sumber_data to 'Manual Upload'
                    $data = array_merge($record, ['sumber_data' => 'Manual Upload']);

                    // Direct insert with upsert to handle duplicates
                    $kategoriDimensiId = null;
                    if (!empty($data['vervar_value'])) {
                        $kategoriDimensiId = $this->manualDataService->resolveKategoriDimensi(
                            $data['indikator_id'],
                            $data['vervar_value']
                        );
                    }

                    ObservasiData::updateOrCreate(
                        [
                            'indikator_id' => $data['indikator_id'],
                            'wilayah_id' => $data['wilayah_id'],
                            'periode_id' => $data['periode_id'],
                            'kategori_dimensi_id' => $kategoriDimensiId,
                            'vervar_value' => $data['vervar_value'],
                        ],
                        [
                            'nilai' => $data['nilai'],
                            'satuan' => $data['satuan'],
                            'sumber_data' => 'Manual Upload',
                            'created_by_admin_id' => $adminId,
                            'notes' => $data['notes'],
                            'metadata_json' => json_encode([
                                'created_by' => $adminId,
                                'uploaded_at' => now()->toIso8601String(),
                            ]),
                        ]
                    );

                    $successCount++;
                } catch (\Exception $e) {
                    $failedCount++;
                    $errors[] = [
                        'index' => $index,
                        'error' => $e->getMessage(),
                    ];
                }
            }

            DB::commit();

            return [
                'success' => $successCount,
                'failed' => $failedCount,
                'total' => count($records),
                'errors' => $errors,
            ];
        } catch (\Exception $e) {
            DB::rollBack();

            throw $e;
        }
    }
}
