<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApiSyncLog extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'api_sync_logs';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'indikator_id',
        'sync_type',
        'sync_status',
        'tahun',
        'started_at',
        'completed_at',
        'records_synced',
        'records_failed',
        'error_message',
        'request_payload',
        'response_data',
        'duration_seconds',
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
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'records_synced' => 'integer',
            'records_failed' => 'integer',
            'duration_seconds' => 'integer',
            'request_payload' => 'array',
            'response_data' => 'array',
        ];
    }

    /**
     * Relationship: Indikator yang di-sync
     */
    public function indikator(): BelongsTo
    {
        return $this->belongsTo(Indikator::class);
    }

    /**
     * Relationship: Observasi data yang dibuat dari sync ini
     */
    public function observasiData(): HasMany
    {
        return $this->hasMany(ObservasiData::class);
    }

    /**
     * Scope: Filter by sync status
     */
    public function scopeByStatus($query, string $status)
    {
        return $query->where('sync_status', $status);
    }

    /**
     * Scope: Filter hanya sync sukses
     */
    public function scopeSuccess($query)
    {
        return $query->where('sync_status', 'success');
    }

    /**
     * Scope: Filter hanya sync gagal
     */
    public function scopeFailed($query)
    {
        return $query->where('sync_status', 'failed');
    }

    /**
     * Scope: Filter by sync type
     */
    public function scopeByType($query, string $type)
    {
        return $query->where('sync_type', $type);
    }

    /**
     * Scope: Filter by indikator
     */
    public function scopeByIndikator($query, int $indikatorId)
    {
        return $query->where('indikator_id', $indikatorId);
    }

    /**
     * Scope: Filter by tahun
     */
    public function scopeByTahun($query, int $tahun)
    {
        return $query->where('tahun', $tahun);
    }

    /**
     * Scope: Filter sync hari ini
     */
    public function scopeToday($query)
    {
        return $query->whereDate('started_at', today());
    }

    /**
     * Scope: Order by latest
     */
    public function scopeLatest($query)
    {
        return $query->orderBy('started_at', 'desc');
    }

    /**
     * Check if sync is completed (success or failed)
     */
    public function isCompleted(): bool
    {
        return in_array($this->sync_status, ['success', 'failed', 'partial']);
    }

    /**
     * Check if sync is still running
     */
    public function isRunning(): bool
    {
        return in_array($this->sync_status, ['pending', 'running']);
    }

    /**
     * Get success rate percentage
     */
    public function getSuccessRateAttribute(): float
    {
        $total = $this->records_synced + $this->records_failed;
        if ($total === 0) {
            return 0;
        }
        return round(($this->records_synced / $total) * 100, 2);
    }

    /**
     * Get formatted duration
     */
    public function getFormattedDurationAttribute(): string
    {
        if (!$this->duration_seconds) {
            return '-';
        }

        $minutes = floor($this->duration_seconds / 60);
        $seconds = $this->duration_seconds % 60;

        if ($minutes > 0) {
            return "{$minutes} menit {$seconds} detik";
        }

        return "{$seconds} detik";
    }
}
