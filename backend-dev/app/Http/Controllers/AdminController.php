<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAdminRequest;
use App\Http\Requests\UpdateAdminPasswordRequest;
use App\Http\Requests\UpdateAdminRequest;
use App\Models\Admin;
use App\Models\AdminActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    // Log admin activity
    private function logActivity(string $action, int $targetAdminId, string $description, Request $request): void
    {
        AdminActivityLog::create([
            'admin_id' => $request->user()->id,
            'action' => $action,
            'target_admin_id' => $targetAdminId,
            'description' => $description,
            'ip_address' => $request->ip(),
        ]);
    }

    // Get list admin
    public function index(Request $request): JsonResponse
    {
        $admins = Admin::orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'success' => true,
            'data' => [
                'admins' => $admins->items(),
                'pagination' => [
                    'current_page' => $admins->currentPage(),
                    'last_page' => $admins->lastPage(),
                    'per_page' => $admins->perPage(),
                    'total' => $admins->total(),
                ],
                'stats' => [
                    'total' => Admin::count(),
                ],
            ],
        ], 200);
    }

    // Create new admin
    public function store(StoreAdminRequest $request): JsonResponse
    {
        $admin = Admin::create([
            'username' => $request->username,
            'email' => $request->email,
            'password' => $request->password,
        ]);

        // Log activity
        $this->logActivity(
            'create_admin',
            $admin->id,
            "Menambah admin baru: {$admin->username} ({$admin->email})",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Admin berhasil ditambahkan',
            'data' => [
                'admin' => [
                    'id' => $admin->id,
                    'username' => $admin->username,
                    'email' => $admin->email,
                    'created_at' => $admin->created_at,
                ],
            ],
        ], 201);
    }

    // Get admin detail (by id)
    public function show(int $id): JsonResponse
    {
        $admin = Admin::find($id);

        if (!$admin) {
            return response()->json([
                'success' => false,
                'message' => 'Admin tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'admin' => [
                    'id' => $admin->id,
                    'username' => $admin->username,
                    'email' => $admin->email,
                    'created_at' => $admin->created_at,
                    'updated_at' => $admin->updated_at,
                ],
            ],
        ], 200);
    }

    // Update profil admin (admin only).
    public function update(UpdateAdminRequest $request, int $id): JsonResponse
    {
        $admin = Admin::find($id);

        if (!$admin) {
            return response()->json([
                'success' => false,
                'message' => 'Admin tidak ditemukan',
            ], 404);
        }

        $admin->update([
            'username' => $request->username,
            'email' => $request->email,
        ]);

        // Log activity
        $isSelf = $request->user()->id === $admin->id;
        $description = $isSelf
            ? "Mengubah profil sendiri"
            : "Mengubah profil admin: {$admin->username} ({$admin->email})";

        $this->logActivity(
            'update_admin',
            $admin->id,
            $description,
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Profil admin berhasil diperbarui',
            'data' => [
                'admin' => [
                    'id' => $admin->id,
                    'username' => $admin->username,
                    'email' => $admin->email,
                    'updated_at' => $admin->updated_at,
                ],
            ],
        ], 200);
    }

    // Update admin password (admin only).
    public function updatePassword(UpdateAdminPasswordRequest $request, int $id): JsonResponse
    {
        $admin = Admin::find($id);

        if (!$admin) {
            return response()->json([
                'success' => false,
                'message' => 'Admin tidak ditemukan',
            ], 404);
        }

        $admin->update([
            'password' => $request->password,
        ]);

        // Log activity
        $isSelf = $request->user()->id === $admin->id;
        $description = $isSelf
            ? "Mengubah password sendiri"
            : "Mengubah password admin: {$admin->username}";

        $this->logActivity(
            'update_password',
            $admin->id,
            $description,
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Password admin berhasil diperbarui',
        ], 200);
    }

    // Delete admin (admin only).
    public function destroy(Request $request, int $id): JsonResponse
    {
        // Check if trying to delete self
        if ($request->user()->id === $id) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak dapat menghapus akun sendiri',
            ], 403);
        }

        $admin = Admin::find($id);

        if (!$admin) {
            return response()->json([
                'success' => false,
                'message' => 'Admin tidak ditemukan',
            ], 404);
        }

        // Log activity
        $this->logActivity(
            'delete_admin',
            $admin->id,
            "Menghapus admin: {$admin->username} ({$admin->email})",
            $request
        );

        $admin->delete();

        return response()->json([
            'success' => true,
            'message' => 'Admin berhasil dihapus',
        ], 200);
    }
    
    // Get admin activity logs (admin only).
    public function activityLogs(Request $request): JsonResponse
    {
        $limit = $request->input('limit', 20);

        $query = AdminActivityLog::with(['admin', 'targetAdmin'])
            ->orderBy('created_at', 'desc');

        // Filter by action
        if ($request->has('action')) {
            $query->where('action', $request->action);
        }

        // Filter by admin_id
        if ($request->has('admin_id')) {
            $query->where('admin_id', $request->admin_id);
        }

        $logs = $query->paginate($limit);

        // Transform data
        $transformedLogs = $logs->getCollection()->map(function ($log) {
            return [
                'id' => $log->id,
                'admin' => $log->admin ? [
                    'id' => $log->admin->id,
                    'username' => $log->admin->username,
                    'email' => $log->admin->email,
                ] : null,
                'action' => $log->action,
                'target_admin' => $log->targetAdmin ? [
                    'id' => $log->targetAdmin->id,
                    'username' => $log->targetAdmin->username,
                    'email' => $log->targetAdmin->email,
                ] : null,
                'description' => $log->description,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at,
            ];
        });

        // Calculate stats
        $stats = [
            'totalActivities' => AdminActivityLog::count(),
            'todayActivities' => AdminActivityLog::whereDate('created_at', today())->count(),
            'totalAdmins' => Admin::count(),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'activities' => $transformedLogs,
                'stats' => $stats,
                'pagination' => [
                    'current_page' => $logs->currentPage(),
                    'last_page' => $logs->lastPage(),
                    'per_page' => $logs->perPage(),
                    'total' => $logs->total(),
                ],
            ],
        ], 200);
    }
}
