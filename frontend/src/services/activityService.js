import Auth from './auth'
import { API_CONFIG } from './config'

const ActivityService = {
  /**
   * Get activity logs with optional filtering
   * @param {Object} params - Query parameters (limit, offset, etc.)
   * @returns {Promise<Object>} Response with activity logs data
   */
  async getActivityLogs(params = {}) {
    try {
      const queryString = new URLSearchParams(params).toString()
      const endpoint = queryString
        ? `${API_CONFIG.ENDPOINTS.ADMIN_ACTIVITY.LOGS}?${queryString}`
        : API_CONFIG.ENDPOINTS.ADMIN_ACTIVITY.LOGS

      const data = await Auth.fetch(endpoint)
      return { success: true, data }
    } catch (error) {
      console.error('Error fetching activity logs:', error)
      return {
        success: false,
        error: {
          message: error.message || 'Gagal memuat log aktivitas'
        }
      }
    }
  }
}

export default ActivityService
