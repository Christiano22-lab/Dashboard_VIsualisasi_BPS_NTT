<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\BpsApiException;
use App\Http\Controllers\Controller;
use App\Models\ApiSyncLog;
use App\Models\Indikator;
use App\Services\BPS\BpsApiService;
use App\Services\BPS\DataSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SyncController extends Controller
{
    protected DataSyncService $syncService;
    protected BpsApiService $apiService;

    public function __construct(DataSyncService $syncService, BpsApiService $apiService)
    {
        $this->syncService = $syncService;
        $this->apiService = $apiService;
    }

    /**
     * Sync data indikator dari BPS API
     *
     * @param Request $request
     * @param int $id Indikator ID
     * @return JsonResponse
     */
    public function syncIndikator(Request $request, int $id): JsonResponse
    {
        try {
            // Validate request
            $validated = $request->validate([
                'tahun' => 'required|integer|min:2000|max:2100',
                'vervar' => 'nullable|integer|min:1',
            ], [
                'tahun.required' => 'Tahun wajib diisi',
                'tahun.integer' => 'Tahun harus berupa angka',
                'tahun.min' => 'Tahun minimal 2000',
                'tahun.max' => 'Tahun maksimal 2100',
                'vervar.integer' => 'Vervar harus berupa angka',
                'vervar.min' => 'Vervar minimal 1',
            ]);

            // Load indikator
            $indikator = Indikator::findOrFail($id);

            if (!$indikator->is_active) {
                return response()->json([
                    'success' => false,
                    'message' => "Indikator {$indikator->nama} tidak aktif",
                    'data' => null,
                ], 400);
            }

            Log::info('Manual sync started', [
                'indikator' => $indikator->kode,
                'tahun' => $validated['tahun'],
                'vervar' => $validated['vervar'] ?? null,
            ]);

            // Run sync
            $syncLog = $this->syncService->syncIndikator(
                $id,
                $validated['tahun'],
                $validated['vervar'] ?? null,
                'manual'
            );

            if ($syncLog->sync_status === 'success') {
                return response()->json([
                    'success' => true,
                    'message' => "Sync berhasil. {$syncLog->records_synced} data berhasil disinkronkan.",
                    'data' => [
                        'sync_log_id' => $syncLog->id,
                        'status' => $syncLog->sync_status,
                        'records_synced' => $syncLog->records_synced,
                        'records_failed' => $syncLog->records_failed,
                        'duration' => $syncLog->formatted_duration,
                    ],
                ], 200);
            } elseif ($syncLog->sync_status === 'partial') {
                return response()->json([
                    'success' => true,
                    'message' => "Sync selesai dengan beberapa error. {$syncLog->records_synced} berhasil, {$syncLog->records_failed} gagal.",
                    'data' => [
                        'sync_log_id' => $syncLog->id,
                        'status' => $syncLog->sync_status,
                        'records_synced' => $syncLog->records_synced,
                        'records_failed' => $syncLog->records_failed,
                        'duration' => $syncLog->formatted_duration,
                    ],
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => "Sync gagal: {$syncLog->error_message}",
                    'data' => [
                        'sync_log_id' => $syncLog->id,
                        'status' => $syncLog->sync_status,
                        'error' => $syncLog->error_message,
                    ],
                ], 500);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $e->errors(),
            ], 422);

        } catch (BpsApiException $e) {
            Log::error('Sync failed (BPS API error)', [
                'indikator_id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => $e->getUserMessage(),
                'data' => [
                    'error_code' => $e->getCode(),
                    'endpoint' => $e->getEndpoint(),
                ],
            ], $e->getHttpCode());

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Sync failed', [
                'indikator_id' => $id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get sync logs dengan filter dan pagination
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function logs(Request $request): JsonResponse
    {
        try {
            $query = ApiSyncLog::with('indikator:id,kode,nama');

            // Filter by indikator
            if ($request->has('indikator_id')) {
                $query->where('indikator_id', $request->indikator_id);
            }

            // Filter by status
            if ($request->has('status')) {
                $query->where('sync_status', $request->status);
            }

            // Filter by sync type
            if ($request->has('type')) {
                $query->where('sync_type', $request->type);
            }

            // Filter by tahun
            if ($request->has('tahun')) {
                $query->where('tahun', $request->tahun);
            }

            // Filter by date range
            if ($request->has('date_from')) {
                $query->whereDate('started_at', '>=', $request->date_from);
            }
            if ($request->has('date_to')) {
                $query->whereDate('started_at', '<=', $request->date_to);
            }

            // Order by latest
            $query->orderBy('started_at', 'desc');

            // Pagination
            $perPage = $request->input('per_page', 15);
            $logs = $query->paginate($perPage);

            // Calculate statistics
            $stats = [
                'total' => ApiSyncLog::count(),
                'success' => ApiSyncLog::success()->count(),
                'failed' => ApiSyncLog::failed()->count(),
                'today' => ApiSyncLog::today()->count(),
            ];

            return response()->json([
                'success' => true,
                'message' => 'Sync logs berhasil diambil',
                'data' => $logs->items(),
                'pagination' => [
                    'current_page' => $logs->currentPage(),
                    'last_page' => $logs->lastPage(),
                    'per_page' => $logs->perPage(),
                    'total' => $logs->total(),
                ],
                'stats' => $stats,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get sync logs failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get single sync log detail
     *
     * @param int $id
     * @return JsonResponse
     */
    public function showLog(int $id): JsonResponse
    {
        try {
            $log = ApiSyncLog::with(['indikator', 'observasiData'])
                ->findOrFail($id);

            return response()->json([
                'success' => true,
                'message' => 'Sync log berhasil diambil',
                'data' => [
                    'id' => $log->id,
                    'indikator' => $log->indikator ? [
                        'id' => $log->indikator->id,
                        'kode' => $log->indikator->kode,
                        'nama' => $log->indikator->nama,
                    ] : null,
                    'sync_type' => $log->sync_type,
                    'sync_status' => $log->sync_status,
                    'tahun' => $log->tahun,
                    'started_at' => $log->started_at,
                    'completed_at' => $log->completed_at,
                    'duration' => $log->formatted_duration,
                    'records_synced' => $log->records_synced,
                    'records_failed' => $log->records_failed,
                    'success_rate' => $log->success_rate,
                    'error_message' => $log->error_message,
                    'request_payload' => $log->request_payload,
                    'observasi_data_count' => $log->observasiData->count(),
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Sync log tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get sync log failed', [
                'log_id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Retry failed sync
     *
     * @param int $logId
     * @return JsonResponse
     */
    public function retry(int $logId): JsonResponse
    {
        try {
            // Load failed sync log
            $failedLog = ApiSyncLog::where('id', $logId)
                ->where('sync_status', 'failed')
                ->firstOrFail();

            if (!$failedLog->indikator_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Sync log tidak memiliki indikator terkait',
                    'data' => null,
                ], 400);
            }

            $payload = $failedLog->request_payload;
            $tahun = $payload['tahun_masehi'] ?? $failedLog->tahun;
            $vervar = $payload['vervar'] ?? null;

            Log::info('Retry sync started', [
                'original_log_id' => $logId,
                'indikator_id' => $failedLog->indikator_id,
                'tahun' => $tahun,
            ]);

            // Retry sync
            $newLog = $this->syncService->syncIndikator(
                $failedLog->indikator_id,
                $tahun,
                $vervar,
                'retry'
            );

            return response()->json([
                'success' => true,
                'message' => 'Retry sync berhasil',
                'data' => [
                    'original_log_id' => $logId,
                    'new_log_id' => $newLog->id,
                    'status' => $newLog->sync_status,
                    'records_synced' => $newLog->records_synced,
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Sync log tidak ditemukan atau tidak dalam status failed',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Retry sync failed', [
                'log_id' => $logId,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Test API connection
     *
     * @return JsonResponse
     */
    public function testApi(): JsonResponse
    {
        try {
            $isConnected = $this->apiService->testConnection();

            if ($isConnected) {
                return response()->json([
                    'success' => true,
                    'message' => 'Koneksi ke BPS API berhasil',
                    'data' => [
                        'status' => 'connected',
                        'api_base_url' => config('bps.api_base_url'),
                        'api_key_configured' => !empty(config('bps.api_key')),
                    ],
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Koneksi ke BPS API gagal',
                    'data' => [
                        'status' => 'disconnected',
                        'api_base_url' => config('bps.api_base_url'),
                        'api_key_configured' => !empty(config('bps.api_key')),
                    ],
                ], 500);
            }

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Test koneksi gagal: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }
}
