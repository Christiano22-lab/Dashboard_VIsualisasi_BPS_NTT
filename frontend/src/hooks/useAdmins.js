import { useState, useEffect } from 'react'
import AdminService from '../services/adminService'

export function useAdmins() {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState({ total: 0 })

  const loadAdmins = async () => {
    setLoading(true)
    setError(null)

    const result = await AdminService.getAdmins()

    if (result.success) {
      setAdmins(result.data.data?.admins || [])
      setStats(result.data.data?.stats || { total: 0 })
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  const createAdmin = async (adminData) => {
    const result = await AdminService.createAdmin(adminData)
    if (result.success) {
      await loadAdmins() // Refresh list
    }
    return result
  }

  const updateAdmin = async (id, adminData) => {
    const result = await AdminService.updateAdmin(id, adminData)
    if (result.success) {
      await loadAdmins() // Refresh list
    }
    return result
  }

  const updatePassword = async (id, passwordData) => {
    const result = await AdminService.updatePassword(id, passwordData)
    return result
  }

  const deleteAdmin = async (id) => {
    const result = await AdminService.deleteAdmin(id)
    if (result.success) {
      await loadAdmins() // Refresh list
    }
    return result
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  return {
    admins,
    loading,
    error,
    stats,
    loadAdmins,
    createAdmin,
    updateAdmin,
    updatePassword,
    deleteAdmin
  }
}
