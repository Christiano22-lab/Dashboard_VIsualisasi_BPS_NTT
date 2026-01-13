<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\BulkUploadRequest;
use App\Services\BulkUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Response;

class BulkUploadController extends Controller
{
    protected BulkUploadService $bulkUploadService;

    public function __construct(BulkUploadService $bulkUploadService)
    {
        $this->bulkUploadService = $bulkUploadService;
    }

    /**
     * Upload and parse file (preview)
     *
     * @param BulkUploadRequest $request
     * @return JsonResponse
     */
    public function upload(BulkUploadRequest $request): JsonResponse
    {
        try {
            $result = $this->bulkUploadService->parseFile($request->file('file'));

            return response()->json([
                'success' => true,
                'message' => 'File berhasil diparse',
                'data' => $result,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Bulk upload parse failed', [
                'admin_id' => auth()->id(),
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
     * Confirm and save imported data
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function confirm(Request $request): JsonResponse
    {
        try {
            $records = $request->input('records', []);

            if (empty($records)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tidak ada data untuk diimport',
                    'data' => null,
                ], 400);
            }

            $result = $this->bulkUploadService->importRecords($records, auth()->id());

            return response()->json([
                'success' => true,
                'message' => "Berhasil mengimport {$result['success']} dari {$result['total']} data",
                'data' => $result,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Bulk upload confirm failed', [
                'admin_id' => auth()->id(),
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
     * Download CSV template
     *
     * @return \Symfony\Component\HttpFoundation\BinaryFileResponse|JsonResponse
     */
    public function downloadTemplate()
    {
        try {
            $templatePath = public_path('templates/import-data-template.csv');

            // Generate template if not exists
            if (!file_exists($templatePath)) {
                $this->generateTemplate($templatePath);
            }

            return Response::download($templatePath, 'import-data-template.csv');

        } catch (\Exception $e) {
            Log::error('Download template failed', [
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
     * Generate CSV template
     *
     * @param string $path
     * @return void
     */
    protected function generateTemplate(string $path): void
    {
        // Ensure directory exists
        $directory = dirname($path);
        if (!is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        $csv = fopen($path, 'w');

        // Header
        fputcsv($csv, [
            'indikator_kode',
            'wilayah_kode',
            'tahun',
            'bulan',
            'triwulan',
            'vervar_value',
            'nilai',
            'satuan',
            'notes'
        ]);

        // Example rows
        fputcsv($csv, [
            'inflasi-mtom',
            '5300',
            '2025',
            '1',
            '',
            '',
            '0.52',
            '%',
            'Contoh data inflasi bulanan'
        ]);

        fputcsv($csv, [
            'ntp',
            '5300',
            '2025',
            '1',
            '',
            '3',
            '101.60',
            'Indeks',
            'Contoh data NTP (vervar: NTP)'
        ]);

        fputcsv($csv, [
            'ipm',
            '5300',
            '2024',
            '',
            '1',
            '',
            '72.45',
            '',
            'Contoh data IPM triwulanan'
        ]);

        fclose($csv);
    }
}
