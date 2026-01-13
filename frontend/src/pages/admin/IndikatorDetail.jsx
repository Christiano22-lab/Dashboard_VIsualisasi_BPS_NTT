import { useState, useEffect } from 'react'
import IndikatorService from '../../services/indikatorService'
import ObservasiDataService from '../../services/observasiDataService'
import ManualDataService from '../../services/manualDataService'

export default function IndikatorDetail({ indikatorId, onBack, onDeleted }) {
  const [indikator, setIndikator] = useState(null)
  const [observasiData, setObservasiData] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingData, setLoadingData] = useState(false)
  const [error, setError] = useState(null)
  const [updating, setUpdating] = useState(false)
  const [successMessage, setSuccessMessage] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [deletingIndikator, setDeletingIndikator] = useState(false)

  // Filter and pagination state
  const [selectedVervar, setSelectedVervar] = useState('all')
  const [selectedYear, setSelectedYear] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  // Modal state for year selection when updating from API
  const [showYearModal, setShowYearModal] = useState(false)
  const [updateYear, setUpdateYear] = useState(new Date().getFullYear())

  useEffect(() => {
    loadIndikatorDetail()
  }, [indikatorId])

  const loadIndikatorDetail = async () => {
    setLoading(true)
    setError(null)
    setSuccessMessage(null)

    // Get indikator info
    const result = await IndikatorService.getIndikators()

    if (result.success) {
      const found = result.data.find(ind => ind.id === parseInt(indikatorId))
      if (found) {
        setIndikator(found)
        // Load observation data for this indicator
        await loadObservasiData(found.id)
      } else {
        setError('Indikator tidak ditemukan')
      }
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  const loadObservasiData = async (indikatorId) => {
    setLoadingData(true)
    setError(null)
    const result = await ObservasiDataService.getByIndikator(indikatorId)

    if (result.success) {
      // Sort by vervar and periode (descending)
      const sortedData = result.data.sort((a, b) => {
        // First sort by vervar_value (nulls last)
        if (a.vervar_value === null && b.vervar_value !== null) return 1
        if (a.vervar_value !== null && b.vervar_value === null) return -1
        if (a.vervar_value !== b.vervar_value) {
          return String(a.vervar_value).localeCompare(String(b.vervar_value))
        }

        // Then sort by periode sort_order (descending)
        return (b.periode?.sort_order || 0) - (a.periode?.sort_order || 0)
      })

      setObservasiData(sortedData)
      // Reset to first page when data loads
      setCurrentPage(1)
      setSelectedVervar('all')
    } else {
      setError(result.error.message)
      setSuccessMessage(null)
    }

    setLoadingData(false)
  }

  const getYearFromPeriode = (periode) => {
    if (!periode) return null
    if (periode.tahun) return parseInt(periode.tahun)
    if (periode.label) {
      const match = String(periode.label).match(/\d{4}/)
      if (match) return parseInt(match[0])
    }
    return null
  }

  // Get unique vervar options from data
  const getVervarOptions = () => {
    if (!observasiData.length) return []

    const vervarMap = new Map()
    observasiData.forEach(data => {
      if (data.kategori_dimensi) {
        vervarMap.set(data.kategori_dimensi.id, data.kategori_dimensi.nama)
      }
    })

    return Array.from(vervarMap, ([id, nama]) => ({ id, nama }))
  }

  // Get unique year options from data
  const getYearOptions = () => {
    if (!observasiData.length) return []

    const yearSet = new Set()
    observasiData.forEach(data => {
      const year = getYearFromPeriode(data.periode)
      if (year) {
        yearSet.add(year)
      }
    })

    return Array.from(yearSet).sort((a, b) => b - a) // Sort descending
  }

  // Filter data based on selected vervar and year
  const getFilteredData = () => {
    let filtered = observasiData

    // Filter by vervar
    if (selectedVervar !== 'all') {
      filtered = filtered.filter(data =>
        data.kategori_dimensi?.id === parseInt(selectedVervar)
      )
    }

    // Filter by year
    if (selectedYear !== 'all') {
      filtered = filtered.filter(data =>
        getYearFromPeriode(data.periode) === parseInt(selectedYear)
      )
    }

    return filtered
  }

  // Pagination
  const getPaginatedData = () => {
    const filtered = getFilteredData()
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filtered.slice(startIndex, endIndex)
  }

  const getTotalPages = () => {
    const filtered = getFilteredData()
    return Math.ceil(filtered.length / itemsPerPage)
  }

  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  const handleVervarChange = (e) => {
    setSelectedVervar(e.target.value)
    setCurrentPage(1) // Reset to first page when filter changes
  }

  const handleYearChange = (e) => {
    setSelectedYear(e.target.value)
    setCurrentPage(1) // Reset to first page when filter changes
  }

  const handleOpenUpdateModal = () => {
    if (!indikator || !indikator.api_endpoint_template) {
      setError('Indikator ini tidak memiliki endpoint API BPS')
      return
    }
    setShowYearModal(true)
  }

  const handleCloseUpdateModal = () => {
    setShowYearModal(false)
    setUpdateYear(new Date().getFullYear())
  }

  const handleUpdateFromAPI = async () => {
    if (!indikator || !indikator.api_endpoint_template) {
      setError('Indikator ini tidak memiliki endpoint API BPS')
      return
    }

    try {
      setUpdating(true)
      setSuccessMessage(null)
      setError(null)
      setShowYearModal(false)

      console.log('Starting API update for indikator:', indikator.id, 'year:', updateYear)

      const result = await ObservasiDataService.updateFromAPI(indikator.id, updateYear)

      console.log('Update result:', result)

      if (result.success) {
        setSuccessMessage(result.message || `Data tahun ${updateYear} berhasil diperbarui dari API BPS`)
        // Reload data after successful update
        await loadObservasiData(indikator.id)

        // Clear success message after 5 seconds
        setTimeout(() => setSuccessMessage(null), 5000)
      } else {
        setError(result.error?.message || 'Terjadi kesalahan saat memperbarui data')
      }
    } catch (error) {
      console.error('Unexpected error in handleUpdateFromAPI:', error)
      setError(error.message || 'Terjadi kesalahan yang tidak terduga')
    } finally {
      setUpdating(false)
      setUpdateYear(new Date().getFullYear())
    }
  }

  const isManualData = (data) => {
    if (!data?.sumber_data) return false
    return String(data.sumber_data).toLowerCase().startsWith('manual')
  }

  const handleDeleteData = async (data) => {
    if (!data?.id || !isManualData(data)) return

    const periodeLabel = data.periode?.label || 'periode terkait'
    const confirmDelete = confirm(`Hapus data ${periodeLabel}? Tindakan ini tidak dapat dibatalkan.`)
    if (!confirmDelete) return

    setDeletingId(data.id)
    setError(null)
    setSuccessMessage(null)

    const result = await ManualDataService.deleteManualData(data.id)

    if (result.success) {
      setSuccessMessage('Data berhasil dihapus')
      await loadObservasiData(indikator.id)
      setTimeout(() => setSuccessMessage(null), 4000)
    } else {
      setError(result.error?.message || 'Gagal menghapus data')
    }

    setDeletingId(null)
  }

  const isManualIndikator = indikator && !indikator.api_endpoint_template && !indikator.api_var_id

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bps-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat detail indikator...</p>
        </div>
      </div>
    )
  }

  if (!indikator && error) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!indikator) {
    return null
  }

  const handleDeleteIndikator = async () => {
    if (!indikator || !isManualIndikator) return

    const confirmed = confirm(`Hapus indikator "${indikator.nama}" beserta seluruh data terkait? Tindakan ini tidak dapat dibatalkan.`)
    if (!confirmed) return

    setDeletingIndikator(true)
    setError(null)
    setSuccessMessage(null)

    const result = await IndikatorService.deleteIndikator(indikator.id)

    if (result.success) {
      setSuccessMessage('Indikator berhasil dihapus')
      if (typeof onDeleted === 'function') {
        onDeleted()
      } else if (typeof onBack === 'function') {
        onBack()
      }
    } else {
      setError(result.error?.message || 'Gagal menghapus indikator')
    }

    setDeletingIndikator(false)
  }

  return (
    <div className="space-y-4 md:space-y-6 w-full max-w-md md:max-w-none mx-auto px-4 sm:px-6 md:px-0">
      {/* Back Button */}
      <div className="px-1 sm:px-0">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Kembali ke Daftar Indikator
        </button>
      </div>

      {/* Indikator Info Card */}
      <div className="bg-white rounded-xl shadow-sm p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 break-words">{indikator.nama}</h1>
            <p className="text-sm text-gray-500">Kode: {indikator.kode}</p>
          </div>
          <div className="sm:flex-shrink-0 flex flex-col sm:items-end gap-2">
            {indikator.api_endpoint_template ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-blue-100 text-blue-800">
                <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Sumber: API BPS
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-green-100 text-green-800">
                <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                Sumber: Data Manual
              </span>
            )}
            {isManualIndikator && (
              <button
                onClick={handleDeleteIndikator}
                disabled={deletingIndikator}
                className="inline-flex items-center gap-2 px-3 py-2 border border-red-200 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                {deletingIndikator ? 'Menghapus...' : 'Hapus Indikator'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 md:mt-6">
          <div>
            <p className="text-sm font-medium text-gray-500">Kategori</p>
            <p className="text-base text-gray-900 mt-1">{indikator.kategori}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Satuan</p>
            <p className="text-base text-gray-900 mt-1">{indikator.satuan || '-'}</p>
          </div>
          {indikator.deskripsi && (
            <div className="sm:col-span-2">
              <p className="text-sm font-medium text-gray-500">Deskripsi</p>
              <p className="text-base text-gray-700 mt-1 break-words">{indikator.deskripsi}</p>
            </div>
          )}
          {indikator.has_vervar && (
            <div className="sm:col-span-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                Memiliki Vervar/Dimensi
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Data Observasi Section */}
      <div className="bg-white rounded-xl shadow-sm p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4 md:mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Data Observasi</h2>
            <p className="text-sm text-gray-600 mt-1">
              Daftar data observasi untuk indikator ini
            </p>
          </div>
          {indikator.api_endpoint_template && (
            <button
              onClick={handleOpenUpdateModal}
              disabled={updating}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium flex items-center gap-2 transition-colors w-full md:w-auto justify-center"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              {updating ? 'Memperbarui...' : 'Update Data dari API'}
            </button>
          )}
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            {successMessage}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        )}

        {/* Filter Controls */}
        {!loadingData && observasiData.length > 0 && (
          <div className="mb-4 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 items-start sm:items-center">
            {/* Year Filter - Always show if there's data */}
            <div className="flex gap-2 items-center">
              <label className="text-sm font-medium text-gray-700">Tahun:</label>
              <select
                value={selectedYear}
                onChange={handleYearChange}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent text-sm"
              >
                <option value="all">Semua Tahun</option>
                {getYearOptions().map(year => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Vervar/Kategori Filter - Only show if has vervar */}
            {indikator.has_vervar && (
              <div className="flex gap-2 items-center">
                <label className="text-sm font-medium text-gray-700">Kategori:</label>
                <select
                  value={selectedVervar}
                  onChange={handleVervarChange}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent text-sm"
                >
                  <option value="all">Semua Kategori</option>
                  {getVervarOptions().map(vervar => (
                    <option key={vervar.id} value={vervar.id}>
                      {vervar.nama}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {loadingData ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-bps-primary mx-auto"></div>
            <p className="mt-4 text-gray-600 text-sm">Memuat data observasi...</p>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {getFilteredData().length === 0 ? (
                <div className="bg-gray-50 border border-dashed border-gray-200 rounded-lg p-4 text-center text-sm text-gray-500">
                  {selectedVervar === 'all'
                    ? 'Belum ada data observasi untuk indikator ini'
                    : 'Tidak ada data untuk kategori yang dipilih'}
                </div>
              ) : (
                getPaginatedData().map((data, idx) => {
                  const manualData = isManualData(data)
                  const isDeleting = deletingId === data.id

                  return (
                    <div key={data.id || idx} className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm space-y-2">
                      <div className="flex justify-between text-sm text-gray-500">
                        <span>{data.periode?.label || '-'}</span>
                        <span>{getYearFromPeriode(data.periode) || '-'}</span>
                      </div>
                      <div className="text-sm text-gray-500">{data.wilayah?.nama || '-'}</div>
                      {indikator.has_vervar && (
                        <div className="text-sm text-gray-600">
                          Kategori: <span className="font-medium text-gray-800">{data.kategori_dimensi?.nama || '-'}</span>
                        </div>
                      )}
                      <div className="text-lg font-semibold text-gray-900">
                        {typeof data.nilai === 'number'
                          ? data.nilai.toFixed(2)
                          : (parseFloat(data.nilai) ? parseFloat(data.nilai).toFixed(2) : data.nilai)}
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          data.sumber_data?.toLowerCase().includes('bps')
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {data.sumber_data}
                        </span>
                        {manualData ? (
                          <button
                            onClick={() => handleDeleteData(data)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            {isDeleting ? 'Menghapus...' : 'Hapus'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-gray-400">Data BPS tidak dapat dihapus</span>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Table for md+ */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Periode
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Tahun
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Wilayah
                    </th>
                    {indikator.has_vervar && (
                      <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                        Kategori
                      </th>
                    )}
                    <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Nilai
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Sumber Data
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-bps-primary uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {getFilteredData().length === 0 ? (
                    <tr>
                      <td colSpan={indikator.has_vervar ? 7 : 6} className="px-4 py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center">
                          <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p className="text-gray-500">
                            {selectedVervar === 'all'
                              ? 'Belum ada data observasi untuk indikator ini'
                              : 'Tidak ada data untuk kategori yang dipilih'
                            }
                          </p>
                          {selectedVervar === 'all' && (
                            <p className="text-sm text-gray-400 mt-1">
                              {indikator.api_endpoint_template
                                ? 'Klik tombol "Update Data dari API" untuk mengambil data dari BPS'
                                : 'Tambahkan data melalui Input Manual atau Upload CSV/Excel'
                              }
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    getPaginatedData().map((data, idx) => {
                      const manualData = isManualData(data)
                      const isDeleting = deletingId === data.id

                      return (
                        <tr key={data.id || idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-900">{data.periode?.label || '-'}</td>
                          <td className="px-4 py-3 text-sm text-center text-gray-900">{getYearFromPeriode(data.periode) || '-'}</td>
                          <td className="px-4 py-3 text-sm text-center text-gray-900">{data.wilayah?.nama || '-'}</td>
                          {indikator.has_vervar && (
                            <td className="px-4 py-3 text-sm text-center text-gray-600">{data.kategori_dimensi?.nama || '-'}</td>
                          )}
                          <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                            {typeof data.nilai === 'number'
                              ? data.nilai.toFixed(2)
                              : (parseFloat(data.nilai) ? parseFloat(data.nilai).toFixed(2) : data.nilai)
                            }
                          </td>
                          <td className="px-4 py-3 text-sm text-center">
                            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                              data.sumber_data?.toLowerCase().includes('bps')
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {data.sumber_data}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-center">
                            {manualData ? (
                              <button
                                onClick={() => handleDeleteData(data)}
                                disabled={isDeleting}
                                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                {isDeleting ? 'Menghapus...' : 'Hapus'}
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">Data BPS tidak dapat dihapus</span>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination */}
        {!loadingData && getFilteredData().length > 0 && getTotalPages() > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
            <div className="text-sm text-gray-700">
              Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, getFilteredData().length)} dari {getFilteredData().length} data
            </div>

            <div className="flex gap-2">
              {/* Previous Button */}
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              {/* Page Numbers */}
              {Array.from({ length: getTotalPages() }, (_, i) => i + 1).map(page => {
                // Show first page, last page, current page, and pages around current
                const showPage = page === 1 ||
                                page === getTotalPages() ||
                                (page >= currentPage - 1 && page <= currentPage + 1)

                // Show ellipsis
                const showEllipsisBefore = page === currentPage - 2 && currentPage > 3
                const showEllipsisAfter = page === currentPage + 2 && currentPage < getTotalPages() - 2

                if (!showPage && !showEllipsisBefore && !showEllipsisAfter) return null

                if (showEllipsisBefore || showEllipsisAfter) {
                  return (
                    <span key={page} className="px-3 py-2 text-gray-500">
                      ...
                    </span>
                  )
                }

                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-bps-primary text-white'
                        : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                )
              })}

              {/* Next Button */}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === getTotalPages()}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal for Year Selection when Updating from API */}
      {showYearModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Pilih Tahun Update</h3>
                <p className="text-sm text-gray-600 mt-1">Pilih tahun yang ingin diperbarui dari API BPS</p>
              </div>
              <button
                onClick={handleCloseUpdateModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tahun
              </label>
              <select
                value={updateYear}
                onChange={(e) => setUpdateYear(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              >
                {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-gray-500">
                Data akan diambil dari API BPS untuk tahun yang dipilih
              </p>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={handleCloseUpdateModal}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleUpdateFromAPI}
                disabled={updating}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium flex items-center gap-2 transition-colors"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
                {updating ? 'Memperbarui...' : 'Update Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
