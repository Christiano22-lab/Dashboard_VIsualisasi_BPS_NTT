<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Wilayah;
use App\Models\Periode;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class MasterDataController extends Controller
{
    /**
     * Get all wilayah for dropdown
     *
     * @return JsonResponse
     */
    public function getWilayah(): JsonResponse
    {
        try {
            $wilayah = Wilayah::select('id', 'kode_bps', 'nama', 'tipe')
                             ->orderBy('nama')
                             ->get();

            return response()->json([
                'success' => true,
                'data' => $wilayah,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get wilayah failed', [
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
     * Get periode by year
     *
     * @param int $tahun
     * @return JsonResponse
     */
    public function getPeriode(int $tahun): JsonResponse
    {
        try {
            $periode = Periode::where('tahun', $tahun)
                             ->select('id', 'tipe', 'tahun', 'bulan', 'triwulan', 'label')
                             ->orderBy('sort_order')
                             ->get();

            return response()->json([
                'success' => true,
                'data' => $periode,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get periode failed', [
                'tahun' => $tahun,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }
}
