<?php

namespace App\Services;

use App\Models\ObservasiData;
use App\Models\Indikator;
use App\Models\KategoriDimensi;

class ManualDataService
{
    /**
     * Create manual data entry
     *
     * @param array $data
     * @param int $adminId
     * @return ObservasiData
     */
    public function createManualData(array $data, int $adminId): ObservasiData
    {
        // Resolve kategori_dimensi if vervar exists
        $kategoriDimensiId = null;
        if (!empty($data['vervar_value'])) {
            $kategoriDimensiId = $this->resolveKategoriDimensi(
                $data['indikator_id'],
                $data['vervar_value']
            );
        }

        return ObservasiData::create([
            'indikator_id' => $data['indikator_id'],
            'wilayah_id' => $data['wilayah_id'],
            'periode_id' => $data['periode_id'],
            'kategori_dimensi_id' => $kategoriDimensiId,
            'vervar_value' => $data['vervar_value'] ?? null,
            'nilai' => $data['nilai'],
            'satuan' => $data['satuan'] ?? null,
            'sumber_data' => 'Manual Entry',
            'created_by_admin_id' => $adminId,
            'notes' => $data['notes'] ?? null,
            'metadata_json' => json_encode([
                'created_by' => $adminId,
                'created_at' => now()->toIso8601String(),
            ]),
        ]);
    }

    /**
     * Update manual data entry
     *
     * @param int $id
     * @param array $data
     * @return ObservasiData
     */
    public function updateManualData(int $id, array $data): ObservasiData
    {
        $observasiData = ObservasiData::findOrFail($id);

        // Only allow updating manual data
        if (!in_array($observasiData->sumber_data, ['Manual Entry', 'Manual Upload'])) {
            throw new \Exception('Hanya data manual yang dapat diubah');
        }

        // Resolve kategori_dimensi if vervar changed
        $kategoriDimensiId = $observasiData->kategori_dimensi_id;
        if (isset($data['vervar_value']) && $data['vervar_value'] !== $observasiData->vervar_value) {
            $kategoriDimensiId = $this->resolveKategoriDimensi(
                $data['indikator_id'] ?? $observasiData->indikator_id,
                $data['vervar_value']
            );
        }

        $observasiData->update(array_merge($data, [
            'kategori_dimensi_id' => $kategoriDimensiId,
        ]));

        return $observasiData;
    }

    /**
     * Delete manual data entry
     *
     * @param int $id
     * @return bool
     */
    public function deleteManualData(int $id): bool
    {
        $observasiData = ObservasiData::findOrFail($id);

        // Only allow deleting manual data
        if (!in_array($observasiData->sumber_data, ['Manual Entry', 'Manual Upload'])) {
            throw new \Exception('Hanya data manual yang dapat dihapus');
        }

        return $observasiData->delete();
    }

    /**
     * Resolve or create kategori_dimensi for vervar
     *
     * @param int $indikatorId
     * @param string $vervarValue
     * @return int|null
     */
    public function resolveKategoriDimensi(int $indikatorId, string $vervarValue): ?int
    {
        $indikator = Indikator::find($indikatorId);

        if (!$indikator || !$indikator->has_vervar) {
            return null;
        }

        // Get label from vervar_config
        $label = $this->getVervarLabel($indikator, $vervarValue);

        $tipeDimensi = $indikator->kategori . '_breakdown';

        // Cari kategori dimensi yang sudah ada berdasarkan api_vervar_id atau kode
        $kategoriDimensi = KategoriDimensi::where('tipe_dimensi', $tipeDimensi)
            ->where(function ($q) use ($vervarValue) {
                $q->where('api_vervar_id', (string) $vervarValue)
                  ->orWhere('kode', (string) $vervarValue);
            })
            ->first();

        // Jika belum ada, buat baru dengan skema yang konsisten dengan proses sync
        if (!$kategoriDimensi) {
            $kategoriDimensi = KategoriDimensi::create([
                'tipe_dimensi' => $tipeDimensi,
                'kode' => $vervarValue,
                'nama' => $label,
                'api_vervar_id' => (string) $vervarValue,
                'metadata_json' => [
                    'source' => 'manual_entry',
                ],
            ]);
        }

        return $kategoriDimensi->id;
    }

    /**
     * Get vervar label from indikator config
     *
     * @param Indikator $indikator
     * @param string $vervarValue
     * @return string
     */
    protected function getVervarLabel(Indikator $indikator, string $vervarValue): string
    {
        if (!$indikator->vervar_config) {
            return "Vervar {$vervarValue}";
        }

        $vervarConfig = is_string($indikator->vervar_config)
            ? json_decode($indikator->vervar_config, true)
            : $indikator->vervar_config;

        foreach ($vervarConfig as $config) {
            if ($config['id'] == $vervarValue) {
                return $config['label'];
            }
        }

        return "Vervar {$vervarValue}";
    }
}
