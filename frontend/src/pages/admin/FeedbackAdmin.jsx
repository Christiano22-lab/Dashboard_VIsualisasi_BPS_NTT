import React, { useState } from 'react'
import { useFeedback } from '../../hooks/useFeedback'
import { useToast } from '../../hooks/useToast'

export default function FeedbackAdmin() {
  const {
    feedbacks,
    loading,
    error,
    stats,
    filter,
    getFeedbackDetail,
    markAsRead,
    deleteFeedback,
    deleteBulk,
    changeFilter
  } = useFeedback()

  const { showToast } = useToast()
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedFeedback, setSelectedFeedback] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleViewDetail = async (id) => {
    const result = await getFeedbackDetail(id)

    if (result.success) {
      setSelectedFeedback(result.data.data.feedback)
      setShowDetailModal(true)
    } else {
      showToast('Gagal memuat detail feedback', 'error')
    }
  }

  const handleMarkAsRead = async (id) => {
    const result = await markAsRead(id)

    if (result.success) {
      showToast(result.data.message || 'Status feedback berhasil diupdate', 'success')
      if (showDetailModal) {
        setShowDetailModal(false)
        setSelectedFeedback(null)
      }
    } else {
      showToast('Gagal mengupdate status feedback', 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus feedback ini?')) {
      return
    }

    const result = await deleteFeedback(id)

    if (result.success) {
      showToast(result.data.message || 'Feedback berhasil dihapus', 'success')
      if (showDetailModal) {
        setShowDetailModal(false)
        setSelectedFeedback(null)
      }
    } else {
      showToast('Gagal menghapus feedback', 'error')
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) {
      showToast('Pilih feedback yang ingin dihapus!', 'error')
      return
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus ${selectedIds.length} feedback yang dipilih?`)) {
      return
    }

    const result = await deleteBulk(selectedIds)

    if (result.success) {
      showToast(`${result.successCount} dari ${result.total} feedback berhasil dihapus!`, 'success')
      setSelectedIds([])
    } else {
      showToast('Gagal menghapus feedback', 'error')
    }
  }

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(feedbacks.map((f) => f.id))
    } else {
      setSelectedIds([])
    }
  }

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        Error: {error}
      </div>
    )
  }

  return (
    <div>
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 lg:gap-6 mb-4 md:mb-6 lg:mb-8">
        <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm border-t-4 border-bps-primary">
          <div className="text-bps-primary text-xl md:text-2xl lg:text-3xl font-bold">{stats.total || 0}</div>
          <div className="text-gray-600 text-[10px] md:text-sm mt-1 md:mt-2">Total Feedback</div>
        </div>
        <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm border-t-4 border-bps-primary">
          <div className="text-yellow-600 text-xl md:text-2xl lg:text-3xl font-bold">{stats.unread || 0}</div>
          <div className="text-gray-600 text-[10px] md:text-sm mt-1 md:mt-2">Belum Dibaca</div>
        </div>
        <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm border-t-4 border-bps-primary">
          <div className="text-green-600 text-xl md:text-2xl lg:text-3xl font-bold">{stats.read || 0}</div>
          <div className="text-gray-600 text-[10px] md:text-sm mt-1 md:mt-2">Sudah Dibaca</div>
        </div>
      </div>

      <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm mb-4 md:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-3 md:gap-4">
          <h3 className="text-bps-primary text-base md:text-lg font-semibold">Daftar Feedback Masuk</h3>
          <div className="flex gap-2 md:gap-3 items-center flex-wrap w-full sm:w-auto">
            <select
              className="px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 rounded-lg text-xs md:text-sm bg-white cursor-pointer flex-1 sm:flex-none min-w-[120px] focus:outline-none focus:border-bps-primary"
              value={filter}
              onChange={(e) => changeFilter(e.target.value)}
            >
              <option value="all">Semua Status</option>
              <option value="unread">Belum Dibaca</option>
              <option value="read">Sudah Dibaca</option>
            </select>
            <button onClick={handleBulkDelete} className="px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm bg-red-500 text-white flex items-center gap-1 md:gap-2 hover:bg-red-600 whitespace-nowrap">
              <svg width="14" height="14" className="md:w-4 md:h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="hidden sm:inline">Hapus Terpilih ({selectedIds.length})</span>
              <span className="sm:hidden">Hapus ({selectedIds.length})</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto -mx-3 md:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden mx-3 md:mx-0">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-2 md:px-3 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase w-[35px]">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === feedbacks.length && feedbacks.length > 0}
                        onChange={(e) => toggleSelectAll(e.target.checked)}
                        className="w-3 h-3 md:w-4 md:h-4"
                      />
                    </th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Waktu</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Nama</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden lg:table-cell">Email</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden md:table-cell">Instansi</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden sm:table-cell">Status</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {feedbacks.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-3 md:px-4 py-6 md:py-8 text-center text-gray-500 text-xs md:text-sm">
                        {filter === 'all' ? 'Belum ada feedback' : `Tidak ada feedback dengan status ${filter === 'read' ? 'sudah dibaca' : 'belum dibaca'}`}
                      </td>
                    </tr>
                  ) : (
                    feedbacks.map((feedback) => (
                      <tr
                        key={feedback.id}
                        className={`hover:bg-gray-50 transition-colors ${feedback.is_read ? 'bg-gray-50' : 'bg-white'}`}
                      >
                        <td className="px-2 md:px-3 py-2 md:py-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(feedback.id)}
                            onChange={() => toggleSelect(feedback.id)}
                            className="w-3 h-3 md:w-4 md:h-4"
                          />
                        </td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[10px] md:text-xs text-gray-600 whitespace-nowrap">{formatDate(feedback.created_at)}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[11px] md:text-sm font-medium text-gray-900 whitespace-nowrap">{feedback.nama}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[10px] md:text-xs text-gray-600 hidden lg:table-cell whitespace-nowrap">{feedback.email}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[10px] md:text-xs text-gray-600 hidden md:table-cell whitespace-nowrap">{feedback.nama_instansi || '-'}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-center hidden sm:table-cell">
                          <span className={`px-2 md:px-3 py-0.5 md:py-1 text-[10px] md:text-xs font-semibold rounded-full whitespace-nowrap ${
                            feedback.is_read ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {feedback.is_read ? 'Sudah dibaca' : 'Belum dibaca'}
                          </span>
                        </td>
                        <td className="px-2 md:px-4 py-2 md:py-4">
                          <div className="flex gap-1 md:gap-2 flex-wrap">
                            <button
                              onClick={() => handleViewDetail(feedback.id)}
                              className="px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors whitespace-nowrap"
                              title="Lihat Detail"
                            >
                              Lihat
                            </button>
                            <button
                              onClick={() => handleMarkAsRead(feedback.id)}
                              className={`px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs text-white rounded transition-colors whitespace-nowrap ${
                                feedback.is_read
                                  ? 'bg-gray-500 hover:bg-gray-600'
                                  : 'bg-green-500 hover:bg-green-600'
                              }`}
                              title={feedback.is_read ? 'Tandai Belum Dibaca' : 'Tandai Sudah Dibaca'}
                            >
                              {feedback.is_read ? 'Unread' : 'Read'}
                            </button>
                            <button
                              onClick={() => handleDelete(feedback.id)}
                              className="px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs bg-red-500 hover:bg-red-600 text-white rounded transition-colors whitespace-nowrap"
                              title="Hapus"
                            >
                              Hapus
                            </button>
                          </div>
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

      {/* Detail Feedback Modal */}
      {showDetailModal && selectedFeedback && (
        <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-lg md:rounded-xl p-4 md:p-6 lg:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 md:mb-6">
              <h3 className="text-bps-primary text-base md:text-lg lg:text-xl font-semibold">Detail Feedback</h3>
              <button className="text-xl md:text-2xl text-gray-500 hover:text-gray-800" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>

            <div className="space-y-3 md:space-y-4">
              <div>
                <label className="text-gray-600 text-[10px] md:text-xs font-semibold mb-1 block">WAKTU</label>
                <p className="text-xs md:text-sm">{formatDate(selectedFeedback.created_at)}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                <div>
                  <label className="text-gray-600 text-[10px] md:text-xs font-semibold mb-1 block">NAMA</label>
                  <p className="text-xs md:text-sm">{selectedFeedback.nama}</p>
                </div>
                <div>
                  <label className="text-gray-600 text-[10px] md:text-xs font-semibold mb-1 block">EMAIL</label>
                  <p className="text-xs md:text-sm break-all">{selectedFeedback.email}</p>
                </div>
              </div>

              <div>
                <label className="text-gray-600 text-[10px] md:text-xs font-semibold mb-1 block">INSTANSI</label>
                <p className="text-xs md:text-sm">{selectedFeedback.nama_instansi || '-'}</p>
              </div>

              <div>
                <label className="text-gray-600 text-[10px] md:text-xs font-semibold mb-1 md:mb-2 block">PESAN</label>
                <div className="mt-1 md:mt-2 p-3 md:p-4 bg-gray-50 rounded-lg leading-relaxed text-xs md:text-sm">
                  {selectedFeedback.pesan}
                </div>
              </div>
            </div>

            <div className="flex gap-2 md:gap-3 mt-4 md:mt-6 flex-wrap">
              <button
                className="btn btn-success flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2"
                onClick={() => handleMarkAsRead(selectedFeedback.id)}
              >
                <span className="hidden sm:inline">{selectedFeedback.is_read ? 'Tandai Belum Dibaca' : 'Tandai Sudah Dibaca'}</span>
                <span className="sm:hidden">{selectedFeedback.is_read ? 'Unread' : 'Read'}</span>
              </button>
              <button
                className="btn btn-danger flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2"
                onClick={() => handleDelete(selectedFeedback.id)}
              >
                Hapus
              </button>
              <button className="btn btn-secondary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2" onClick={() => setShowDetailModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
