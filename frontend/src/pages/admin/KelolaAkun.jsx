import React, { useState } from 'react'
import { useAdmins } from '../../hooks/useAdmins'
import { useToast } from '../../hooks/useToast'

export default function KelolaAkun() {
  const { admins, loading, error, loadAdmins, createAdmin, updateAdmin, updatePassword, deleteAdmin } = useAdmins()
  const { showToast } = useToast()
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [selectedAdmin, setSelectedAdmin] = useState(null)
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    password_confirmation: ''
  })

  const resetForm = () => {
    setFormData({
      username: '',
      email: '',
      password: '',
      password_confirmation: ''
    })
  }

  const handleAddAdmin = async (e) => {
    e.preventDefault()

    if (formData.password !== formData.password_confirmation) {
      showToast('Password dan konfirmasi password tidak cocok!', 'error')
      return
    }

    const result = await createAdmin(formData)

    if (result.success) {
      showToast(result.data.message || 'Admin berhasil ditambahkan', 'success')
      setShowAddModal(false)
      resetForm()
    } else {
      showToast(result.error.message || 'Gagal menambahkan admin', 'error')
    }
  }

  const handleEditAdmin = async (e) => {
    e.preventDefault()

    const { username, email } = formData
    const result = await updateAdmin(selectedAdmin.id, { username, email })

    if (result.success) {
      showToast(result.data.message || 'Admin berhasil diupdate', 'success')
      setShowEditModal(false)
      setSelectedAdmin(null)
      resetForm()
    } else {
      showToast(result.error.message || 'Gagal mengupdate admin', 'error')
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()

    if (formData.password !== formData.password_confirmation) {
      showToast('Password dan konfirmasi password tidak cocok!', 'error')
      return
    }

    if (formData.password.length < 8) {
      showToast('Password minimal 8 karakter!', 'error')
      return
    }

    const result = await updatePassword(selectedAdmin.id, {
      password: formData.password,
      password_confirmation: formData.password_confirmation
    })

    if (result.success) {
      showToast(result.data.message || 'Password berhasil direset', 'success')
      setShowPasswordModal(false)
      setSelectedAdmin(null)
      resetForm()
    } else {
      showToast(result.error.message || 'Gagal mereset password', 'error')
    }
  }

  const handleDeleteAdmin = async (admin) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus admin "${admin.username}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }

    const result = await deleteAdmin(admin.id)

    if (result.success) {
      showToast(result.data.message || 'Admin berhasil dihapus', 'success')
    } else {
      if (result.error.message.includes('sendiri')) {
        showToast('Tidak dapat menghapus akun sendiri!', 'error')
      } else {
        showToast(result.error.message || 'Gagal menghapus admin', 'error')
      }
    }
  }

  const openEditModal = (admin) => {
    setSelectedAdmin(admin)
    setFormData({
      username: admin.username,
      email: admin.email,
      password: '',
      password_confirmation: ''
    })
    setShowEditModal(true)
  }

  const openPasswordModal = (admin) => {
    setSelectedAdmin(admin)
    setFormData({
      username: '',
      email: '',
      password: '',
      password_confirmation: ''
    })
    setShowPasswordModal(true)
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
      <div className="flex gap-2 md:gap-3 mb-4 md:mb-6">
        <button className="btn btn-primary text-xs md:text-sm px-3 md:px-4 py-2 md:py-2.5" onClick={() => setShowAddModal(true)}>
          <svg width="14" height="14" className="md:w-4 md:h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
          </svg>
          <span className="hidden sm:inline">Tambah Admin Baru</span>
          <span className="sm:hidden">Tambah Admin</span>
        </button>
      </div>

      <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm mb-4 md:mb-6">
        <h3 className="text-bps-primary text-base md:text-lg font-semibold mb-3 md:mb-5 pb-2 md:pb-4 border-b border-gray-200">Daftar Akun Admin</h3>
        <div className="overflow-x-auto -mx-3 md:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden mx-3 md:mx-0">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-2 md:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">No</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Username</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-left text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden sm:table-cell">Email</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap hidden md:table-cell">Status</th>
                    <th className="px-2 md:px-4 py-2 md:py-3 text-center text-bps-primary font-semibold text-[10px] md:text-xs uppercase whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {admins.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-3 md:px-4 py-6 md:py-8 text-center text-gray-500 text-xs md:text-sm">
                        Belum ada admin terdaftar
                      </td>
                    </tr>
                  ) : (
                    admins.map((admin, index) => (
                      <tr key={admin.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[11px] md:text-sm text-center text-gray-900">{index + 1}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[11px] md:text-sm font-medium text-gray-900 whitespace-nowrap">{admin.username}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-[11px] md:text-sm text-gray-600 hidden sm:table-cell whitespace-nowrap">{admin.email}</td>
                        <td className="px-2 md:px-4 py-2 md:py-4 text-center hidden md:table-cell">
                          <span className="px-2 md:px-3 py-0.5 md:py-1 text-[10px] md:text-xs font-semibold rounded-full bg-green-100 text-green-700 whitespace-nowrap">
                            Aktif
                          </span>
                        </td>
                        <td className="px-2 md:px-4 py-2 md:py-4">
                          <div className="flex gap-1 md:gap-2 justify-center flex-wrap">
                            <button
                              onClick={() => openEditModal(admin)}
                              className="px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors whitespace-nowrap"
                              title="Edit Admin"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => openPasswordModal(admin)}
                              className="px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs bg-yellow-500 hover:bg-yellow-600 text-white rounded transition-colors whitespace-nowrap"
                              title="Reset Password"
                            >
                              <span className="hidden lg:inline">Reset Password</span>
                              <span className="lg:hidden">Reset</span>
                            </button>
                            <button
                              onClick={() => handleDeleteAdmin(admin)}
                              className="px-2 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs bg-red-500 hover:bg-red-600 text-white rounded transition-colors whitespace-nowrap"
                              title="Hapus Admin"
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

      {/* Add Admin Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-lg md:rounded-xl p-4 md:p-6 lg:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 md:mb-6">
              <h3 className="text-bps-primary text-base md:text-lg lg:text-xl font-semibold">Tambah Admin Baru</h3>
              <button className="text-xl md:text-2xl text-gray-500 hover:text-gray-800" onClick={() => setShowAddModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleAddAdmin}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-4 md:mb-6">
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Username</label>
                  <input
                    type="text"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Masukkan username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Email</label>
                  <input
                    type="email"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Masukkan email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-4 md:mb-6">
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Password</label>
                  <input
                    type="password"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Minimal 8 karakter"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Konfirmasi Password</label>
                  <input
                    type="password"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Konfirmasi password"
                    value={formData.password_confirmation}
                    onChange={(e) => setFormData({ ...formData, password_confirmation: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-2 md:gap-3">
                <button type="submit" className="btn btn-primary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2">Tambah Admin</button>
                <button type="button" className="btn btn-secondary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2" onClick={() => setShowAddModal(false)}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Admin Modal */}
      {showEditModal && selectedAdmin && (
        <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-lg md:rounded-xl p-4 md:p-6 lg:p-8 max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 md:mb-6">
              <h3 className="text-bps-primary text-base md:text-lg lg:text-xl font-semibold">Edit Admin</h3>
              <button className="text-xl md:text-2xl text-gray-500 hover:text-gray-800" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditAdmin}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-4 md:mb-6">
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Username</label>
                  <input
                    type="text"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Email</label>
                  <input
                    type="email"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-2 md:gap-3">
                <button type="submit" className="btn btn-primary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2">Update</button>
                <button type="button" className="btn btn-secondary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2" onClick={() => setShowEditModal(false)}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showPasswordModal && selectedAdmin && (
        <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center p-4" onClick={() => setShowPasswordModal(false)}>
          <div className="bg-white rounded-lg md:rounded-xl p-4 md:p-6 lg:p-8 max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 md:mb-6">
              <h3 className="text-bps-primary text-base md:text-lg lg:text-xl font-semibold">
                <span className="hidden sm:inline">Reset Password - {selectedAdmin.username}</span>
                <span className="sm:hidden">Reset Password</span>
              </h3>
              <button className="text-xl md:text-2xl text-gray-500 hover:text-gray-800" onClick={() => setShowPasswordModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleResetPassword}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-4 md:mb-6">
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Password Baru</label>
                  <input
                    type="password"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Minimal 8 karakter"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
                <div className="flex flex-col">
                  <label className="mb-1 md:mb-2 text-gray-700 font-medium text-xs md:text-sm">Konfirmasi Password</label>
                  <input
                    type="password"
                    className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
                    required
                    placeholder="Konfirmasi password"
                    value={formData.password_confirmation}
                    onChange={(e) => setFormData({ ...formData, password_confirmation: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-2 md:gap-3">
                <button type="submit" className="btn btn-primary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2">Reset Password</button>
                <button type="button" className="btn btn-secondary flex-1 md:flex-none text-xs md:text-sm px-3 md:px-4 py-2" onClick={() => setShowPasswordModal(false)}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
