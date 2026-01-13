<?php

namespace App\Services\BPS;

use App\Exceptions\BpsApiException;
use Illuminate\Support\Facades\Log;

class BpsDataParserService
{
    /**
     * Parse datacontent dari response API BPS
     *
     * @param array $datacontent Array datacontent dari API
     * @param array $metadata Metadata dari response (var, vervar, turtahun, dll)
     * @return array Array of parsed data items
     * @throws BpsApiException
     */
    public function parseDatacontent(array $datacontent, array $metadata): array
    {
        $parsedData = [];
        $varId = $metadata['var_id'] ?? null;
        $hasVervar = isset($metadata['vervar']) && !empty($metadata['vervar']);

        foreach ($datacontent as $key => $value) {
            try {
                $decoded = $this->decodeDatacontentKey($key, $varId, $hasVervar);

                $parsedData[] = [
                    'vervar_value' => $decoded['vervar'],
                    'tahun_bps' => $decoded['tahun'],
                    'periode_value' => $decoded['periode'], // bisa bulan (1-12) atau 13 untuk tahunan
                    'nilai' => $this->normalizeValue($value, $metadata['decimal'] ?? 2),
                    'raw_key' => $key,
                    'raw_value' => $value,
                ];

            } catch (\Exception $e) {
                Log::warning('Failed to parse datacontent key', [
                    'key' => $key,
                    'value' => $value,
                    'error' => $e->getMessage(),
                ]);
                // Skip invalid keys
                continue;
            }
        }

        return $parsedData;
    }

    /**
     * Decode datacontent key dari format BPS
     *
     * Format key bervariasi tergantung apakah ada vervar atau tidak:
     * - Dengan vervar: {vervar}{var}{separator}{tahun}{periode}
     * - Tanpa vervar: {var}{separator}{tahun}{periode}
     *
     * Catatan:
     * - vervar bisa 1-2 digit (untuk 1-23 kabupaten/kota)
     * - var bisa 3-4 digit tergantung indikator
     * - separator selalu 0 (1 digit)
     * - tahun selalu 3 digit (format BPS: 125 = tahun 2025)
     * - periode bisa 1-2 digit (1-13 untuk bulanan/tahunan, atau encoding khusus untuk triwulanan)
     *
     * @param string $key
     * @param int|null $varId
     * @param bool $hasVervar
     * @return array
     * @throws \Exception
     */
    public function decodeDatacontentKey(string $key, ?int $varId = null, bool $hasVervar = false): array
    {
        $vervar = null;
        $var = null;
        $tahun = null;
        $periode = null;

        Log::debug('Parsing datacontent key', [
            'key' => $key,
            'key_length' => strlen($key),
            'expected_var_id' => $varId,
            'has_vervar' => $hasVervar,
        ]);

        if ($hasVervar) {
            // Format: {vervar(1-2)}{var(3-4)}{separator(1)}{tahun(3)}{periode(1-2)}
            // Separator selalu 0

            // Determine varId length
            $varIdStr = (string) $varId;
            $varLength = $varId ? strlen($varIdStr) : 4;

            // Try vervar as 1 digit first
            $vervarLength = 1;
            $vervar = (int) substr($key, 0, $vervarLength);
            $var = (int) substr($key, $vervarLength, $varLength);

            // If parsed var doesn't match expected varId, try vervar as 2 digits
            if ($varId && $var !== (int) $varId) {
                $vervarLength = 2;
                $vervar = (int) substr($key, 0, $vervarLength);
                $var = (int) substr($key, $vervarLength, $varLength);
            }

            // Parse separator, tahun, and periode
            $separatorPos = $vervarLength + $varLength;
            // Skip separator (position separatorPos)
            $tahun = (int) substr($key, $separatorPos + 1, 3);
            $periode = (int) substr($key, $separatorPos + 4);

            Log::debug('Parsed key with vervar', [
                'key' => $key,
                'vervar_length' => $vervarLength,
                'vervar' => $vervar,
                'var_length' => $varLength,
                'var' => $var,
                'separator_pos' => $separatorPos,
                'tahun' => $tahun,
                'periode' => $periode,
            ]);

        } else {
            // Format tanpa vervar: {var(3-4)}{separator(1)}{tahun(3)}{periode(1-2)}

            // Jika varId diketahui, gunakan untuk menentukan panjang var
            if ($varId) {
                $varIdStr = (string) $varId;
                $varLength = strlen($varIdStr);

                $var = (int) substr($key, 0, $varLength);
                // Skip separator
                $tahun = (int) substr($key, $varLength + 1, 3);
                $periode = (int) substr($key, $varLength + 4);
            } else {
                // Fallback: assume var adalah 4 digit
                $var = (int) substr($key, 0, 4);
                // Skip separator di posisi 4
                $tahun = (int) substr($key, 5, 3);
                $periode = (int) substr($key, 8);
            }

            Log::debug('Parsed key without vervar', [
                'key' => $key,
                'var' => $var,
                'tahun' => $tahun,
                'periode' => $periode,
            ]);
        }

        // Validasi tahun
        if ($tahun < 100 || $tahun > 200) {
            throw new \Exception("Invalid tahun: {$tahun} from key: {$key}");
        }

        // Validasi periode - untuk data triwulanan, periode bisa > 13
        // Periode 0 untuk data tahunan akan dikonversi ke 13
        if ($periode === 0) {
            // Periode 0 kemungkinan untuk data tahunan, konversi ke 13
            Log::info('Converting periode 0 to 13 (yearly data)', ['key' => $key]);
            $periode = 13;
        } elseif ($periode < 1 || $periode > 99) {
            // Allow wider range for quarterly data (e.g., 31, 32, 33, 34 for quarters)
            throw new \Exception("Invalid periode: {$periode} from key: {$key}");
        }

        // Optional consistency check (non-fatal): parsed var vs expected varId
        if ($varId && $var !== (int) $varId) {
            Log::warning('Datacontent var mismatch', [
                'key' => $key,
                'parsed_var' => $var,
                'expected_var' => (int) $varId,
            ]);
        }

        return [
            'vervar' => $vervar,
            'var' => $var,
            'tahun' => $tahun,
            'periode' => $periode,
        ];
    }

