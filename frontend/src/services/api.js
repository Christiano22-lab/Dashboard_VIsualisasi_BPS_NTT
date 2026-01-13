import { API_CONFIG, CACHE_CONFIG } from './config'

// ---- Simple localStorage cache helpers ----
const setCache = (key, data, ttl) => {
  try {
    const payload = {
      expiry: Date.now() + ttl,
      data
    }
    localStorage.setItem(key, JSON.stringify(payload))
  } catch (e) {
    // ignore cache write errors (quota/disabled)
  }
}

const getCache = (key) => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.expiry || parsed.expiry < Date.now()) {
      localStorage.removeItem(key)
      return null
    }
    return parsed.data
  } catch (e) {
    return null
  }
}

const buildCacheKey = (base, params = '') => `${base}:${params}`

// Broadcast cache refresh so UI bisa update tanpa reload penuh
const broadcastCacheUpdate = (key, data) => {
  try {
    window.dispatchEvent(new CustomEvent('cache:update', { detail: { key, data } }))
  } catch (e) {
    // ignore if window not available (SSR)
  }
}

class APIError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'APIError'
    this.status = status
    this.data = data
  }
}

async function fetchData(endpoint, options = {}, retryCount = 0) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`

  const defaultOptions = {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    ...options
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT)

    const response = await fetch(url, { ...defaultOptions, signal: controller.signal })
    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new APIError(errorData.message || `HTTP error! status: ${response.status}`, response.status, errorData)
    }

    const data = await response.json().catch(() => ({}))
    // Return the backend response directly (already has success, data, etc.)
    return data
  } catch (error) {
    if (retryCount < API_CONFIG.RETRY.MAX_ATTEMPTS && (error.name === 'AbortError' || error.name === 'TypeError')) {
      await new Promise(resolve => setTimeout(resolve, API_CONFIG.RETRY.DELAY * (retryCount + 1)))
      return fetchData(endpoint, options, retryCount + 1)
    }

    return { success: false, error: { message: error.message || 'An unexpected error occurred', status: error.status || 0, data: error.data || null } }
  }
}

export async function getChartData(visualizationType, filters = {}) {
  // Toggle mock vs real API via env: set VITE_USE_MOCK_DATA=true for local dev
  const USE_MOCK_DATA = String(import.meta.env.VITE_USE_MOCK_DATA || '').toLowerCase() === 'true'

  if (USE_MOCK_DATA) {
    await new Promise(resolve => setTimeout(resolve, 300))
    return getMockChartData(visualizationType, filters)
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
  }

  const endpoint = endpointMap[visualizationType]
  if (!endpoint) return { success: false, error: { message: `Unknown visualization type: ${visualizationType}` } }

  const queryParams = new URLSearchParams(filters).toString()
  const fullEndpoint = `${endpoint}${queryParams ? `?${queryParams}` : ''}`
  return await fetchData(fullEndpoint)
}

function getMockChartData(visualizationType) {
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
  }
  return mockData[visualizationType] || { success: false, error: { message: 'Mock data not found' } }
}

export async function submitFeedback(feedbackData) {
  return await fetchData(API_CONFIG.ENDPOINTS.FEEDBACK, { method: 'POST', body: JSON.stringify(feedbackData) })
}

/**
 * Get all active visualizations for public dashboard
 * @param {Object} filters - Optional filters (kategori, chart_type)
 */
export async function getVisualizations(filters = {}) {
  const queryParams = new URLSearchParams(filters).toString()
  const endpoint = `/api/visualizations${queryParams ? `?${queryParams}` : ''}`
  const cacheKey = buildCacheKey(
    CACHE_CONFIG.KEYS.VISUALIZATIONS,
    queryParams || 'all'
  )

  const cached = getCache(cacheKey)
  if (cached) {
    // Revalidate in background so perubahan admin cepat masuk
    fetchData(endpoint).then((fresh) => {
      if (fresh?.success) {
        setCache(cacheKey, fresh, CACHE_CONFIG.DURATIONS.VISUALIZATIONS)
        broadcastCacheUpdate(cacheKey, fresh)
      }
    }).catch(() => {})
    return cached
  }

  const result = await fetchData(endpoint)
  if (result?.success) {
    setCache(cacheKey, result, CACHE_CONFIG.DURATIONS.VISUALIZATIONS)
  }
  return result
}

/**
 * Get visualization data for specific indikator (config + data ready to render)
 * @param {string} kodeIndikator - Indikator code
 * @param {Object} filters - Filters (tahun, wilayah_kode, periode_tipe, vervar)
 */
export async function getVisualizationData(kodeIndikator, filters = {}) {
  const queryParams = new URLSearchParams(filters).toString()
  const endpoint = `/api/visualizations/${kodeIndikator}${queryParams ? `?${queryParams}` : ''}`
  const cacheKey = buildCacheKey(
    CACHE_CONFIG.KEYS.CHART_PREVIEWS,
    `${kodeIndikator}:${queryParams || 'default'}`
  )

  const cached = getCache(cacheKey)
  if (cached) {
    fetchData(endpoint).then((fresh) => {
      if (fresh?.success) {
        setCache(cacheKey, fresh, CACHE_CONFIG.DURATIONS.CHART_PREVIEWS)
        broadcastCacheUpdate(cacheKey, fresh)
      }
    }).catch(() => {})
    return cached
  }

  const result = await fetchData(endpoint)
  if (result?.success) {
    setCache(cacheKey, result, CACHE_CONFIG.DURATIONS.CHART_PREVIEWS)
  }
  return result
}

/**
 * Get latest data for specific indikator (for KPI cards)
 * @param {string} kodeIndikator - Indikator code
 */
export async function getLatestData(kodeIndikator) {
  const endpoint = `/api/data/${kodeIndikator}/latest`
  const cacheKey = buildCacheKey(
    CACHE_CONFIG.KEYS.KPI_DATA,
    kodeIndikator
  )

  const cached = getCache(cacheKey)
  if (cached) {
    fetchData(endpoint).then((fresh) => {
      if (fresh?.success) {
        setCache(cacheKey, fresh, CACHE_CONFIG.DURATIONS.KPI_DATA)
        broadcastCacheUpdate(cacheKey, fresh)
      }
    }).catch(() => {})
    return cached
  }

  const result = await fetchData(endpoint)
  if (result?.success) {
    setCache(cacheKey, result, CACHE_CONFIG.DURATIONS.KPI_DATA)
  }
  return result
}

export default {
  fetchData,
  getChartData,
  submitFeedback,
  getVisualizations,
  getVisualizationData,
  getLatestData,
  APIError
}
