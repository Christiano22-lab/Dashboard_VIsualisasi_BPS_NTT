<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\BPS\BootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class BootstrapController extends Controller
{
    protected BootstrapService $bootstrapService;

    public function __construct(BootstrapService $bootstrapService)
    {
        $this->bootstrapService = $bootstrapService;
    }

    /**
     * Bootstrap semua data (wilayah + indikator + periode)
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function bootstrapAll(Request $request): JsonResponse
    {
        try {
            // Validate request
            $validated = $request->validate([
                'periode_start_year' => 'integer|min:2000|max:2100',
                'periode_end_year' => 'integer|min:2000|max:2100|gte:periode_start_year',
            ], [
                'periode_start_year.integer' => 'Tahun mulai harus berupa angka',
                'periode_start_year.min' => 'Tahun mulai minimal 2000',
                'periode_start_year.max' => 'Tahun mulai maksimal 2100',
                'periode_end_year.integer' => 'Tahun akhir harus berupa angka',
                'periode_end_year.min' => 'Tahun akhir minimal 2000',
                'periode_end_year.max' => 'Tahun akhir maksimal 2100',
                'periode_end_year.gte' => 'Tahun akhir harus lebih besar atau sama dengan tahun mulai',
            ]);

            $startYear = $validated['periode_start_year'] ?? 2020;
            $endYear = $validated['periode_end_year'] ?? 2025;

            Log::info('Bootstrap all started', [
                'periode_start_year' => $startYear,
                'periode_end_year' => $endYear,
            ]);

            $result = $this->bootstrapService->bootstrapAll($startYear, $endYear);

            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => 'Bootstrap berhasil dijalankan',
                    'data' => $result['summary'],
                    'details' => $result['results'],
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Bootstrap gagal, lihat detail untuk informasi lebih lanjut',
                    'data' => null,
                    'details' => $result['results'],
                ], 500);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            Log::error('Bootstrap all failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan saat bootstrap: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Bootstrap wilayah NTT saja
     *
     * @return JsonResponse
     */
    public function bootstrapWilayah(): JsonResponse
    {
        try {
            Log::info('Bootstrap wilayah started');

            $result = $this->bootstrapService->bootstrapWilayahNTT();

            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => "Bootstrap wilayah berhasil. {$result['created']} wilayah dibuat, {$result['skipped']} sudah ada.",
                    'data' => $result,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Bootstrap wilayah gagal',
                    'data' => $result,
                ], 500);
            }

        } catch (\Exception $e) {
            Log::error('Bootstrap wilayah failed', [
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
     * Bootstrap indikator saja
     *
     * @return JsonResponse
     */
    public function bootstrapIndikator(): JsonResponse
    {
        try {
            Log::info('Bootstrap indikator started');

            $result = $this->bootstrapService->bootstrapCoreIndikator();

            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => "Bootstrap indikator berhasil. {$result['created']} indikator dibuat, {$result['skipped']} sudah ada.",
                    'data' => $result,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Bootstrap indikator gagal',
                    'data' => $result,
                ], 500);
            }

        } catch (\Exception $e) {
            Log::error('Bootstrap indikator failed', [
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
     * Bootstrap periode dengan range tahun
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function bootstrapPeriode(Request $request): JsonResponse
    {
        try {
            // Validate request
            $validated = $request->validate([
                'start_year' => 'required|integer|min:2000|max:2100',
                'end_year' => 'required|integer|min:2000|max:2100|gte:start_year',
            ], [
                'start_year.required' => 'Tahun mulai wajib diisi',
                'start_year.integer' => 'Tahun mulai harus berupa angka',
                'start_year.min' => 'Tahun mulai minimal 2000',
                'start_year.max' => 'Tahun mulai maksimal 2100',
                'end_year.required' => 'Tahun akhir wajib diisi',
                'end_year.integer' => 'Tahun akhir harus berupa angka',
                'end_year.min' => 'Tahun akhir minimal 2000',
                'end_year.max' => 'Tahun akhir maksimal 2100',
                'end_year.gte' => 'Tahun akhir harus lebih besar atau sama dengan tahun mulai',
            ]);

            Log::info('Bootstrap periode started', $validated);

            $result = $this->bootstrapService->bootstrapPeriodeRange(
                $validated['start_year'],
                $validated['end_year']
            );

            if ($result['success']) {
                return response()->json([
                    'success' => true,
                    'message' => "Bootstrap periode berhasil. {$result['created']} periode dibuat, {$result['skipped']} sudah ada.",
                    'data' => $result,
                ], 200);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Bootstrap periode gagal',
                    'data' => $result,
                ], 500);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            Log::error('Bootstrap periode failed', [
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
     * Get bootstrap status
     *
     * @return JsonResponse
     */
    public function status(): JsonResponse
    {
        try {
            $status = $this->bootstrapService->verifyBootstrap();

            return response()->json([
                'success' => true,
                'message' => 'Status bootstrap berhasil diambil',
                'data' => $status,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get bootstrap status failed', [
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
