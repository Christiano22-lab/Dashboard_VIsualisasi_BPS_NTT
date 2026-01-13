import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getVisualizations, getLatestData, getVisualizationData } from '../services/api'
import D3Chart from '../components/D3Chart'
import { analytics } from '../utils/analytics'
import { getChartIcon } from '../utils/iconProvider'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'

// Import Swiper styles
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

export default function Beranda() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [kpiIndicators, setKpiIndicators] = useState([])
  const [kpiData, setKpiData] = useState({})
  const [visualizations, setVisualizations] = useState([])
  const [filteredVisualizations, setFilteredVisualizations] = useState([])
  const [chartPreviews, setChartPreviews] = useState({})
  const [searchQuery, setSearchQuery] = useState('')

  const KPI_LIMIT = 20 

  useEffect(() => {
    loadData()
    const onCacheUpdate = (e) => {
      if (!e?.detail?.key || !e.detail.data) return
      const { key, data } = e.detail
      if (key.startsWith('cache:visualizations')) {
        const vizData = data?.data || []
        setVisualizations(vizData)
        setFilteredVisualizations(vizData)
        setKpiIndicators(vizData.slice(0, KPI_LIMIT))
      }
    }
    window.addEventListener('cache:update', onCacheUpdate)
    return () => window.removeEventListener('cache:update', onCacheUpdate)
  }, [])

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredVisualizations(visualizations)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = visualizations.filter(viz =>
        viz.title.toLowerCase().includes(query) ||
        viz.indikator.nama.toLowerCase().includes(query) ||
        viz.indikator.kategori.toLowerCase().includes(query)
      )
      setFilteredVisualizations(filtered)

      // debounce
      const searchTimeout = setTimeout(() => {
        analytics.trackSearch(searchQuery)
      }, 1000)

      return () => clearTimeout(searchTimeout)
    }
  }, [searchQuery, visualizations])

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await getVisualizations()

      if (res?.success && res.data) {
        const vizData = res.data
        // KPI cards: ambil yang display_order terkecil (first 8)
        const kpiViz = vizData.slice(0, KPI_LIMIT)
        setKpiIndicators(kpiViz)

        // Fetch latest data for each KPI indicator
        const latestDataPromises = kpiViz.map(async (viz) => {
          try {
            const latestRes = await getLatestData(viz.indikator.kode)
            return {
              id: viz.id,
              data: latestRes?.success ? latestRes.data : null
            }
          } catch (error) {
            console.error(`Error loading latest data for ${viz.indikator.kode}:`, error)
            return { id: viz.id, data: null }
          }
        })

        const latestDataResults = await Promise.all(latestDataPromises)
        const latestDataMap = {}
        latestDataResults.forEach(result => {
          latestDataMap[result.id] = result.data
        })
        setKpiData(latestDataMap)

        // All visualizations untuk chart grid
        setVisualizations(vizData)
        setFilteredVisualizations(vizData)

        // Load mini chart previews (take first 6 for performance)
        loadChartPreviews(vizData.slice(0,20))
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Load mini chart preview data
  const loadChartPreviews = async (visualizationsToLoad) => {
    const previewPromises = visualizationsToLoad.map(async (viz) => {
      try {
        // Ambil data terbaru untuk mengetahui tahun terakhir yang tersedia
        const latestRes = await getLatestData(viz.indikator.kode)
        let tahunTerakhir = new Date().getFullYear() // fallback

        if (latestRes?.success && latestRes.data?.periode) {
          if (latestRes.data.periode.tahun) {
            tahunTerakhir = latestRes.data.periode.tahun
          } else if (latestRes.data.periode.label) {
            const yearMatch = latestRes.data.periode.label.match(/\d{4}/)
            if (yearMatch) {
              tahunTerakhir = parseInt(yearMatch[0])
            }
          }
        }

        const res = await getVisualizationData(viz.indikator.kode, {
          tahun: tahunTerakhir,
          wilayah_kode: '5300'
        })
        return {
          id: viz.id,
          data: res?.success ? res.data : null,
          chartType: viz.chart_type
        }
      } catch (error) {
        console.error(`Error loading preview for ${viz.indikator.kode}:`, error)
        return { id: viz.id, data: null, chartType: viz.chart_type }
      }
    })

    const results = await Promise.all(previewPromises)
    const previewMap = {}
    results.forEach(result => {
      previewMap[result.id] = result
    })
    setChartPreviews(previewMap)
  }

  // Navigate to visualization page with selected indicator
  const handleChartClick = (visualization, isKPICard = false) => {
    // Track the click event
    if (isKPICard) {
      analytics.trackKPIClick(visualization.title)
    } else {
      analytics.trackChartCardClick(visualization.title, visualization.chart_type)
    }

    navigate('/visualisasi', { state: { selectedVisualizationId: visualization.id } })
  }

  // Get latest value for KPI card
  const getLatestValue = (vizId) => {
    const data = kpiData[vizId]
    if (!data) {
      return { value: '—', period: 'Memuat...' }
    }
    return {
      value: data.formatted_value || data.nilai || '—',
      period: data.periode?.label || data.periode?.tahun || 'N/A'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-bps relative overflow-hidden py-20 md:py-32">
        <div className="bg-pattern absolute inset-0 opacity-50"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-10 text-center">
          <h2 className="text-white text-3xl md:text-5xl font-bold mb-4 relative inline-block pb-4">
            Dashboard Data Strategis<br />Provinsi Nusa Tenggara Timur
            <span className="absolute bottom-0 left-0 w-full h-1 bg-bps-accent"></span>
          </h2>
        </div>
      </section>

      {/* KPI Cards Section with Swiper Carousel */}
      <section className="max-w-7xl mx-auto px-4 md:px-10 -mt-20 md:-mt-32 mb-16 relative z-20">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-xl shadow-lg p-6 animate-pulse">
                <div className="h-12 w-12 bg-gray-200 rounded-full mb-4"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : kpiIndicators.length > 0 ? (
          <div className="relative px-6 md:px-12 overflow-visible">
            <Swiper
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={24}
              slidesPerView={1}
              navigation={{
                prevEl: '.swiper-button-prev-custom',
                nextEl: '.swiper-button-next-custom',
              }}
              pagination={{
                clickable: true,
                dynamicBullets: true,
              }}
              autoplay={{
                delay: 5000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              loop={kpiIndicators.length > 4}
              watchSlidesProgress={true}
              breakpoints={{
                640: {
                  slidesPerView: 2,
                  spaceBetween: 20,
                },
                768: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 24,
                },
              }}
              className="kpi-swiper"
            >
              {kpiIndicators.map((viz) => {
                const latestData = getLatestValue(viz.id)
                return (
                  <SwiperSlide key={viz.id}>
                    <div
                      className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-2 hover:scale-105 h-full"
                      onClick={() => handleChartClick(viz, true)}
                    >
                      {/* Icon */}
                      <div className="w-14 h-14 bg-bps-primary/10 rounded-full flex items-center justify-center mb-4">
                        {(() => {
                          const IconComponent = getChartIcon(viz.chart_type)
                          return <IconComponent className="w-8 h-8 text-bps-primary" />
                        })()}
                      </div>

                      {/* Title */}
                      <h3 className="text-bps-secondary text-sm font-semibold mb-3 line-clamp-2 min-h-[2.5rem]">
                        {viz.title}
                      </h3>

                      {/* Value */}
                      <p className="text-bps-primary text-3xl font-bold mb-2">
                        {latestData.value}
                      </p>

                      {/* Period */}
                      <p className="text-gray-500 text-xs">
                        {latestData.period}
                      </p>
                    </div>
                  </SwiperSlide>
                )
              })}
            </Swiper>

            {/* Custom Navigation Buttons - Outside Swiper */}
            <button
              className="swiper-button-prev-custom absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-bps-primary hover:bg-bps-primary hover:text-white transition-colors"
              aria-label="Previous KPI card"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <button
              className="swiper-button-next-custom absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-bps-primary hover:bg-bps-primary hover:text-white transition-colors"
              aria-label="Next KPI card"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 text-sm">
            Belum ada data KPI
          </div>
        )}
      </section>

      {/* Visualization Section */}
      <section className="bg-gradient-bps relative py-16">
        <div className="bg-pattern absolute inset-0"></div>
        <div className="relative max-w-7xl mx-auto px-4 md:px-8 lg:px-10">
          <h2 className="text-white text-4xl font-bold text-center mb-9">Visualisasi Data</h2>

          {/* Search Box */}
          <div className="max-w-2xl mx-auto mb-10 sm:mb-12 px-3 sm:px-0">
            <div className="flex items-center bg-white rounded-full shadow-lg px-3 sm:px-4 py-2.5 sm:py-3 focus-within:ring-4 focus-within:ring-bps-accent/30">
              <input
                type="text"
                placeholder="Cari data statistik..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent px-1 sm:px-2 text-sm focus:outline-none"
              />
              <button className="w-9 h-9 sm:w-10 sm:h-10 bg-bps-primary rounded-full flex items-center justify-center text-white hover:bg-bps-secondary transition-colors shadow border border-white/60 flex-shrink-0">
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Visualization Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {loading ? (
              // Loading skeletons
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-lg p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded mb-4 w-3/4"></div>
                  <div className="h-40 bg-gray-200 rounded"></div>
                </div>
              ))
            ) : filteredVisualizations.length > 0 ? (
              filteredVisualizations.map((viz, index) => (
                <div
                  key={viz.id}
                  onClick={() => handleChartClick(viz)}
                  className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 cursor-pointer transform hover:-translate-y-2 hover:scale-[1.02] animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {/* Card Header */}
                  <div className="px-5 sm:px-6 py-4 border-b border-gray-100">
                    <h3 className="text-bps-primary text-lg font-bold mb-1 line-clamp-2">
                      {viz.title}
                    </h3>
                    <p className="text-gray-500 text-xs">
                      {viz.indikator.kategori} • {viz.indikator.satuan}
                    </p>
                  </div>

                  {/* Chart Preview */}
                  <div className="p-2 bg-gray-50 h-48 flex items-center justify-center relative overflow-hidden transition-all duration-300 hover:bg-gray-100">
                    {chartPreviews[viz.id]?.data?.chart_data ? (
                      <div className="w-full h-full pointer-events-auto transition-transform duration-300 hover:scale-[1.01]">
                        <D3Chart
                          type={
                            chartPreviews[viz.id].chartType === 'choropleth' ? 'choropleth' :
                            chartPreviews[viz.id].chartType === 'pie' ? 'pie' :
                            'mini'
                          }
                          data={chartPreviews[viz.id].data.chart_data}
                          config={{
                            ...(chartPreviews[viz.id].data.config?.config_json || {}),
                            colors: chartPreviews[viz.id].data.config?.config_json?.colors || ['#003D7A'],
                            showLegend: chartPreviews[viz.id].chartType === 'pie' ? false : false,
                            showLabels: chartPreviews[viz.id].chartType === 'pie' ? false : undefined,
                            showPercentage: chartPreviews[viz.id].chartType === 'pie' ? true : undefined,
                            showGrid: false,
                            responsive: true,
                            chartType: chartPreviews[viz.id].chartType,
                            height: chartPreviews[viz.id].chartType === 'choropleth'
                              ? (typeof window !== 'undefined' && window.innerWidth < 640 ? 220 : 220)
                              : chartPreviews[viz.id].chartType === 'pie'
                              ? 192
                              : undefined,
                            margin: chartPreviews[viz.id].chartType === 'choropleth'
                              ? { top: 8, right: 8, bottom: 36, left: 8 }
                              : undefined
                          }}
                        />
                      </div>
                    ) : (
                      <div className="text-gray-400 text-center animate-pulse">
                        <svg className="w-16 h-16 mx-auto mb-2 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                        </svg>
                        <p className="text-sm">Memuat preview...</p>
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 sm:px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <span className="text-xs text-gray-500 block">
                      Tipe: {viz.chart_type}
                    </span>
                    <button className="text-bps-accent text-sm font-semibold hover:text-bps-primary flex items-center gap-1 self-start sm:self-auto">
                      Lihat Detail
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-gray-300 text-sm col-span-full">
                {searchQuery ? 'Tidak ada hasil yang ditemukan' : 'Belum ada data visualisasi'}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
