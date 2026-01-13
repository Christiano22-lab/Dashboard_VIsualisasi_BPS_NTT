<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Wilayah extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'wilayah';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'kode_bps',
        'nama',
        'tipe',
        'parent_id',
        'metadata_json',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'metadata_json' => 'array',
        ];
    }

    /**
     * Relationship: Parent wilayah (provinsi untuk kab/kota)
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Wilayah::class, 'parent_id');
    }

    /**
     * Relationship: Children wilayah (kab/kota untuk provinsi)
     */
    public function children(): HasMany
    {
        return $this->hasMany(Wilayah::class, 'parent_id');
    }

    /**
     * Relationship: Observasi data terkait wilayah ini
     */
    public function observasiData(): HasMany
    {
        return $this->hasMany(ObservasiData::class);
    }

    /**
     * Scope: Filter hanya provinsi
     */
    public function scopeProvinsi($query)
    {
        return $query->where('tipe', 'provinsi');
    }

    /**
     * Scope: Filter hanya kabupaten/kota
     */
    public function scopeKabupatenKota($query)
    {
        return $query->whereIn('tipe', ['kabupaten', 'kota']);
    }

    /**
     * Scope: Filter by parent
     */
    public function scopeByParent($query, $parentId)
    {
        return $query->where('parent_id', $parentId);
    }

    /**
     * Accessor: Get full hierarchy name (contoh: "Nusa Tenggara Timur - Kota Kupang")
     */
    public function getFullHierarchyNameAttribute(): string
    {
        if ($this->parent) {
            return $this->parent->nama . ' - ' . $this->nama;
        }
        return $this->nama;
    }
}
