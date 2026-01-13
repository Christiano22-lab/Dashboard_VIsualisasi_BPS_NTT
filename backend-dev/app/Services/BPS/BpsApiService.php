<?php

namespace App\Services\BPS;

use App\Exceptions\BpsApiException;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Support\Facades\Log;

class BpsApiService
{
    protected Client $client;
    protected string $apiKey;
    protected string $baseUrl;
    protected int $timeout;
    protected int $retryTimes;
    protected int $retryDelay;

    /**
     * Constructor
     */
    public function __construct()
    {
        $this->apiKey = config('bps.api_key');
        $this->baseUrl = config('bps.api_base_url');
        $this->timeout = config('bps.timeout', 30);
        $this->retryTimes = config('bps.retry_times', 3);
        $this->retryDelay = config('bps.retry_delay_ms', 1000);

        // Initialize Guzzle client
        // IMPORTANT: base_uri must have trailing slash for proper path joining
        $this->client = new Client([
            'base_uri' => rtrim($this->baseUrl, '/') . '/',
            'timeout' => $this->timeout,
            'verify' => false, // untuk development, set true untuk production
            'headers' => [
                'Accept' => 'application/json',
                'Accept-Language' => 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer' => 'https://webapi.bps.go.id/',
            ],
        ]);

        // Validasi API key
        if (empty($this->apiKey)) {
            Log::error('BPS API Key tidak ditemukan di konfigurasi');
        }
    }

    /**
     * Fetch variable data dari API BPS
     *
     * @param string $domain Domain BPS (default 5300 untuk NTT)
     * @param int $varId Variable ID
     * @param int $tahun Tahun dalam format BPS (125 = 2025, 124 = 2024, dst)
     * @param int|null $vervar Vervar ID untuk data dengan breakdown (optional)
     * @return array Response data dari API
     * @throws BpsApiException
     */
    public function fetchVariableData(string $domain, int $varId, int $tahun, ?int $vervar = null): array
    {
        // Build endpoint (without leading slash to properly join with base_uri)
        if ($vervar) {
            $endpoint = "list/model/data/lang/ind/domain/{$domain}/var/{$varId}/vervar/{$vervar}/th/{$tahun}/key/{$this->apiKey}";
        } else {
            $endpoint = "list/model/data/lang/ind/domain/{$domain}/var/{$varId}/th/{$tahun}/key/{$this->apiKey}";
        }

        return $this->makeRequest($endpoint);
    }

