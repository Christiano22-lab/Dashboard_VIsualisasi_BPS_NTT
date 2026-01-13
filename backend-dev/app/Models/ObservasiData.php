<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ObservasiData extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'observasi_data';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'indikator_id',
        'wilayah_id',
        'periode_id',
        'kategori_dimensi_id',
        'nilai',
        'satuan',
        'vervar_value',
        'metadata_json',
        'sumber_data',
        'api_sync_log_id',
        'created_by_admin_id',
        'notes',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'nilai' => 'decimal:4',
            'metadata_json' => 'array',
        ];
    }

    /**
     * Relationship: Indikator
     */
    public function indikator(): BelongsTo
    {
        return $this->belongsTo(Indikator::class);
    }

    /**
     * Relationship: Wilayah
     */
    public function wilayah(): BelongsTo
    {
        return $this->belongsTo(Wilayah::class);
    }

    /**
     * Relationship: Periode
     */
    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class);
    }

    /**
     * Relationship: Kategori Dimensi (nullable)
     */
    public function kategoriDimensi(): BelongsTo
    {
        return $this->belongsTo(KategoriDimensi::class);
    }

    /**
     * Relationship: API Sync Log (nullable)
     */
    public function apiSyncLog(): BelongsTo
    {
        return $this->belongsTo(ApiSyncLog::class);
    }

    /**
     * Scope: Filter by indikator
     */
    public function scopeByIndikator($query, int $indikatorId)
    {
        return $query->where('indikator_id', $indikatorId);
    }

    /**
     * Scope: Filter by indikator kode
     */
    public function scopeByIndikatorKode($query, string $kode)
    {
        return $query->whereHas('indikator', function ($q) use ($kode) {
            $q->where('kode', $kode);
        });
    }

    /**
     * Scope: Filter by wilayah
     */
    public function scopeByWilayah($query, int $wilayahId)
    {
        return $query->where('wilayah_id', $wilayahId);
    }

    /**
     * Scope: Filter by wilayah kode BPS
     */
    public function scopeByWilayahKode($query, string $kodeBps)
    {
        return $query->whereHas('wilayah', function ($q) use ($kodeBps) {
            $q->where('kode_bps', $kodeBps);
        });
    }

    /**
     * Scope: Filter by periode
     */
    public function scopeByPeriode($query, int $periodeId)
    {
        return $query->where('periode_id', $periodeId);
    }

    /**
     * Scope: Filter by tahun
     */
    public function scopeByTahun($query, int $tahun)
    {
        return $query->whereHas('periode', function ($q) use ($tahun) {
            $q->where('tahun', $tahun);
        });
    }

    /**
     * Scope: Filter by kategori dimensi
     */
    public function scopeByKategoriDimensi($query, int $kategoriDimensiId)
    {
        return $query->where('kategori_dimensi_id', $kategoriDimensiId);
    }

    /**
     * Scope: Filter by vervar value
     */
    public function scopeByVervar($query, string $vervarValue)
    {
        return $query->where('vervar_value', $vervarValue);
    }

    /**
     * Scope: Filter observasi data by indikator's update frequency
     * Maps update_frequency to periode.tipe automatically
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param Indikator $indikator
     * @return \Illuminate\Database\Eloquent\Builder
     */
    public function scopeByIndikatorFrequency($query, $indikator)
    {
        // Skip filtering if no update_frequency is set
        if (!$indikator->update_frequency) {
            return $query;
        }

        // Map update_frequency to periode.tipe
        $periodeTipe = $this->mapFrequencyToPeriodeTipe($indikator->update_frequency);

        // If no valid mapping (e.g., 'harian'), return query unfiltered
        if (!$periodeTipe) {
            return $query;
        }

        // Apply periode tipe filter
        return $query->whereHas('periode', function ($q) use ($periodeTipe) {
            $q->where('tipe', $periodeTipe);
        });
    }

    /**
     * Map indikator update_frequency to periode tipe
     *
     * @param string $frequency
     * @return string|null
     */
    protected function mapFrequencyToPeriodeTipe(string $frequency): ?string
    {
        $mapping = [
            'bulanan' => 'bulanan',
            'triwulanan' => 'triwulanan',
            'tahunan' => 'tahunan',
            // 'harian' has no corresponding periode.tipe, returns null
        ];

        return $mapping[$frequency] ?? null;
    }

    /**
     * Scope: Get latest data (by periode sort_order)
     */
    public function scopeLatestData($query)
    {
        return $query->join('periode', 'observasi_data.periode_id', '=', 'periode.id')
            ->orderBy('periode.sort_order', 'desc')
            ->select('observasi_data.*');
    }

    /**
     * Scope: Order by periode
     */
    public function scopeOrderedByPeriode($query, string $direction = 'asc')
    {
        return $query->join('periode', 'observasi_data.periode_id', '=', 'periode.id')
            ->orderBy('periode.sort_order', $direction)
            ->select('observasi_data.*');
    }

    /**
     * Scope: Filter time series data (untuk charting)
     */
    public function scopeTimeSeries($query, string $indikatorKode, string $wilayahKode, ?string $vervarValue = null)
    {
        // Get indikator for frequency filtering
        $indikator = Indikator::where('kode', $indikatorKode)->first();

        return $query->byIndikatorKode($indikatorKode)
            ->byWilayahKode($wilayahKode)
            ->when($indikator, function ($q) use ($indikator) {
                $q->byIndikatorFrequency($indikator);
            })
            ->when($vervarValue, function ($q) use ($vervarValue) {
                $q->byVervar($vervarValue);
            })
            ->with(['periode', 'indikator', 'wilayah'])
            ->orderedByPeriode();
    }

    /**
     * Get formatted value dengan satuan
     */
    public function getFormattedValueAttribute(): string
    {
        $formatted = number_format($this->nilai, 2, ',', '.');
        return $this->satuan ? "{$formatted} {$this->satuan}" : $formatted;
    }
}