    /**
     * Extract vervar data dari response
     *
     * @param array $response
     * @return array|null
     */
    public function extractVervarData(array $response): ?array
    {
        if (!isset($response['vervar']) || empty($response['vervar'])) {
            return null;
        }

        $vervarData = [];
        foreach ($response['vervar'] as $vervar) {
            $vervarData[] = [
                'id' => $vervar['val'],
                'label' => $vervar['label'],
            ];
        }

        return $vervarData;
    }

    /**
     * Extract periode data dari turtahun
     *
     * @param array $turtahun
     * @param int $tahunBps Tahun dalam format BPS (125 untuk 2025)
     * @return array
     */
    public function extractPeriodeData(array $turtahun, int $tahunBps): array
    {
        $periodeData = [];
        $tahunMasehi = BpsApiService::convertTahunToMasehi($tahunBps);

        foreach ($turtahun as $periode) {
            $periodeValue = (int) $periode['val'];
            $label = $periode['label'];

            // Tentukan tipe periode
            if ($periodeValue <= 12) {
                $tipe = 'bulanan';
                $bulan = $periodeValue;
                $triwulan = null;
            } elseif ($periodeValue === 13) {
                $tipe = 'tahunan';
                $bulan = null;
                $triwulan = null;
            } else {
                // Skip periode yang tidak dikenali
                continue;
            }

            $periodeData[] = [
                'tipe' => $tipe,
                'tahun' => $tahunMasehi,
                'bulan' => $bulan,
                'triwulan' => $triwulan,
                'label' => $label,
                'periode_value' => $periodeValue,
            ];
        }

        return $periodeData;
    }

    /**
     * Extract variable metadata dari response
     *
     * @param array $response
     * @return array
     * @throws BpsApiException
     */
    public function extractVariableMetadata(array $response): array
    {
        if (!isset($response['var']) || empty($response['var'])) {
            throw BpsApiException::parseError('Variable metadata not found in response', '', $response);
        }

        $var = $response['var'][0];

        return [
            'var_id' => $var['val'],
            'label' => $var['label'],
            'unit' => $var['unit'] ?? '',
            'subject' => $var['subj'] ?? '',
            'definition' => $var['def'] ?? '',
            'decimal' => $var['decimal'] ?? 2,
            'note' => $var['note'] ?? '',
            'vervar' => $this->extractVervarData($response),
        ];
    }

    /**
     * Normalize value sesuai decimal yang ditentukan
     *
     * @param mixed $value
     * @param int $decimal
     * @return float
     */
    public function normalizeValue($value, int $decimal = 2): float
    {
        if ($value === null || $value === '') {
            return 0.0;
        }

        return round((float) $value, $decimal);
    }

    /**
     * Parse full response dari API BPS
     *
     * This is the main entry point yang menggabungkan semua parsing
     *
     * @param array $response
     * @return array
     * @throws BpsApiException
     */
    public function parseFullResponse(array $response): array
    {
        // Extract metadata
        $metadata = $this->extractVariableMetadata($response);

        // Extract periode info
        $tahunData = $response['tahun'][0] ?? null;
        if (!$tahunData) {
            throw BpsApiException::parseError('Tahun data not found in response', '', $response);
        }

        $tahunBps = (int) $tahunData['val'];
        $turtahun = $response['turtahun'] ?? [];

        $periodeData = $this->extractPeriodeData($turtahun, $tahunBps);

        // Parse datacontent
        $datacontent = $response['datacontent'] ?? [];
        $parsedData = $this->parseDatacontent($datacontent, $metadata);

        return [
            'metadata' => $metadata,
            'periode_data' => $periodeData,
            'parsed_data' => $parsedData,
            'tahun_bps' => $tahunBps,
            'tahun_masehi' => BpsApiService::convertTahunToMasehi($tahunBps),
            'last_update' => $response['last_update'] ?? null,
        ];
    }

    /**
     * Get periode type dari periode value
     *
     * @param int $periodeValue
     * @return string
     */
    public function getPeriodeType(int $periodeValue): string
    {
        if ($periodeValue >= 1 && $periodeValue <= 12) {
            return 'bulanan';
        } elseif ($periodeValue === 13) {
            return 'tahunan';
        }

        return 'unknown';
    }

    /**
     * Generate label periode
     *
     * @param string $tipe
     * @param int $tahun
     * @param int|null $bulan
     * @param int|null $triwulan
     * @return string
     */
    public function generatePeriodeLabel(string $tipe, int $tahun, ?int $bulan = null, ?int $triwulan = null): string
    {
        $bulanNames = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ];

        if ($tipe === 'bulanan' && $bulan) {
            return ($bulanNames[$bulan] ?? "Bulan {$bulan}") . " {$tahun}";
        } elseif ($tipe === 'triwulanan' && $triwulan) {
            return "Triwulan {$triwulan} {$tahun}";
        } else {
            return (string) $tahun;
        }
    }
}
