import React, { useState, useEffect, useRef } from 'react'
import IndikatorService from '../../services/indikatorService'
import VisualizationConfigService from '../../services/visualizationConfigService'
import ObservasiDataService from '../../services/observasiDataService'
import D3Chart from '../../components/D3Chart'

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

// Detect frequency of the time-series labels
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

  // Quarterly detection
  if (first.includes('triwul') || first.includes('triwulan') || first.match(/\btw\b/) ||
      first.match(/q[1-4]/) || first.match(/\b(i|ii|iii|iv)\b/)) return 'quarterly'

  // Yearly detection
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
  if (s.includes('triwulan i') || s.includes('triwulan 1')) return 'Q1'
  if (s.includes('triwulan ii') || s.includes('triwulan 2')) return 'Q2'
  if (s.includes('triwulan iii') || s.includes('triwulan 3')) return 'Q3'
  if (s.includes('triwulan iv') || s.includes('triwulan 4')) return 'Q4'

  // Fallback
  const numMatch = s.match(/[1-4]/)
  if (numMatch) return `Q${numMatch[0]}`

  return label
}

export default function KonfigurasiVisualisasi() {
  // State management
  const [indikators, setIndikators] = useState([])
  const [selectedIndikatorId, setSelectedIndikatorId] = useState('')
  const [selectedIndikator, setSelectedIndikator] = useState(null)
  const [existingConfig, setExistingConfig] = useState(null)

  const previewRequestRef = useRef(0)

  const defaultConfig = {
    colors: ['#003D7A', '#4FC3F7', '#4CAF50', '#FF9800', '#9C27B0', '#2196F3', '#F44336'],
    showLegend: true,
    showGrid: true,
    geojsonPath: '/geo/ntt-kabkota.geojson',
    kodeKey: 'join_name',
    dataKey: 'join_name',
    geoKey: 'name',
    nameKey: 'join_name',
    valueKey: 'value'
  }

  // Form state
  const [formData, setFormData] = useState({
    chart_type: 'line',
    title: '',
    interpretation: '',
    config_json: defaultConfig
  })

  // Preview state
  const [previewData, setPreviewData] = useState(null)
  const [rawPreviewData, setRawPreviewData] = useState(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)

  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  // Load indikators on mount
  useEffect(() => {
    loadIndikators()
  }, [])

  // Load config and preview when indikator changes
  useEffect(() => {
    if (selectedIndikatorId) {
      loadConfigForIndikator(selectedIndikatorId)
      loadPreviewData(selectedIndikatorId)
    } else {
      setExistingConfig(null)
      setSelectedIndikator(null)
      setPreviewData(null)
      setRawPreviewData(null)
      resetForm()
    }
  }, [selectedIndikatorId])

  // Reload preview when config or chart type changes (if data sudah ada)
  useEffect(() => {
    if (selectedIndikatorId) {
      // Re-fetch to avoid stale data when pindah jenis chart
      loadPreviewData(selectedIndikatorId, { forceReload: true })
    }
  }, [formData.chart_type, formData.config_json])

  const loadIndikators = async () => {
    setIsLoading(true)
    const result = await IndikatorService.getIndikators()
    setIsLoading(false)

    if (result.success) {
      setIndikators(result.data)
    } else {
      setError('Gagal memuat daftar indikator: ' + result.error.message)
    }
  }

  const loadConfigForIndikator = async (indikatorId) => {
    const indikator = indikators.find(ind => ind.id === parseInt(indikatorId))
    setSelectedIndikator(indikator)
    // Reset preview saat indikator berganti agar tidak menempel data lama
    setPreviewData(null)
    setRawPreviewData(null)

    const result = await VisualizationConfigService.getByIndikatorId(indikatorId)

    if (result.success && result.data) {
      // Config exists, populate form
      setExistingConfig(result.data)
      setFormData({
        chart_type: result.data.chart_type,
        title: result.data.title || '',
        interpretation: result.data.interpretation || '',
        config_json: {
          ...defaultConfig,
          ...(result.data.config_json || {})
        }
      })
    } else {
      // No config, reset to defaults
      setExistingConfig(null)
      resetForm()
      if (indikator) {
        setFormData(prev => ({
          ...prev,
          title: indikator.nama
        }))
      }
    }
  }

  const loadPreviewData = async (indikatorId, options = {}) => {
    const requestId = ++previewRequestRef.current
    setIsLoadingPreview(true)
    setError(null)
    if (options.forceReload) {
      setPreviewData(null)
      setRawPreviewData(null)
    }

    const indikator = indikators.find(ind => ind.id === parseInt(indikatorId))
    if (!indikator) {
      setIsLoadingPreview(false)
      return
    }

    // Get sample data for preview (tahun terbaru, wilayah NTT)
    const currentYear = new Date().getFullYear()
    const result = await ObservasiDataService.getByIndikator(indikatorId, {
      tahun: currentYear,
      wilayah_kode: '5300',
    })

    setIsLoadingPreview(false)

    if (previewRequestRef.current !== requestId) return // stale response

    if (result.success && result.data && result.data.length > 0) {
      setRawPreviewData(result.data)
      const formatted = formatDataForPreview(result.data, indikator)
      if (formatted) {
        setPreviewData(formatted)
      } else {
        setPreviewData(null)
      }
    } else {
      // Try previous year
      const prevResult = await ObservasiDataService.getByIndikator(indikatorId, {
        tahun: currentYear - 1,
        wilayah_kode: '5300',
      })

      if (previewRequestRef.current !== requestId) return // stale response

      if (prevResult.success && prevResult.data && prevResult.data.length > 0) {
        setRawPreviewData(prevResult.data)
        const formatted = formatDataForPreview(prevResult.data, indikator)
        if (formatted) {
          setPreviewData(formatted)
        } else {
          setPreviewData(null)
        }
      } else {
        setRawPreviewData(null)
        setPreviewData(null)
        setError('Data observasi belum tersedia untuk indikator ini. Preview tidak dapat ditampilkan.')
      }
    }
  }

  const formatDataForPreview = (data, indikator) => {
    if (!data || data.length === 0) return null
    // Filter to only show latest year's data for preview (fallback ke semua data jika kosong)
    const latestYear = Math.max(...data.map(item => item.periode?.tahun || 0))
    const filteredData = data.filter(item => item.periode?.tahun === latestYear)
    const baseData = filteredData.length > 0 ? filteredData : data

    // Detect frequency from raw labels
    const rawLabels = baseData.map(item => item.periode?.label || '')
    const freq = getFrequency(rawLabels)

    // Function to transform label with year
    const transformLabel = (label) => {
      if (freq === 'monthly') {
        return `${abbreviateMonth(label)}-${latestYear}`
      } else if (freq === 'quarterly') {
        return `${normalizeQuarterLabel(label)}-${latestYear}`
      }
      return label
    }

    if (formData.chart_type === 'choropleth') {
      // Gunakan dimensi/vervar sebagai kunci peta jika ada, supaya tidak teragregasi ke 1 wilayah provinsi
      const grouped = {}

      baseData.forEach(item => {
        const joinName = item.kategori_dimensi?.nama || item.vervar_value || item.wilayah?.nama || item.wilayah?.kode_bps
        if (!joinName) return

        const kodeWilayah = item.wilayah?.kode_bps || item.wilayah_kode || item.wilayah?.kode || item.wilayah_id || joinName
        const sortOrder = item.periode?.sort_order || 0
        const value = parseFloat(item.nilai)

        if (!grouped[joinName] || grouped[joinName].sort_order < sortOrder) {
          grouped[joinName] = {
            kode_wilayah: String(kodeWilayah),
            nama_wilayah: item.wilayah?.nama || joinName,
            join_name: joinName,
            value,
            periode: item.periode?.label,
            sort_order: sortOrder
          }
        }
      })

      const features = Object.values(grouped).map(({ sort_order, ...rest }) => rest)

      return {
        labels: features.map(f => f.nama_wilayah || f.kode_wilayah),
        datasets: [{
          label: indikator.nama,
          data: features.map(f => f.value)
        }],
        features,
        geojson_path: '/geo/ntt-kabkota.geojson',
        value_key: 'value',
        data_key: 'join_name',
        kode_key: 'join_name',
        geo_key: 'name',
        name_key: 'join_name'
      }
    }

    if (indikator.has_vervar) {
      // For pie charts, show slices per vervar/category instead of per periode
      if (formData.chart_type === 'pie') {
        const grouped = {}

        baseData.forEach(item => {
          const vervarId = item.kategori_dimensi?.id || item.vervar_value || 'unknown'
          const vervarLabel = item.kategori_dimensi?.nama || item.vervar_value || 'Tidak Diketahui'
          const sortOrder = item.periode?.sort_order || 0
          const value = parseFloat(item.nilai)

          if (!grouped[vervarId] || grouped[vervarId].sort_order < sortOrder) {
            grouped[vervarId] = { label: vervarLabel, value, sort_order: sortOrder }
          }
        })

        const slices = Object.values(grouped)
        if (slices.length === 0) return null

        return {
          labels: slices.map(s => s.label),
          datasets: [
            {
              label: latestYear ? `Distribusi ${latestYear}` : 'Distribusi',
              data: slices.map(s => s.value)
            }
          ]
        }
      }

      // Non-pie: keep timeline per vervar
      const grouped = {}

      filteredData.forEach(item => {
        const vervarId = item.kategori_dimensi?.id || item.vervar_value || 'unknown'
        if (!grouped[vervarId]) {
          grouped[vervarId] = {
            label: item.kategori_dimensi?.nama || item.vervar_value || 'Tidak Diketahui',
            data: []
          }
        }
        grouped[vervarId].data.push({
          label: transformLabel(item.periode?.label || ''),
          value: parseFloat(item.nilai)
        })
      })

      // Extract labels from first dataset
      const labels = Object.values(grouped)[0]?.data.map(d => d.label) || []

      // Create datasets
      const datasets = Object.values(grouped).map(group => ({
        label: group.label,
        data: group.data.map(d => d.value)
      }))

      return { labels, datasets }

    } else {
      // Single series
      const labels = baseData.map(item => transformLabel(item.periode?.label || ''))
      const values = baseData.map(item => parseFloat(item.nilai))

      return {
        labels,
        datasets: [{
          label: indikator.nama,
          data: values
        }]
      }
    }
  }

  const resetForm = () => {
    setFormData({
      chart_type: 'line',
      title: selectedIndikator?.nama || '',
      interpretation: '',
      config_json: defaultConfig
    })
  }

  const handleInputChange = (field, value) => {
    if (field === 'chart_type') {
      // Apply sensible defaults when switching chart type
      setFormData(prev => ({
        ...prev,
        chart_type: value,
        config_json: value === 'choropleth'
          ? {
              ...prev.config_json,
              geojsonPath: '/geo/ntt-kabkota.geojson',
              kodeKey: 'join_name',
              dataKey: 'join_name',
              geoKey: 'name',
              nameKey: 'join_name',
              valueKey: 'value',
              showLegend: true
            }
          : prev.config_json
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }))
    }
    setError(null)
    setSuccess(null)
  }

  const handleConfigChange = (configField, value) => {
    setFormData(prev => ({
      ...prev,
      config_json: {
        ...prev.config_json,
        [configField]: value
      }
    }))
  }

  const handleSubmit = async () => {
    setError(null)
    setSuccess(null)

    // Validation
    if (!selectedIndikatorId) {
      setError('Pilih indikator terlebih dahulu')
      return
    }

    if (!formData.chart_type) {
      setError('Pilih jenis visualisasi')
      return
    }

    if (!previewData) {
      setError('Data observasi belum tersedia untuk indikator ini. Konfigurasi tidak dapat disimpan.')
      return
    }

    setIsSaving(true)

    const payload = {
      indikator_id: parseInt(selectedIndikatorId),
      chart_type: formData.chart_type,
      title: formData.title || null,
      interpretation: formData.interpretation || null,
      config_json: formData.config_json,
      is_active: true,
    }

    let result
    if (existingConfig) {
      // Update existing config
      result = await VisualizationConfigService.update(existingConfig.id, payload)
    } else {
      // Create new config
      result = await VisualizationConfigService.create(payload)
    }

    setIsSaving(false)

    if (result.success) {
      setSuccess(existingConfig ? 'Konfigurasi berhasil diupdate!' : 'Konfigurasi berhasil disimpan!')
      setExistingConfig(result.data)

      // Auto-clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000)
    } else {
      setError('Gagal menyimpan konfigurasi: ' + result.error.message)
    }
  }

  const handleDelete = async () => {
    if (!existingConfig) return

    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus konfigurasi visualisasi ini?')
    if (!confirmed) return

    setIsSaving(true)
    const result = await VisualizationConfigService.delete(existingConfig.id)
    setIsSaving(false)

    if (result.success) {
      setSuccess('Konfigurasi berhasil dihapus!')
      setExistingConfig(null)
      resetForm()
      setTimeout(() => setSuccess(null), 3000)
    } else {
      setError('Gagal menghapus konfigurasi: ' + result.error.message)
    }
  }

  const handleReset = () => {
    if (existingConfig) {
      // Reset to existing config
      setFormData({
        chart_type: existingConfig.chart_type,
        title: existingConfig.title || '',
        interpretation: existingConfig.interpretation || '',
        config_json: existingConfig.config_json || formData.config_json
      })
    } else {
      // Reset to defaults
      resetForm()
    }
    setError(null)
    setSuccess(null)
  }

  return (
    <div className="bg-white rounded-lg md:rounded-xl p-3 md:p-6 lg:p-8 shadow-sm mb-4 md:mb-6">
      <h3 className="text-bps-primary text-base md:text-lg font-semibold mb-3 md:mb-5 pb-2 md:pb-4 border-b border-gray-200">
        Konfigurasi Visualisasi Data
      </h3>

      {/* Error / Success Messages */}
      {error && (
        <div className="mb-4 md:mb-6 p-3 md:p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs md:text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 md:mb-6 p-3 md:p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-xs md:text-sm">
          {success}
        </div>
      )}

      {/* Pilih Indikator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-4 md:mb-6">
        <div className="flex flex-col">
          <label className="mb-2 text-gray-700 font-medium text-xs md:text-sm">
            Pilih Indikator *
          </label>
          <select
            className="form-input text-xs md:text-sm px-2 md:px-3 py-2 max-h-[50vh] overflow-y-auto"
            value={selectedIndikatorId}
            onChange={(e) => setSelectedIndikatorId(e.target.value)}
            disabled={isLoading}
            size="1"
          >
            <option value="">-- Pilih Indikator --</option>
            {indikators.map(ind => (
              <option key={ind.id} value={ind.id} className="py-1 text-xs md:text-sm">
                {ind.nama} {ind.has_vervar && '(V)'} {existingConfig?.indikator_id === ind.id && '✓'}
              </option>
            ))}
          </select>
          {selectedIndikator && (
            <p className="mt-1 md:mt-2 text-[10px] md:text-xs text-gray-500 leading-tight">
              Kategori: {selectedIndikator.kategori} | Satuan: {selectedIndikator.satuan}
              {selectedIndikator.has_vervar && ' | Vervar'}
            </p>
          )}
        </div>

        {/* Jenis Visualisasi */}
        <div className="flex flex-col">
          <label className="mb-2 text-gray-700 font-medium text-xs md:text-sm">
            Jenis Visualisasi *
          </label>
          <select
            className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
            value={formData.chart_type}
            onChange={(e) => handleInputChange('chart_type', e.target.value)}
            disabled={!selectedIndikatorId}
          >
            <option value="line">Line Chart</option>
            <option value="bar">Bar Chart</option>
            <option value="pie">Pie Chart</option>
            <option value="choropleth">Peta Choropleth (NTT)</option>
          </select>
          <p className="mt-1 md:mt-2 text-[10px] md:text-xs text-gray-500 leading-tight">
            Pilih jenis visualisasi yang sesuai dengan karakteristik data
          </p>
        </div>
      </div>

      {/* Title (Optional) */}
      <div className="flex flex-col mb-4 md:mb-6">
        <label className="mb-2 text-gray-700 font-medium text-xs md:text-sm">
          Judul Chart (Opsional)
        </label>
        <input
          type="text"
          className="form-input text-xs md:text-sm px-2 md:px-3 py-2"
          placeholder="Kosongkan untuk nama indikator"
          value={formData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          disabled={!selectedIndikatorId}
        />
      </div>

      {/* Interpretation */}
      <div className="flex flex-col mb-4 md:mb-6">
        <label className="mb-2 text-gray-700 font-medium text-xs md:text-sm">
          Interpretasi Data
        </label>
        <textarea
          rows="4"
          className="form-input resize-y text-xs md:text-sm px-2 md:px-3 py-2"
          placeholder="Interpretasi untuk membantu pengguna memahami data..."
          value={formData.interpretation}
          onChange={(e) => handleInputChange('interpretation', e.target.value)}
          disabled={!selectedIndikatorId}
        />
      </div>

      {/* Advanced Config (Collapsible) */}
      <details className="mb-4 md:mb-6 bg-gray-50 rounded-lg p-3 md:p-4">
        <summary className="cursor-pointer font-medium text-gray-700 text-xs md:text-sm mb-2 md:mb-3">
          Konfigurasi Lanjutan
        </summary>
        <div className="space-y-3 md:space-y-4 mt-3 md:mt-4">
          <div className="flex items-center gap-2 md:gap-3">
            <input
              type="checkbox"
              id="showLegend"
              checked={formData.config_json.showLegend}
              onChange={(e) => handleConfigChange('showLegend', e.target.checked)}
              disabled={!selectedIndikatorId}
              className="w-4 h-4"
            />
            <label htmlFor="showLegend" className="text-xs md:text-sm text-gray-700">
              Tampilkan Legend
            </label>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <input
              type="checkbox"
              id="showGrid"
              checked={formData.config_json.showGrid}
              onChange={(e) => handleConfigChange('showGrid', e.target.checked)}
              disabled={!selectedIndikatorId}
              className="w-4 h-4"
            />
            <label htmlFor="showGrid" className="text-xs md:text-sm text-gray-700">
              Tampilkan Grid
            </label>
          </div>
        </div>
      </details>

      {/* Preview Section */}
      <div className="mb-4 md:mb-6">
        <label className="mb-2 text-gray-700 font-medium text-xs md:text-sm block">
          Preview Visualisasi
        </label>
        <div className="min-h-[250px] md:min-h-[400px] bg-gray-50 rounded-lg p-3 md:p-6 border border-gray-200 overflow-hidden">
          {!selectedIndikatorId && (
            <div className="h-[200px] md:h-[350px] flex items-center justify-center text-gray-500 text-xs md:text-sm text-center px-4">
              Pilih indikator untuk melihat preview visualisasi
            </div>
          )}

          {selectedIndikatorId && isLoadingPreview && (
            <div className="h-[200px] md:h-[350px] flex items-center justify-center text-gray-500 text-xs md:text-sm">
              Loading preview...
            </div>
          )}

          {selectedIndikatorId && !isLoadingPreview && !previewData && (
            <div className="h-[200px] md:h-[350px] flex items-center justify-center text-center text-gray-500 text-xs md:text-sm px-4">
              <div>
                <p className="mb-2">Data observasi belum tersedia untuk indikator ini.</p>
                <p className="text-[10px] md:text-xs">Preview tidak dapat ditampilkan. Silakan input data terlebih dahulu.</p>
              </div>
            </div>
          )}

          {selectedIndikatorId && !isLoadingPreview && previewData && (
            <div>
              <h4 className="text-center font-medium text-gray-700 mb-3 md:mb-4 text-xs md:text-sm">
                {formData.title || selectedIndikator?.nama || 'Preview Chart'}
              </h4>
              <div className="w-full">
                <D3Chart
                  type={formData.chart_type}
                  data={previewData}
                  config={{
                    ...formData.config_json,
                    responsive: true
                  }}
                />
              </div>
              {selectedIndikator?.has_vervar && (
                <p className="mt-2 md:mt-3 text-[10px] md:text-xs text-gray-500 text-center">
                  Preview menampilkan semua series vervar
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 md:gap-3 flex-wrap">
        <button
          className="btn btn-primary flex-1 sm:flex-none text-xs md:text-sm px-3 md:px-4 py-2 md:py-2.5"
          onClick={handleSubmit}
          disabled={isSaving || !selectedIndikatorId || !previewData}
        >
          {isSaving ? 'Menyimpan...' : existingConfig ? 'Update' : 'Simpan'}
        </button>

        <button
          className="btn btn-secondary flex-1 sm:flex-none text-xs md:text-sm px-3 md:px-4 py-2 md:py-2.5"
          onClick={handleReset}
          disabled={isSaving || !selectedIndikatorId}
        >
          Reset
        </button>

        {existingConfig && (
          <button
            className="btn bg-red-600 hover:bg-red-700 text-white flex-1 sm:flex-none text-xs md:text-sm px-3 md:px-4 py-2 md:py-2.5"
            onClick={handleDelete}
            disabled={isSaving}
          >
            {isSaving ? 'Menghapus...' : 'Hapus'}
          </button>
        )}
      </div>

      {existingConfig && (
        <p className="mt-3 md:mt-4 text-[10px] md:text-xs text-gray-500">
          Update: {new Date(existingConfig.updated_at).toLocaleString('id-ID')}
        </p>
      )}
    </div>
  )
}
