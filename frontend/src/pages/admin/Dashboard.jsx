import { useState, useEffect } from 'react'
import DashboardService from '../../services/dashboardService'

export default function Dashboard() {
  const [stats, setStats] = useState({
    total_data: 0,
    total_indikator: 0,
    total_visualisasi_aktif: 0,
    total_feedback: 0
  })
  const [recentUpdates, setRecentUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    setError(null)

    try {
      // Fetch stats and recent updates in parallel
      const [statsResult, updatesResult] = await Promise.all([
        DashboardService.getStats(),
        DashboardService.getRecentUpdates(10)
      ])

      if (statsResult.success) {
        setStats(statsResult.data)
      } else {
        setError('Gagal memuat statistik dashboard')
      }

      if (updatesResult.success) {
        setRecentUpdates(updatesResult.data)
      }
    } catch (err) {
      setError('Terjadi kesalahan saat memuat data dashboard')
      console.error('Dashboard error:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })
  }

  const formatNumber = (num) => {
    return new Intl.NumberFormat('id-ID').format(num || 0)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-bps-primary">Memuat data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 md:px-4 py-2 md:py-3 rounded text-sm md:text-base mb-4 md:mb-6">
          {error}
        </div>
      )}

      {/* Stats Cards - 2x2 grid on mobile */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 lg:gap-6">
        {[
          { label: 'Total Data', value: stats.total_data },
          { label: 'Indikator', value: stats.total_indikator },
          { label: 'Visualisasi Aktif', value: stats.total_visualisasi_aktif },
          { label: 'Feedback', value: stats.total_feedback }
        ].map((item, idx) => (
          <div key={idx} className="bg-white rounded-lg md:rounded-xl p-3 md:p-5 lg:p-6 shadow-sm border-t-4 border-bps-primary hover:shadow-md transition-shadow">
            <div className="text-bps-primary text-xl md:text-2xl lg:text-3xl font-bold">{formatNumber(item.value)}</div>
            <div className="text-gray-600 text-xs md:text-sm mt-1 md:mt-2">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Updates Table */}
      <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-5 lg:p-8 shadow-sm">
        <h3 className="text-bps-primary text-base md:text-lg font-semibold mb-3 md:mb-4 lg:mb-5 pb-2 md:pb-3 lg:pb-4 border-b border-gray-200">Update Data Terbaru</h3>
        <div className="overflow-x-auto -mx-3 md:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden mx-3 md:mx-0">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Indikator</th>
                    <th className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Terakhir Update</th>
                    <th className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden sm:table-cell">Sumber</th>
                    <th className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentUpdates.length > 0 ? (
                    recentUpdates.map((update, index) => (
                      <tr key={index} className="hover:bg-gray-50 transition-colors">
                        <td className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-[11px] md:text-xs lg:text-sm text-gray-700">{update.nama_indikator || update.indikator}</td>
                        <td className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-[10px] md:text-xs lg:text-sm text-center text-gray-600 whitespace-nowrap">{formatDate(update.updated_at || update.last_update)}</td>
                        <td className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-[11px] md:text-xs lg:text-sm text-center text-gray-600 hidden sm:table-cell">{update.sumber || 'API BPS'}</td>
                        <td className="px-2 md:px-3 lg:px-4 py-2 md:py-3 text-[11px] md:text-xs lg:text-sm text-center">
                          <span className={`px-1.5 md:px-2 py-0.5 md:py-1 rounded text-[10px] md:text-xs font-semibold whitespace-nowrap ${
                            update.status === 'success' || update.status === 'aktif'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {update.status === 'success' || update.status === 'aktif' ? 'Berhasil' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-3 md:px-4 py-6 md:py-8 text-center text-gray-500 text-xs md:text-sm">
                        Tidak ada data update terbaru
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
