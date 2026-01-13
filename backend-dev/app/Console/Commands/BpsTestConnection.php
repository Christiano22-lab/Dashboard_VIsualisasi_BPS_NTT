<?php

namespace App\Console\Commands;

use App\Services\BPS\BpsApiService;
use Illuminate\Console\Command;

class BpsTestConnection extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'bps:test-connection {--tahun=2025}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Test koneksi ke BPS API dan tampilkan response detail';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('========================================');
        $this->info('  BPS API Connection Test');
        $this->info('========================================');
        $this->newLine();

        // Check API Key
        $apiKey = config('bps.api_key');
        if (empty($apiKey)) {
            $this->error('❌ API Key tidak ditemukan di config!');
            $this->info('   Pastikan BPS_API_KEY sudah diset di .env');
            return 1;
        }

        $this->info("✅ API Key configured: " . substr($apiKey, 0, 10) . '...');
        $this->info("🌐 Base URL: " . config('bps.api_base_url'));
        $this->info("📍 Domain: " . config('bps.default_domain') . ' (NTT)');
        $this->newLine();

        // Initialize service
        $this->info('🔄 Initializing BPS API Service...');
        $apiService = new BpsApiService();

        // Build test endpoint
        $tahunMasehi = (int) $this->option('tahun');
        $tahunBps = BpsApiService::convertTahunToBps($tahunMasehi);

        $this->info("📅 Testing dengan tahun: {$tahunMasehi} (BPS: {$tahunBps})");
        $this->newLine();

        // Test request
        $this->info('🚀 Sending request to BPS API...');
        $this->info('   Endpoint: /list/model/data/lang/ind/domain/5300/var/1521/th/' . $tahunBps);
        $this->newLine();

        try {
            $response = $apiService->fetchVariableData('5300', 1521, $tahunBps);

            $this->info('✅ SUCCESS! Response received');
            $this->newLine();

            // Display response structure
            $this->info('📊 Response Structure:');
            $this->line('   Status: ' . ($response['status'] ?? 'NOT SET'));
            $this->line('   Data Availability: ' . ($response['data-availability'] ?? 'NOT SET'));
            $this->line('   Last Update: ' . ($response['last_update'] ?? 'NOT SET'));
            $this->newLine();

            // Display variable info
            if (isset($response['var'][0])) {
                $var = $response['var'][0];
                $this->info('📈 Variable Info:');
                $this->line('   ID: ' . ($var['val'] ?? 'N/A'));
                $this->line('   Label: ' . ($var['label'] ?? 'N/A'));
                $this->line('   Unit: ' . ($var['unit'] ?? 'N/A'));
                $this->line('   Decimal: ' . ($var['decimal'] ?? 'N/A'));
                $this->newLine();
            }

            // Display datacontent info
            if (isset($response['datacontent'])) {
                $datacount = count($response['datacontent']);
                $this->info("📦 Datacontent: {$datacount} data points");

                // Show first 5 data points
                $this->line('   First 5 data points:');
                $count = 0;
                foreach ($response['datacontent'] as $key => $value) {
                    if ($count >= 5) break;
                    $this->line("      {$key} => {$value}");
                    $count++;
                }
                $this->newLine();
            }

            // Display periode info
            if (isset($response['turtahun'])) {
                $periodeCount = count($response['turtahun']);
                $this->info("📅 Periode: {$periodeCount} periode available");
                $this->newLine();
            }

            // Display vervar info
            if (isset($response['vervar']) && !empty($response['vervar'])) {
                $this->info('🔀 Vervar (Breakdown):');
                foreach ($response['vervar'] as $vervar) {
                    $this->line('   ' . $vervar['val'] . ': ' . $vervar['label']);
                }
                $this->newLine();
            }

            $this->info('========================================');
            $this->info('✅ Test BERHASIL!');
            $this->info('========================================');
            $this->newLine();
            $this->info('💡 Anda sekarang bisa:');
            $this->info('   1. Run bootstrap: php artisan bps:bootstrap');
            $this->info('   2. Sync data via API endpoint');
            $this->newLine();

            return 0;

        } catch (\App\Exceptions\BpsApiException $e) {
            $this->newLine();
            $this->error('========================================');
            $this->error('❌ BPS API Error');
            $this->error('========================================');
            $this->error('Message: ' . $e->getMessage());
            $this->error('Code: ' . $e->getCode());
            $this->error('HTTP Code: ' . $e->getHttpCode());
            $this->error('Endpoint: ' . $e->getEndpoint());
            $this->newLine();

            if ($e->getApiResponse()) {
                $this->warn('API Response:');
                $this->line(json_encode($e->getApiResponse(), JSON_PRETTY_PRINT));
            }

            $this->newLine();
            $this->info('💡 Troubleshooting:');
            $this->info('   1. Pastikan API Key valid');
            $this->info('   2. Check internet connection');
            $this->info('   3. Coba tahun yang berbeda (--tahun=2024)');
            $this->newLine();

            return 1;

        } catch (\Exception $e) {
            $this->newLine();
            $this->error('========================================');
            $this->error('❌ Unexpected Error');
            $this->error('========================================');
            $this->error($e->getMessage());
            $this->error('File: ' . $e->getFile() . ':' . $e->getLine());
            $this->newLine();

            return 1;
        }
    }
}
