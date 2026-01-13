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
        Schema::table('indikator', function (Blueprint $table) {
            // Make API fields nullable for manual indicators
            $table->string('api_var_id', 20)->nullable()->change();
            $table->string('api_domain', 20)->nullable()->change();
            $table->string('api_endpoint_template', 500)->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('indikator', function (Blueprint $table) {
            // Revert to NOT NULL
            $table->string('api_var_id', 20)->nullable(false)->change();
            $table->string('api_domain', 20)->default('5300')->nullable(false)->change();
            $table->string('api_endpoint_template', 500)->nullable(false)->change();
        });
    }
};
