<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFeedbackRequest;
use App\Models\Feedback;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeedbackController extends Controller
{
    public function store(StoreFeedbackRequest $request): JsonResponse
    {
        $feedback = Feedback::create([
            'email' => $request->email,
            'nama' => $request->nama,
            'nama_instansi' => $request->nama_instansi,
            'pesan' => $request->pesan,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Terima kasih atas feedback Anda. Feedback telah berhasil dikirim.',
            'data' => [
                'feedback' => [
                    'id' => $feedback->id,
                    'created_at' => $feedback->created_at,
                ],
            ],
        ], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $filter = $request->query('filter', 'all');

        $query = Feedback::query()->orderBy('created_at', 'desc');

        if ($filter === 'read') {
            $query->where('is_read', true);
        } elseif ($filter === 'unread') {
            $query->where('is_read', false);
        }

        // Paginate
        $feedbacks = $query->paginate(15);

        // Statistik
        $stats = [
            'total' => Feedback::count(),
            'unread' => Feedback::where('is_read', false)->count(),
            'read' => Feedback::where('is_read', true)->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'feedbacks' => $feedbacks->items(),
                'pagination' => [
                    'current_page' => $feedbacks->currentPage(),
                    'last_page' => $feedbacks->lastPage(),
                    'per_page' => $feedbacks->perPage(),
                    'total' => $feedbacks->total(),
                ],
                'stats' => $stats,
            ],
        ], 200);
    }

    public function show(int $id): JsonResponse
    {
        $feedback = Feedback::find($id);

        if (!$feedback) {
            return response()->json([
                'success' => false,
                'message' => 'Feedback tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'feedback' => $feedback,
            ],
        ], 200);
    }

    public function markAsRead(int $id): JsonResponse
    {
        $feedback = Feedback::find($id);

        if (!$feedback) {
            return response()->json([
                'success' => false,
                'message' => 'Feedback tidak ditemukan',
            ], 404);
        }

        $feedback->update(['is_read' => !$feedback->is_read]);

        return response()->json([
            'success' => true,
            'message' => $feedback->is_read ? 'Feedback ditandai sudah dibaca' : 'Feedback ditandai belum dibaca',
            'data' => [
                'feedback' => $feedback,
            ],
        ], 200);
    }

    public function destroy(int $id): JsonResponse
    {
        $feedback = Feedback::find($id);

        if (!$feedback) {
            return response()->json([
                'success' => false,
                'message' => 'Feedback tidak ditemukan',
            ], 404);
        }

        $feedback->delete();

        return response()->json([
            'success' => true,
            'message' => 'Feedback berhasil dihapus',
        ], 200);
    }
}
