<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // First, clean up any existing duplicates
        // This finds and removes duplicate records, keeping only the most recent one
        DB::statement("
            DELETE od1 FROM observasi_data od1
            INNER JOIN observasi_data od2
            WHERE od1.id < od2.id
                AND od1.indikator_id = od2.indikator_id
                AND od1.wilayah_id = od2.wilayah_id
                AND od1.periode_id = od2.periode_id
                AND (od1.kategori_dimensi_id = od2.kategori_dimensi_id OR (od1.kategori_dimensi_id IS NULL AND od2.kategori_dimensi_id IS NULL))
                AND (od1.vervar_value = od2.vervar_value OR (od1.vervar_value IS NULL AND od2.vervar_value IS NULL))
        ");

        Schema::table('observasi_data', function (Blueprint $table) {
            // Add composite index for better query performance
            // This helps with the upsert queries that check for existing records
            $table->index(
                ['indikator_id', 'wilayah_id', 'periode_id', 'kategori_dimensi_id', 'vervar_value'],
                'idx_observasi_data_lookup'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('observasi_data', function (Blueprint $table) {
            $table->dropIndex('idx_observasi_data_lookup');
        });
    }
};
