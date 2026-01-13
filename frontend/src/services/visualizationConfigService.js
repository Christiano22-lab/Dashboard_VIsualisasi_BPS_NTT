import Auth from './auth'

const VisualizationConfigService = {
  /**
   * Get all visualization configs
   * @param {Object} params - Query parameters (is_active, chart_type, kategori, search, page, per_page)
   */
  async getAll(params = {}) {
    try {
      const queryString = new URLSearchParams(params).toString()
      const endpoint = queryString
        ? `/api/admin/visualization-configs?${queryString}`
        : '/api/admin/visualization-configs'

      const data = await Auth.fetch(endpoint)
      return { success: true, data: data.data, pagination: data.pagination }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get visualization config by ID
   * @param {number} id - Config ID
   */
  async getById(id) {
    try {
      const data = await Auth.fetch(`/api/admin/visualization-configs/${id}`)
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get visualization config by indikator ID
   * @param {number} indikatorId - Indikator ID
   */
  async getByIndikatorId(indikatorId) {
    try {
      const data = await Auth.fetch(`/api/admin/visualization-configs/by-indikator/${indikatorId}`)
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Create new visualization config
   * @param {Object} configData - Config data
   */
  async create(configData) {
    try {
      const data = await Auth.fetch('/api/admin/visualization-configs', {
        method: 'POST',
        body: JSON.stringify(configData)
      })
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message, errors: error.errors } }
    }
  },

  /**
   * Update existing visualization config
   * @param {number} id - Config ID
   * @param {Object} configData - Updated config data
   */
  async update(id, configData) {
    try {
      const data = await Auth.fetch(`/api/admin/visualization-configs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(configData)
      })
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message, errors: error.errors } }
    }
  },

  /**
   * Delete visualization config
   * @param {number} id - Config ID
   */
  async delete(id) {
    try {
      const data = await Auth.fetch(`/api/admin/visualization-configs/${id}`, {
        method: 'DELETE'
      })
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Toggle active status of visualization config
   * @param {number} id - Config ID
   */
  async toggleActive(id) {
    try {
      const data = await Auth.fetch(`/api/admin/visualization-configs/${id}/toggle-active`, {
        method: 'PATCH'
      })
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default VisualizationConfigService
