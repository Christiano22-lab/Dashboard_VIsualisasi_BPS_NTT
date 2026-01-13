import { useState } from 'react'
import IndikatorService from '../../services/indikatorService'

export default function CreateIndikatorModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    kategori: 'ekonomi',
    satuan: '',
    deskripsi: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const kategoriOptions = [
    { value: 'inflasi', label: 'Inflasi' },
    { value: 'ntp', label: 'Nilai Tukar Petani' },
    { value: 'nilai_tukar', label: 'Nilai Tukar' },
    { value: 'ekonomi', label: 'Ekonomi' },
    { value: 'demografi', label: 'Demografi' },
    { value: 'sosial', label: 'Sosial' },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // Validate kode format
    const kodeRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/
    if (!kodeRegex.test(formData.kode)) {
      setError('Format kode tidak valid. Gunakan lowercase, angka, dan dash (-)')
      setLoading(false)
      return
    }

    const result = await IndikatorService.createIndikator(formData)

    if (result.success) {
      onSuccess(result.data)
      handleClose()
    } else {
      setError(result.error.message)
    }

    setLoading(false)
  }

  const handleClose = () => {
    // Reset form when closing
    setFormData({
      kode: '',
      nama: '',
      kategori: 'ekonomi',
      satuan: '',
      deskripsi: '',
    })
    setError(null)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Buat Indikator Baru
        </h3>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kode Indikator <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.kode}
                onChange={(e) => setFormData({ ...formData, kode: e.target.value })}
                required
                placeholder="contoh: inflasi-mtom atau pdrb-adhb"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              />
              <p className="mt-1 text-xs text-gray-500">
                Format: lowercase, angka, dan dash (-) saja
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Indikator <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                required
                placeholder="Contoh: Produk Domestik Regional Bruto"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kategori <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.kategori}
                onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              >
                {kategoriOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Satuan (optional)
              </label>
              <input
                type="text"
                value={formData.satuan}
                onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                placeholder="Contoh: %, Indeks, Rp"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Deskripsi (optional)
              </label>
              <textarea
                value={formData.deskripsi}
                onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                rows={3}
                placeholder="Deskripsi singkat tentang indikator ini..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-bps-primary text-white rounded-lg hover:bg-bps-primary-dark disabled:opacity-50"
            >
              {loading ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
