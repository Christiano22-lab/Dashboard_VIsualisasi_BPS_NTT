import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getVisualizations, getVisualizationData } from '../services/api'
import D3Chart from '../components/D3Chart'
import MultiSelectDropdown from '../components/MultiSelectDropdown'
import DownloadModal from '../components/DownloadModal'
import { downloadExcel, downloadCSV, downloadChartAsPNG, sanitizeFilename } from '../utils/downloadUtils'
import { median } from 'd3'
import { analytics } from '../utils/analytics'

export default function Visualisasi() {
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [visualizations, setVisualizations] = useState([])
  const [selectedVisualization, setSelectedVisualization] = useState(null)
  const [visualizationData, setVisualizationData] = useState(null)

  // Filter
  const currentYear = new Date().getFullYear()
  const [selectedYears, setSelectedYears] = useState([currentYear]) // Multiple select untuk tahun
  const [selectedVervars, setSelectedVervars] = useState([])
  const [selectedWilayah, setSelectedWilayah] = useState('5300') // Default NTT

  const [error, setError] = useState(null)

  // Helper: geser "Provinsi Nusa Tenggara Timur" ke posisi akhir (row/col)
  const reorderNTT = (labels = [], datasets = []) => {
    const isNTT = (text = '') => text.toLowerCase().includes('nusa tenggara timur')

    // Reorder labels (rows) and keep dataset values aligned
    let labelOrder = labels.map((label, idx) => ({ label, idx }))
    const nttLabel = labelOrder.find(item => isNTT(item.label))
    if (nttLabel) {
      labelOrder = labelOrder.filter(item => item !== nttLabel)
      labelOrder.push(nttLabel)
    }
    const reorderedLabels = labelOrder.map(item => item.label)
    const reorderedDatasets = datasets.map(ds => {
      const newData = labelOrder.map(item => ds.data[item.idx])
      return { ...ds, data: newData }
    })

    // Reorder dataset columns: place any dataset labeled NTT to the far right
    const nttDatasets = reorderedDatasets.filter(ds => isNTT(ds.label))
    const otherDatasets = reorderedDatasets.filter(ds => !isNTT(ds.label))

    return {
      labels: reorderedLabels,
      datasets: [...otherDatasets, ...nttDatasets],
    }
  }

  // Download modal
  const [showDownloadModal, setShowDownloadModal] = useState(false)

  const minYear = 2020
  const maxYear = 2025

  // Scroll ke atas saat halaman dimuat
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Load all available visualization
  useEffect(() => {
    async function loadVisualizations() {
      try {
        setLoading(true)
        setError(null)
        const res = await getVisualizations()

        if (res?.success && res.data && res.data.length > 0) {
          setVisualizations(res.data)

          // Check if visualization ID was passed from navigation
          const selectedId = location.state?.selectedVisualizationId
          if (selectedId) {
            const selectedViz = res.data.find(v => v.id === selectedId)
            setSelectedVisualization(selectedViz || res.data[0])
          } else {
            // Select first visualization by default
            setSelectedVisualization(res.data[0])
          }
        } else {
          setVisualizations([])
          setError('Belum ada visualisasi yang dikonfigurasi. Silakan hubungi administrator.')
        }
      } catch (error) {
        console.error('Error loading visualizations:', error)
        setError('Gagal memuat daftar visualisasi.')
      } finally {
        setLoading(false)
      }
    }
    loadVisualizations()
  }, [location.state])

  // Load specific visualization data when filters change
  useEffect(() => {
    if (selectedVisualization) {
      loadVisualizationData()

      // Track visualization view
      analytics.trackVisualizationView(
        selectedVisualization.id,
        selectedVisualization.title,
        selectedVisualization.chart_type
      )
    }
  }, [selectedVisualization, selectedYears, selectedVervars, selectedWilayah])

  const loadVisualizationData = async () => {
    if (!selectedVisualization) return

    try {
      setLoading(true)
      setError(null)

      // Validasi selectedYears
      if (!selectedYears || selectedYears.length === 0) {
        setLoading(false)
        setVisualizationData(null)
        setError('Silakan pilih minimal satu tahun.')
        return
      }

      const hasVervar = selectedVisualization.indikator.has_vervar
      const hasSelectedVervars = selectedVervars.length > 0
      const isPieChart = selectedVisualization.chart_type === 'pie'
      const isChoropleth = selectedVisualization.chart_type === 'choropleth'

      // Untuk choropleth, hanya boleh 1 tahun
      if (isChoropleth && selectedYears.length > 1) {
        setLoading(false)
        setVisualizationData(null)
        setError('Peta choropleth hanya mendukung satu tahun. Silakan pilih hanya 1 tahun.')
        return
      }

      // Determine which vervars to fetch
      const vervarsToFetch = (() => {
        if (isChoropleth) {
          return hasVervar && hasSelectedVervars ? selectedVervars : [null]
        }
        if (isPieChart && hasVervar) {
          // For pie charts, always fetch per vervar so slices map to categories
          if (hasSelectedVervars) return selectedVervars
          return (selectedVisualization.indikator.vervar_config || []).map(v => v.id).filter(Boolean)
        }
        return hasVervar && hasSelectedVervars ? selectedVervars : [null]
      })() // null means fetch all/no vervar filter

      if (vervarsToFetch.length === 0) {
        setLoading(false)
        setVisualizationData(null)
        setError('Tidak ada kategori data yang dapat ditampilkan.')
        return
      }

      // Determine which years to fetch
      // Sort years untuk memastikan urutan yang benar
      const yearsToFetch = [...selectedYears].sort((a, b) => a - b)

      // Fetch data for each combination of year and vervar
      const dataPromises = []
      yearsToFetch.forEach(year => {
        vervarsToFetch.forEach(vervar => {
          const filters = {
            tahun: year,
            wilayah_kode: selectedWilayah,
          }

          // Only add vervar filter if it's not null
          if (vervar !== null) {
            filters.vervar = vervar
          }

          dataPromises.push(
            getVisualizationData(selectedVisualization.indikator.kode, filters)
              .then(res => ({
                year,
                vervar,
                data: res?.success ? res.data : null
              }))
              .catch(() => ({ year, vervar, data: null }))
          )
        })
      })

      const allDataResults = await Promise.all(dataPromises)

      if (selectedVisualization.chart_type === 'pie') {
        const pieData = buildPieChartData(allDataResults, selectedVisualization)

        if (pieData) {
          setVisualizationData(pieData)
        } else {
          setVisualizationData(null)
          setError('Data tidak tersedia untuk filter yang dipilih.')
        }
        return
      }

      if (isChoropleth) {
        const choroplethData = combineChoroplethData(allDataResults, selectedVervars)

        if (choroplethData) {
          setVisualizationData(choroplethData)
        } else {
          setVisualizationData(null)
          setError('Data peta tidak tersedia untuk filter yang dipilih.')
        }
        return
      }

      // If single year and single/no vervar, use data as-is but add year to labels
      if (yearsToFetch.length === 1 && vervarsToFetch.length === 1) {
        const result = allDataResults[0]
        if (result.data) {
          // Add year to labels for time-series charts
          if (selectedVisualization.chart_type === 'line' || selectedVisualization.chart_type === 'bar' || selectedVisualization.chart_type === 'area') {
            const freq = getFrequency(result.data.chart_data.labels)

            if (freq === 'monthly' || freq === 'quarterly') {
              const updatedLabels = result.data.chart_data.labels.map(label => {
                if (freq === 'monthly') {
                  return `${abbreviateMonth(label)}-${result.year}`
                } else if (freq === 'quarterly') {
                  return `${normalizeQuarterLabel(label)}-${result.year}`
                }
                return label
              })

              setVisualizationData({
                ...result.data,
                chart_data: {
                  ...result.data.chart_data,
                  labels: updatedLabels
                },
                metadata: {
                  ...result.data.metadata,
                  frequency: freq
                }
              })
            } else {
              setVisualizationData(result.data)
            }
          } else {
            setVisualizationData(result.data)
          }
        } else {
          setVisualizationData(null)
          setError('Data tidak tersedia untuk filter yang dipilih.')
        }
      } else if (yearsToFetch.length === 1 && vervarsToFetch.length > 1) {
        // Multiple vervars, single year - combine as multiple datasets
        const combinedData = combineMultiVervarData(allDataResults, selectedVisualization, yearsToFetch[0])

        if (combinedData) {
          setVisualizationData(combinedData)
        } else {
          setVisualizationData(null)
          setError('Data tidak tersedia untuk filter yang dipilih.')
        }
      } else if (yearsToFetch.length > 1 && vervarsToFetch.length === 1) {
        // Multiple years, single/no vervar - combine as timeline extension
        const yearDataResults = allDataResults.map(r => ({
          year: r.year,
          data: r.data
        }))

        const combinedData = combineMultiYearData(yearDataResults, selectedVisualization)

        if (combinedData) {
          setVisualizationData(combinedData)
        } else {
          setVisualizationData(null)
          setError('Data tidak tersedia untuk filter yang dipilih.')
        }
      } else {
        // Multiple years AND multiple vervars - combine both ways
        const combinedData = combineMultiYearAndVervarData(allDataResults, selectedVisualization, yearsToFetch, vervarsToFetch)

        if (combinedData) {
          setVisualizationData(combinedData)
        } else {
          setVisualizationData(null)
          setError('Data tidak tersedia untuk filter yang dipilih.')
        }
      }
    } catch (error) {
      console.error('Error loading visualization data:', error)
      setError('Gagal memuat data visualisasi.')
      setVisualizationData(null)
    } finally {
      setLoading(false)
    }
  }

  // Helper function to check if labels are monthly data (Indonesian month names)
  const isMonthlyData = (labels) => {
    if (!labels || labels.length === 0) return false

    const monthNames = [
      'januari', 'februari', 'maret', 'april', 'mei', 'juni',
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember'
    ]

    // Check if first label contains any month name (case insensitive)
    const firstLabel = labels[0].toLowerCase()
    return monthNames.some(month => firstLabel.includes(month))
  }

  // Detect frequency of the time-series labels: 'monthly', 'quarterly', 'yearly', or 'other'
  const getFrequency = (labels) => {
    if (!labels || labels.length === 0) return 'other'

    const first = labels[0].toLowerCase()

    // Monthly detection
    const monthNames = [
      'januari', 'februari', 'maret', 'april', 'mei', 'juni',
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
      'jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'ags', 'sep', 'okt', 'nov', 'des'
    ]
    if (monthNames.some(m => first.includes(m))) return 'monthly'

    // Quarterly detection: look for 'triwul', 'triwulan', 'tw ', 'q1', 'q2', 'q3', 'q4', or roman I..IV
    if (first.includes('triwul') || first.includes('triwulan') || first.match(/\btw\b/) || first.match(/q[1-4]/) || first.match(/\b(i|ii|iii|iv)\b/)) return 'quarterly'

    // Yearly detection (label is a year number)
    if (/^\d{4}$/.test(first.trim())) return 'yearly'

    return 'other'
  }

  const normalizeQuarterLabel = (label) => {
    if (!label) return label
    const s = label.toString().toLowerCase()

    if (s.match(/q\s*1|q1|1st quarter|quarter 1/)) return 'Q1'
    if (s.match(/q\s*2|q2|2nd quarter|quarter 2/)) return 'Q2'
    if (s.match(/q\s*3|q3|3rd quarter|quarter 3/)) return 'Q3'
    if (s.match(/q\s*4|q4|4th quarter|quarter 4/)) return 'Q4'

    // Indonesian variants
    if (s.includes('triwulan i') || s.includes('triwulan 1') || s.includes('\b i\b')) return 'Q1'
    if (s.includes('triwulan ii') || s.includes('triwulan 2') || s.includes('\b ii\b')) return 'Q2'
    if (s.includes('triwulan iii') || s.includes('triwulan 3') || s.includes('\b iii\b')) return 'Q3'
    if (s.includes('triwulan iv') || s.includes('triwulan 4') || s.includes('\b iv\b')) return 'Q4'

    // Fallback: try to extract a number 1-4
    const numMatch = s.match(/[1-4]/)
    if (numMatch) return `Q${numMatch[0]}`

    return label
  }

  // Helper function to abbreviate Indonesian month names
  const abbreviateMonth = (monthName) => {
    const monthMap = {
      'Januari': 'Jan',
      'Februari': 'Feb',
      'Maret': 'Mar',
      'April': 'Apr',
      'Mei': 'Mei',
      'Juni': 'Jun',
      'Juli': 'Jul',
      'Agustus': 'Ags',
      'September': 'Sep',
      'Oktober': 'Okt',
      'November': 'Nov',
      'Desember': 'Des'
    }
    return monthMap[monthName] || monthName
  }

  // Combine data from multiple years into a single visualization
  // This concatenates time-series data (extends the timeline)
  const combineMultiYearData = (yearDataResults, visualization) => {
    const validData = yearDataResults.filter(r => r.data !== null)

    if (validData.length === 0) return null

    // Get the first valid data as template
    const template = validData[0].data

    // For line/bar/area charts, concatenate the timeline
    // X-axis extends: Jan 2024, Feb 2024, ..., Dec 2024, Jan 2025, Feb 2025, ...
    if (visualization.chart_type === 'line' || visualization.chart_type === 'bar' || visualization.chart_type === 'area') {
      const freq = getFrequency(template.chart_data.labels)

      // Concatenate labels from all years
      const combinedLabels = []
      validData.forEach(yearData => {
        if (freq === 'monthly') {
          const yearLabels = yearData.data.chart_data.labels.map(label => `${abbreviateMonth(label)}-${yearData.year}`)
          combinedLabels.push(...yearLabels)
        } else if (freq === 'quarterly') {
          const yearLabels = yearData.data.chart_data.labels.map(label => `${normalizeQuarterLabel(label)}-${yearData.year}`)
          combinedLabels.push(...yearLabels)
        } else {
          combinedLabels.push(yearData.year.toString())
        }
      })

      // Get number of datasets from first year
      const numDatasets = template.chart_data.datasets.length

      // For each dataset, concatenate data from all years
      const combinedDatasets = []
      for (let i = 0; i < numDatasets; i++) {
        const datasetLabel = template.chart_data.datasets[i].label
        const combinedData = []
        validData.forEach(yearData => {
          const yearDataset = yearData.data.chart_data.datasets[i]
          if (yearDataset) {
            if (freq === 'monthly' || freq === 'quarterly') {
              // For monthly/quarterly data, concatenate all data points
              combinedData.push(...yearDataset.data)
            } else {
              // For yearly/other data, take the first/aggregate value
              const aggregateValue = yearDataset.data.reduce((sum, val) => sum + val, 0) / yearDataset.data.length
              combinedData.push(aggregateValue)
            }
          }
        })

        combinedDatasets.push({
          label: datasetLabel,
          data: combinedData
        })
      }

      const combinedChartData = {
        labels: combinedLabels,
        datasets: combinedDatasets
      }

      return {
        ...template,
        chart_data: combinedChartData,
        metadata: {
          ...template.metadata,
          years: validData.map(r => r.year),
          frequency: freq
        }
      }
    } else {
      // For pie charts, only use the last year's data
      return validData[validData.length - 1].data
    }
  }

  // Combine data from multiple vervars into a single visualization (single year)
  // This creates multiple datasets (one per vervar) on the same chart
  const combineMultiVervarData = (allDataResults, visualization, year) => {
    const validData = allDataResults.filter(r => r.data !== null)

    if (validData.length === 0) return null

    // Get the first valid data as template
    const template = validData[0].data

    // For line/bar/area charts, combine as multiple datasets
    if (visualization.chart_type === 'line' || visualization.chart_type === 'bar' || visualization.chart_type === 'area') {
      // Use labels from first dataset (should be same across all vervars)
      // Add year to labels for monthly/quarterly data
      const freq = getFrequency(template.chart_data.labels)
      let combinedLabels = template.chart_data.labels

      if (freq === 'monthly') {
        combinedLabels = template.chart_data.labels.map(label => `${abbreviateMonth(label)}-${year}`)
      } else if (freq === 'quarterly') {
        combinedLabels = template.chart_data.labels.map(label => `${normalizeQuarterLabel(label)}-${year}`)
      }

      // Collect all datasets from all vervars
      const combinedDatasets = []

      validData.forEach(vervarResult => {
        if (vervarResult.data && vervarResult.data.chart_data.datasets) {
          // Get vervar label from indikator config
          const vervarConfig = selectedVisualization.indikator.vervar_config.find(
            v => v.id === vervarResult.vervar
          )
          const vervarLabel = vervarConfig ? vervarConfig.label : `Vervar ${vervarResult.vervar}`

          // Add each dataset from this vervar
          vervarResult.data.chart_data.datasets.forEach(dataset => {
            combinedDatasets.push({
              label: `${vervarLabel}`,
              data: dataset.data
            })
          })
        }
      })

      const combinedChartData = {
        labels: combinedLabels,
        datasets: combinedDatasets
      }

      return {
        ...template,
        chart_data: combinedChartData,
        metadata: {
          ...template.metadata,
          vervars: validData.map(r => r.vervar),
          frequency: freq
        }
      }
    } else {
      // For pie charts, only use the first vervar's data
      return validData[0].data
    }
  }

  // Combine data from multiple years AND multiple vervars
  // This creates multiple datasets (one per vervar) across extended timeline
  const combineMultiYearAndVervarData = (allDataResults, visualization, yearsToFetch, vervarsToFetch) => {
    const validData = allDataResults.filter(r => r.data !== null)

    if (validData.length === 0) return null

    const template = validData[0].data

    if (visualization.chart_type === 'line' || visualization.chart_type === 'bar' || visualization.chart_type === 'area') {
      const freq = getFrequency(template.chart_data.labels)

      // Build combined labels from all years
      const combinedLabels = []
      yearsToFetch.forEach(year => {
        const yearData = validData.find(r => r.year === year)
        if (yearData) {
          if (freq === 'monthly') {
            const yearLabels = yearData.data.chart_data.labels.map(label => `${abbreviateMonth(label)}-${yearData.year}`)
            combinedLabels.push(...yearLabels)
          } else if (freq === 'quarterly') {
            const yearLabels = yearData.data.chart_data.labels.map(label => `${normalizeQuarterLabel(label)}-${yearData.year}`)
            combinedLabels.push(...yearLabels)
          } else {
            combinedLabels.push(year.toString())
          }
        }
      })

      // Create one dataset per vervar, combining data across all years
      const combinedDatasets = []

      vervarsToFetch.forEach(vervar => {
        // Get vervar label
        const vervarConfig = selectedVisualization.indikator.vervar_config.find(v => v.id === vervar)
        const vervarLabel = vervarConfig ? vervarConfig.label : `Vervar ${vervar}`

        const vervarData = []

        yearsToFetch.forEach(year => {
          const yearVervarData = validData.find(r => r.year === year && r.vervar === vervar)

          if (yearVervarData && yearVervarData.data.chart_data.datasets[0]) {
            const dataset = yearVervarData.data.chart_data.datasets[0]
            if (freq === 'monthly' || freq === 'quarterly') {
              vervarData.push(...dataset.data)
            } else {
              const aggregateValue = dataset.data.reduce((sum, val) => sum + val, 0) / dataset.data.length
              vervarData.push(aggregateValue)
            }
          }
        })

        combinedDatasets.push({
          label: vervarLabel,
          data: vervarData
        })
      })

      const combinedChartData = {
        labels: combinedLabels,
        datasets: combinedDatasets
      }

      return {
        ...template,
        chart_data: combinedChartData,
        metadata: {
          ...template.metadata,
          years: yearsToFetch,
          vervars: vervarsToFetch,
          frequency: freq
        }
      }
    } else {
      // For pie charts, only use the last year and first vervar
      return validData[validData.length - 1].data
    }
  }

  // Combine choropleth data to honor multiple selected categories/regions
  const combineChoroplethData = (allDataResults, selectedVervars) => {
    const validData = allDataResults.filter(r => r.data)
    if (validData.length === 0) {
      const fallback = allDataResults.find(r => r.data)
      return fallback ? fallback.data : null
    }

    const baseTemplate = validData[0].data
    const baseValueKey = baseTemplate.value_key || 'value'

    const buildFeatures = entry => {
      const data = entry.data
      if (data.features && data.features.length) return data.features

      const labels = data.chart_data?.labels || []
      const ds = data.chart_data?.datasets?.[0]?.data || []

      return labels
        .map((label, idx) => {
          const rawVal = ds[idx]
          const value = typeof rawVal === 'number' ? rawVal : Number(rawVal)
          if (!Number.isFinite(value)) return null

          const normalized = label
          const kodeWilayah = data.features?.[idx]?.kode_wilayah || null

          return {
            name: normalized,
            join_name: normalized,
            kode_wilayah: kodeWilayah || normalized,
            nama_wilayah: normalized,
            value
          }
        })
        .filter(Boolean)
    }

    // If only one dataset, use it directly (but ensure features exist)
    if (validData.length === 1) {
      const only = validData[0]
      const features = buildFeatures(only)
      if (features && features.length) {
        return {
          ...only.data,
          features,
          geojson_path: only.data.geojson_path || '/geo/ntt-kabkota.geojson',
          data_key: 'name',
          kode_key: 'name',
          geo_key: 'name',
          name_key: 'name',
          value_key: only.data.value_key || baseValueKey
        }
      }
      return {
        ...only.data,
        geojson_path: only.data.geojson_path || '/geo/ntt-kabkota.geojson',
        data_key: 'name',
        kode_key: 'name',
        geo_key: 'name',
        name_key: 'name',
        value_key: only.data.value_key || baseValueKey
      }
    }

    // Merge features from selected vervars (or all when no selection)
    // PERBAIKAN: Jangan overwrite wilayah yang sudah punya nilai valid
    const mergedByKey = new Map()

    validData.forEach((entry) => {
      const features = buildFeatures(entry)

      features.forEach(f => {
        const key =
          f.join_name ||
          f.kode_wilayah ||
          f.name ||
          f.nama_wilayah ||
          f.properties?.join_name ||
          f.properties?.kode_wilayah ||
          f.properties?.name

        if (!key) return

        if (!mergedByKey.has(key)) {
          mergedByKey.set(key, { ...f })
        } else {
          const newValue = f.value

          // Update hanya jika nilai baru valid dan lebih prioritas
          if (newValue != null && Number.isFinite(newValue)) {
            mergedByKey.set(key, { ...f })
          }
        }
      })
    })

    const mergedFeatures = Array.from(mergedByKey.values())
    if (!mergedFeatures.length) return null

    const normalizedFeatures = mergedFeatures.map(f => {
      const name = f.name || f.join_name || f.nama_wilayah || f.kode_wilayah
      return {
        ...f,
        name,
        join_name: f.join_name || name,
        kode_wilayah: f.kode_wilayah || name,
        nama_wilayah: f.nama_wilayah || name,
      }
    })

    const base = validData[0].data
    const labels = normalizedFeatures.map(f => f.name)
    const values = normalizedFeatures.map(f => f.value)

    // PENTING: Jangan spread ...base karena bisa overwrite properties yang kita set
    // Hanya ambil properties yang kita butuhkan dari base
    const finalData = {
      config: base.config,
      indikator: base.indikator,
      metadata: {
        ...base.metadata,
        vervars: selectedVervars && selectedVervars.length ? selectedVervars : base.metadata?.vervars
      },
      // Set properties untuk choropleth map
      features: normalizedFeatures,
      geojson_path: base.geojson_path || '/geo/ntt-kabkota.geojson',
      data_key: 'name',
      kode_key: 'name',
      geo_key: 'name',
      name_key: 'name',
      value_key: base.value_key || baseValueKey,
      chart_data: {
        labels,
        datasets: [
          {
            label: base.chart_data?.datasets?.[0]?.label || 'Data',
            data: values
          }
        ]
      }
    }

    return finalData
  }

  // Build pie chart data so slices represent vervar/category instead of years
  const buildPieChartData = (allDataResults, visualization) => {
    const validData = allDataResults.filter(r => r.data && r.data.chart_data)
    if (validData.length === 0) return null

    const hasVervar = visualization.indikator?.has_vervar
    const latestYear = Math.max(...validData.map(r => r.year || 0)) || null
    const latestYearData = validData.filter(r => (r.year || 0) === (latestYear || 0))

    if (hasVervar && latestYearData.length > 0) {
      const vervarConfig = visualization.indikator.vervar_config || []

      const slices = latestYearData
        .map(entry => {
          const dataset = entry.data?.chart_data?.datasets?.[0]
          if (!dataset) return null

          const numericValues = (dataset.data || [])
            .map(v => (typeof v === 'number' ? v : Number(v)))
            .filter(v => !isNaN(v) && isFinite(v))

          if (numericValues.length === 0) return null

          const vervarLabel = (() => {
            const cfg = vervarConfig.find(v => v.id === entry.vervar)
            if (cfg) return cfg.label
            if (entry.vervar !== null && entry.vervar !== undefined) return `Vervar ${entry.vervar}`
            return dataset.label || 'Kategori'
          })()

          return { label: vervarLabel, value: numericValues[numericValues.length - 1] }
        })
        .filter(Boolean)

      if (slices.length === 0) return null

      const template = latestYearData[0].data

      return {
        ...template,
        chart_data: {
          labels: slices.map(s => s.label),
          datasets: [
            {
              label: latestYear ? `Distribusi ${latestYear}` : 'Distribusi',
              data: slices.map(s => s.value)
            }
          ]
        },
        metadata: {
          ...template.metadata,
          years: latestYear ? [latestYear] : template?.metadata?.years,
          vervars: slices.map(s => s.label)
        }
      }
    }

    // Fallback: preserve previous behavior when no vervar is available
    const fallback = latestYearData[0] || validData[validData.length - 1]
    return fallback ? fallback.data : null
  }

  const handleDownload = async (type, format) => {
    if (!visualizationData) {
      alert('Tidak ada data untuk diunduh')
      return
    }

    try {
      // Generate filename from visualization title
      const baseFilename = sanitizeFilename(
        visualizationData.config.title || 'data_visualisasi'
      )

      if (type === 'data') {
        // Download data as Excel or CSV
        const downloadData = {
          labels: visualizationData.chart_data.labels,
          datasets: visualizationData.chart_data.datasets,
          title: visualizationData.config.title,
          subtitle: `${visualizationData.indikator.kategori} | ${visualizationData.indikator.satuan}${
            visualizationData.metadata?.wilayah?.nama
              ? ` | ${visualizationData.metadata.wilayah.nama}`
              : ''
          } | ${formatSelectedYears()}`
        }

        let result
        if (format === 'xlsx') {
          result = downloadExcel(downloadData, baseFilename)
        } else {
          result = downloadCSV(downloadData, baseFilename)
        }

        if (result.success) {
          // Track download event
          analytics.trackDownload(visualizationData.config.title, 'Data', format.toUpperCase())
          alert(`File berhasil diunduh: ${result.filename}`)
        } else {
          alert(`Gagal mengunduh file: ${result.error}`)
        }
      } else if (type === 'chart') {
        // Download chart as PNG
        // Wait a bit to ensure modal is closed
        await new Promise(resolve => setTimeout(resolve, 100))

        // Determine if this is a choropleth or pie chart
        const chartType = visualizationData.config.chart_type
        const isChoropleth = chartType === 'choropleth'
        const isPie = chartType === 'pie'

        const result = await downloadChartAsPNG('#chart-download-container', baseFilename, {
          chartType,
          enableLabels: isChoropleth || isPie
        })

        if (result.success) {
          // Track download event
          analytics.trackDownload(visualizationData.config.title, 'Chart', 'PNG')
          alert(`Grafik berhasil diunduh: ${result.filename}`)
        } else {
          alert(`Gagal mengunduh grafik: ${result.error}`)
        }
      }
    } catch (error) {
      console.error('Error during download:', error)
      alert('Terjadi kesalahan saat mengunduh file')
    }
  }

  // Calculate statistics from chart data
  const getStatistics = () => {
    if (!visualizationData || !visualizationData.chart_data || !visualizationData.chart_data.datasets) {
      return { max: '-', min: '-', avg: '-' , median: '-', variance: '-'  }
    }

    const datasets = visualizationData.chart_data.datasets
    // Convert all values to numbers and filter out NaN/invalid values
    const allValues = datasets
      .flatMap(ds => ds.data || [])
      .map(v => typeof v === 'number' ? v : Number(v))
      .filter(v => !isNaN(v) && isFinite(v))

    if (allValues.length === 0) {
      return { max: '-', min: '-', avg: '-' , median: '-', variance: '-'}
    }

    const max = Math.max(...allValues)
    const min = Math.min(...allValues)
    const avg = allValues.reduce((a, b) => a + b, 0) / allValues.length
    const med = median(allValues)
    const variance = allValues.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / allValues.length

    return {
      max: max.toFixed(2),
      min: min.toFixed(2),
      avg: avg.toFixed(2),
      median: med.toFixed(2),
      variance: variance.toFixed(2)
    }
  }

  const stats = getStatistics()

  // Helper function untuk format tahun yang dipilih
  const formatSelectedYears = () => {
    if (!selectedYears || selectedYears.length === 0) return ''
    if (selectedYears.length === 1) return `Tahun ${selectedYears[0]}`

    const sortedYears = [...selectedYears].sort((a, b) => a - b)
    if (sortedYears.length <= 3) {
      return `Tahun ${sortedYears.join(', ')}`
    }
    return `Tahun ${sortedYears[0]}, ${sortedYears[1]}, ... ${sortedYears[sortedYears.length - 1]} (${sortedYears.length} tahun)`
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-gray-50 border-b border-gray-200 py-3 md:py-4">
        <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-10">
          <a href="/beranda" className="text-bps-accent text-xs md:text-sm hover:underline">
            Beranda
          </a>
          <span className="text-gray-600 mx-1 md:mx-2">›</span>
          <span className="text-gray-600 text-xs md:text-sm">Visualisasi Data</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-8 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 md:gap-6 lg:gap-8" style={{ maxWidth: '100vw', overflow: 'hidden' }}>
        {/* Sidebar */}
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 h-fit space-y-4 md:space-y-6">
          {/* Visualization Selector */}
          {visualizations.length > 0 && (
            <div>
              <h3 className="text-bps-primary text-sm md:text-base font-semibold mb-3 md:mb-4">Pilih Visualisasi</h3>
              <select
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-xs md:text-sm focus:border-bps-accent focus:outline-none"
                value={selectedVisualization?.id || ''}
                onChange={(e) => {
                  const viz = visualizations.find(v => v.id === parseInt(e.target.value))
                  setSelectedVisualization(viz)
                  setSelectedVervars([]) // Reset vervars when changing visualization

                  // Reset to single year if switching to choropleth and multiple years are selected
                  if (viz?.chart_type === 'choropleth' && selectedYears.length > 1) {
                    setSelectedYears([selectedYears[0]])
                  }
                }}
              >
                {visualizations.map((viz) => (
                  <option key={viz.id} value={viz.id}>
                    {viz.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Year Filter */}
          <div>
            <h3 className="text-bps-primary text-sm md:text-base font-semibold mb-3 md:mb-4">
              {selectedVisualization?.chart_type === 'choropleth' ? 'Pilih Tahun' : 'Pilih Tahun'}
            </h3>

            {selectedVisualization?.chart_type === 'choropleth' ? (
              /* Single Year Dropdown for Choropleth */
              <div className="space-y-3">
                <select
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg text-sm bg-white hover:border-bps-accent focus:border-bps-accent focus:outline-none transition-colors cursor-pointer font-medium text-gray-700"
                  value={selectedYears[0] || currentYear}
                  onChange={(e) => setSelectedYears([parseInt(e.target.value)])}
                >
                  {Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i).map(year => (
                    <option key={year} value={year}>
                      Tahun {year}
                    </option>
                  ))}
                </select>

                {/* Selected Year Display */}
                <div className="flex items-center justify-center gap-3 bg-blue-50 px-4 py-2.5 rounded-lg border border-blue-200">
                  <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm font-semibold text-blue-700">
                    Data Tahun {selectedYears[0] || currentYear}
                  </span>
                </div>

                <p className="text-xs text-gray-500 text-center leading-relaxed">
                  Peta choropleth hanya dapat menampilkan data untuk satu tahun pada satu waktu.
                </p>
              </div>
            ) : (
              /* Multiple Year Select for Other Visualizations */
              <div>
                <MultiSelectDropdown
                  options={Array.from({ length: maxYear - minYear + 1 }, (_, i) => {
                    const year = maxYear - i // Reverse order: tahun terbaru di atas
                    return { value: year, label: year.toString() }
                  })}
                  selectedValues={selectedYears}
                  onChange={setSelectedYears}
                  placeholder="Pilih tahun..."
                  selectAllText="Pilih Semua"
                  deselectAllText="Hapus Semua"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Pilih satu atau lebih tahun untuk ditampilkan.
                </p>
              </div>
            )}
          </div>

          {/* Vervar Filter (only show if indikator has vervar) */}
          {selectedVisualization?.indikator?.has_vervar && selectedVisualization?.indikator?.vervar_config && (
            <div>
              <h3 className="text-bps-primary text-sm md:text-base font-semibold mb-3 md:mb-4">Kategori Data</h3>
              <MultiSelectDropdown
                options={selectedVisualization.indikator.vervar_config.map(v => ({
                  value: v.id,
                  label: v.label
                }))}
                selectedValues={selectedVervars}
                onChange={setSelectedVervars}
                placeholder="Semua Kategori"
                selectAllText="Pilih Semua"
                deselectAllText="Hapus Semua"
              />
              <p className="text-xs text-gray-500 mt-2">
                Pilih satu atau lebih kategori. Kosongkan untuk menampilkan semua.
              </p>
            </div>
          )}

          {/* Download Button */}
          <button
            onClick={() => setShowDownloadModal(true)}
            disabled={!visualizationData}
            className="w-full bg-bps-primary text-white py-2.5 md:py-3 rounded-lg font-semibold text-xs md:text-sm flex items-center justify-center gap-2 hover:bg-bps-secondary transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Unduh Data
          </button>
        </div>

        {/* Download Modal */}
        <DownloadModal
          isOpen={showDownloadModal}
          onClose={() => setShowDownloadModal(false)}
          onDownload={handleDownload}
          title={visualizationData?.config?.title || 'Visualisasi Data'}
        />

        {/* Chart Container */}
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 lg:p-8" style={{ maxWidth: '100%', overflow: 'hidden' }}>
          {loading ? (
            <div className="h-64 md:h-96 flex items-center justify-center bg-gray-50 rounded-lg text-gray-500 text-sm">
              Memuat visualisasi...
            </div>
          ) : error ? (
            <div className="h-64 md:h-96 flex items-center justify-center bg-red-50 rounded-lg text-red-600 text-center p-4 md:p-6 text-sm">
              {error}
            </div>
          ) : visualizationData ? (
            <div className="space-y-4 md:space-y-6 lg:space-y-8">
              {/* Chart with Header - Container for Download */}
              <div id="chart-download-container" className="space-y-4 md:space-y-6 px-2 md:px-4">
                {/* Chart Header */}
                <div>
                  <h2 className="text-bps-primary text-lg md:text-xl lg:text-2xl font-bold leading-tight">
                    {visualizationData.config.title}
                  </h2>
                  <p className="text-gray-600 text-xs md:text-sm mt-1">
                    {visualizationData.indikator.kategori} | {visualizationData.indikator.satuan}
                    {visualizationData.metadata?.wilayah?.nama && ` | ${visualizationData.metadata.wilayah.nama}`}
                    {` | ${formatSelectedYears()}`}
                  </p>
                </div>

                {/* Main Chart */}
                <div className="w-full" style={{ maxWidth: '100%' }}>
                  <D3Chart
                    type={visualizationData.config.chart_type}
                    data={
                      visualizationData.config.chart_type === 'choropleth'
                        ? visualizationData // Pass full data for choropleth (includes features, geo_key, etc)
                        : visualizationData.chart_data // Pass only chart_data for other chart types
                    }
                    config={visualizationData.config.config_json}
                  />
                </div>
              </div>

              {/* Interpretation */}
              {visualizationData.config.interpretation && (
                <div className="bg-blue-50 p-4 md:p-6 rounded-lg border border-blue-200">
                  <h3 className="text-bps-secondary font-semibold mb-2 text-base md:text-lg">Interpretasi Data</h3>
                  <p className="text-gray-700 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
                    {visualizationData.config.interpretation}
                  </p>
                </div>
              )}

              {/* Statistics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4 lg:gap-6 bg-gray-50 p-4 md:p-6 rounded-lg border border-gray-200">
                <div>
                  <p className="text-gray-600 text-xs md:text-sm text-center mb-1">Nilai Tertinggi</p>
                  <p className="text-lg md:text-xl lg:text-2xl font-bold text-bps-primary text-center">{stats.max}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-xs md:text-sm text-center mb-1">Nilai Terendah</p>
                  <p className="text-lg md:text-xl lg:text-2xl font-bold text-bps-primary text-center">{stats.min}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-xs md:text-sm text-center mb-1">Rata-rata</p>
                  <p className="text-lg md:text-xl lg:text-2xl font-bold text-bps-primary text-center">{stats.avg}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-xs md:text-sm text-center mb-1">Median</p>
                  <p className="text-lg md:text-xl lg:text-2xl font-bold text-bps-primary text-center">{stats.median}</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-gray-600 text-xs md:text-sm text-center mb-1">Varians</p>
                  <p className="text-lg md:text-xl lg:text-2xl font-bold text-bps-primary text-center">{stats.variance}</p>
                </div>
              </div>

              {/* Data Table */}
              <div>
                <h3 className="text-bps-secondary font-semibold mb-3 md:mb-4 text-base md:text-lg">Data Detail</h3>
                <div className="overflow-x-auto -mx-4 md:mx-0">
                  <div className="inline-block min-w-full align-middle">
                    <div className="overflow-hidden rounded-lg border border-gray-200 mx-4 md:mx-0">
                      {(() => {
                        const reordered = reorderNTT(
                          visualizationData.chart_data.labels,
                          visualizationData.chart_data.datasets
                        )
                        const tableLabels = reordered.labels
                        const tableDatasets = reordered.datasets
                        return (
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="px-3 md:px-6 py-2 md:py-3 text-left text-bps-primary font-semibold text-xs md:text-sm whitespace-nowrap sticky left-0 bg-gray-50 z-10">Periode</th>
                            {tableDatasets.map((dataset, idx) => (
                              <th key={idx} className="px-3 md:px-6 py-2 md:py-3 text-center text-bps-primary font-semibold text-xs md:text-sm whitespace-nowrap">
                                {dataset.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {tableLabels.map((label, labelIdx) => (
                            <tr key={labelIdx} className="hover:bg-gray-50 transition-colors">
                              <td className="px-3 md:px-6 py-2 md:py-3 text-xs md:text-sm text-gray-700 whitespace-nowrap sticky left-0 bg-white hover:bg-gray-50 z-10">{label}</td>
                              {tableDatasets.map((dataset, datasetIdx) => {
                                const value = dataset.data[labelIdx]
                                const numValue = typeof value === 'number' ? value : Number(value)
                                const displayValue = !isNaN(numValue) && isFinite(numValue)
                                  ? numValue.toFixed(2)
                                  : (value || '-')
                                return (
                                  <td key={datasetIdx} className="px-3 md:px-6 py-2 md:py-3 text-xs md:text-sm text-center font-semibold text-bps-primary whitespace-nowrap">
                                    {displayValue}
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 md:h-96 flex items-center justify-center bg-gray-50 rounded-lg text-gray-500 text-sm md:text-base text-center px-4">
              Pilih visualisasi dan filter untuk melihat data
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
