import React from 'react'
import Slider from 'rc-slider'
import 'rc-slider/assets/index.css'

export default function YearRangeSlider({ minYear, maxYear, value, onChange }) {
  const years = []
  for (let year = minYear; year <= maxYear; year++) {
    years.push(year)
  }

  // Create marks for each year
  const marks = {}
  years.forEach((year, index) => {
    // Show all years as marks
    marks[year] = {
      style: {
        fontSize: '11px',
        color: '#6B7280',
        marginTop: '8px',
      },
      label: year.toString(),
    }
  })

  const handleChange = (newValue) => {
    onChange(newValue)
  }

  return (
    <div className="py-4 px-2">
      <Slider
        range
        min={minYear}
        max={maxYear}
        value={value}
        onChange={handleChange}
        marks={marks}
        step={1}
        styles={{
          track: {
            backgroundColor: '#4FC3F7',
            height: 6,
          },
          tracks: {
            backgroundColor: '#4FC3F7',
            height: 6,
          },
          rail: {
            backgroundColor: '#E5E7EB',
            height: 6,
          },
          handle: {
            backgroundColor: '#003D7A',
            borderColor: '#003D7A',
            width: 20,
            height: 20,
            marginTop: -7,
            opacity: 1,
            boxShadow: '0 2px 8px rgba(0, 61, 122, 0.3)',
          },
          dot: {
            display: 'none',
          },
        }}
      />

      {/* Selected Range Display */}
      <div className="mt-8 text-center">
        <div className="inline-flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">
          <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-semibold text-blue-700">
            {value[0] === value[1] ? (
              <span>Tahun {value[0]}</span>
            ) : (
              <span>Tahun {value[0]} - {value[1]}</span>
            )}
          </span>
        </div>
      </div>

      {/* Helper Text */}
      <p className="text-xs text-gray-500 text-center mt-3">
        {value[0] === value[1]
          ? `Menampilkan data tahun ${value[0]}`
          : `Menampilkan timeline dari ${value[0]} hingga ${value[1]}`
        }
      </p>
    </div>
  )
}
