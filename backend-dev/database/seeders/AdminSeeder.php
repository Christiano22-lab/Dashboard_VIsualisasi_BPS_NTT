<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        Admin::create([
            'username' => 'admin',
            'email' => 'admin@bps-ntt.go.id',
            'password' => 'password123',
        ]);

        Admin::create([
            'username' => 'crvinanza',
            'email' => 'crvinanza@gmail.com',
            'password' => 'password123',
        ]);
    }
}
