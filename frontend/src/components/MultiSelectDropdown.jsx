import React, { useState, useRef, useEffect } from 'react'

export default function MultiSelectDropdown({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = 'Pilih...',
  selectAllText = 'Pilih Semua',
  deselectAllText = 'Hapus Semua'
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleToggle = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value))
    } else {
      onChange([...selectedValues, value])
    }
  }

  const handleSelectAll = () => {
    onChange(options.map(opt => opt.value))
  }

  const handleDeselectAll = () => {
    onChange([])
  }

  const getSelectedLabels = () => {
    if (selectedValues.length === 0) return placeholder
    if (selectedValues.length === options.length) return 'Semua Kategori'

    const labels = selectedValues
      .map(val => options.find(opt => opt.value === val)?.label)
      .filter(Boolean)

    if (labels.length <= 2) {
      return labels.join(', ')
    }
    return `${labels.length} kategori terpilih`
  }

  return (
    <div ref={dropdownRef} className="relative">
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm bg-white hover:border-bps-accent focus:border-bps-accent focus:outline-none transition-colors text-left flex items-center justify-between"
      >
        <span className={selectedValues.length === 0 ? 'text-gray-400' : 'text-gray-700'}>
          {getSelectedLabels()}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-200 rounded-lg shadow-xl max-h-80 overflow-hidden">
          {/* Action Buttons */}
          <div className="flex gap-2 p-2 border-b border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={handleSelectAll}
              className="flex-1 px-3 py-1.5 text-xs font-semibold text-bps-primary hover:bg-blue-50 rounded transition-colors"
            >
              {selectAllText}
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="flex-1 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded transition-colors"
            >
              {deselectAllText}
            </button>
          </div>

          {/* Options List */}
          <div className="overflow-y-auto max-h-60">
            {options.map((option) => {
              const isSelected = selectedValues.includes(option.value)

              return (
                <label
                  key={option.value}
                  className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-blue-50 transition-colors ${
                    isSelected ? 'bg-blue-50' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggle(option.value)}
                    className="w-4 h-4 text-bps-primary border-gray-300 rounded focus:ring-bps-accent cursor-pointer"
                  />
                  <span className={`text-sm ${isSelected ? 'font-semibold text-bps-primary' : 'text-gray-700'}`}>
                    {option.label}
                  </span>
                </label>
              )
            })}
          </div>

          {/* Selected Count Footer */}
          {selectedValues.length > 0 && (
            <div className="px-3 py-2 border-t border-gray-200 bg-gray-50">
              <p className="text-xs text-gray-600">
                <span className="font-semibold text-bps-primary">{selectedValues.length}</span> dari {options.length} kategori terpilih
              </p>
            </div>
          )}
        </div>
      )}

      {/* Selected Items as Chips (below dropdown) */}
      {selectedValues.length > 0 && selectedValues.length <= 5 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedValues.map(val => {
            const option = options.find(opt => opt.value === val)
            if (!option) return null

            return (
              <span
                key={val}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-bps-primary rounded-full text-xs font-medium"
              >
                {option.label}
                <button
                  type="button"
                  onClick={() => handleToggle(val)}
                  className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
