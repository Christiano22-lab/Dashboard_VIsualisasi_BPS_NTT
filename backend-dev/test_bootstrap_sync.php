<?php

require __DIR__ . '/vendor/autoload.php';

use Illuminate\Foundation\Application;
use App\Services\BPS\BootstrapService;
use App\Services\BPS\DataSyncService;
use App\Models\Indikator;

$app = Application::configure(basePath: __DIR__)
    ->withRouting(
        web: __DIR__.'/routes/web.php',
        api: __DIR__.'/routes/api.php',
        commands: __DIR__.'/routes/console.php',
        health: '/up',
    )
    ->create();

$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo "========================================\n";
echo "  TEST BOOTSTRAP & SYNC BPS DATA\n";
echo "========================================\n\n";

// Step 1: Bootstrap
echo "STEP 1: BOOTSTRAP DATA REFERENSI\n";
echo str_repeat("-", 40) . "\n";

$bootstrapService = new BootstrapService();

// Bootstrap Wilayah
echo "📍 Bootstrapping Wilayah NTT...\n";
$wilayahResult = $bootstrapService->bootstrapWilayahNTT();
echo "   Created: {$wilayahResult['created']}, Skipped: {$wilayahResult['skipped']}\n";

// Bootstrap Indikator
echo "📊 Bootstrapping Core Indikator...\n";
$indikatorResult = $bootstrapService->bootstrapCoreIndikator();
echo "   Created: {$indikatorResult['created']}, Skipped: {$indikatorResult['skipped']}\n";

// Bootstrap Periode
echo "📅 Bootstrapping Periode (2020-2025)...\n";
$periodeResult = $bootstrapService->bootstrapPeriodeRange(2020, 2025);
echo "   Created: {$periodeResult['created']}, Skipped: {$periodeResult['skipped']}\n";

// Verify bootstrap
echo "\n📋 Verifying Bootstrap Status...\n";
$status = $bootstrapService->verifyBootstrap();
echo "   Wilayah: {$status['wilayah']['total']} records\n";
echo "   Indikator: {$status['indikator']['total']} records ({$status['indikator']['active']} active)\n";
echo "   Periode: {$status['periode']['total']} records\n";

echo "\n✅ Bootstrap completed!\n\n";

// Step 2: Sync Data
echo "STEP 2: SYNC DATA DARI BPS API\n";
echo str_repeat("-", 40) . "\n";

$dataSyncService = app(DataSyncService::class);

// Get first active indikator
$indikator = Indikator::active()->first();

if ($indikator) {
    echo "🔄 Syncing data for: {$indikator->nama} ({$indikator->kode})\n";
    echo "   API Var ID: {$indikator->api_var_id}\n";
    echo "   Has Vervar: " . ($indikator->has_vervar ? 'Yes' : 'No') . "\n";

    try {
        // Sync data untuk tahun 2025
        $tahun = 2025;
        echo "\n📥 Fetching data for year {$tahun}...\n";

        $syncLog = $dataSyncService->syncIndikator($indikator->id, $tahun);

        echo "\n✅ Sync completed!\n";
        echo "   Status: {$syncLog->sync_status}\n";
        echo "   Records synced: {$syncLog->records_synced}\n";
        echo "   Records failed: {$syncLog->records_failed}\n";
        echo "   Duration: {$syncLog->duration_seconds}s\n";

    } catch (\Exception $e) {
        echo "\n❌ Sync failed: {$e->getMessage()}\n";
        echo "   Code: {$e->getCode()}\n";
    }
} else {
    echo "❌ No active indikator found!\n";
}

echo "\n========================================\n";
echo "  TEST COMPLETED\n";
echo "========================================\n";
