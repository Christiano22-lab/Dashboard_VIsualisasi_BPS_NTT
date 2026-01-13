import Auth from './auth'

const MasterDataService = {
  /**
   * Get all wilayah for dropdown
   */
  async getWilayah() {
    try {
      const data = await Auth.fetch('/api/admin/master/wilayah')
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Get periode by year
   */
  async getPeriode(tahun) {
    try {
      const data = await Auth.fetch(`/api/admin/master/periode/${tahun}`)
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  }
}

export default MasterDataService
