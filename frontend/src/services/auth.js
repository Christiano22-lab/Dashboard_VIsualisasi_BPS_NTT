// src/services/auth.js (VERSI PERBAIKAN)
import { API_CONFIG } from './config'

// Base URL dari config (diisi dari VITE_API_BASE_URL)
const API_BASE_URL = API_CONFIG.BASE_URL || ''

/**
 * Helper untuk membentuk URL lengkap ke backend.
 * - Kalau endpoint sudah "http...", langsung dipakai
 * - Kalau belum, dipastikan selalu diawali "/api"
 * - Kalau API_BASE_URL di-set, akan digabung:
 *     http://api.dashboard-ntt.my.id + /api/xxx
 * - Kalau tidak, fallback ke path relatif (untuk development)
 */
const buildUrl = (endpoint) => {
    if (!endpoint) return ''

    // Kalau sudah URL penuh, langsung return
    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
        return endpoint
    }

    // Pastikan ada prefix /api
    const path = endpoint.startsWith('/api') ? endpoint : `/api${endpoint}`

    // Kalau BASE_URL kosong (misalnya di dev dengan proxy), pakai path relatif
    if (!API_BASE_URL) {
        return path
    }

    // Gabungkan BASE_URL + path, hindari double /api jika BASE_URL sudah mengandung /api
    const base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL
    const mergedPath = base.endsWith('/api') && path.startsWith('/api')
        ? `${base}${path.replace(/^\/api/, '')}`
        : `${base}${path}`

    return mergedPath
}

const Auth = {
    // Simpan token dan data admin di localStorage
    setAuth(token, admin) {
        localStorage.setItem('auth_token', token)
        if (admin) {
            localStorage.setItem('admin', JSON.stringify(admin))
        }
    },

    clearAuth() {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('admin')
    },

    hasValidSession() {
        return !!this.getToken() && !!this.getAdmin()
    },

    // Backward-compatible alias for contexts/components expecting getCurrentAdmin
    getCurrentAdmin() {
        return this.getAdmin()
    },

    getToken() {
        return localStorage.getItem('auth_token')
    },

    getAdmin() {
        // Only honor stored admin if token also exists
        if (!this.getToken()) return null
        const raw = localStorage.getItem('admin')
        return raw ? JSON.parse(raw) : null
    },

    isAuthenticated() {
        return !!this.getToken()
    },

    getAuthHeaders() {
        const token = this.getToken()
        const headers = {
            Accept: 'application/json'
        }
        if (token) {
            headers['Authorization'] = `Bearer ${token}`
        }
        return headers
    },

    // ---------- AUTH API ----------

    async login(username, password) {
        try {
            const response = await fetch(buildUrl('/api/login'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify({ username, password })
            })

            const data = await response.json().catch(() => ({}))

            if (response.ok && data.success && data.data) {
                this.setAuth(data.data.token, data.data.admin)
                return { success: true, admin: data.data.admin, data: data.data }
            }

            // Relay validation errors if available (e.g., 422)
            if (data.errors) {
                return { success: false, errors: data.errors, message: data.message }
            }

            throw new Error(data.message || 'Login gagal')
        } catch (error) {
            console.error('Login error:', error)
            return { success: false, message: error.message }
        }
    },

    async logout() {
        const token = this.getToken()
        if (token) {
            try {
                await fetch(buildUrl('/api/logout'), {
                    method: 'POST',
                    headers: {
                        ...this.getAuthHeaders()
                    }
                })
            } catch (error) {
                console.error('Logout error:', error)
            }
        }
        this.clearAuth()
    },

    async verifyToken() {
        const token = this.getToken()
        if (!token) return false

        try {
            const response = await fetch(buildUrl('/api/me'), {
                headers: this.getAuthHeaders()
            })

            if (response.status === 401) {
                this.clearAuth()
                window.location.href = '/masuk'
                throw new Error('Unauthorized')
            }

            return response.ok
        } catch (error) {
            console.error('Verify token error:', error)
            this.clearAuth()
            return false
        }
    },

    /**
     * Wrapper umum untuk panggil API backend.
     * Pemakaian:
     *   Auth.fetch('/admin/dashboard')
     *   Auth.fetch('/ketenagakerjaan/tpak-tahunan')
     */
    async fetch(endpoint, options = {}) {
        const headers = {
            ...this.getAuthHeaders(),
            ...(options.headers || {})
        }

        // Jangan set Content-Type kalau body-nya FormData
        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = headers['Content-Type'] || 'application/json'
        }

        const url = buildUrl(endpoint)

        try {
            const response = await fetch(url, {
                ...options,
                headers
            })

            if (response.status === 401) {
                this.clearAuth()
                window.location.href = '/masuk'
                throw new Error('Unauthorized')
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(errorData.message || `HTTP ${response.status}`)
            }

            return await response.json()
        } catch (error) {
            console.error('Fetch error:', error)
            throw error
        }
    }
}

export default Auth
