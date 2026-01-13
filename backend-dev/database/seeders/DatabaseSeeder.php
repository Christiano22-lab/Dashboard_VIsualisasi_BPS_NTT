<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\BPS\BootstrapService;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // Seed admin accounts (development only)
        $this->call([
            AdminSeeder::class,
        ]);

        // Bootstrap data referensi (production-ready)
        // Menggunakan BootstrapService untuk data real
        $this->command->info('🔄 Bootstrapping data referensi...');

        $bootstrapService = new BootstrapService();

        $bootstrapService->bootstrapWilayahNTT();
        $this->command->info('✅ Wilayah bootstrapped');

        $bootstrapService->bootstrapCoreIndikator();
        $this->command->info('✅ Indikator bootstrapped');

        $bootstrapService->bootstrapPeriodeRange(2020, 2025);
        $this->command->info('✅ Periode bootstrapped');
    }
}
