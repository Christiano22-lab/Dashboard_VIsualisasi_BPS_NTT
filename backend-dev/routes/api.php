<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\Admin\BootstrapController;
use App\Http\Controllers\Admin\BulkUploadController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\IndikatorController;
use App\Http\Controllers\Admin\ManualDataController;
use App\Http\Controllers\Admin\MasterDataController;
use App\Http\Controllers\Admin\ObservasiDataController as AdminObservasiDataController;
use App\Http\Controllers\Admin\SyncController;
use App\Http\Controllers\Admin\VisualizationConfigController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\FeedbackController;
use App\Http\Controllers\ObservasiDataController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/feedback', [FeedbackController::class, 'store'])->middleware('throttle:10,1');

// Public API - Observasi Data (untuk frontend consumption)
Route::prefix('data')->group(function () {
    Route::get('/{kodeIndikator}', [ObservasiDataController::class, 'getByIndikator']);
    Route::get('/{kodeIndikator}/latest', [ObservasiDataController::class, 'getLatest']);
    Route::get('/{kodeIndikator}/time-series', [ObservasiDataController::class, 'getTimeSeries']);
});

// Public API - Visualizations (untuk dashboard publik)
Route::prefix('visualizations')->group(function () {
    Route::get('/', [ObservasiDataController::class, 'getVisualizations']);
    Route::get('/{kodeIndikator}', [ObservasiDataController::class, 'getVisualizationData']);
});

// Protected routes - require authentication
Route::middleware(['auth:sanctum'])->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Admin Management routes
    Route::prefix('admin/admins')->group(function () {
        Route::get('/', [AdminController::class, 'index']);
        Route::post('/', [AdminController::class, 'store']);
        Route::get('/{id}', [AdminController::class, 'show']);
        Route::patch('/{id}', [AdminController::class, 'update']);
        Route::patch('/{id}/password', [AdminController::class, 'updatePassword']);
        Route::delete('/{id}', [AdminController::class, 'destroy']);
    });

    // Admin Activity Logs routes
    Route::get('/admin/activity-logs', [AdminController::class, 'activityLogs']);

    // Admin Dashboard routes
    Route::prefix('admin/dashboard')->group(function () {
        Route::get('/stats', [DashboardController::class, 'getStats']);
    });

    // Admin Feedback routes
    Route::prefix('admin/feedback')->group(function () {
        Route::get('/', [FeedbackController::class, 'index']);
        Route::get('/{id}', [FeedbackController::class, 'show']);
        Route::patch('/{id}/mark-read', [FeedbackController::class, 'markAsRead']);
        Route::delete('/{id}', [FeedbackController::class, 'destroy']);
    });

    // Admin Bootstrap routes
    Route::prefix('admin/bootstrap')->group(function () {
        Route::post('/all', [BootstrapController::class, 'bootstrapAll']);
        Route::post('/wilayah', [BootstrapController::class, 'bootstrapWilayah']);
        Route::post('/indikator', [BootstrapController::class, 'bootstrapIndikator']);
        Route::post('/periode', [BootstrapController::class, 'bootstrapPeriode']);
        Route::get('/status', [BootstrapController::class, 'status']);
    });

    // Admin Sync routes
    Route::prefix('admin/sync')->middleware('throttle:10,1')->group(function () {
        Route::post('/indikator/{id}', [SyncController::class, 'syncIndikator']);
        Route::get('/logs', [SyncController::class, 'logs']);
        Route::get('/logs/{id}', [SyncController::class, 'showLog']);
        Route::post('/retry/{logId}', [SyncController::class, 'retry']);
        Route::get('/test-api', [SyncController::class, 'testApi']);
    });

    // Admin Indikator management routes
    Route::prefix('admin/indikator')->group(function () {
        Route::get('/', [IndikatorController::class, 'index']);
        Route::get('/recent', [DashboardController::class, 'getRecentUpdates']);
        Route::post('/', [IndikatorController::class, 'store']);
        Route::get('/{id}', [IndikatorController::class, 'show']);
        Route::patch('/{id}/toggle-active', [IndikatorController::class, 'toggleActive']);
        Route::delete('/{id}', [IndikatorController::class, 'destroy']);
        // Fallback for environments that block DELETE (shared hosting/proxy)
        Route::any('/{id}/delete', [IndikatorController::class, 'destroy']);
    });

    // Admin Visualization Config management routes
    Route::prefix('admin/visualization-configs')->group(function () {
        Route::get('/', [VisualizationConfigController::class, 'index']);
        Route::post('/', [VisualizationConfigController::class, 'store']);
        Route::get('/by-indikator/{indikatorId}', [VisualizationConfigController::class, 'getByIndikator']);
        Route::get('/{id}', [VisualizationConfigController::class, 'show']);
        Route::put('/{id}', [VisualizationConfigController::class, 'update']);
        Route::delete('/{id}', [VisualizationConfigController::class, 'destroy']);
        Route::patch('/{id}/toggle-active', [VisualizationConfigController::class, 'toggleActive']);
    });

    // Observasi Data routes (admin)
    Route::prefix('admin/data')->group(function () {
        Route::get('/observasi', [AdminObservasiDataController::class, 'getByIndikator']);
        Route::post('/update-from-api', [AdminObservasiDataController::class, 'updateFromAPI']);
    });

    // Manual Data Entry routes
    Route::prefix('admin/data/manual')->group(function () {
        Route::post('/', [ManualDataController::class, 'store']);
        Route::put('/{id}', [ManualDataController::class, 'update']);
        Route::delete('/{id}', [ManualDataController::class, 'destroy']);
    });

    // Bulk Upload routes
    Route::prefix('admin/data/bulk-upload')->group(function () {
        Route::post('/', [BulkUploadController::class, 'upload']);
        Route::post('/confirm', [BulkUploadController::class, 'confirm']);
        Route::get('/template', [BulkUploadController::class, 'downloadTemplate']);
    });

    // Master Data routes (for dropdowns)
    Route::prefix('admin/master')->group(function () {
        Route::get('/wilayah', [MasterDataController::class, 'getWilayah']);
        Route::get('/periode/{tahun}', [MasterDataController::class, 'getPeriode']);
    });
});
