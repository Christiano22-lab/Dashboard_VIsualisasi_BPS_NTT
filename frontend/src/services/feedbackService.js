import Auth from './auth'
import { API_CONFIG } from './config'

const FeedbackService = {
  /**
   * Get list of feedback with optional filter
   * @param {string} filter - Filter status: 'all', 'read', 'unread'
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async getFeedback(filter = 'all') {
    try {
      const endpoint = filter === 'all'
        ? API_CONFIG.ENDPOINTS.ADMIN_FEEDBACK.LIST
        : `${API_CONFIG.ENDPOINTS.ADMIN_FEEDBACK.LIST}?filter=${filter}`

      const data = await Auth.fetch(endpoint)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get feedback detail by ID
   * @param {number} id - Feedback ID
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async getFeedbackDetail(id) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN_FEEDBACK.DETAIL(id))
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Toggle read status of feedback
   * @param {number} id - Feedback ID
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async markAsRead(id) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN_FEEDBACK.MARK_READ(id), {
        method: 'PATCH'
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Delete feedback
   * @param {number} id - Feedback ID
   * @returns {Promise<{success: boolean, data?: object, error?: object}>}
   */
  async deleteFeedback(id) {
    try {
      const data = await Auth.fetch(API_CONFIG.ENDPOINTS.ADMIN_FEEDBACK.DELETE(id), {
        method: 'DELETE'
      })
      return { success: true, data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Delete multiple feedback
   * @param {number[]} ids - Array of feedback IDs
   * @returns {Promise<{success: boolean, successCount: number, failedCount: number}>}
   */
  async deleteBulk(ids) {
    let successCount = 0
    let failedCount = 0

    for (const id of ids) {
      const result = await this.deleteFeedback(id)
      if (result.success) {
        successCount++
      } else {
        failedCount++
      }
    }

    return {
      success: successCount > 0,
      successCount,
      failedCount,
      total: ids.length
    }
  }
}

export default FeedbackService
