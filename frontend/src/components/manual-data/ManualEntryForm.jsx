import { useState, useEffect } from 'react'
import IndikatorCombobox from './IndikatorCombobox'
import CreateIndikatorModal from './CreateIndikatorModal'
import VervarSelector from './VervarSelector'
import ManualDataService from '../../services/manualDataService'
import MasterDataService from '../../services/masterDataService'

export default function ManualEntryForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    indikator_id: null,
    wilayah_id: null,
    periode_id: null,
    vervar_value: null,
    nilai: '',
    satuan: '',
    notes: '',
  })

  const [selectedIndikator, setSelectedIndikator] = useState(null)
  const [wilayahOptions, setWilayahOptions] = useState([])
  const [periodeOptions, setPeriodeOptions] = useState([])
  const [tahun, setTahun] = useState(new Date().getFullYear())

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadWilayah()
  }, [])

  useEffect(() => {
    if (tahun) {
      loadPeriode(tahun)
    }
  }, [tahun])

  const loadWilayah = async () => {
    const result = await MasterDataService.getWilayah()
    if (result.success) {
      setWilayahOptions(result.data)
    }
  }

  const loadPeriode = async (year) => {
    const result = await MasterDataService.getPeriode(year)
    if (result.success) {
      setPeriodeOptions(result.data)
    }
  }

  const handleIndikatorChange = (indikator) => {
    setSelectedIndikator(indikator)
    setFormData({
      ...formData,
      indikator_id: indikator.id,
      satuan: indikator.satuan || '',
      vervar_value: null,
    })
  }

  const handleCreateIndikator = () => {
    setShowCreateModal(true)
  }

  const handleIndikatorCreated = (newIndikator) => {
    handleIndikatorChange(newIndikator)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const result = await ManualDataService.createManualData(formData)

    if (result.success) {
      alert('Data berhasil disimpan!')
      onSuccess()
      // Reset form
      setFormData({
        indikator_id: null,
        wilayah_id: null,
        periode_id: null,
        vervar_value: null,
        nilai: '',
        satuan: '',
        notes: '',
      })
      setSelectedIndikator(null)
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Indikator <span className="text-red-500">*</span>
          </label>
          <IndikatorCombobox
            value={selectedIndikator}
            onChange={handleIndikatorChange}
            onCreateNew={handleCreateIndikator}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Wilayah <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.wilayah_id || ''}
            onChange={(e) => setFormData({ ...formData, wilayah_id: parseInt(e.target.value) })}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
          >
            <option value="">Pilih Wilayah</option>
            {wilayahOptions.map(w => (
              <option key={w.id} value={w.id}>{w.nama}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tahun <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={tahun}
              onChange={(e) => setTahun(parseInt(e.target.value))}
              min="2000"
              max="2100"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Periode <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.periode_id || ''}
              onChange={(e) => setFormData({ ...formData, periode_id: parseInt(e.target.value) })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
            >
              <option value="">Pilih Periode</option>
              {periodeOptions.map(p => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        {selectedIndikator?.has_vervar && (
          <VervarSelector
            indikator={selectedIndikator}
            value={formData.vervar_value}
            onChange={(val) => setFormData({ ...formData, vervar_value: val })}
          />
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nilai <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.nilai}
              onChange={(e) => setFormData({ ...formData, nilai: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Satuan
            </label>
            <input
              type="text"
              value={formData.satuan}
              onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
              placeholder="%, Indeks, Rp"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Catatan (optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2 bg-bps-primary text-white rounded-lg hover:bg-bps-primary-dark disabled:opacity-50 font-medium"
        >
          {loading ? 'Menyimpan...' : 'Simpan Data'}
        </button>
      </form>

      <CreateIndikatorModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleIndikatorCreated}
      />
    </>
  )
}
