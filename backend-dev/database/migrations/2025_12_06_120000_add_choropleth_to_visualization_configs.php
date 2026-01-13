<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('visualization_configs')) {
            return;
        }

        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE `visualization_configs` MODIFY `chart_type` ENUM('line','bar','pie','choropleth') NOT NULL COMMENT 'Jenis chart (line, bar, pie, choropleth)'");
        } else {
            Schema::table('visualization_configs', function (Blueprint $table) {
                $table->string('chart_type', 20)
                    ->default('line')
                    ->comment('Jenis chart (line, bar, pie, choropleth)')
                    ->change();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('visualization_configs')) {
            return;
        }

        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE `visualization_configs` MODIFY `chart_type` ENUM('line','bar','pie') NOT NULL COMMENT 'Jenis chart (line, bar, pie)'");
        } else {
            Schema::table('visualization_configs', function (Blueprint $table) {
                $table->string('chart_type', 20)
                    ->default('line')
                    ->comment('Jenis chart (line, bar, pie)')
                    ->change();
            });
        }
    }
};
