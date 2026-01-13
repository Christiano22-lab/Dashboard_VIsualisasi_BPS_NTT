import { useState, useEffect } from 'react'
import FeedbackService from '../services/feedbackService'

export function useFeedback(initialFilter = 'all') {
  const [feedbacks, setFeedbacks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [stats, setStats] = useState({ total: 0, read: 0, unread: 0 })
  const [filter, setFilter] = useState(initialFilter)

  const loadFeedback = async (newFilter = filter) => {
    setLoading(true)
    setError(null)

    const result = await FeedbackService.getFeedback(newFilter)

    if (result.success) {
      setFeedbacks(result.data.data?.feedbacks || [])
      setStats(result.data.data?.stats || { total: 0, read: 0, unread: 0 })
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  const getFeedbackDetail = async (id) => {
    const result = await FeedbackService.getFeedbackDetail(id)
    return result
  }

  const markAsRead = async (id) => {
    const result = await FeedbackService.markAsRead(id)
    if (result.success) {
      await loadFeedback() // Refresh list
    }
    return result
  }

  const deleteFeedback = async (id) => {
    const result = await FeedbackService.deleteFeedback(id)
    if (result.success) {
      await loadFeedback() // Refresh list
    }
    return result
  }

  const deleteBulk = async (ids) => {
    const result = await FeedbackService.deleteBulk(ids)
    if (result.success) {
      await loadFeedback() // Refresh list
    }
    return result
  }

  const changeFilter = async (newFilter) => {
    setFilter(newFilter)
    await loadFeedback(newFilter)
  }

  useEffect(() => {
    loadFeedback()
  }, [])

  return {
    feedbacks,
    loading,
    error,
    stats,
    filter,
    loadFeedback,
    getFeedbackDetail,
    markAsRead,
    deleteFeedback,
    deleteBulk,
    changeFilter
  }
}
