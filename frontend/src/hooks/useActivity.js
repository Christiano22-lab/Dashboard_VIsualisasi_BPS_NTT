import { useState, useEffect } from 'react'
import ActivityService from '../services/activityService'

/**
 * Custom hook for managing activity logs
 * @param {Object} options - Hook options
 * @param {number} options.limit - Number of logs to fetch
 * @param {boolean} options.autoLoad - Auto-load on mount
 * @returns {Object} Activity state and methods
 */
export function useActivity(options = {}) {
  const { limit = 50, autoLoad = true } = options

  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState({
    totalVisits: 0,
    todayVisits: 0,
    onlineNow: 0,
    totalAdmins: 0
  })

  /**
   * Load activity logs from backend
   */
  const loadActivities = async (params = {}) => {
    setLoading(true)
    setError(null)

    const queryParams = { limit, ...params }
    const result = await ActivityService.getActivityLogs(queryParams)

    if (result.success) {
      const responseData = result.data.data || {}
      setActivities(responseData.activities || [])
      setStats(responseData.stats || stats)
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  /**
   * Refresh activity logs
   */
  const refresh = () => {
    loadActivities()
  }

  useEffect(() => {
    if (autoLoad) {
      loadActivities()
    }
  }, [])

  return {
    activities,
    loading,
    error,
    stats,
    loadActivities,
    refresh
  }
}
