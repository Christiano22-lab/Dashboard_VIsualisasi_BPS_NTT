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
        Schema::create('wilayah', function (Blueprint $table) {
            $table->id();
            $table->string('kode_bps', 10)->unique()->comment('Kode wilayah BPS');
            $table->string('nama', 100)->comment('Nama wilayah');
            $table->enum('tipe', ['provinsi', 'kabupaten', 'kota'])->comment('Tipe wilayah');
            $table->foreignId('parent_id')->nullable()->constrained('wilayah')->cascadeOnDelete()->comment('ID wilayah induk (provinsi untuk kab/kota)');
            $table->json('metadata_json')->nullable()->comment('Metadata tambahan dari BPS');
            $table->timestamps();

            // Indexes
            $table->index('kode_bps');
            $table->index('tipe');
            $table->index('parent_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wilayah');
    }
};
