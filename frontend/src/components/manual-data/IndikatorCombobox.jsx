import { useState, useEffect, useRef } from 'react'
import IndikatorService from '../../services/indikatorService'

export default function IndikatorCombobox({ value, onChange, onCreateNew }) {
  const [indikators, setIndikators] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredOptions, setFilteredOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const wrapperRef = useRef(null)

  useEffect(() => {
    loadIndikators()
  }, [])

  useEffect(() => {
    // Close dropdown when clicking outside
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadIndikators = async () => {
    setLoading(true)
    const result = await IndikatorService.getIndikators()
    if (result.success) {
      setIndikators(result.data)
      setFilteredOptions(result.data)
    }
    setLoading(false)
  }

  const handleInputChange = (e) => {
    const term = e.target.value
    setSearchTerm(term)
    setIsOpen(true)

    // Clear selected value when user starts typing
    if (value) {
      onChange(null)
    }

    if (term) {
      const filtered = indikators.filter(ind =>
        ind.kode.toLowerCase().includes(term.toLowerCase()) ||
        ind.nama.toLowerCase().includes(term.toLowerCase())
      )
      setFilteredOptions(filtered)
    } else {
      setFilteredOptions(indikators)
    }
  }

  const handleSelectIndikator = (indikator) => {
    onChange(indikator)
    setSearchTerm(indikator.nama)
    setIsOpen(false)
  }

  const handleCreateNew = () => {
    onCreateNew()
    setIsOpen(false)
  }

  const handleClearValue = (e) => {
    e.stopPropagation()
    onChange(null)
    setSearchTerm('')
    setFilteredOptions(indikators)
    setIsOpen(false)
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value ? value.nama : searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder="Ketik atau pilih indikator..."
          disabled={loading}
          className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent disabled:bg-gray-100"
        />
        {value && (
          <button
            type="button"
            onClick={handleClearValue}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-colors"
            title="Hapus pilihan"
          >
            <svg className="w-5 h-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="px-4 py-3 text-center text-gray-500">
              Memuat indikator...
            </div>
          ) : (
            <>
              {/* Always show Create New option at the top */}
              <div
                onClick={handleCreateNew}
                className="px-4 py-3 cursor-pointer bg-blue-50 hover:bg-blue-100 border-b border-blue-200 sticky top-0"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <div className="font-medium text-blue-700">Buat indikator baru</div>
                </div>
              </div>

              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-gray-500 text-center">
                  Tidak ada indikator ditemukan
                </div>
              ) : (
                filteredOptions.map((indikator) => (
                  <div
                    key={indikator.id}
                    onClick={() => handleSelectIndikator(indikator)}
                    className="px-4 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-gray-900">{indikator.nama}</div>
                    <div className="text-sm text-gray-500">
                      {indikator.kode} • {indikator.kategori}
                      {indikator.has_vervar && <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">Has Vervar</span>}
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
