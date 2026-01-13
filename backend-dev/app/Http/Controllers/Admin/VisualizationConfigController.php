<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\VisualizationConfig;
use App\Models\Indikator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class VisualizationConfigController extends Controller
{
    /**
     * Get list visualization configs dengan filter dan pagination
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = VisualizationConfig::with(['indikator', 'createdBy']);

            // Filter by active status
            if ($request->has('is_active')) {
                $query->where('is_active', $request->boolean('is_active'));
            }

            // Filter by chart type
            if ($request->has('chart_type')) {
                $query->where('chart_type', $request->chart_type);
            }

            // Filter by indikator kategori
            if ($request->has('kategori')) {
                $query->whereHas('indikator', function ($q) use ($request) {
                    $q->where('kategori', $request->kategori);
                });
            }

            // Search by indikator nama or title
            if ($request->has('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'LIKE', "%{$search}%")
                      ->orWhereHas('indikator', function ($q2) use ($search) {
                          $q2->where('nama', 'LIKE', "%{$search}%")
                             ->orWhere('kode', 'LIKE', "%{$search}%");
                      });
                });
            }

            // Order by
            $orderBy = $request->input('order_by', 'display_order');
            $orderDirection = $request->input('order_direction', 'asc');

            if ($orderBy === 'display_order') {
                $query->ordered();
            } else {
                $query->orderBy($orderBy, $orderDirection);
            }

            // Pagination
            $perPage = $request->input('per_page', 15);

            if ($request->boolean('all', false)) {
                $configs = $query->get();

                return response()->json([
                    'success' => true,
                    'message' => 'Visualization configs berhasil diambil',
                    'data' => $configs,
                ], 200);
            } else {
                $configs = $query->paginate($perPage);

                return response()->json([
                    'success' => true,
                    'message' => 'Visualization configs berhasil diambil',
                    'data' => $configs->items(),
                    'pagination' => [
                        'current_page' => $configs->currentPage(),
                        'last_page' => $configs->lastPage(),
                        'per_page' => $configs->perPage(),
                        'total' => $configs->total(),
                    ],
                ], 200);
            }

        } catch (\Exception $e) {
            Log::error('Get visualization configs failed', [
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
     * Get single visualization config detail
     *
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        try {
            $config = VisualizationConfig::with(['indikator', 'createdBy'])
                ->findOrFail($id);

            return response()->json([
                'success' => true,
                'message' => 'Visualization config berhasil diambil',
                'data' => $config,
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Visualization config tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get visualization config failed', [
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
     * Get visualization config by indikator ID
     *
     * @param int $indikatorId
     * @return JsonResponse
     */
    public function getByIndikator(int $indikatorId): JsonResponse
    {
        try {
            $config = VisualizationConfig::with(['indikator', 'createdBy'])
                ->where('indikator_id', $indikatorId)
                ->first();

            if (!$config) {
                return response()->json([
                    'success' => true,
                    'message' => 'Config belum ada untuk indikator ini',
                    'data' => null,
                ], 200);
            }

            return response()->json([
                'success' => true,
                'message' => 'Visualization config berhasil diambil',
                'data' => $config,
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get visualization config by indikator failed', [
                'indikator_id' => $indikatorId,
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
     * Create new visualization config
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function store(Request $request): JsonResponse
    {
        try {
            // Validate request
            $validator = Validator::make($request->all(), VisualizationConfig::validationRules());

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $validated = $validator->validated();

            // Check if indikator exists
            $indikator = Indikator::findOrFail($validated['indikator_id']);

            // Check if config already exists for this indikator
            $existingConfig = VisualizationConfig::where('indikator_id', $validated['indikator_id'])->first();
            if ($existingConfig) {
                return response()->json([
                    'success' => false,
                    'message' => 'Config sudah ada untuk indikator ini. Gunakan endpoint update untuk mengubah config.',
                    'data' => ['existing_config_id' => $existingConfig->id],
                ], 409);
            }

            // Add created_by_admin_id if authenticated
            if ($request->user()) {
                $validated['created_by_admin_id'] = $request->user()->id;
            }

            // Create config
            $config = VisualizationConfig::create($validated);
            $config->load(['indikator', 'createdBy']);

            Log::info('Visualization config created', [
                'config_id' => $config->id,
                'indikator_id' => $config->indikator_id,
                'chart_type' => $config->chart_type,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Visualization config berhasil dibuat',
                'data' => $config,
            ], 201);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Create visualization config failed', [
                'data' => $request->all(),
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
     * Update existing visualization config
     *
     * @param Request $request
     * @param int $id
     * @return JsonResponse
     */
    public function update(Request $request, int $id): JsonResponse
    {
        try {
            $config = VisualizationConfig::findOrFail($id);

            // Validate request
            $validator = Validator::make($request->all(), VisualizationConfig::validationRules($id));

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $validated = $validator->validated();

            // If indikator_id is being changed, check if it exists
            if (isset($validated['indikator_id']) && $validated['indikator_id'] !== $config->indikator_id) {
                $indikator = Indikator::findOrFail($validated['indikator_id']);

                // Check if another config exists for the new indikator
                $existingConfig = VisualizationConfig::where('indikator_id', $validated['indikator_id'])
                    ->where('id', '!=', $id)
                    ->first();

                if ($existingConfig) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Config sudah ada untuk indikator ini',
                        'data' => null,
                    ], 409);
                }
            }

            // Update config
            $config->update($validated);
            $config->load(['indikator', 'createdBy']);

            Log::info('Visualization config updated', [
                'config_id' => $config->id,
                'indikator_id' => $config->indikator_id,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Visualization config berhasil diupdate',
                'data' => $config,
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Visualization config tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Update visualization config failed', [
                'id' => $id,
                'data' => $request->all(),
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
     * Delete visualization config
     *
     * @param int $id
     * @return JsonResponse
     */
    public function destroy(int $id): JsonResponse
    {
        try {
            $config = VisualizationConfig::findOrFail($id);
            $indikatorNama = $config->indikator->nama;

            $config->delete();

            Log::info('Visualization config deleted', [
                'config_id' => $id,
                'indikator_nama' => $indikatorNama,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Visualization config berhasil dihapus',
                'data' => null,
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Visualization config tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Delete visualization config failed', [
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
     * Toggle active status
     *
     * @param int $id
     * @return JsonResponse
     */
    public function toggleActive(int $id): JsonResponse
    {
        try {
            $config = VisualizationConfig::findOrFail($id);
            $config->is_active = !$config->is_active;
            $config->save();

            $status = $config->is_active ? 'aktif' : 'non-aktif';

            Log::info('Visualization config status toggled', [
                'config_id' => $id,
                'is_active' => $config->is_active,
            ]);

            return response()->json([
                'success' => true,
                'message' => "Config berhasil diubah menjadi {$status}",
                'data' => [
                    'id' => $config->id,
                    'is_active' => $config->is_active,
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Visualization config tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Toggle visualization config active failed', [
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
