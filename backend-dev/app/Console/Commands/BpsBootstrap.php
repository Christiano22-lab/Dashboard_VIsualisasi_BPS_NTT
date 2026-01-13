<?php

namespace App\Console\Commands;

use App\Services\BPS\BootstrapService;
use Illuminate\Console\Command;

class BpsBootstrap extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'bps:bootstrap
                            {--wilayah : Bootstrap only wilayah data}
                            {--indikator : Bootstrap only indikator data}
                            {--periode : Bootstrap only periode data}
                            {--all : Bootstrap all data (default)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Bootstrap data referensi BPS (Wilayah, Indikator, Periode)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('========================================');
        $this->info('  BPS Data Bootstrap');
        $this->info('========================================');
        $this->newLine();

        $bootstrapService = new BootstrapService();

        // Check if specific option is selected
        $wilayahOnly = $this->option('wilayah');
        $indikatorOnly = $this->option('indikator');
        $periodeOnly = $this->option('periode');
        $all = $this->option('all') || (!$wilayahOnly && !$indikatorOnly && !$periodeOnly);

        // Bootstrap Wilayah
        if ($all || $wilayahOnly) {
            $this->info('Bootstrapping Wilayah NTT...');
            try {
                $wilayahResult = $bootstrapService->bootstrapWilayahNTT();
                $this->line("   ✅ Created: {$wilayahResult['created']}, Skipped: {$wilayahResult['skipped']}");
            } catch (\Exception $e) {
                $this->error("   ❌ Error: {$e->getMessage()}");
            }
            $this->newLine();
        }

        // Bootstrap Indikator
        if ($all || $indikatorOnly) {
            $this->info('Bootstrapping Core Indikator...');
            try {
                $indikatorResult = $bootstrapService->bootstrapCoreIndikator();
                $this->line("   ✅ Created: {$indikatorResult['created']}, Skipped: {$indikatorResult['skipped']}");
            } catch (\Exception $e) {
                $this->error("   ❌ Error: {$e->getMessage()}");
            }
            $this->newLine();
        }

        // Bootstrap Periode
        if ($all || $periodeOnly) {
            $this->info('Bootstrapping Periode (2020-2025)...');
            try {
                $periodeResult = $bootstrapService->bootstrapPeriodeRange(2020, 2025);
                $this->line("   ✅ Created: {$periodeResult['created']}, Skipped: {$periodeResult['skipped']}");
            } catch (\Exception $e) {
                $this->error("   ❌ Error: {$e->getMessage()}");
            }
            $this->newLine();
        }

        // Verify bootstrap
        $this->info('Verifying Bootstrap Status...');
        try {
            $status = $bootstrapService->verifyBootstrap();
            $this->line("   Wilayah: {$status['wilayah']['total']} records");
            $this->line("   Indikator: {$status['indikator']['total']} records ({$status['indikator']['active']} active)");
            $this->line("   Periode: {$status['periode']['total']} records");
        } catch (\Exception $e) {
            $this->error("   ❌ Error verifying: {$e->getMessage()}");
        }
        $this->newLine();

        $this->info('========================================');
        $this->info('  Bootstrap completed!');
        $this->info('========================================');
        $this->newLine();

        $this->info('💡 Next steps:');
        $this->info('   - Run php artisan bps:test-connection to test BPS API');
        $this->info('   - Use admin panel to sync data from BPS API');
        $this->newLine();

        return 0;
    }
}
