<?php

namespace App\Services\BPS;

use App\Exceptions\BpsApiException;
use App\Models\ApiSyncLog;
use App\Models\Indikator;
use App\Models\KategoriDimensi;
use App\Models\ObservasiData;
use App\Models\Periode;
use App\Models\Wilayah;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DataSyncService
{
    protected BpsApiService $apiService;
    protected BpsDataParserService $parserService;

    public function __construct(
        BpsApiService $apiService,
        BpsDataParserService $parserService
    ) {
        $this->apiService = $apiService;
        $this->parserService = $parserService;
    }

    /**
     * Main sync method - Sync data indikator dari API BPS
     *
     * @param int $indikatorId
     * @param int $tahunMasehi Tahun masehi (2025, 2024, dst)
     * @param int|null $vervar Vervar ID jika indikator punya breakdown
     * @param string $syncType Type of sync (manual, auto, bootstrap, retry)
     * @return ApiSyncLog
     * @throws BpsApiException
     */
    public function syncIndikator(
        int $indikatorId,
        int $tahunMasehi,
        ?int $vervar = null,
        string $syncType = 'manual'
    ): ApiSyncLog {
        // Load indikator
        $indikator = Indikator::with('apiBpsConfig')->findOrFail($indikatorId);

        if (!$indikator->is_active) {
            throw new \Exception("Indikator {$indikator->nama} tidak aktif");
        }

        // Convert tahun ke format BPS
        $tahunBps = BpsApiService::convertTahunToBps($tahunMasehi);

        // Create sync log
        $syncLog = $this->logSyncStart($indikatorId, $syncType, [
            'tahun_masehi' => $tahunMasehi,
            'tahun_bps' => $tahunBps,
            'vervar' => $vervar,
        ]);

        try {
            // Fetch data dari API BPS
            Log::info("Fetching data from BPS API", [
                'indikator' => $indikator->kode,
                'tahun' => $tahunMasehi,
                'vervar' => $vervar,
            ]);

            $response = $this->apiService->fetchVariableData(
                $indikator->api_domain,
                (int) $indikator->api_var_id,
                $tahunBps,
                $vervar
            );

            // Parse response
            Log::info("Parsing API response");
            $parsed = $this->parserService->parseFullResponse($response);

            // Process dan save data
            Log::info("Processing and saving data", [
                'data_count' => count($parsed['parsed_data']),
            ]);

            $result = $this->processAndSaveData($indikator, $parsed, $syncLog);

            // Update sync log as success
            $this->logSyncComplete($syncLog, $result['synced'], $result['failed']);

            return $syncLog->fresh();

        } catch (BpsApiException $e) {
            $this->logSyncFailed($syncLog, $e);
            throw $e;

        } catch (\Exception $e) {
            $this->logSyncFailed($syncLog, $e);
            throw new BpsApiException(
                message: "Sync failed: {$e->getMessage()}",
                code: 2001,
                previous: $e
            );
        }
    }

    /**
     * Process parsed data dan save ke database
     *
     * @param Indikator $indikator
     * @param array $parsedData
     * @param ApiSyncLog $syncLog
     * @return array Statistics
     */
    protected function processAndSaveData(Indikator $indikator, array $parsedData, ApiSyncLog $syncLog): array
    {
        $synced = 0;
        $failed = 0;
        $errors = [];

        // Get wilayah NTT (default wilayah untuk data provinsi)
        $wilayahNTT = Wilayah::where('kode_bps', config('bps.default_domain'))->first();

        if (!$wilayahNTT) {
            throw new \Exception('Wilayah NTT tidak ditemukan. Jalankan bootstrap terlebih dahulu.');
        }

        DB::beginTransaction();

        try {
            $observasiRecords = [];

            foreach ($parsedData['parsed_data'] as $dataItem) {
                try {
                    // Get or create periode
                    $periode = $this->getOrCreatePeriode(
                        $dataItem['periode_value'],
                        $parsedData['tahun_masehi']
                    );

                    if (!$periode) {
                        $failed++;
                        $errors[] = "Failed to create periode for value: {$dataItem['periode_value']}";
                        continue;
                    }

                    // Get or create kategori dimensi jika ada vervar
                    $kategoriDimensiId = null;
                    if ($indikator->has_vervar && $dataItem['vervar_value']) {
                        $kategoriDimensi = $this->getOrCreateKategoriDimensi(
                            $indikator,
                            $dataItem['vervar_value'],
                            $parsedData['metadata']['vervar']
                        );

                        if ($kategoriDimensi) {
                            $kategoriDimensiId = $kategoriDimensi->id;
                        }
                    }

                    // Prepare observasi data record
                    $observasiRecords[] = [
                        'indikator_id' => $indikator->id,
                        'wilayah_id' => $wilayahNTT->id,
                        'periode_id' => $periode->id,
                        'kategori_dimensi_id' => $kategoriDimensiId,
                        'nilai' => $dataItem['nilai'],
                        'satuan' => $parsedData['metadata']['unit'] ?? $indikator->satuan,
                        'vervar_value' => $dataItem['vervar_value'],
                        'metadata_json' => json_encode([
                            'raw_key' => $dataItem['raw_key'],
                            'raw_value' => $dataItem['raw_value'],
                            'last_update' => $parsedData['last_update'],
                        ]),
                        'sumber_data' => 'BPS API',
                        'api_sync_log_id' => $syncLog->id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];

                } catch (\Exception $e) {
                    $failed++;
                    $errors[] = "Failed to process data item: {$e->getMessage()}";
                    Log::warning("Failed to process data item", [
                        'data_item' => $dataItem,
                        'error' => $e->getMessage(),
                    ]);
                    continue;
                }
            }

            // Bulk upsert observasi data
            if (!empty($observasiRecords)) {
                $upsertResult = $this->upsertObservasiData($observasiRecords);
                $synced = $upsertResult['synced'];
                $failed += $upsertResult['failed'];
            }

            DB::commit();

            Log::info("Data sync completed", [
                'indikator' => $indikator->kode,
                'synced' => $synced,
                'failed' => $failed,
            ]);

            return [
                'synced' => $synced,
                'failed' => $failed,
                'errors' => $errors,
            ];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Failed to save observasi data", [
                'indikator' => $indikator->kode,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            throw $e;
        }
    }

    /**
     * Bulk upsert observasi data dengan conflict resolution
     * Handles NULL values properly for kategori_dimensi_id and vervar_value
     *
     * @param array $records
     * @return array
     */
    protected function upsertObservasiData(array $records): array
    {
        $synced = 0;
        $failed = 0;

        try {
            foreach ($records as $record) {
                try {
                    // Build where clause that handles NULL properly
                    $query = ObservasiData::where('indikator_id', $record['indikator_id'])
                        ->where('wilayah_id', $record['wilayah_id'])
                        ->where('periode_id', $record['periode_id']);

                    // Handle NULL values for kategori_dimensi_id
                    if ($record['kategori_dimensi_id'] === null) {
                        $query->whereNull('kategori_dimensi_id');
                    } else {
                        $query->where('kategori_dimensi_id', $record['kategori_dimensi_id']);
                    }

                    // Handle NULL values for vervar_value
                    if ($record['vervar_value'] === null) {
                        $query->whereNull('vervar_value');
                    } else {
                        $query->where('vervar_value', $record['vervar_value']);
                    }

                    // Check if record exists
                    $existing = $query->first();

                    if ($existing) {
                        // Update existing record
                        $existing->update([
                            'nilai' => $record['nilai'],
                            'satuan' => $record['satuan'],
                            'metadata_json' => $record['metadata_json'],
                            'sumber_data' => $record['sumber_data'],
                            'api_sync_log_id' => $record['api_sync_log_id'],
                            'updated_at' => $record['updated_at'],
                        ]);
                    } else {
                        // Create new record
                        ObservasiData::create($record);
                    }

                    $synced++;

                } catch (\Exception $e) {
                    $failed++;
                    Log::error("Failed to upsert single record", [
                        'record' => $record,
                        'error' => $e->getMessage(),
                    ]);
                }
            }

            Log::info("Upsert completed", [
                'total' => count($records),
                'synced' => $synced,
                'failed' => $failed,
            ]);

            return [
                'synced' => $synced,
                'failed' => $failed,
            ];

        } catch (\Exception $e) {
            Log::error("Bulk upsert failed", [
                'error' => $e->getMessage(),
                'record_count' => count($records),
            ]);

            return [
                'synced' => $synced,
                'failed' => count($records) - $synced,
            ];
        }
    }

    /**
     * Get or create periode
     *
     * @param int $periodeValue Periode value dari BPS (1-12 untuk bulan, 13 untuk tahunan, 31-34/41-44/etc untuk triwulanan)
     * @param int $tahun
     * @return Periode|null
     */
    protected function getOrCreatePeriode(int $periodeValue, int $tahun): ?Periode
    {
        // Determine periode type
        if ($periodeValue >= 1 && $periodeValue <= 12) {
            // Bulanan (1-12)
            $tipe = 'bulanan';
            $bulan = $periodeValue;
            $triwulan = null;
        } elseif ($periodeValue === 13) {
            // Tahunan
            $tipe = 'tahunan';
            $bulan = null;
            $triwulan = null;
        } elseif ($periodeValue >= 20 && $periodeValue <= 99) {
            // Triwulanan (encoding: XY dimana Y=1-4 adalah triwulan Q1-Q4)
            // Contoh: 31, 32, 33, 34 atau 21, 22, 23, 24
            $triwulan = $periodeValue % 10; // Last digit adalah quarter (1-4)

            // Validasi triwulan
            if ($triwulan < 1 || $triwulan > 4) {
                Log::warning("Invalid quarterly periode value: {$periodeValue} (quarter must be 1-4)");
                return null;
            }

            $tipe = 'triwulanan';
            $bulan = null;

            Log::info("Detected quarterly periode", [
                'periode_value' => $periodeValue,
                'triwulan' => $triwulan,
                'tahun' => $tahun,
            ]);
        } else {
            Log::warning("Invalid periode value: {$periodeValue}");
            return null;
        }

        // Generate label dan sort order
        $label = $this->parserService->generatePeriodeLabel($tipe, $tahun, $bulan, $triwulan);
        $sortOrder = Periode::generateSortOrder($tipe, $tahun, $bulan, $triwulan);

        // Find or create
        $periode = Periode::firstOrCreate(
            [
                'tipe' => $tipe,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'triwulan' => $triwulan,
            ],
            [
                'label' => $label,
                'sort_order' => $sortOrder,
            ]
        );

        return $periode;
    }

    /**
     * Get or create kategori dimensi dari vervar
     *
     * @param Indikator $indikator
     * @param int $vervarValue
     * @param array|null $vervarMetadata
     * @return KategoriDimensi|null
     */
    protected function getOrCreateKategoriDimensi(
        Indikator $indikator,
        int $vervarValue,
        ?array $vervarMetadata
    ): ?KategoriDimensi {
        // Get label dari metadata atau vervar_config
        $label = null;

        if ($vervarMetadata) {
            foreach ($vervarMetadata as $vervar) {
                if ($vervar['id'] == $vervarValue) {
                    $label = $vervar['label'];
                    break;
                }
            }
        }

        if (!$label && $indikator->vervar_config) {
            foreach ($indikator->vervar_config as $vervar) {
                if ($vervar['id'] == $vervarValue) {
                    $label = $vervar['label'];
                    break;
                }
            }
        }

        if (!$label) {
            $label = "Vervar {$vervarValue}";
        }

        // Determine tipe dimensi dari kategori indikator
        $tipeDimensi = $indikator->kategori . '_breakdown';
        $generatedKode = strtolower(str_replace(' ', '_', $label));

        // Cek apakah kategori sudah ada (berdasarkan api_vervar_id atau kode) untuk menghindari duplikasi
        $existingKategori = KategoriDimensi::where('tipe_dimensi', $tipeDimensi)
            ->where(function ($q) use ($vervarValue, $generatedKode) {
                $q->where('api_vervar_id', (string) $vervarValue)
                  ->orWhere('kode', $generatedKode);
            })
            ->first();

        if ($existingKategori) {
            return $existingKategori;
        }

        // Find or create
        $kategoriDimensi = KategoriDimensi::firstOrCreate(
            [
                'tipe_dimensi' => $tipeDimensi,
                'api_vervar_id' => (string) $vervarValue,
            ],
            [
                'kode' => $generatedKode,
                'nama' => $label,
                'parent_id' => null,
                'urutan' => $vervarValue,
                'metadata_json' => [
                    'indikator_kategori' => $indikator->kategori,
                    'vervar_value' => $vervarValue,
                ],
            ]
        );

        return $kategoriDimensi;
    }

    /**
     * Create sync log entry (start)
     *
     * @param int $indikatorId
     * @param string $type
     * @param array $payload
     * @return ApiSyncLog
     */
    protected function logSyncStart(int $indikatorId, string $type, array $payload): ApiSyncLog
    {
        return ApiSyncLog::create([
            'indikator_id' => $indikatorId,
            'sync_type' => $type,
            'sync_status' => 'running',
            'tahun' => $payload['tahun_masehi'] ?? null,
            'started_at' => now(),
            'completed_at' => null,
            'records_synced' => 0,
            'records_failed' => 0,
            'error_message' => null,
            'request_payload' => $payload,
            'response_data' => null,
            'duration_seconds' => null,
        ]);
    }

    /**
     * Update sync log as complete (success/partial)
     *
     * @param ApiSyncLog $log
     * @param int $synced
     * @param int $failed
     * @return void
     */
    protected function logSyncComplete(ApiSyncLog $log, int $synced, int $failed): void
    {
        $completedAt = now();
        $durationSeconds = $completedAt->diffInSeconds($log->started_at);

        $status = 'success';
        if ($synced === 0 && $failed > 0) {
            $status = 'failed';
        } elseif ($failed > 0) {
            $status = 'partial';
        }

        $log->update([
            'sync_status' => $status,
            'completed_at' => $completedAt,
            'records_synced' => $synced,
            'records_failed' => $failed,
            'duration_seconds' => $durationSeconds,
        ]);
    }

    /**
     * Update sync log as failed
     *
     * @param ApiSyncLog $log
     * @param \Exception $exception
     * @return void
     */
    protected function logSyncFailed(ApiSyncLog $log, \Exception $exception): void
    {
        $completedAt = now();
        $durationSeconds = $completedAt->diffInSeconds($log->started_at);

        $errorData = [
            'message' => $exception->getMessage(),
            'code' => $exception->getCode(),
        ];

        if ($exception instanceof BpsApiException) {
            $errorData = array_merge($errorData, $exception->toArray());
        }

        $log->update([
            'sync_status' => 'failed',
            'completed_at' => $completedAt,
            'error_message' => $exception->getMessage(),
            'response_data' => $errorData,
            'duration_seconds' => $durationSeconds,
        ]);
    }
}
