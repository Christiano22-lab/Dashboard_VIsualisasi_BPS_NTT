import { useState, useEffect } from 'react'
import { useActivity } from '../../hooks/useActivity'

export default function MonitoringAktivitas() {
  const { activities, loading, error, refresh } = useActivity({ limit: 20 })
  const [isMobile, setIsMobile] = useState(false)
  const [isTablet, setIsTablet] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
      setIsTablet(window.innerWidth >= 768 && window.innerWidth < 1024)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const getActivityBadgeColor = (action) => {
    const colorMap = {
      login: 'bg-green-100 text-green-700',
      logout: 'bg-gray-100 text-gray-700',
      create: 'bg-blue-100 text-blue-700',
      update: 'bg-yellow-100 text-yellow-700',
      delete: 'bg-red-100 text-red-700',
      view: 'bg-purple-100 text-purple-700',
      export: 'bg-indigo-100 text-indigo-700'
    }

    // Extract action type from the action string
    const actionLower = action.toLowerCase()
    for (const [key, color] of Object.entries(colorMap)) {
      if (actionLower.includes(key)) {
        return color
      }
    }

    return 'bg-gray-100 text-gray-700'
  }

  const getActivityLabel = (action) => {
    const actionLower = action.toLowerCase()

    if (actionLower.includes('login')) return 'Login'
    if (actionLower.includes('logout')) return 'Logout'
    if (actionLower.includes('create')) return 'Tambah Admin'
    if (actionLower.includes('update')) return 'Update Data Admin'
    if (actionLower.includes('delete')) return 'Hapus Admin'
    if (actionLower.includes('view')) return 'Lihat Data'
    if (actionLower.includes('export')) return 'Export Data'

    return action
  }

  const getLookerEmbedConfig = () => {
    const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {}
    const desktopUrl = env.VITE_GA_LOOKER_EMBED_URL
    const tabletUrl = env.VITE_GA_LOOKER_EMBED_URL_TABLET
    const mobileUrl = env.VITE_GA_LOOKER_EMBED_URL_MOBILE
    const defaultMobileUrl = 'https://lookerstudio.google.com/embed/reporting/9c64ece7-350e-458e-a55c-b2f509b034c6/page/p_6e7m3g9ryd'

    if (isMobile && (mobileUrl || defaultMobileUrl)) {
      return { url: mobileUrl || defaultMobileUrl, height: 620 }
    }
    if (isTablet && tabletUrl) {
      return { url: tabletUrl, height: 720 }
    }
    return { url: desktopUrl, height: 880 }
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        Error: {error}
      </div>
    )
  }

  const lookerEmbed = getLookerEmbedConfig()
  const hasLookerUrl = lookerEmbed.url && lookerEmbed.url !== 'https://lookerstudio.google.com/embed/...'
  const activityList = Array.isArray(activities) ? activities : []

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-5 pb-3 md:pb-4 border-b border-gray-200 gap-3">
          <h3 className="text-bps-primary text-base md:text-lg font-semibold">Grafik Kunjungan Web</h3>
          <a
            href="https://analytics.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <svg className="w-3 h-3 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
              <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
            </svg>
            <span className="hidden sm:inline">Buka Google Analytics</span>
            <span className="sm:hidden">Analytics</span>
          </a>
        </div>

        {/* Embed Looker Studio Dashboard atau Setup Info */}
        {hasLookerUrl ? (
          <div className="rounded-lg overflow-hidden border border-gray-200 bg-white">
            <iframe
              key={lookerEmbed.url}
              src={lookerEmbed.url}
              width="100%"
              height={String(lookerEmbed.height)}
              style={{
                border: 0,
                minHeight: isMobile ? '520px' : isTablet ? '680px' : '820px'
              }}
              allowFullScreen
              title="Google Analytics Dashboard"
            ></iframe>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 md:p-6 lg:p-8 border border-blue-200">
            <div className="text-center mb-4 md:mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 bg-blue-600 rounded-full mb-3 md:mb-4">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
              </div>
              <h4 className="text-base md:text-lg lg:text-xl font-bold text-gray-800 mb-2">Google Analytics 4 Tracking Aktif</h4>
              <p className="text-gray-600 text-xs md:text-sm max-w-2xl mx-auto mb-3 md:mb-4 px-2">
                Website Anda sudah dilengkapi dengan Google Analytics 4 untuk tracking kunjungan web secara real-time.
              </p>
              <div className="inline-flex items-center gap-2 bg-yellow-100 text-yellow-800 px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm">
                <svg className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">Dashboard belum dikonfigurasi - Lihat panduan setup</span>
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 md:p-6 shadow-sm">
              <h5 className="font-semibold text-gray-800 mb-2 md:mb-3 text-sm md:text-base">📊 Data yang Dilacak:</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Kunjungan halaman (page views)</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Visualisasi yang dilihat</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Download data/chart</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Pencarian (search queries)</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Klik pada KPI cards</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-gray-700">Klik pada chart cards</span>
                </div>
              </div>

              <div className="mt-3 md:mt-4 pt-3 md:pt-4 border-t border-gray-200">
                <p className="text-xs md:text-sm text-gray-700 mb-2 font-semibold">
                  📖 Panduan Setup (Development & Production):
                </p>
                <p className="text-xs md:text-sm text-gray-600 mb-2 md:mb-3">
                  Buka file <code className="bg-gray-100 px-2 py-0.5 rounded text-[10px] md:text-xs">GOOGLE_ANALYTICS_SETUP.md</code> di root folder untuk panduan lengkap.
                </p>
                <div className="bg-blue-50 p-2 md:p-3 rounded border border-blue-200">
                  <p className="text-xs md:text-sm text-blue-800 font-medium mb-1">Langkah cepat:</p>
                  <ol className="text-[10px] md:text-xs text-blue-700 space-y-0.5 list-decimal list-inside">
                    <li>Setup Google Analytics 4 (lihat panduan)</li>
                    <li>Buat dashboard di Looker Studio (Desktop/Mobile/Tablet)</li>
                    <li>Copy embed URL dan paste ke file .env</li>
                    <li>Restart server - grafik akan muncul di sini</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-5 pb-3 md:pb-4 border-b border-gray-200 gap-3">
          <h3 className="text-bps-primary text-base md:text-lg font-semibold">Log Aktivitas Terbaru</h3>
          <button
            onClick={refresh}
            className="px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm bg-bps-primary hover:bg-bps-primary-dark text-white rounded-lg transition-colors flex items-center gap-2"
            disabled={loading}
          >
            <svg className={`w-3 h-3 md:w-4 md:h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
        {/* Mobile Cards */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            <div className="px-2 py-4 text-center text-gray-500 text-sm">Memuat log aktivitas...</div>
          ) : activityList.length === 0 ? (
            <div className="px-2 py-4 text-center text-gray-500 text-sm">Belum ada aktivitas tercatat</div>
          ) : (
            activityList.map((activity, index) => (
              <div
                key={activity.id || index}
                className="border border-gray-200 rounded-lg p-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)] bg-white"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <p className="text-[11px] text-gray-500">{formatDate(activity.created_at)}</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {activity.admin?.username || activity.username || 'System'}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 text-[11px] font-semibold rounded-full whitespace-nowrap ${getActivityBadgeColor(activity.action)}`}>
                    {getActivityLabel(activity.action)}
                  </span>
                </div>
                <p className="text-xs text-gray-700 leading-relaxed break-words">
                  {activity.description || activity.details || '-'}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Desktop/Tablet Table */}
        <div className="hidden sm:block overflow-x-auto -mx-2 sm:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden mx-2 sm:mx-0 rounded-lg border border-gray-100">
              <table className="min-w-full min-w-[720px] divide-y divide-gray-200 table-auto text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[11px] md:text-xs uppercase tracking-wide whitespace-nowrap min-w-[150px]">Waktu</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[11px] md:text-xs uppercase tracking-wide whitespace-nowrap min-w-[120px]">User</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[11px] md:text-xs uppercase tracking-wide whitespace-nowrap min-w-[120px]">Aktivitas</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[11px] md:text-xs uppercase tracking-wide whitespace-nowrap min-w-[260px]">Detail</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="px-4 py-8 text-center text-gray-500 text-sm">
                        <div className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5 text-bps-primary" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Memuat log aktivitas...
                        </div>
                      </td>
                    </tr>
                  ) : activityList.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-4 py-8 text-center text-gray-500 text-sm">
                        Belum ada aktivitas tercatat
                      </td>
                    </tr>
                  ) : (
                    activityList.map((activity, index) => (
                      <tr
                        key={activity.id || index}
                        className="hover:bg-blue-50/40 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs md:text-sm text-gray-700 whitespace-nowrap align-top">
                          {formatDate(activity.created_at)}
                        </td>
                        <td className="px-4 py-3 text-xs md:text-sm font-semibold text-gray-900 whitespace-nowrap align-top">
                          {activity.admin?.username || activity.username || 'System'}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <span className={`px-3 py-1 text-[11px] md:text-xs font-semibold rounded-full whitespace-nowrap inline-flex ${getActivityBadgeColor(activity.action)}`}>
                            {getActivityLabel(activity.action)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs md:text-sm text-gray-700 leading-relaxed break-words max-w-xs md:max-w-xl align-top">
                          {activity.description || activity.details || '-'}
                        </td>
                      </tr>
                    ))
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
