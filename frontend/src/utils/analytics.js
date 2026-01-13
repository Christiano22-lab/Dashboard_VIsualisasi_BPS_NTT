import ReactGA from 'react-ga4'

// Flag untuk memastikan GA hanya initialize sekali
let isInitialized = false

// Inisialisasi Google Analytics
export const initGA = () => {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID

  // Prevent multiple initialization (React Strict Mode fix)
  if (isInitialized) {
    return
  }

  if (measurementId && measurementId !== 'G-XXXXXXXXXX') {
    ReactGA.initialize(measurementId, {
      gaOptions: {
        anonymizeIp: true, // Privacy-friendly
        send_page_view: false, // Prevent auto page view on init
      },
    })
    isInitialized = true
    console.log('Google Analytics initialized')
  } else {
    console.warn('Google Analytics Measurement ID not configured')
  }
}

// Track page view dengan debouncing untuk prevent duplicates
let lastTrackedPath = ''
let pageViewTimeout = null

export const trackPageView = (path, title) => {
  if (import.meta.env.VITE_GA_MEASUREMENT_ID && import.meta.env.VITE_GA_MEASUREMENT_ID !== 'G-XXXXXXXXXX') {
    // Clear previous timeout jika ada
    if (pageViewTimeout) {
      clearTimeout(pageViewTimeout)
    }

    // Debounce page view tracking (tunggu 100ms)
    pageViewTimeout = setTimeout(() => {
      // Only track if path berbeda dari yang terakhir
      if (path !== lastTrackedPath) {
        ReactGA.send({ hitType: 'pageview', page: path, title })
        lastTrackedPath = path
        console.log('Page view tracked:', path)
      }
    }, 100)
  }
}

// Track custom event
export const trackEvent = (category, action, label = null, value = null) => {
  if (import.meta.env.VITE_GA_MEASUREMENT_ID && import.meta.env.VITE_GA_MEASUREMENT_ID !== 'G-XXXXXXXXXX') {
    const eventParams = {
      category,
      action,
    }

    if (label) eventParams.label = label
    if (value !== null) eventParams.value = value

    ReactGA.event(eventParams)
  }
}

// Event helpers untuk tracking visualisasi
export const analytics = {
  // Track ketika user melihat halaman visualisasi
  trackVisualizationView: (visualizationId, visualizationTitle, chartType) => {
    trackEvent('Visualization', 'View', `${visualizationTitle} (${chartType})`, visualizationId)
  },

  // Track ketika user mengubah filter
  trackFilterChange: (filterType, filterValue) => {
    trackEvent('Visualization', 'Filter Change', `${filterType}: ${filterValue}`)
  },

  // Track ketika user download data
  trackDownload: (visualizationTitle, downloadType, format) => {
    trackEvent('Download', downloadType, `${visualizationTitle} - ${format}`)
  },

  // Track ketika user search
  trackSearch: (searchQuery) => {
    trackEvent('Search', 'Query', searchQuery)
  },

  // Track ketika user klik KPI card
  trackKPIClick: (kpiTitle) => {
    trackEvent('KPI', 'Click', kpiTitle)
  },

  // Track ketika user klik chart card di beranda
  trackChartCardClick: (chartTitle, chartType) => {
    trackEvent('Chart Card', 'Click', `${chartTitle} (${chartType})`)
  },
}
