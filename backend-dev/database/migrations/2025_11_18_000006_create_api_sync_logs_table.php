<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('api_sync_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('indikator_id')->nullable()->constrained('indikator')->nullOnDelete()->comment('ID indikator yang di-sync');
            $table->enum('sync_type', ['manual', 'auto', 'bootstrap', 'retry'])->default('manual')->comment('Tipe sync');
            $table->enum('sync_status', ['pending', 'running', 'success', 'failed', 'partial'])->default('pending')->comment('Status sync');
            $table->year('tahun')->nullable()->comment('Tahun data yang di-sync');
            $table->timestamp('started_at')->nullable()->comment('Waktu mulai sync');
            $table->timestamp('completed_at')->nullable()->comment('Waktu selesai sync');
            $table->integer('records_synced')->default(0)->comment('Jumlah record berhasil di-sync');
            $table->integer('records_failed')->default(0)->comment('Jumlah record gagal');
            $table->text('error_message')->nullable()->comment('Pesan error jika gagal');
            $table->json('request_payload')->nullable()->comment('Payload request ke API BPS');
            $table->json('response_data')->nullable()->comment('Raw response dari API BPS');
            $table->integer('duration_seconds')->nullable()->comment('Durasi sync dalam detik');
            $table->timestamps();

            // Indexes
            $table->index('indikator_id');
            $table->index('sync_status');
            $table->index('sync_type');
            $table->index('started_at');
            $table->index(['indikator_id', 'sync_status']);
            $table->index(['tahun', 'sync_status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('api_sync_logs');
    }
};
