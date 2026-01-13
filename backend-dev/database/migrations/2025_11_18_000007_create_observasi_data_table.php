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
        Schema::create('observasi_data', function (Blueprint $table) {
            $table->id();

            // Foreign keys - relasi ke tabel master
            $table->foreignId('indikator_id')->constrained('indikator')->cascadeOnDelete()->comment('ID indikator');
            $table->foreignId('wilayah_id')->constrained('wilayah')->cascadeOnDelete()->comment('ID wilayah');
            $table->foreignId('periode_id')->constrained('periode')->cascadeOnDelete()->comment('ID periode');
            $table->foreignId('kategori_dimensi_id')->nullable()->constrained('kategori_dimensi')->nullOnDelete()->comment('ID kategori dimensi (untuk data breakdown)');

            // Data nilai
            $table->decimal('nilai', 15, 4)->comment('Nilai data observasi');
            $table->string('satuan', 50)->nullable()->comment('Satuan nilai');

            // Vervar value (untuk data dengan dimensional breakdown)
            $table->string('vervar_value', 20)->nullable()->comment('Nilai vervar untuk data dengan breakdown');

            // Metadata & tracking
            $table->json('metadata_json')->nullable()->comment('Metadata tambahan dari API');
            $table->string('sumber_data', 100)->default('BPS API')->comment('Sumber data');
            $table->foreignId('api_sync_log_id')->nullable()->constrained('api_sync_logs')->nullOnDelete()->comment('ID log sync terkait');

            $table->timestamps();

            // Unique constraint: satu kombinasi indikator-wilayah-periode-kategori-vervar hanya boleh ada 1 record
            $table->unique(
                ['indikator_id', 'wilayah_id', 'periode_id', 'kategori_dimensi_id', 'vervar_value'],
                'unique_observasi'
            );

            // Indexes untuk performa query
            $table->index('indikator_id');
            $table->index('wilayah_id');
            $table->index('periode_id');
            $table->index('kategori_dimensi_id');
            $table->index('api_sync_log_id');
            $table->index('vervar_value');
            $table->index(['indikator_id', 'wilayah_id', 'periode_id']);
            $table->index(['indikator_id', 'periode_id', 'vervar_value']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('observasi_data');
    }
};
