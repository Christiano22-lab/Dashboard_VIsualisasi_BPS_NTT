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
        Schema::create('api_bps_config', function (Blueprint $table) {
            $table->id();
            $table->foreignId('indikator_id')->constrained('indikator')->cascadeOnDelete()->comment('ID indikator terkait');
            $table->string('api_url_template', 500)->comment('Template URL API dengan placeholder');
            $table->json('api_parameters')->nullable()->comment('Parameter tambahan untuk API call');
            $table->json('response_mapping')->nullable()->comment('Mapping field response ke struktur database');
            $table->json('vervar_mapping')->nullable()->comment('Mapping vervar ID ke kategori dimensi jika applicable');
            $table->boolean('is_active')->default(true)->comment('Status aktif config');
            $table->timestamps();

            // Indexes
            $table->index('indikator_id');
            $table->index('is_active');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('api_bps_config');
    }
};
