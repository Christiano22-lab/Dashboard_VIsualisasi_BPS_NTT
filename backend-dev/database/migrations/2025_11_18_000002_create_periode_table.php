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
        Schema::create('periode', function (Blueprint $table) {
            $table->id();
            $table->enum('tipe', ['bulanan', 'triwulanan', 'tahunan'])->comment('Tipe periode');
            $table->year('tahun')->comment('Tahun periode');
            $table->tinyInteger('bulan')->nullable()->comment('Bulan (1-12) untuk periode bulanan');
            $table->tinyInteger('triwulan')->nullable()->comment('Triwulan (1-4) untuk periode triwulanan');
            $table->string('label', 50)->comment('Label periode yang mudah dibaca');
            $table->integer('sort_order')->comment('Urutan sorting untuk query');
            $table->timestamps();

            // Unique constraint: kombinasi tipe, tahun, bulan, triwulan harus unique
            $table->unique(['tipe', 'tahun', 'bulan', 'triwulan'], 'unique_periode');

            // Indexes
            $table->index('tipe');
            $table->index('tahun');
            $table->index(['tahun', 'bulan']);
            $table->index(['tahun', 'triwulan']);
            $table->index('sort_order');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('periode');
    }
};