    /**
     * Test API connection
     *
     * @return bool
     */
    public function testConnection(): bool
    {
        try {
            // Test dengan request sederhana (inflasi NTT 2025)
            $this->fetchVariableData('5300', 1521, 125);
            return true;
        } catch (BpsApiException $e) {
            Log::error('BPS API connection test failed', [
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Make HTTP request dengan retry mechanism
     *
     * @param string $endpoint
     * @param string $method
     * @param array $options
     * @return array
     * @throws BpsApiException
     */
    protected function makeRequest(string $endpoint, string $method = 'GET', array $options = []): array
    {
        $attempt = 0;
        $lastException = null;

        while ($attempt < $this->retryTimes) {
            $attempt++;

            try {
                Log::info("BPS API Request (attempt {$attempt})", [
                    'endpoint' => $endpoint,
                    'method' => $method,
                ]);

                $response = $this->client->request($method, $endpoint, $options);
                $statusCode = $response->getStatusCode();
                $body = $response->getBody()->getContents();

                // Debug: Log response body
                Log::debug("BPS API Response Body", [
                    'endpoint' => $endpoint,
                    'status_code' => $statusCode,
                    'body_length' => strlen($body),
                    'body_preview' => substr($body, 0, 200),
                ]);

                // Parse JSON response
                $data = json_decode($body, true);

                if (json_last_error() !== JSON_ERROR_NONE) {
                    Log::error("JSON decode failed", [
                        'endpoint' => $endpoint,
                        'error' => json_last_error_msg(),
                        'body_preview' => substr($body, 0, 500),
                    ]);
                    throw BpsApiException::invalidResponse($endpoint, ['body' => $body]);
                }

                // Log successful request
                Log::info('BPS API Request successful', [
                    'endpoint' => $endpoint,
                    'status_code' => $statusCode,
                    'attempt' => $attempt,
                ]);

                // Validate response structure
                $this->validateResponse($data, $endpoint);

                return $data;

            } catch (ConnectException $e) {
                $lastException = BpsApiException::connectionFailed($endpoint, $e);
                Log::warning("BPS API connection failed (attempt {$attempt})", [
                    'endpoint' => $endpoint,
                    'error' => $e->getMessage(),
                ]);

            } catch (RequestException $e) {
                $statusCode = $e->getResponse() ? $e->getResponse()->getStatusCode() : 500;
                $responseBody = $e->getResponse() ? $e->getResponse()->getBody()->getContents() : '';

                // Debug: Log error response
                Log::error("BPS API Request Exception", [
                    'endpoint' => $endpoint,
                    'status_code' => $statusCode,
                    'response_preview' => substr($responseBody, 0, 500),
                ]);

                // Handle berbagai HTTP error codes
                if ($statusCode === 401 || $statusCode === 403) {
                    // Check if it's actually WAF block
                    if (strpos($responseBody, 'WAF') !== false || strpos($responseBody, 'Akses ini ditolak') !== false) {
                        Log::error('WAF Block detected', ['body_preview' => substr($responseBody, 0, 200)]);
                    }
                    throw BpsApiException::authenticationFailed($endpoint);
                } elseif ($statusCode === 404) {
                    throw BpsApiException::resourceNotFound($endpoint);
                } elseif ($statusCode === 429) {
                    $retryAfter = $e->getResponse()->getHeader('Retry-After')[0] ?? null;
                    throw BpsApiException::rateLimitExceeded($endpoint, $retryAfter);
                }

                $lastException = BpsApiException::invalidResponse($endpoint, [
                    'status_code' => $statusCode,
                    'error' => $e->getMessage(),
                ]);

                Log::warning("BPS API request failed (attempt {$attempt})", [
                    'endpoint' => $endpoint,
                    'status_code' => $statusCode,
                    'error' => $e->getMessage(),
                ]);

            } catch (\Exception $e) {
                $lastException = new BpsApiException(
                    message: "Unexpected error: {$e->getMessage()}",
                    code: 1999,
                    previous: $e,
                    endpoint: $endpoint
                );

                Log::error("BPS API unexpected error (attempt {$attempt})", [
                    'endpoint' => $endpoint,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                ]);
            }

            // Retry delay jika belum mencapai max retry
            if ($attempt < $this->retryTimes) {
                usleep($this->retryDelay * 1000); // Convert ms to microseconds
            }
        }

        // Jika semua retry gagal, throw exception terakhir
        if ($lastException) {
            throw $lastException;
        }

        throw new BpsApiException("Unknown error after {$this->retryTimes} attempts", endpoint: $endpoint);
    }

    /**
     * Validate response structure dari API BPS
     *
     * @param array $response
     * @param string $endpoint
     * @throws BpsApiException
     */
    protected function validateResponse(array $response, string $endpoint): void
    {
        // Debug: Log response structure
        Log::debug('BPS API Response', [
            'endpoint' => $endpoint,
            'status' => $response['status'] ?? 'NOT SET',
            'data_availability' => $response['data-availability'] ?? 'NOT SET',
            'has_datacontent' => isset($response['datacontent']),
            'datacontent_count' => isset($response['datacontent']) ? count($response['datacontent']) : 0,
            'response_keys' => array_keys($response),
        ]);

        // Check status
        if (!isset($response['status'])) {
            throw BpsApiException::invalidResponse($endpoint, $response);
        }

        // Check if data available
        if (isset($response['data-availability']) && $response['data-availability'] === 'not available') {
            throw BpsApiException::dataNotAvailable($endpoint, 'Data tidak tersedia untuk parameter yang diminta');
        }

        // Check datacontent
        if (!isset($response['datacontent']) || !is_array($response['datacontent'])) {
            Log::error('BPS API: datacontent not found or not array', [
                'endpoint' => $endpoint,
                'has_datacontent' => isset($response['datacontent']),
                'datacontent_type' => isset($response['datacontent']) ? gettype($response['datacontent']) : 'NOT SET',
            ]);
            throw BpsApiException::invalidResponse($endpoint, $response);
        }

        // Check if datacontent is empty
        if (empty($response['datacontent'])) {
            Log::warning('BPS API: datacontent is empty', [
                'endpoint' => $endpoint,
            ]);
            throw BpsApiException::dataNotAvailable($endpoint, 'Datacontent kosong');
        }
    }

    /**
     * Build URL dari template dengan parameters
     *
     * @param string $template
     * @param array $params
     * @return string
     */
    public function buildUrl(string $template, array $params): string
    {
        $url = $template;

        // Replace placeholders
        foreach ($params as $key => $value) {
            $url = str_replace('{' . $key . '}', $value, $url);
        }

        // Replace {key} dengan API key
        $url = str_replace('{key}', $this->apiKey, $url);

        return $url;
    }

    /**
     * Convert tahun masehi ke format BPS (2025 -> 125, 2024 -> 124)
     *
     * @param int $tahunMasehi
     * @return int
     */
    public static function convertTahunToBps(int $tahunMasehi): int
    {
        return $tahunMasehi - 1900;
    }

    /**
     * Convert tahun BPS ke masehi (125 -> 2025, 124 -> 2024)
     *
     * @param int $tahunBps
     * @return int
     */
    public static function convertTahunToMasehi(int $tahunBps): int
    {
        return $tahunBps + 1900;
    }
}
