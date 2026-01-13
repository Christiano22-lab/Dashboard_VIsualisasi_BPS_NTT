<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisualizationConfig extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'visualization_configs';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'indikator_id',
        'chart_type',
        'title',
        'interpretation',
        'config_json',
        'is_active',
        'display_order',
        'created_by_admin_id',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'config_json' => 'array',
            'display_order' => 'integer',
        ];
    }

    /**
     * Relationship: Indikator yang dikonfigurasi
     */
    public function indikator(): BelongsTo
    {
        return $this->belongsTo(Indikator::class);
    }

    /**
     * Relationship: Admin yang membuat config
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by_admin_id');
    }

    /**
     * Scope: Filter hanya config aktif
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope: Order by display order
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('display_order', 'asc')
                     ->orderBy('created_at', 'desc');
    }

    /**
     * Scope: Filter by chart type
     */
    public function scopeByChartType($query, string $chartType)
    {
        return $query->where('chart_type', $chartType);
    }

    /**
     * Accessor: Get merged config with defaults
     */
    public function getFullConfigAttribute(): array
    {
        $defaults = $this->getDefaultConfig();
        $custom = $this->config_json ?? [];

        return array_merge($defaults, $custom);
    }

    /**
     * Accessor: Get display title (custom or from indikator)
     */
    public function getDisplayTitleAttribute(): string
    {
        return $this->title ?? $this->indikator->nama ?? 'Chart';
    }

    /**
     * Get default config based on chart type
     */
    protected function getDefaultConfig(): array
    {
        $baseColors = [
            '#003D7A', // BPS Primary Blue
            '#4FC3F7', // Light Blue
            '#4CAF50', // Green
            '#FF9800', // Orange
            '#9C27B0', // Purple
            '#2196F3', // Blue
            '#F44336', // Red
            '#00BCD4', // Cyan
            '#8BC34A', // Light Green
            '#FFC107', // Amber
        ];

        $defaults = [
            'colors' => $baseColors,
            'showLegend' => true,
            'showGrid' => true,
            'responsive' => true,
            'animation' => true,
        ];

        // Chart type specific defaults
        switch ($this->chart_type) {
            case 'line':
                $defaults['showDots'] = true;
                $defaults['smooth'] = true;
                $defaults['xAxisLabel'] = 'Periode';
                $defaults['yAxisLabel'] = $this->indikator->satuan ?? 'Nilai';
                break;

            case 'bar':
                $defaults['barWidth'] = 'auto';
                $defaults['xAxisLabel'] = 'Periode';
                $defaults['yAxisLabel'] = $this->indikator->satuan ?? 'Nilai';
                break;

            case 'pie':
                $defaults['showPercentage'] = true;
                $defaults['showLabels'] = true;
                $defaults['innerRadius'] = 0; // 0 for pie, >0 for donut
                break;

            case 'choropleth':
                $defaults['geojsonPath'] = '/geo/ntt-kabkota.geojson';
                $defaults['kodeKey'] = 'name'; // match GeoJSON properties.name
                $defaults['nameKey'] = 'name';
                $defaults['valueKey'] = 'value';
                $defaults['popupTemplate'] = '<strong>{{nama}}</strong><br>Nilai: {{value}}';
                $defaults['colorRange'] = ['#e0f3ff', '#003D7A'];
                $defaults['showLegend'] = true;
                break;
        }

        return $defaults;
    }

    /**
     * Validation rules for creating/updating
     */
    public static function validationRules($indikatorId = null): array
    {
        $rules = [
            'indikator_id' => ['required', 'exists:indikator,id'],
            'chart_type' => ['required', 'in:line,bar,pie,choropleth'],
            'title' => ['nullable', 'string', 'max:200'],
            'interpretation' => ['nullable', 'string'],
            'config_json' => ['nullable', 'array'],
            'is_active' => ['boolean'],
            'display_order' => ['integer', 'min:0'],
        ];

        // Add unique constraint for indikator_id when creating
        if ($indikatorId) {
            $rules['indikator_id'][] = 'unique:visualization_configs,indikator_id,' . $indikatorId . ',id';
        } else {
            $rules['indikator_id'][] = 'unique:visualization_configs,indikator_id';
        }

        return $rules;
    }
}
