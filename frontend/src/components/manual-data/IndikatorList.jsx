import { useState, useEffect } from 'react'
import IndikatorService from '../../services/indikatorService'

export default function IndikatorList({ onSelectIndikator, refreshKey = 0 }) {
  const [indikators, setIndikators] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    loadIndikators()
  }, [refreshKey])

  const loadIndikators = async () => {
    setLoading(true)
    setError(null)

    const result = await IndikatorService.getIndikators()

    if (result.success) {
      setIndikators(result.data)
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  const filteredIndikators = indikators.filter(ind =>
    ind.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ind.kode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ind.kategori.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const isManualIndikator = (indikator) => {
    return !indikator.api_endpoint_template && !indikator.api_var_id
  }

  const handleDeleteIndikator = async (indikator) => {
    if (!isManualIndikator(indikator)) return

    const confirmed = confirm(`Hapus indikator "${indikator.nama}"? Semua data terkait juga akan dihapus.`)
    if (!confirmed) return

    setDeletingId(indikator.id)
    setError(null)

    const result = await IndikatorService.deleteIndikator(indikator.id)

    if (result.success) {
      setIndikators((prev) => prev.filter((item) => item.id !== indikator.id))
    } else {
      setError(result.error?.message || 'Gagal menghapus indikator')
    }

    setDeletingId(null)
  }

  const getSumberLabel = (indikator) => {
    if (indikator.api_endpoint_template) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
          API BPS
        </span>
      )
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
        </svg>
        Manual
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bps-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat data indikator...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex">
          <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error memuat data</h3>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-gray-900">Daftar Indikator</h2>
          <p className="text-sm text-gray-600">
            Kelola indikator statistik dan lihat data observasi
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-3 py-1 self-start lg:self-auto">
          <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 4H6a2 2 0 00-2 2v3m0 0h8m-8 0v3m0 0h5m-5 0v3a2 2 0 002 2h3m3-14h4a2 2 0 012 2v3m0 0h-8m8 0v3m0 0h-5m5 0v3a2 2 0 01-2 2h-3" />
          </svg>
          Hanya indikator manual yang dapat dihapus
        </div>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <div className="flex-1">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Cari indikator berdasarkan nama, kode, atau kategori..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 sm:pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent text-sm"
            />
          </div>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filteredIndikators.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-4 text-sm text-gray-500 text-center">
            {searchTerm ? 'Tidak ada indikator yang cocok dengan pencarian' : 'Belum ada indikator'}
          </div>
        ) : (
          filteredIndikators.map((indikator) => (
            <div key={indikator.id} className="bg-white rounded-lg shadow-sm p-4 space-y-2">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1">
                  <div className="text-sm font-semibold text-gray-900 break-words">{indikator.nama}</div>
                  <div className="text-xs text-gray-500 break-all">{indikator.kode}</div>
                </div>
                <div className="w-24 text-right">
                  {getSumberLabel(indikator)}
                </div>
              </div>
              <div className="text-xs text-gray-600 line-clamp-3">
                {indikator.deskripsi || '-'}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="text-gray-700 bg-gray-100 px-2 py-1 rounded-full">Kategori: {indikator.kategori}</span>
                {isManualIndikator(indikator) ? (
                  <span className="text-green-700 bg-green-50 px-2 py-1 rounded-full">Manual</span>
                ) : (
                  <span className="text-blue-700 bg-blue-50 px-2 py-1 rounded-full">API BPS</span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-end gap-2">
                {isManualIndikator(indikator) ? (
                  <button
                    onClick={() => handleDeleteIndikator(indikator)}
                    disabled={deletingId === indikator.id}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 text-xs rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full sm:w-auto justify-center"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    {deletingId === indikator.id ? 'Menghapus...' : 'Hapus'}
                  </button>
                ) : (
                  <span className="text-[11px] text-gray-400">Indikator BPS tidak bisa dihapus</span>
                )}
                <button
                  onClick={() => onSelectIndikator(indikator.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-transparent bg-bps-primary text-white text-sm rounded-lg hover:bg-bps-primary-dark transition-colors w-full sm:w-auto justify-center"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Detail
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Table for md+ */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 md:px-5 lg:px-6 py-3 text-left text-xs font-semibold text-bps-primary uppercase tracking-wider">Nama</th>
                <th className="px-4 md:px-5 lg:px-6 py-3 text-left text-xs font-semibold text-bps-primary uppercase tracking-wider">Kategori</th>
                <th className="px-4 md:px-5 lg:px-6 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider w-2/5">Deskripsi</th>
                <th className="px-4 md:px-5 lg:px-6 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">Sumber</th>
                <th className="px-4 md:px-5 lg:px-6 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider min-w-[180px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredIndikators.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500 text-sm">
                    {searchTerm ? 'Tidak ada indikator yang cocok dengan pencarian' : 'Belum ada indikator'}
                  </td>
                </tr>
              ) : (
                filteredIndikators.map((indikator) => (
                  <tr key={indikator.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 md:px-5 lg:px-6 py-3 md:py-4 align-top">
                      <div className="flex flex-col">
                        <span className="text-sm md:text-base text-gray-900 line-clamp-2 font-semibold">{indikator.nama}</span>
                        <span className="text-xs text-gray-500 mt-0.5 break-words">{indikator.kode}</span>
                      </div>
                    </td>
                    <td className="px-4 md:px-5 lg:px-6 py-3 md:py-4 align-top">
                      <span className="text-sm md:text-base text-gray-700 break-words capitalize">{indikator.kategori}</span>
                    </td>
                    <td className="px-4 md:px-5 lg:px-6 py-3 md:py-4 align-top">
                      <span className="text-sm md:text-base text-gray-600 line-clamp-2">
                        {indikator.deskripsi || '-'}
                      </span>
                    </td>
                    <td className="px-4 md:px-5 lg:px-6 py-3 md:py-4 text-center w-40 md:w-44">
                      <div className="flex flex-col items-center gap-1">
                        {getSumberLabel(indikator)}
                      </div>
                    </td>
                    <td className="px-4 md:px-5 lg:px-6 py-3 md:py-4 text-right">
                      <div className="flex items-stretch justify-center gap-2 flex-col sm:flex-row sm:flex-wrap sm:items-center">
                        <button
                          onClick={() => onSelectIndikator(indikator.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-transparent bg-bps-primary text-white text-sm rounded-lg hover:bg-bps-primary-dark transition-colors w-full sm:w-auto justify-center"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          Detail
                        </button>
                        {isManualIndikator(indikator) && (
                          <button
                            onClick={() => handleDeleteIndikator(indikator)}
                            disabled={deletingId === indikator.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 text-sm rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full sm:w-auto justify-center"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            {deletingId === indikator.id ? 'Menghapus...' : 'Hapus'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="text-sm text-gray-600">
        Menampilkan {filteredIndikators.length} dari {indikators.length} indikator
      </div>
    </div>
  )
}
