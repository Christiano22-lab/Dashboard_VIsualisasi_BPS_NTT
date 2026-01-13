/**
 * API Helper Functions
 * Handles all API requests with error handling, loading states, and retry logic
 */

class APIError extends Error {
    constructor(message, status, data) {
        super(message);
        this.name = 'APIError';
        this.status = status;
        this.data = data;
    }
}

async function fetchData(endpoint, options = {}, retryCount = 0) {
    const url = `${API_CONFIG.BASE_URL}${endpoint}`;
    
    const defaultOptions = {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        },
        ...options
    };

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);
        
        const response = await fetch(url, {
            ...defaultOptions,
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new APIError(
                errorData.message || `HTTP error! status: ${response.status}`,
                response.status,
                errorData
            );
        }

        const data = await response.json();
        return { success: true, data };

    } catch (error) {
        if (retryCount < API_CONFIG.RETRY.MAX_ATTEMPTS && 
            (error.name === 'AbortError' || error.name === 'TypeError')) {
            await new Promise(resolve => 
                setTimeout(resolve, API_CONFIG.RETRY.DELAY * (retryCount + 1))
            );
            return fetchData(endpoint, options, retryCount + 1);
        }

        return {
            success: false,
            error: {
                message: error.message || 'An unexpected error occurred',
                status: error.status || 0,
                data: error.data || null
            }
        };
    }
}

// Specific helper wrappers
async function getNTPBulanan(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.NTP_BULANAN}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function getIndeksDiterimaDibayar(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.NTP_INDEKS_DITERIMA_DIBAYAR}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function getNTPPerSubsektor(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.NTP_PER_SUBSEKTOR}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function getTPAKTahunan(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.TPAK_TAHUNAN}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function getTPTTahunan(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.TPT_TAHUNAN}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function getKomposisiTenagaKerja(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `${API_CONFIG.ENDPOINTS.KOMPOSISI_TENAGA_KERJA}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(endpoint);
}

async function submitFeedback(feedbackData) {
    return await fetchData(API_CONFIG.ENDPOINTS.FEEDBACK, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedbackData)
    });
}

// Toggle mock vs real API; keep false in production so calls hit backend
const USE_MOCK_DATA = false;

async function getChartData(visualizationType, filters = {}) {
    if (USE_MOCK_DATA) {
        await new Promise(resolve => setTimeout(resolve, 500));
        return getMockChartData(visualizationType, filters);
    }
    const endpointMap = {
        'ntp-bulanan': API_CONFIG.ENDPOINTS.NTP_BULANAN,
        'ntp-indeks': API_CONFIG.ENDPOINTS.NTP_INDEKS_DITERIMA_DIBAYAR,
        'ntp-subsektor': API_CONFIG.ENDPOINTS.NTP_PER_SUBSEKTOR,
        'tpak': API_CONFIG.ENDPOINTS.TPAK_TAHUNAN,
        'tpt': API_CONFIG.ENDPOINTS.TPT_TAHUNAN,
        'komposisi-tenaga-kerja': API_CONFIG.ENDPOINTS.KOMPOSISI_TENAGA_KERJA,
        'inflasi': API_CONFIG.ENDPOINTS.INFLASI,
        'pengeluaran': API_CONFIG.ENDPOINTS.PENGELUARAN,
        'kemiskinan': API_CONFIG.ENDPOINTS.KEMISKINAN,
        'ipm': API_CONFIG.ENDPOINTS.IPM,
        'ketenagakerjaan': API_CONFIG.ENDPOINTS.KETENAGAKERJAAN
    };

    const endpoint = endpointMap[visualizationType];
    if (!endpoint) {
        return {
            success: false,
            error: { message: `Unknown visualization type: ${visualizationType}` }
        };
    }

    const queryParams = new URLSearchParams(filters).toString();
    const fullEndpoint = `${endpoint}${queryParams ? `?${queryParams}` : ''}`;
    return await fetchData(fullEndpoint);
}

function getMockChartData(visualizationType, filters = {}) {
    // simplified mock; real content lives in README/mock area
    const mockData = {
        'ntp-bulanan': {
            success: true,
            data: {
                title: 'NTP Bulanan (Nilai Tukar Petani)',
                labels: ['Jan','Feb','Mar','Apr','Mei','Jun'],
                values: [105.2,104.8,105.5,105.1,104.9,105.3],
                period: 'Januari - Juni 2024'
            }
        }
    };
    return mockData[visualizationType] || { success: false, error: { message: 'Mock data not found' } };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        fetchData,
        getNTPBulanan,
        getIndeksDiterimaDibayar,
        getNTPPerSubsektor,
        getTPAKTahunan,
        getTPTTahunan,
        getKomposisiTenagaKerja,
        submitFeedback,
        getKPIData: async function() { return await fetchData(API_CONFIG.ENDPOINTS.KPI); },
        getChartData,
        APIError
    };
}
