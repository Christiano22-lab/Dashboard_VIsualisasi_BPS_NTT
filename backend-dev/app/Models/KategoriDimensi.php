<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KategoriDimensi extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'kategori_dimensi';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'tipe_dimensi',
        'kode',
        'nama',
        'parent_id',
        'urutan',
        'api_vervar_id',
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
            'urutan' => 'integer',
            'metadata_json' => 'array',
        ];
    }

    /**
     * Relationship: Parent kategori
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(KategoriDimensi::class, 'parent_id');
    }

    /**
     * Relationship: Children kategori
     */
    public function children(): HasMany
    {
        return $this->hasMany(KategoriDimensi::class, 'parent_id');
    }

    /**
     * Relationship: Observasi data terkait kategori dimensi ini
     */
    public function observasiData(): HasMany
    {
        return $this->hasMany(ObservasiData::class);
    }

    /**
     * Scope: Filter by tipe dimensi
     */
    public function scopeByTipe($query, string $tipe)
    {
        return $query->where('tipe_dimensi', $tipe);
    }

    /**
     * Scope: Filter by vervar ID
     */
    public function scopeByVervarId($query, string $vervarId)
    {
        return $query->where('api_vervar_id', $vervarId);
    }

    /**
     * Scope: Order by urutan
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('urutan');
    }

    /**
     * Scope: Get root categories (no parent)
     */
    public function scopeRootCategories($query)
    {
        return $query->whereNull('parent_id');
    }

    /**
     * Get full path from root to this category
     */
    public function getFullPathAttribute(): string
    {
        $path = [$this->nama];
        $parent = $this->parent;

        while ($parent) {
            array_unshift($path, $parent->nama);
            $parent = $parent->parent;
        }

        return implode(' > ', $path);
    }
}
