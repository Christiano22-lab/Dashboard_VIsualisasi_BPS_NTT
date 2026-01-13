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
        Schema::create('visualization_configs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('indikator_id')->unique()->comment('FK ke tabel indikator (one-to-one)');

            // Konfigurasi visualisasi
            $table->enum('chart_type', ['line', 'bar', 'pie', 'choropleth'])->comment('Jenis chart (line, bar, pie, choropleth)');
            $table->string('title', 200)->nullable()->comment('Judul custom chart (default: nama indikator)');
            $table->text('interpretation')->nullable()->comment('Interpretasi data untuk membantu user memahami visualisasi');

            // Konfigurasi tampilan (JSON)
            $table->json('config_json')->nullable()->comment('Konfigurasi detail: colors, legend, axis labels, dll');

            // Status & metadata
            $table->boolean('is_active')->default(true)->comment('Status aktif visualisasi');
            $table->integer('display_order')->default(0)->comment('Urutan tampilan di dashboard publik');
            $table->unsignedBigInteger('created_by_admin_id')->nullable()->comment('Admin yang membuat config');

            $table->timestamps();

            // Foreign keys
            $table->foreign('indikator_id')
                  ->references('id')
                  ->on('indikator')
                  ->onDelete('cascade')
                  ->onUpdate('cascade');

            $table->foreign('created_by_admin_id')
                  ->references('id')
                  ->on('admin')
                  ->onDelete('set null')
                  ->onUpdate('cascade');

            // Indexes
            $table->index('is_active');
            $table->index('display_order');
            $table->index(['is_active', 'display_order']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('visualization_configs');
    }
};
