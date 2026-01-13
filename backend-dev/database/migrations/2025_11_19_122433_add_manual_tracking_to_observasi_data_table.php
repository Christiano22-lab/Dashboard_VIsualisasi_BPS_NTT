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
        Schema::table('observasi_data', function (Blueprint $table) {
            $table->foreignId('created_by_admin_id')
                  ->nullable()
                  ->after('api_sync_log_id')
                  ->constrained('admin')
                  ->nullOnDelete()
                  ->comment('Admin yang menginput data manual');

            $table->text('notes')
                  ->nullable()
                  ->after('created_by_admin_id')
                  ->comment('Catatan tambahan untuk data manual');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('observasi_data', function (Blueprint $table) {
            $table->dropForeign(['created_by_admin_id']);
            $table->dropColumn(['created_by_admin_id', 'notes']);
        });
    }
};
