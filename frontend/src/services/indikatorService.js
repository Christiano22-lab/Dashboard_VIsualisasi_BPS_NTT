import Auth from './auth'

const IndikatorService = {
  /**
   * Get all indikators
   */
  async getIndikators() {
    try {
      const data = await Auth.fetch('/api/admin/indikator')
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Create new indikator
   */
  async createIndikator(indikatorData) {
    try {
      const data = await Auth.fetch('/api/admin/indikator', {
        method: 'POST',
        body: JSON.stringify(indikatorData)
      })
      return { success: true, data: data.data.indikator }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Delete indikator (manual only)
   */
  async deleteIndikator(id) {
    try {
      // Use POST with method spoofing (and fallback endpoint) to avoid DELETE being blocked on some hosts
      const data = await Auth.fetch(`/api/admin/indikator/${id}/delete`, {
        method: 'POST',
        body: JSON.stringify({ _method: 'DELETE' })
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default IndikatorService
