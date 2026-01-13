import React, { useEffect, useRef, useState, useCallback } from 'react'
import { createLineChart, createBarChart, createPieChart, createMiniChart, createChoroplethMap } from '../lib/d3-charts'

/**
 * D3Chart Component - Wrapper for D3.js charts with responsive resizing
 * @param {string} type - Chart type: 'line', 'bar', 'pie', 'mini'
 * @param {Object} data - Data object with labels and datasets/values
 * @param {Object} config - Configuration object (colors, showLegend, showGrid, etc.)
 * @param {Object} options - Deprecated, use config instead
 */
export default function D3Chart({ type = 'line', data, config = {}, options = {} }) {
  const containerRef = useRef(null)
  const resizeTimeoutRef = useRef(null)
  const [, forceUpdate] = useState({})
  const [showLabels, setShowLabels] = useState(false)

  // Merge config and options (config takes precedence)
  const chartConfig = { 
    ...options, 
    ...config,
    showLabels: type === 'choropleth' ? showLabels : undefined,
    showLeaderLines: type === 'pie' ? showLabels : undefined
  }

  // Debounced resize handler to prevent excessive re-renders
  const handleResize = useCallback(() => {
    if (resizeTimeoutRef.current) {
      clearTimeout(resizeTimeoutRef.current)
    }

    resizeTimeoutRef.current = setTimeout(() => {
      forceUpdate({}) // Force re-render on resize
    }, 150) // 150ms debounce
  }, [])

  // Expose label toggle function for download
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    
    // Attach toggle function to element for download utility
    el._toggleLabels = (enable) => {
      setShowLabels(enable)
    }
    
    return () => {
      if (el) {
        delete el._toggleLabels
      }
    }
  }, [])

  // Chart rendering effect
  useEffect(() => {
    const el = containerRef.current
    if (!el || !data) return

    const abortController = new AbortController()

    // Render chart based on type
    try {
      if (type === 'line') {
        createLineChart(el, data, chartConfig)
      } else if (type === 'bar') {
        createBarChart(el, data, chartConfig)
      } else if (type === 'pie') {
        createPieChart(el, data, chartConfig)
      } else if (type === 'mini') {
        createMiniChart(el, data, chartConfig)
      } else if (type === 'choropleth') {
        createChoroplethMap(el, data, { ...chartConfig, abortSignal: abortController.signal })
      } else {
        console.warn(`Unknown chart type: ${type}`)
      }
    } catch (error) {
      console.error('Error rendering chart:', error)
      if (el) {
        el.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#999;">Error rendering chart</div>'
      }
    }

    // Cleanup on unmount or re-render
    return () => {
      abortController.abort()
      if (el) {
        el.innerHTML = ''
        // Remove any tooltips that might have been created
        const tooltips = document.querySelectorAll('.bar-chart-tooltip, .line-chart-tooltip, .pie-chart-tooltip, .choropleth-tooltip')
        tooltips.forEach(tooltip => tooltip.remove())
      }
    }
  }, [type, data, JSON.stringify(chartConfig), showLabels])

  // ResizeObserver for responsive resizing
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(el)

    // Also listen to window resize for responsive margins
    window.addEventListener('resize', handleResize)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', handleResize)
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current)
      }
    }
  }, [handleResize])

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      style={{
        minHeight: type === 'mini' ? 'auto' : type === 'choropleth' ? '520px' : '400px',
        maxWidth: '100%'
      }}
    />
  )
}
