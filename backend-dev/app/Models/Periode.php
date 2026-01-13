<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Periode extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'periode';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'tipe',
        'tahun',
        'bulan',
        'triwulan',
        'label',
        'sort_order',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tahun' => 'integer',
            'bulan' => 'integer',
            'triwulan' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Relationship: Observasi data terkait periode ini
     */
    public function observasiData(): HasMany
    {
        return $this->hasMany(ObservasiData::class);
    }

    /**
     * Scope: Filter periode bulanan
     */
    public function scopeBulanan($query)
    {
        return $query->where('tipe', 'bulanan');
    }

    /**
     * Scope: Filter periode triwulanan
     */
    public function scopeTriwulanan($query)
    {
        return $query->where('tipe', 'triwulanan');
    }

    /**
     * Scope: Filter periode tahunan
     */
    public function scopeTahunan($query)
    {
        return $query->where('tipe', 'tahunan');
    }

    /**
     * Scope: Filter by tahun
     */
    public function scopeByTahun($query, int $tahun)
    {
        return $query->where('tahun', $tahun);
    }

    /**
     * Scope: Filter by range tahun
     */
    public function scopeByTahunRange($query, int $startYear, int $endYear)
    {
        return $query->whereBetween('tahun', [$startYear, $endYear]);
    }

    /**
     * Scope: Order by sort_order
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order');
    }

    /**
     * Accessor: Get formatted label
     * Contoh: "Januari 2025", "Triwulan 1 2025", "2025"
     */
    public function getFormattedLabelAttribute(): string
    {
        return $this->label;
    }

    /**
     * Static method: Generate sort order
     * Format: YYYYMMTT (Tahun + Bulan/00 + Triwulan/00)
     */
    public static function generateSortOrder(string $tipe, int $tahun, ?int $bulan = null, ?int $triwulan = null): int
    {
        $bulanPart = $bulan ?? 0;
        $triwulanPart = $triwulan ?? 0;

        return ($tahun * 10000) + ($bulanPart * 100) + $triwulanPart;
    }
}
