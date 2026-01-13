<?php

namespace App\Services;

use App\Models\Indikator;
use Illuminate\Support\Collection;

class IndikatorService
{
    /**
     * Get all active indicators
     *
     * @return Collection
     */
    public function getAllIndikators(): Collection
    {
        return Indikator::where('is_active', true)
                        ->select('id', 'kode', 'nama', 'kategori', 'satuan', 'has_vervar', 'vervar_config')
                        ->orderBy('nama')
                        ->get();
    }

    /**
     * Create a new indicator
     *
     * @param array $data
     * @return Indikator
     */
    public function createIndikator(array $data): Indikator
    {
        return Indikator::create([
            'kode' => $data['kode'],
            'nama' => $data['nama'],
            'kategori' => $data['kategori'],
            'satuan' => $data['satuan'] ?? null,
            'deskripsi' => $data['deskripsi'] ?? null,
            'has_vervar' => $data['has_vervar'] ?? false,
            'vervar_config' => null, // Can be updated later via Konfigurasi Visualisasi
            'api_var_id' => null,    // Manual indicator, no API mapping
            'api_domain' => null,
            'api_endpoint_template' => null,
            'update_frequency' => 'bulanan', // Default frequency
            'is_active' => true,
        ]);
    }

    /**
     * Update an existing indicator
     *
     * @param int $id
     * @param array $data
     * @return Indikator
     */
    public function updateIndikator(int $id, array $data): Indikator
    {
        $indikator = Indikator::findOrFail($id);
        $indikator->update($data);

        return $indikator;
    }

    /**
     * Get indicator by code
     *
     * @param string $kode
     * @return Indikator|null
     */
    public function getByKode(string $kode): ?Indikator
    {
        return Indikator::where('kode', $kode)->first();
    }
}
