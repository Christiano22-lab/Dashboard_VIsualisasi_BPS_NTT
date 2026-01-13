<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApiBpsConfig extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'api_bps_config';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'indikator_id',
        'api_url_template',
        'api_parameters',
        'response_mapping',
        'vervar_mapping',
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
            'api_parameters' => 'array',
            'response_mapping' => 'array',
            'vervar_mapping' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Relationship: Indikator yang terkait dengan config ini
     */
    public function indikator(): BelongsTo
    {
        return $this->belongsTo(Indikator::class);
    }

    /**
     * Scope: Filter hanya config aktif
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Build URL dengan mengganti placeholder
     *
     * Contoh template: "/list/model/data/lang/ind/domain/{domain}/var/{var}/th/{tahun}/key/{key}"
     * Params: ['domain' => '5300', 'var' => '1487', 'tahun' => '125']
     */
    public function buildUrl(array $params): string
    {
        $url = $this->api_url_template;

        foreach ($params as $key => $value) {
            $url = str_replace('{' . $key . '}', $value, $url);
        }

        return $url;
    }

    /**
     * Get merged parameters (config parameters + runtime parameters)
     */
    public function getMergedParameters(array $runtimeParams = []): array
    {
        $configParams = $this->api_parameters ?? [];
        return array_merge($configParams, $runtimeParams);
    }
}
