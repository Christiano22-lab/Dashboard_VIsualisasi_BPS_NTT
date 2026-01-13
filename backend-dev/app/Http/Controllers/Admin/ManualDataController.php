<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreManualDataRequest;
use App\Services\ManualDataService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class ManualDataController extends Controller
{
    protected ManualDataService $manualDataService;

    public function __construct(ManualDataService $manualDataService)
    {
        $this->manualDataService = $manualDataService;
    }

    /**
     * Store manual data entry
     *
     * @param StoreManualDataRequest $request
     * @return JsonResponse
     */
    public function store(StoreManualDataRequest $request): JsonResponse
    {
        try {
            $data = $this->manualDataService->createManualData(
                $request->validated(),
                auth()->id()
            );

            return response()->json([
                'success' => true,
                'message' => 'Data berhasil disimpan',
                'data' => ['observasi_data' => $data->load(['indikator', 'wilayah', 'periode'])],
            ], 201);

        } catch (\Exception $e) {
            Log::error('Create manual data failed', [
                'admin_id' => auth()->id(),
                'data' => $request->validated(),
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
     * Update manual data entry
     *
     * @param StoreManualDataRequest $request
     * @param int $id
     * @return JsonResponse
     */
    public function update(StoreManualDataRequest $request, int $id): JsonResponse
    {
        try {
            $data = $this->manualDataService->updateManualData($id, $request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Data berhasil diperbarui',
                'data' => ['observasi_data' => $data->load(['indikator', 'wilayah', 'periode'])],
            ], 200);

        } catch (\Exception $e) {
            Log::error('Update manual data failed', [
                'id' => $id,
                'admin_id' => auth()->id(),
                'data' => $request->validated(),
                'error' => $e->getMessage(),
            ]);

            $statusCode = str_contains($e->getMessage(), 'hanya data manual') ? 403 : 500;

            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'data' => null,
            ], $statusCode);
        }
    }

    /**
     * Delete manual data entry
     *
     * @param int $id
     * @return JsonResponse
     */
    public function destroy(int $id): JsonResponse
    {
        try {
            $this->manualDataService->deleteManualData($id);

            return response()->json([
                'success' => true,
                'message' => 'Data berhasil dihapus',
                'data' => null,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Delete manual data failed', [
                'id' => $id,
                'admin_id' => auth()->id(),
                'error' => $e->getMessage(),
            ]);

            $statusCode = str_contains($e->getMessage(), 'hanya data manual') ? 403 : 500;

            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'data' => null,
            ], $statusCode);
        }
    }
}
