import React, { useState } from 'react'

export default function DownloadModal({ isOpen, onClose, onDownload, title }) {
  const [downloadType, setDownloadType] = useState('data') // 'data' or 'chart'
  const [dataFormat, setDataFormat] = useState('xlsx') // 'xlsx' or 'csv'

  if (!isOpen) return null

  const handleDownload = () => {
    if (downloadType === 'data') {
      onDownload('data', dataFormat)
    } else {
      onDownload('chart', 'png')
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-bps-primary">Unduh Data</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Title */}
          <div className="text-sm text-gray-600">
            <p className="font-semibold text-bps-primary mb-1">{title}</p>
            <p>Pilih jenis dan format file yang ingin diunduh</p>
          </div>

          {/* Download Type Selection */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-700">Jenis Unduhan</label>

            {/* Data Option */}
            <div
              onClick={() => setDownloadType('data')}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                downloadType === 'data'
                  ? 'border-bps-primary bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      downloadType === 'data'
                        ? 'border-bps-primary bg-bps-primary'
                        : 'border-gray-300'
                    }`}
                  >
                    {downloadType === 'data' && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="font-semibold text-gray-900">Data Tabel</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Unduh data dalam format spreadsheet (.xlsx atau .csv)
                  </p>

                  {/* Format Selection (shown when data is selected) */}
                  {downloadType === 'data' && (
                    <div className="mt-3 space-y-2">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="dataFormat"
                          value="xlsx"
                          checked={dataFormat === 'xlsx'}
                          onChange={(e) => setDataFormat(e.target.value)}
                          className="w-4 h-4 text-bps-primary focus:ring-bps-primary"
                        />
                        <span className="text-sm text-gray-700">Excel (.xlsx)</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="dataFormat"
                          value="csv"
                          checked={dataFormat === 'csv'}
                          onChange={(e) => setDataFormat(e.target.value)}
                          className="w-4 h-4 text-bps-primary focus:ring-bps-primary"
                        />
                        <span className="text-sm text-gray-700">CSV (.csv)</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Chart Option */}
            <div
              onClick={() => setDownloadType('chart')}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                downloadType === 'chart'
                  ? 'border-bps-primary bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      downloadType === 'chart'
                        ? 'border-bps-primary bg-bps-primary'
                        : 'border-gray-300'
                    }`}
                  >
                    {downloadType === 'chart' && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="font-semibold text-gray-900">Visualisasi Chart</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Unduh grafik sebagai gambar (.png)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Batal
          </button>
          <button
            onClick={handleDownload}
            className="px-6 py-2 bg-bps-primary text-white rounded-lg hover:bg-bps-secondary transition-colors font-medium flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Unduh
          </button>
        </div>
      </div>
    </div>
  )
}
