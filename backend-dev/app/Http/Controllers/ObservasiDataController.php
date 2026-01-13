<?php

namespace App\Http\Controllers;

use App\Models\Indikator;
use App\Models\ObservasiData;
use App\Models\VisualizationConfig;
use App\Models\Wilayah;
use App\Models\KategoriDimensi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ObservasiDataController extends Controller
{
    /**
     * Get observasi data by indikator kode
     *
     * @param Request $request
     * @param string $kodeIndikator
     * @return JsonResponse
     */
    public function getByIndikator(Request $request, string $kodeIndikator): JsonResponse
    {
        try {
            // Validate indikator exists
            $indikator = Indikator::where('kode', $kodeIndikator)->firstOrFail();

            $query = ObservasiData::with(['periode', 'wilayah', 'kategoriDimensi'])
                ->where('indikator_id', $indikator->id);

            // Filter by tahun
            if ($request->has('tahun')) {
                $query->byTahun($request->tahun);
            }

            // Filter by wilayah kode
            if ($request->has('wilayah_kode')) {
                $query->byWilayahKode($request->wilayah_kode);
            }

            // Filter by vervar
            if ($request->has('vervar')) {
                $query->byVervar($request->vervar);
            }

            // Filter by periode tipe (manual only, no automatic filtering)
            if ($request->has('periode_tipe')) {
                $query->whereHas('periode', function ($q) use ($request) {
                    $q->where('tipe', $request->periode_tipe);
                });
            }

            // Order by periode
            $query->orderedByPeriode('asc');

            // Limit if specified
            if ($request->has('limit')) {
                $query->limit($request->limit);
            }

            $data = $query->get();

            // Format untuk charting
            $formatted = $data->map(function ($item) {
                return [
                    'id' => $item->id,
                    'nilai' => $item->nilai,
                    'satuan' => $item->satuan,
                    'periode' => [
                        'tipe' => $item->periode->tipe,
                        'tahun' => $item->periode->tahun,
                        'bulan' => $item->periode->bulan,
                        'triwulan' => $item->periode->triwulan,
                        'label' => $item->periode->label,
                    ],
                    'wilayah' => [
                        'kode_bps' => $item->wilayah->kode_bps,
                        'nama' => $item->wilayah->nama,
                        'tipe' => $item->wilayah->tipe,
                    ],
                    'kategori_dimensi' => $item->kategoriDimensi ? [
                        'kode' => $item->kategoriDimensi->kode,
                        'nama' => $item->kategoriDimensi->nama,
                    ] : null,
                    'vervar_value' => $item->vervar_value,
                ];
            });

            return response()->json([
                'success' => true,
                'message' => 'Data berhasil diambil',
                'data' => $formatted,
                'metadata' => [
                    'indikator' => [
                        'kode' => $indikator->kode,
                        'nama' => $indikator->nama,
                        'kategori' => $indikator->kategori,
                        'satuan' => $indikator->satuan,
                    ],
                    'count' => $formatted->count(),
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get observasi data failed', [
                'kode_indikator' => $kodeIndikator,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get latest data point untuk indikator
     *
     * @param string $kodeIndikator
     * @return JsonResponse
     */
    public function getLatest(string $kodeIndikator): JsonResponse
    {
        try {
            $indikator = Indikator::where('kode', $kodeIndikator)->firstOrFail();

            $latestQuery = ObservasiData::with(['periode', 'wilayah', 'kategoriDimensi'])
                ->where('indikator_id', $indikator->id);

            // Khusus indikator NTP, ambil vervar "Nilai Tukar Petani" (id = 3) agar KPI tidak mengambil indeks lain
            if ($indikator->kode === 'ntp' && $indikator->has_vervar) {
                $latestQuery->where('vervar_value', '3');
            }

            $latestData = $latestQuery->latestData()->first();

            // Fallback: jika filter vervar di atas tidak menemukan data (misal data belum ada), ambil entri terbaru apa saja
            if (!$latestData) {
                $latestData = ObservasiData::with(['periode', 'wilayah', 'kategoriDimensi'])
                    ->where('indikator_id', $indikator->id)
                    ->latestData()
                    ->first();
            }

            if (!$latestData) {
                return response()->json([
                    'success' => false,
                    'message' => 'Belum ada data untuk indikator ini',
                    'data' => null,
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Data terbaru berhasil diambil',
                'data' => [
                    'id' => $latestData->id,
                    'nilai' => $latestData->nilai,
                    'satuan' => $latestData->satuan,
                    'formatted_value' => $latestData->formatted_value,
                    'periode' => [
                        'label' => $latestData->periode->label,
                        'tahun' => $latestData->periode->tahun,
                    ],
                    'wilayah' => [
                        'nama' => $latestData->wilayah->nama,
                    ],
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get latest data failed', [
                'kode_indikator' => $kodeIndikator,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get time series data untuk charting
     *
     * @param Request $request
     * @param string $kodeIndikator
     * @return JsonResponse
     */
    public function getTimeSeries(Request $request, string $kodeIndikator): JsonResponse
    {
        try {
            $wilayahKode = $request->input('wilayah_kode', config('bps.default_domain'));
            $vervarValue = $request->input('vervar');

            $data = ObservasiData::timeSeries($kodeIndikator, $wilayahKode, $vervarValue)->get();

            if ($data->isEmpty()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data tidak ditemukan',
                    'data' => null,
                ], 404);
            }

            // Format untuk charting library (label-value pairs)
            $chartData = [
                'labels' => $data->pluck('periode.label')->toArray(),
                'values' => $data->pluck('nilai')->toArray(),
                'datasets' => [[
                    'label' => $data->first()->indikator->nama,
                    'data' => $data->pluck('nilai')->toArray(),
                ]],
            ];

            return response()->json([
                'success' => true,
                'message' => 'Time series data berhasil diambil',
                'data' => $chartData,
                'metadata' => [
                    'indikator' => [
                        'kode' => $data->first()->indikator->kode,
                        'nama' => $data->first()->indikator->nama,
                        'satuan' => $data->first()->indikator->satuan,
                    ],
                    'wilayah' => [
                        'kode' => $data->first()->wilayah->kode_bps,
                        'nama' => $data->first()->wilayah->nama,
                    ],
                    'count' => $data->count(),
                ],
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get time series failed', [
                'kode_indikator' => $kodeIndikator,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get list visualizations yang aktif untuk dashboard publik
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function getVisualizations(Request $request): JsonResponse
    {
        try {
            $query = VisualizationConfig::with(['indikator'])
                ->active()
                ->whereHas('indikator', function ($q) {
                    $q->where('is_active', true);
                })
                ->ordered();

            // Filter by kategori if specified
            if ($request->has('kategori')) {
                $query->whereHas('indikator', function ($q) use ($request) {
                    $q->where('kategori', $request->kategori);
                });
            }

            // Filter by chart type if specified
            if ($request->has('chart_type')) {
                $query->where('chart_type', $request->chart_type);
            }

            $configs = $query->get();

            $visualizations = $configs->map(function ($config) {
                return [
                    'id' => $config->id,
                    'chart_type' => $config->chart_type,
                    'title' => $config->display_title,
                    'interpretation' => $config->interpretation,
                    'indikator' => [
                        'id' => $config->indikator->id,
                        'kode' => $config->indikator->kode,
                        'nama' => $config->indikator->nama,
                        'kategori' => $config->indikator->kategori,
                        'satuan' => $config->indikator->satuan,
                        'has_vervar' => $config->indikator->has_vervar,
                        'vervar_config' => $config->indikator->vervar_config,
                    ],
                    'config' => $config->full_config,
                ];
            });

            return response()->json([
                'success' => true,
                'message' => 'Visualizations berhasil diambil',
                'data' => $visualizations,
                'metadata' => [
                    'count' => $visualizations->count(),
                ],
            ], 200);

        } catch (\Exception $e) {
            Log::error('Get visualizations failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Get visualization data untuk specific indikator (config + data siap render)
     *
     * @param Request $request
     * @param string $kodeIndikator
     * @return JsonResponse
     */
    public function getVisualizationData(Request $request, string $kodeIndikator): JsonResponse
    {
        try {
            // Get indikator
            $indikator = Indikator::where('kode', $kodeIndikator)
                ->where('is_active', true)
                ->firstOrFail();

            // Get visualization config
            $config = VisualizationConfig::where('indikator_id', $indikator->id)
                ->where('is_active', true)
                ->first();

            if (!$config) {
                return response()->json([
                    'success' => false,
                    'message' => 'Visualization config belum ada untuk indikator ini',
                    'data' => null,
                ], 404);
            }

            // Get filters
            $wilayahKode = $request->input('wilayah_kode', config('bps.default_domain', '5300'));
            $tahun = $request->input('tahun');
            $periodeTipe = $request->input('periode_tipe');
            $selectedVervar = $request->input('vervar'); // null = all, specific value = filter

            // Query data
            $query = ObservasiData::with(['periode', 'wilayah', 'kategoriDimensi'])
                ->where('indikator_id', $indikator->id);

            $selectedWilayah = Wilayah::where('kode_bps', $wilayahKode)->first();

            // Untuk choropleth:
            // - jika indikator memakai vervar/dimensi (misal kab/kota sebagai dimensi), jangan batasi ke anak wilayah,
            //   agar semua dimensi tetap ikut (data biasanya tersimpan di level provinsi dengan vervar per kab/kota).
            // - jika tidak memakai vervar, tetap pakai anak wilayah (kab/kota) jika ada, supaya peta per kab/kota.
            if ($config->chart_type === 'choropleth') {
                if ($indikator->has_vervar) {
                    // Biarkan tanpa filter wilayah tambahan
                } elseif ($selectedWilayah) {
                    $childIds = $selectedWilayah->children()->pluck('id');

                    if ($childIds->isNotEmpty()) {
                        $query->whereIn('wilayah_id', $childIds);
                    } else {
                        // Fallback jika tidak ada anak wilayah
                        $query->byWilayahKode($wilayahKode);
                    }
                }
            } else {
                // Visualisasi lain tetap pakai satu wilayah
                $query->byWilayahKode($wilayahKode);
            }

            if ($tahun) {
                $query->byTahun($tahun);
            }

            // Apply automatic frequency-based filtering UNLESS periode_tipe is manually specified
            if ($periodeTipe) {
                // Manual override - use specified periode_tipe
                $query->whereHas('periode', function ($q) use ($periodeTipe) {
                    $q->where('tipe', $periodeTipe);
                });
            } else {
                // Automatic filtering based on indikator's update_frequency
                $query->byIndikatorFrequency($indikator);
            }

            // If specific vervar selected, filter by it
            if ($selectedVervar !== null) {
                $query->byVervar($selectedVervar);
            }

            $query->orderedByPeriode('asc');

            $data = $query->get();

            if ($data->isEmpty()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data tidak tersedia untuk visualisasi ini',
                    'data' => null,
                ], 404);
            }

            // Format data untuk charting
            $chartData = $this->formatChartData($data, $indikator, $config->chart_type);

            $wilayahMeta = [
                'kode' => $selectedWilayah->kode_bps ?? $data->first()->wilayah->kode_bps,
                'nama' => $selectedWilayah->nama ?? $data->first()->wilayah->nama,
            ];

            return response()->json([
                'success' => true,
                'message' => 'Visualization data berhasil diambil',
                'data' => [
                    'config' => [
                        'id' => $config->id,
                        'chart_type' => $config->chart_type,
                        'title' => $config->display_title,
                        'interpretation' => $config->interpretation,
                        'config_json' => $config->full_config,
                    ],
                    'indikator' => [
                        'kode' => $indikator->kode,
                        'nama' => $indikator->nama,
                        'kategori' => $indikator->kategori,
                        'satuan' => $indikator->satuan,
                        'has_vervar' => $indikator->has_vervar,
                        'vervar_config' => $indikator->vervar_config,
                    ],
                    'chart_data' => $chartData,
                ],
                'metadata' => [
                    'wilayah' => $wilayahMeta,
                    'count' => $data->count(),
                ],
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Indikator tidak ditemukan atau belum dikonfigurasi',
                'data' => null,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Get visualization data failed', [
                'kode_indikator' => $kodeIndikator,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage(),
                'data' => null,
            ], 500);
        }
    }

    /**
     * Format data untuk charting berdasarkan tipe chart dan vervar
     *
     * @param \Illuminate\Support\Collection $data
     * @param Indikator $indikator
     * @param string $chartType
     * @return array
     */
    private function formatChartData($data, $indikator, $chartType): array
    {
        // Preload kategori dimensi keyed by vervar/api ID for faster matching
        $kategoriByVervarId = $this->getKategoriDimensiMap($indikator);

        // Khusus choropleth: kembalikan data per wilayah untuk peta
        if ($chartType === 'choropleth') {
            return $this->formatChoroplethData($data, $indikator, $kategoriByVervarId);
        }

        // If indikator has vervar, group by vervar untuk multiple series
        if ($indikator->has_vervar) {
            // Group data by vervar
            $grouped = $data->groupBy(function ($item) {
                return $item->kategoriDimensi?->id ?? $item->vervar_value ?? 'unknown';
            });

            $labels = $data->pluck('periode.label')->unique()->values()->toArray();
            $datasets = [];

            foreach ($grouped as $vervarId => $vervarData) {
                $first = $vervarData->first();
                $matchedKategori = $first->kategoriDimensi ?: $kategoriByVervarId->get((string) $first->vervar_value);
                $label = $matchedKategori?->nama
                      ?? $first->vervar_value
                      ?? 'Tidak Diketahui';

                $datasets[] = [
                    'label' => $label,
                    'data' => $vervarData->pluck('nilai')->toArray(),
                    'vervar_id' => $matchedKategori?->id ?? $vervarId,
                ];
            }

            return [
                'labels' => $labels,
                'datasets' => $datasets,
            ];

        } else {
            // Single series data
            $labels = $data->pluck('periode.label')->toArray();
            $values = $data->pluck('nilai')->toArray();

            return [
                'labels' => $labels,
                'datasets' => [[
                    'label' => $indikator->nama,
                    'data' => $values,
                ]],
                'values' => $values, // For backward compatibility
            ];
        }
    }

    /**
     * Format data khusus untuk choropleth (peta) - agregasi per wilayah
     *
     * @param \Illuminate\Support\Collection $data
     * @param Indikator $indikator
     * @return array
     */
    private function formatChoroplethData($data, $indikator, $kategoriByVervarId = []): array
    {
        // Grouping key:
        // - Jika indikator punya vervar/dimensi, gunakan nama dimensi (kab/kota) agar tidak ter-merge ke satu wilayah.
        // - Jika tidak, gunakan kode wilayah seperti biasa.
        $groupedByEntity = $data->groupBy(function ($item) use ($indikator) {
            if ($indikator->has_vervar) {
                return 'dimensi:' . (
                    $item->kategoriDimensi?->nama ??
                    $item->vervar_value ??
                    $item->wilayah?->kode_bps ??
                    'unknown'
                );
            }
            return 'wilayah:' . ($item->wilayah?->kode_bps ?? 'unknown');
        });

        $features = [];
        $labels = [];
        $values = [];

        foreach ($groupedByEntity as $items) {
            // Ambil periode terbaru berdasarkan sort_order
            $latest = $items->sortByDesc(function ($item) {
                return $item->periode?->sort_order ?? 0;
            })->first();

            if (!$latest) {
                continue;
            }

            $value = (float) $latest->nilai;

            $matchedKategori = $latest->kategoriDimensi ?: (
                is_array($kategoriByVervarId)
                    ? ($kategoriByVervarId[(string) $latest->vervar_value] ?? null)
                    : $kategoriByVervarId->get((string) $latest->vervar_value)
            );

            // Join ke GeoJSON menggunakan kategori_dimensi.nama (prioritas), fallback ke vervar_value, lalu nama wilayah
            $joinName = $matchedKategori?->nama
                ?? ($latest->vervar_value
                    ? (
                        is_array($kategoriByVervarId)
                            ? ($kategoriByVervarId[(string) $latest->vervar_value]->nama ?? null)
                            : optional($kategoriByVervarId->get((string) $latest->vervar_value))->nama
                    )
                    : null)
                ?? $latest->wilayah?->nama
                ?? $latest->wilayah?->kode_bps
                ?? 'Wilayah';

            $features[] = [
                'kode_wilayah' => $latest->wilayah?->kode_bps,
                'nama_wilayah' => $latest->wilayah?->nama,
                // Simpan nama gabungan yang akan di-join ke GeoJSON
                'join_name' => $joinName,
                // Simpan juga nama wilayah asli untuk tooltip
                'name' => $joinName,
                'kategori_dimensi_id' => $matchedKategori?->id,
                'kategori_dimensi_kode' => $matchedKategori?->kode,
                'kategori_dimensi_nama' => $matchedKategori?->nama,
                'value' => $value,
                'periode' => $latest->periode?->label,
                'vervar' => $matchedKategori?->nama ?? $latest->vervar_value,
            ];
        }

        $sortedFeatures = collect($features)->sortBy('name')->values()->all();

        $labels = array_map(function ($feature) {
            return $feature['name'] ?? $feature['nama_wilayah'] ?? $feature['kode_wilayah'] ?? 'Wilayah';
        }, $sortedFeatures);

        $values = array_map(function ($feature) {
            return $feature['value'];
        }, $sortedFeatures);

        return [
            'labels' => $labels,
            'datasets' => [[
                'label' => $indikator->nama,
                'data' => $values,
            ]],
            'features' => $sortedFeatures,
            'geojson_path' => '/geo/ntt-kabkota.geojson',
            'value_key' => 'value',
            'kode_key' => 'join_name', // key dalam dataset
            'data_key' => 'join_name', // eksplisit untuk dataset
            'geo_key' => 'name', // key pada GeoJSON
            'name_key' => 'join_name', // ditampilkan di tooltip
            'has_vervar' => $indikator->has_vervar,
        ];
    }

    /**
     * Build lookup map for kategori_dimensi keyed by vervar/api ID or kode.
     * This is used to safely join vervar values from observasi_data ke nama dimensi.
     */
    private function getKategoriDimensiMap(Indikator $indikator)
    {
        if (!$indikator->has_vervar) {
            return collect();
        }

        $tipeDimensi = [
            $indikator->kategori . '_breakdown',
            $indikator->kategori . '_vervar', // fallback untuk entri manual lama
        ];

        return KategoriDimensi::whereIn('tipe_dimensi', $tipeDimensi)
            ->get()
            ->keyBy(function ($item) {
                return (string) ($item->api_vervar_id ?? $item->kode ?? $item->id);
            });
    }
}
