<?php

namespace App\Exceptions;

use Exception;
use Throwable;

class BpsApiException extends Exception
{
    /**
     * HTTP status code dari response
     */
    protected int $httpCode;

    /**
     * Response data dari API BPS (jika ada)
     */
    protected ?array $apiResponse;

    /**
     * Endpoint yang dipanggil
     */
    protected ?string $endpoint;

    /**
     * Constructor
     */
    public function __construct(
        string $message = "",
        int $code = 0,
        ?Throwable $previous = null,
        int $httpCode = 500,
        ?array $apiResponse = null,
        ?string $endpoint = null
    ) {
        parent::__construct($message, $code, $previous);
        $this->httpCode = $httpCode;
        $this->apiResponse = $apiResponse;
        $this->endpoint = $endpoint;
    }

    /**
     * Get HTTP status code
     */
    public function getHttpCode(): int
    {
        return $this->httpCode;
    }

    /**
     * Get API response data
     */
    public function getApiResponse(): ?array
    {
        return $this->apiResponse;
    }

    /**
     * Get endpoint
     */
    public function getEndpoint(): ?string
    {
        return $this->endpoint;
    }

    /**
     * Static factory: Connection failed
     */
    public static function connectionFailed(string $endpoint, ?Throwable $previous = null): self
    {
        return new self(
            message: "Gagal terhubung ke API BPS. Pastikan koneksi internet aktif dan URL endpoint benar.",
            code: 1001,
            previous: $previous,
            httpCode: 503,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Invalid response
     */
    public static function invalidResponse(string $endpoint, array $response = []): self
    {
        return new self(
            message: "Response dari API BPS tidak sesuai format yang diharapkan.",
            code: 1002,
            httpCode: 500,
            apiResponse: $response,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Authentication failed
     */
    public static function authenticationFailed(string $endpoint): self
    {
        return new self(
            message: "API Key BPS tidak valid atau sudah kadaluarsa. Periksa konfigurasi BPS_API_KEY di .env",
            code: 1003,
            httpCode: 401,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Rate limit exceeded
     */
    public static function rateLimitExceeded(string $endpoint, ?int $retryAfter = null): self
    {
        $message = "Rate limit API BPS terlampaui.";
        if ($retryAfter) {
            $message .= " Coba lagi setelah {$retryAfter} detik.";
        }

        return new self(
            message: $message,
            code: 1004,
            httpCode: 429,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Resource not found
     */
    public static function resourceNotFound(string $endpoint, string $resource = 'Data'): self
    {
        return new self(
            message: "{$resource} tidak ditemukan di API BPS. Periksa parameter request (var_id, domain, tahun, dll).",
            code: 1005,
            httpCode: 404,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Data not available
     */
    public static function dataNotAvailable(string $endpoint, string $detail = ''): self
    {
        $message = "Data tidak tersedia di API BPS.";
        if ($detail) {
            $message .= " {$detail}";
        }

        return new self(
            message: $message,
            code: 1006,
            httpCode: 404,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Timeout
     */
    public static function timeout(string $endpoint, int $timeoutSeconds): self
    {
        return new self(
            message: "Request ke API BPS timeout setelah {$timeoutSeconds} detik. Coba lagi nanti.",
            code: 1007,
            httpCode: 504,
            endpoint: $endpoint
        );
    }

    /**
     * Static factory: Parse error
     */
    public static function parseError(string $message, string $endpoint, array $response = []): self
    {
        return new self(
            message: "Gagal parsing response API BPS: {$message}",
            code: 1008,
            httpCode: 500,
            apiResponse: $response,
            endpoint: $endpoint
        );
    }

    /**
     * Convert exception to array untuk logging
     */
    public function toArray(): array
    {
        return [
            'message' => $this->getMessage(),
            'code' => $this->getCode(),
            'http_code' => $this->httpCode,
            'endpoint' => $this->endpoint,
            'api_response' => $this->apiResponse,
            'file' => $this->getFile(),
            'line' => $this->getLine(),
        ];
    }

    /**
     * Get user-friendly message (Indonesian)
     */
    public function getUserMessage(): string
    {
        return $this->getMessage();
    }
}
