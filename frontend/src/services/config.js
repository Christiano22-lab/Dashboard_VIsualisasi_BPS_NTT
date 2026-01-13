// Normalize base URL (strip trailing slash) so `/api/...` concatenation stays clean
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
// Ported API and chart configuration from previous static frontend
export const API_CONFIG = {
    // During development, Vite proxy will forward /api to backend at http://localhost:8000
    BASE_URL: API_BASE_URL, // empty so fetch uses relative /api paths (proxy)

    ENDPOINTS: {
        // Public endpoints
        NTP_BULANAN: '/api/ntp/bulanan',
        NTP_INDEKS_DITERIMA_DIBAYAR: '/api/ntp/indeks-diterima-dibayar',
        NTP_PER_SUBSEKTOR: '/api/ntp/per-subsektor',
        TPAK_TAHUNAN: '/api/ketenagakerjaan/tpak-tahunan',
        TPT_TAHUNAN: '/api/ketenagakerjaan/tpt-tahunan',
        KOMPOSISI_TENAGA_KERJA: '/api/ketenagakerjaan/komposisi-sektor',
        INFLASI: '/api/inflasi',
        PENGELUARAN: '/api/pengeluaran',
        KEMISKINAN: '/api/kemiskinan',
        IPM: '/api/ipm',
        KETENAGAKERJAAN: '/api/ketenagakerjaan',
        FEEDBACK: '/api/feedback',
        KPI: '/api/kpi',

        // Admin endpoints
        ADMIN: {
            LIST: '/api/admin/admins',
            CREATE: '/api/admin/admins',
            DETAIL: (id) => `/api/admin/admins/${id}`,
            UPDATE: (id) => `/api/admin/admins/${id}`,
            UPDATE_PASSWORD: (id) => `/api/admin/admins/${id}/password`,
            DELETE: (id) => `/api/admin/admins/${id}`,
        },

        ADMIN_FEEDBACK: {
            LIST: '/api/admin/feedback',
            DETAIL: (id) => `/api/admin/feedback/${id}`,
            MARK_READ: (id) => `/api/admin/feedback/${id}/mark-read`,
            DELETE: (id) => `/api/admin/feedback/${id}`,
        },

        ADMIN_ACTIVITY: {
            LOGS: '/api/admin/activity-logs',
        }
    },

    TIMEOUT: 30000,

    RETRY: {
        MAX_ATTEMPTS: 3,
        DELAY: 1000
    }
}

export const CHART_CONFIG = {
    COLORS: {
        PRIMARY: '#003D7A',
        CHART_COLORS: ['#003D7A', '#4FC3F7', '#4CAF50', '#FF9800', '#9C27B0', '#2196F3', '#F44336']
    }
}

// Frontend cache keys + durations (ms)
export const CACHE_CONFIG = {
    KEYS: {
        VISUALIZATIONS: 'cache:visualizations',
        KPI_DATA: 'cache:kpi-data',
        CHART_PREVIEWS: 'cache:chart-previews',
    },
    DURATIONS: {
        // Shorter TTL so perubahan di admin cepat tercermin
        VISUALIZATIONS: 5 * 60 * 1000, // 5 minutes
        KPI_DATA: 5 * 60 * 1000,
        CHART_PREVIEWS: 5 * 60 * 1000,
    }
}
