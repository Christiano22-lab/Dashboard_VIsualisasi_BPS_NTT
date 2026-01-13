<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Indikator;
use App\Models\ObservasiData;
use App\Services\BPS\DataSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ObservasiDataController extends Controller
{
    protected DataSyncService $syncService;

    public function __construct(DataSyncService $syncService)
    {
        $this->syncService = $syncService;
    }

    /**
     * Get observasi data by indikator ID (admin endpoint)
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function getByIndikator(Request $request): JsonResponse
    {
        try {
            // Validate request
            $validated = $request->validate([
                'indikator_id' => 'required|integer|exists:indikator,id',
            ], [
                'indikator_id.required' => 'Indikator ID wajib diisi',
                'indikator_id.integer' => 'Indikator ID harus berupa angka',
                'indikator_id.exists' => 'Indikator tidak ditemukan',
            ]);

            // Load observasi data with relationships
            $data = ObservasiData::with(['periode', 'wilayah', 'kategoriDimensi'])
                ->where('indikator_id', $validated['indikator_id'])
                ->get();

            // Format data for frontend
            $formatted = $data->map(function ($item) {
                return [
                    'id' => $item->id,
                    'indikator_id' => $item->indikator_id,
                    'wilayah_id' => $item->wilayah_id,
                    'periode_id' => $item->periode_id,
                    'nilai' => $item->nilai,
                    'satuan' => $item->satuan,
                    'vervar_value' => $item->vervar_value,
                    'sumber_data' => $item->sumber_data,
                    'notes' => $item->notes,
                    'periode' => $item->periode ? [
                        'id' => $item->periode->id,
                        'label' => $item->periode->label,
                        'tahun' => $item->periode->tahun,
                        'tipe' => $item->periode->tipe,
                        'sort_order' => $item->periode->sort_order,
                    ] : null,
                    'wilayah' => $item->wilayah ? [
                        'id' => $item->wilayah->id,
                        'nama' => $item->wilayah->nama,
                        'kode_bps' => $item->wilayah->kode_bps,
                        'tipe' => $item->wilayah->tipe,
                    ] : null,
                    'kategori_dimensi' => $item->kategoriDimensi ? [
                        'id' => $item->kategoriDimensi->id,
                        'kode' => $item->kategoriDimensi->kode,
                        'nama' => $item->kategoriDimensi->nama,
                    ] : null,
                    'created_at' => $item->created_at,
                    'updated_at' => $item->updated_at,
                ];
            });

            return response()->json([
                'success' => true,
                'message' => 'Data observasi berhasil diambil',
                'data' => $formatted,
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            Log::error('Get observasi data failed', [
                'indikator_id' => $request->input('indikator_id'),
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
     * Update observasi data from BPS API
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function updateFromAPI(Request $request): JsonResponse
    {
        try {
            Log::info('Update from API request received', [
                'request_data' => $request->all(),
            ]);

            // Validate request
            $validated = $request->validate([
                'indikator_id' => 'required|integer|exists:indikator,id',
                'tahun' => 'required|integer|min:2000|max:2100',
            ], [
                'indikator_id.required' => 'Indikator ID wajib diisi',
                'indikator_id.integer' => 'Indikator ID harus berupa angka',
                'indikator_id.exists' => 'Indikator tidak ditemukan',
                'tahun.required' => 'Tahun wajib diisi',
                'tahun.integer' => 'Tahun harus berupa angka',
                'tahun.min' => 'Tahun minimal 2000',
                'tahun.max' => 'Tahun maksimal 2100',
            ]);

            Log::info('Validation passed', ['validated' => $validated]);

            // Load indikator
            $indikator = Indikator::findOrFail($validated['indikator_id']);

            Log::info('Indikator loaded', [
                'id' => $indikator->id,
                'kode' => $indikator->kode,
                'nama' => $indikator->nama,
                'api_endpoint_template' => $indikator->api_endpoint_template,
                'api_var_id' => $indikator->api_var_id,
                'api_domain' => $indikator->api_domain,
                'is_active' => $indikator->is_active,
            ]);

            // Check if indikator has API configuration (needs both var_id and domain for sync)
            if (!$indikator->api_var_id || !$indikator->api_domain) {
                Log::warning('Indikator has incomplete API configuration', [
                    'indikator_id' => $indikator->id,
                    'api_var_id' => $indikator->api_var_id,
                    'api_domain' => $indikator->api_domain,
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Indikator ini tidak memiliki konfigurasi API BPS yang lengkap (api_var_id dan api_domain diperlukan)',
                    'data' => null,
                ], 400);
            }

            // Check if indikator is active
            if (!$indikator->is_active) {
                Log::warning('Indikator is not active', ['indikator_id' => $indikator->id]);
                return response()->json([
                    'success' => false,
                    'message' => "Indikator {$indikator->nama} tidak aktif",
                    'data' => null,
                ], 400);
            }

            Log::info('Starting sync process', [
                'indikator' => $indikator->kode,
                'tahun' => $validated['tahun'],
            ]);

            // Run sync using DataSyncService
            $syncLog = $this->syncService->syncIndikator(
                $validated['indikator_id'],
                $validated['tahun'],
                null, // vervar is optional
                'manual'
            );

            Log::info('Sync completed', [
                'sync_log_id' => $syncLog->id,
                'status' => $syncLog->sync_status,
                'records_synced' => $syncLog->records_synced,
                'records_failed' => $syncLog->records_failed,
            ]);

            if ($syncLog->sync_status === 'success') {
                return response()->json([
                    'success' => true,
                    'message' => "Data berhasil diperbarui dari API BPS. {$syncLog->records_synced} data berhasil disinkronkan.",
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
                    'message' => "Sinkronisasi selesai dengan beberapa error. {$syncLog->records_synced} berhasil, {$syncLog->records_failed} gagal.",
                    'data' => [
                        'sync_log_id' => $syncLog->id,
                        'status' => $syncLog->sync_status,
                        'records_synced' => $syncLog->records_synced,
                        'records_failed' => $syncLog->records_failed,
                        'duration' => $syncLog->formatted_duration,
                    ],
                ], 200);
            } else {
                Log::error('Sync failed', [
                    'sync_log_id' => $syncLog->id,
                    'error_message' => $syncLog->error_message,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => "Sinkronisasi gagal: {$syncLog->error_message}",
                    'data' => [
                        'sync_log_id' => $syncLog->id,
                        'status' => $syncLog->sync_status,
                        'error' => $syncLog->error_message,
                    ],
                ], 500);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('Validation failed', [
                'errors' => $e->errors(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $e->errors(),
            ], 422);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            Log::error('Indikator not found', [
                'indikator_id' => $request->input('indikator_id'),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Update from API failed with exception', [
                'indikator_id' => $request->input('indikator_id'),
                'tahun' => $request->input('tahun'),
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }
}
