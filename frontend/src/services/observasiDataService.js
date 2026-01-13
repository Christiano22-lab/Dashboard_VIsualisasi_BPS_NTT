import Auth from './auth'

const ObservasiDataService = {
  /**
   * Get observasi data by indikator ID
   */
  async getByIndikator(indikatorId) {
    try {
      const data = await Auth.fetch(`/api/admin/data/observasi?indikator_id=${indikatorId}`)
      return { success: true, data: data.data }
    } catch (error) {
      return { success: false, error: { message: error.message } }
    }
  },

  /**
   * Update data from BPS API for specific indikator and year
   */
  async updateFromAPI(indikatorId, tahun) {
    try {
      console.log('Calling updateFromAPI:', { indikatorId, tahun })

      const data = await Auth.fetch('/api/admin/data/update-from-api', {
        method: 'POST',
        body: JSON.stringify({
          indikator_id: indikatorId,
          tahun: tahun
        })
      })

      console.log('Update API response:', data)

      return {
        success: true,
        data: data.data,
        message: data.message || 'Data berhasil diperbarui dari API BPS'
      }
    } catch (error) {
      console.error('Update API error:', error)
      return {
        success: false,
        error: { message: error.message || 'Terjadi kesalahan saat memperbarui data' }
      }
    }
  }
}

export default ObservasiDataService
