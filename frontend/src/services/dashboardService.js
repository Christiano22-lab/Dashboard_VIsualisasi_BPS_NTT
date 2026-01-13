import Auth from './auth'
import { API_CONFIG } from './config'

const DashboardService = {
  /**
   * Get dashboard statistics
   * Returns:
   * - total_data: Total data entries
   * - total_indikator: Total indikator count
   * - total_visualisasi_aktif: Total active visualizations
   * - total_feedback: Total feedback count
   */
  async getStats() {
    try {
      const data = await Auth.fetch('/api/admin/dashboard/stats')
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get recent indikator updates for the table
   * @param {number} limit - Number of recent updates to fetch
   */
  async getRecentUpdates(limit = 10) {
    try {
      const endpoint = `/api/admin/indikator/recent?limit=${limit}`
      const data = await Auth.fetch(endpoint)
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default DashboardService
