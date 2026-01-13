<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Indikator extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'indikator';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'kode',
        'nama',
        'kategori',
        'deskripsi',
        'satuan',
        'api_var_id',
        'api_domain',
        'api_endpoint_template',
        'has_vervar',
        'vervar_config',
        'update_frequency',
        'is_active',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'has_vervar' => 'boolean',
            'is_active' => 'boolean',
            'vervar_config' => 'array',
        ];
    }

    /**
     * Relationship: Observasi data terkait indikator ini
     */
    public function observasiData(): HasMany
    {
        return $this->hasMany(ObservasiData::class);
    }

    /**
     * Relationship: API BPS config untuk indikator ini
     */
    public function apiBpsConfig(): HasOne
    {
        return $this->hasOne(ApiBpsConfig::class);
    }

    /**
     * Relationship: API sync logs untuk indikator ini
     */
    public function apiSyncLogs(): HasMany
    {
        return $this->hasMany(ApiSyncLog::class);
    }

    /**
     * Relationship: Visualization config untuk indikator ini
     */
    public function visualizationConfig(): HasOne
    {
        return $this->hasOne(VisualizationConfig::class);
    }

    /**
     * Scope: Filter hanya indikator aktif
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope: Filter by kategori
     */
    public function scopeByKategori($query, string $kategori)
    {
        return $query->where('kategori', $kategori);
    }

    /**
     * Scope: Filter indikator dengan vervar
     */
    public function scopeHasVervar($query)
    {
        return $query->where('has_vervar', true);
    }

    /**
     * Scope: Filter by update frequency
     */
    public function scopeByFrequency($query, string $frequency)
    {
        return $query->where('update_frequency', $frequency);
    }

    /**
     * Accessor: Check if indikator needs dimensional data (kategori_dimensi)
     */
    public function getNeedsDimensionalDataAttribute(): bool
    {
        return $this->has_vervar && !empty($this->vervar_config);
    }

    /**
     * Get latest sync log
     */
    public function getLatestSyncLog()
    {
        return $this->apiSyncLogs()
            ->latest('started_at')
            ->first();
    }

    /**
     * Get successful sync count
     */
    public function getSuccessfulSyncCount(): int
    {
        return $this->apiSyncLogs()
            ->where('sync_status', 'success')
            ->count();
    }
}
