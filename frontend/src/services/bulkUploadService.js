import Auth from './auth'

const BulkUploadService = {
  /**
   * Upload and parse file
   */
  async uploadFile(file) {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const result = await Auth.fetch('/api/admin/data/bulk-upload', {
        method: 'POST',
        body: formData,
        headers: {} // Let browser set Content-Type for FormData
      })

      return { success: true, data: result.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Confirm and save uploaded data
   */
  async confirmUpload(records) {
    try {
      const result = await Auth.fetch('/api/admin/data/bulk-upload/confirm', {
        method: 'POST',
        body: JSON.stringify({ records })
      })
      return { success: true, data: result.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

}

export default BulkUploadService
