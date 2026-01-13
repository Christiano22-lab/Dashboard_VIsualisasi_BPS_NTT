import Auth from './auth'
import { API_CONFIG } from './config'

const AdminService = {
  /**
   * Get list of all admins
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async getAdmins() {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.LIST)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get admin detail by ID
   * @param {number} id - Admin ID
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async getAdmin(id) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.DETAIL(id))
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Create new admin
   * @param {object} adminData - Admin data {username, email, password, password_confirmation}
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async createAdmin(adminData) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.CREATE, {
        method: 'POST',
        body: JSON.stringify(adminData)
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Update admin
   * @param {number} id - Admin ID
   * @param {object} adminData - Admin data {username?, email?}
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async updateAdmin(id, adminData) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.UPDATE(id), {
        method: 'PATCH',
        body: JSON.stringify(adminData)
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Update admin password
   * @param {number} id - Admin ID
   * @param {object} passwordData - Password data {password, password_confirmation}
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async updatePassword(id, passwordData) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.UPDATE_PASSWORD(id), {
        method: 'PATCH',
        body: JSON.stringify(passwordData)
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Delete admin
   * @param {number} id - Admin ID
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async deleteAdmin(id) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN.DELETE(id), {
        method: 'DELETE'
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default AdminService
