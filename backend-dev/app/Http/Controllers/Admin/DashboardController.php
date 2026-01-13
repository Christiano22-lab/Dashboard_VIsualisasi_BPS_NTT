<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Indikator;
use App\Models\ObservasiData;
use App\Models\VisualizationConfig;
use App\Models\Feedback;
use App\Models\ApiSyncLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class DashboardController extends Controller
{
    /**
     * Get dashboard statistics
     * Returns total data, total indikator, active visualizations, and total feedback
     *
     * @return JsonResponse
     */
    public function getStats(): JsonResponse
    {
        try {
            // Count distinct indikator_id from api_sync_logs (API BPS data)
            $indikatorFromApi = DB::table('api_sync_logs')
                ->distinct()
                ->pluck('indikator_id');

            // Count distinct indikator_id from observasi_data with manual source
            // Manual sources: 'Manual Entry', 'Manual Upload', etc.
            $indikatorFromManual = DB::table('observasi_data')
                ->where('sumber_data', 'LIKE', 'Manual%')
                ->distinct()
                ->pluck('indikator_id');

            // Merge and count unique indikator IDs from both sources
            $allIndikatorIds = $indikatorFromApi->merge($indikatorFromManual)->unique();
            $totalIndikator = $allIndikatorIds->count();

            $stats = [
                'total_data' => ObservasiData::count(),
                'total_indikator' => $totalIndikator,
                'total_visualisasi_aktif' => VisualizationConfig::where('is_active', true)->count(),
                'total_feedback' => Feedback::count(),
            ];

            return response()->json([
                'success' => true,
                'message' => 'Dashboard statistics berhasil diambil',
                'data' => $stats,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get dashboard stats failed', [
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
     * Get recent indikator updates
     * Returns list of indikators with their latest update information
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function getRecentUpdates(Request $request): JsonResponse
    {
        try {
            $limit = $request->input('limit', 10);

            // Get updates from API BPS (api_sync_logs)
            $latestSyncs = DB::table('api_sync_logs as asl1')
                ->select('asl1.indikator_id', DB::raw('MAX(asl1.started_at) as max_started_at'))
                ->groupBy('asl1.indikator_id');

            $apiUpdates = DB::table('api_sync_logs as asl')
                ->joinSub($latestSyncs, 'latest', function ($join) {
                    $join->on('asl.indikator_id', '=', 'latest.indikator_id')
                         ->on('asl.started_at', '=', 'latest.max_started_at');
                })
                ->leftJoin('indikator as i', 'asl.indikator_id', '=', 'i.id')
                ->select(
                    'asl.indikator_id',
                    'i.nama as nama_indikator',
                    'i.kode',
                    'asl.started_at as updated_at',
                    DB::raw("'API BPS' as sumber"),
                    DB::raw("CASE
                        WHEN asl.sync_status = 'success' THEN 'aktif'
                        WHEN asl.sync_status = 'failed' THEN 'gagal'
                        ELSE 'pending'
                    END as status")
                )
                ->get();

            // Get updates from Manual Entry (observasi_data)
            // Manual sources: 'Manual Entry', 'Manual Upload', etc.
            $latestManual = DB::table('observasi_data as od1')
                ->where('od1.sumber_data', 'LIKE', 'Manual%')
                ->select('od1.indikator_id', DB::raw('MAX(od1.updated_at) as max_updated_at'))
                ->groupBy('od1.indikator_id');

            $manualUpdates = DB::table('observasi_data as od')
                ->joinSub($latestManual, 'latest', function ($join) {
                    $join->on('od.indikator_id', '=', 'latest.indikator_id')
                         ->on('od.updated_at', '=', 'latest.max_updated_at');
                })
                ->leftJoin('indikator as i', 'od.indikator_id', '=', 'i.id')
                ->where('od.sumber_data', 'LIKE', 'Manual%')
                ->select(
                    'od.indikator_id',
                    'i.nama as nama_indikator',
                    'i.kode',
                    'od.updated_at',
                    DB::raw("'Manual' as sumber"),
                    DB::raw("'aktif' as status")
                )
                ->get();

            // Merge both collections and sort by updated_at
            $allUpdates = $apiUpdates->merge($manualUpdates)
                ->sortByDesc('updated_at')
                ->take($limit)
                ->values()
                ->map(function ($item) {
                    return [
                        'id' => $item->indikator_id,
                        'nama_indikator' => $item->nama_indikator ?? 'Unknown',
                        'kode' => $item->kode ?? '-',
                        'updated_at' => $item->updated_at,
                        'sumber' => $item->sumber,
                        'status' => $item->status,
                    ];
                });

            return response()->json([
                'success' => true,
                'message' => 'Recent updates berhasil diambil',
                'data' => $allUpdates,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get recent updates failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => [],
            ], 500);
        }
    }
}
