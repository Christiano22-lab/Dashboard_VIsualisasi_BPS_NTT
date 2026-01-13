<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Indikator;
use App\Http\Requests\StoreIndikatorRequest;
use App\Services\IndikatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class IndikatorController extends Controller
{
    /**
     * Get list indikator dengan filter dan pagination
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = Indikator::with('apiBpsConfig');

            // Filter by kategori
            if ($request->has('kategori')) {
                $query->where('kategori', $request->kategori);
            }

            // Filter by active status
            if ($request->has('is_active')) {
                $query->where('is_active', $request->boolean('is_active'));
            }

            // Filter by has_vervar
            if ($request->has('has_vervar')) {
                $query->where('has_vervar', $request->boolean('has_vervar'));
            }

            // Search by nama or kode
            if ($request->has('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('nama', 'LIKE', "%{$search}%")
                      ->orWhere('kode', 'LIKE', "%{$search}%");
                });
            }

            // Order by
            $orderBy = $request->input('order_by', 'created_at');
            $orderDirection = $request->input('order_direction', 'desc');
            $query->orderBy($orderBy, $orderDirection);

            // Pagination
            $perPage = $request->input('per_page', 15);
            $indikators = $query->paginate($perPage);

            return response()->json([
                'success' => true,
                'message' => 'Indikator berhasil diambil',
                'data' => $indikators->items(),
                'pagination' => [
                    'current_page' => $indikators->currentPage(),
                    'last_page' => $indikators->lastPage(),
                    'per_page' => $indikators->perPage(),
                    'total' => $indikators->total(),
                ],
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get indikators failed', [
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
     * Get single indikator detail
     *
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        try {
            $indikator = Indikator::with(['apiBpsConfig', 'apiSyncLogs' => function ($query) {
                $query->latest()->limit(5);
            }])->findOrFail($id);

            return response()->json([
                'success' => true,
                'message' => 'Indikator berhasil diambil',
                'data' => $indikator,
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get indikator failed', [
                'id' => $id,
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
     * Create new indikator
     *
     * @param StoreIndikatorRequest $request
     * @param IndikatorService $service
     * @return JsonResponse
     */
    public function store(StoreIndikatorRequest $request, IndikatorService $service): JsonResponse
    {
        try {
            $indikator = $service->createIndikator($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Indikator berhasil dibuat',
                'data' => ['indikator' => $indikator],
            ], 201);

        } catch (\Exception $e) {
            Log::error('Create indikator failed', [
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
     * Toggle active status indikator
     *
     * @param int $id
     * @return JsonResponse
     */
    public function toggleActive(int $id): JsonResponse
    {
        try {
            $indikator = Indikator::findOrFail($id);
            $indikator->is_active = !$indikator->is_active;
            $indikator->save();

            $status = $indikator->is_active ? 'aktif' : 'non-aktif';

            return response()->json([
                'success' => true,
                'message' => "Indikator berhasil diubah menjadi {$status}",
                'data' => [
                    'id' => $indikator->id,
                    'is_active' => $indikator->is_active,
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Toggle indikator active failed', [
                'id' => $id,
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
     * Delete indikator (manual only)
     *
     * @param int $id
     * @return JsonResponse
     */
    public function destroy(int $id): JsonResponse
    {
        try {
            $indikator = Indikator::findOrFail($id);

            // Only allow deleting manual indikator (no API mapping)
            if ($indikator->api_endpoint_template || $indikator->api_var_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Hanya indikator manual yang dapat dihapus',
                    'data' => null,
                ], 403);
            }

            $indikator->delete();

            return response()->json([
                'success' => true,
                'message' => 'Indikator manual berhasil dihapus',
                'data' => ['id' => $id],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Delete indikator failed', [
                'id' => $id,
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
