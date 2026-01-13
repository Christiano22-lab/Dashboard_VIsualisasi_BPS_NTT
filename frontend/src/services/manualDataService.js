import Auth from './auth'

const ManualDataService = {
  /**
   * Create manual data entry
   */
  async createManualData(data) {
    try {
      const result = await Auth.fetch('/api/admin/data/manual', {
        method: 'POST',
        body: JSON.stringify(data)
      })
      return { success: true, data: result.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Update manual data entry
   */
  async updateManualData(id, data) {
    try {
      const result = await Auth.fetch(`/api/admin/data/manual/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      })
      return { success: true, data: result.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Delete manual data entry
   */
  async deleteManualData(id) {
    try {
      await Auth.fetch(`/api/admin/data/manual/${id}`, {
        method: 'DELETE'
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default ManualDataService
