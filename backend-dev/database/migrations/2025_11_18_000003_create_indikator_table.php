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
        Schema::create('indikator', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 50)->unique()->comment('Kode unik indikator (slug-friendly)');
            $table->string('nama', 200)->comment('Nama lengkap indikator');
            $table->string('kategori', 50)->comment('Kategori indikator (inflasi, ntp, ekonomi, dll)');
            $table->text('deskripsi')->nullable()->comment('Deskripsi lengkap indikator');
            $table->string('satuan', 50)->nullable()->comment('Satuan nilai (%, Rp, Indeks, dll)');

            // Konfigurasi API BPS
            $table->string('api_var_id', 20)->comment('Variable ID di API BPS');
            $table->string('api_domain', 20)->default('5300')->comment('Domain BPS (5300 untuk NTT)');
            $table->string('api_endpoint_template', 500)->comment('Template endpoint API BPS');

            // Konfigurasi dimensional data (vervar)
            $table->boolean('has_vervar')->default(false)->comment('Apakah data punya breakdown vervar');
            $table->json('vervar_config')->nullable()->comment('Konfigurasi vervar jika ada (mapping id-label)');

            // Metadata
            $table->enum('update_frequency', ['harian', 'bulanan', 'triwulanan', 'tahunan'])->default('bulanan')->comment('Frekuensi update data');
            $table->boolean('is_active')->default(true)->comment('Status aktif indikator');
            $table->timestamps();

            // Indexes
            $table->index('kode');
            $table->index('kategori');
            $table->index('api_var_id');
            $table->index('is_active');
            $table->index(['kategori', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('indikator');
    }
};
