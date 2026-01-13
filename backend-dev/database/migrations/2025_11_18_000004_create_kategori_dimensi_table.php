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
        Schema::create('kategori_dimensi', function (Blueprint $table) {
            $table->id();
            $table->string('tipe_dimensi', 50)->comment('Tipe dimensi (ntp_subsektor, kelompok_pengeluaran, komponen_ipm, dll)');
            $table->string('kode', 50)->comment('Kode kategori');
            $table->string('nama', 200)->comment('Nama kategori');
            $table->foreignId('parent_id')->nullable()->constrained('kategori_dimensi')->cascadeOnDelete()->comment('ID parent kategori untuk hierarki');
            $table->integer('urutan')->default(0)->comment('Urutan tampilan');
            $table->string('api_vervar_id', 20)->nullable()->comment('Vervar ID dari API BPS jika applicable');
            $table->json('metadata_json')->nullable()->comment('Metadata tambahan');
            $table->timestamps();

            // Indexes
            $table->index('tipe_dimensi');
            $table->index('kode');
            $table->index('parent_id');
            $table->index('api_vervar_id');
            $table->index(['tipe_dimensi', 'urutan']);

            // Unique constraint
            $table->unique(['tipe_dimensi', 'kode'], 'unique_kategori');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kategori_dimensi');
    }
};
