import { useState } from 'react'
import BulkUploadService from '../../services/bulkUploadService'

export default function BulkUploadForm({ onSuccess }) {
  const [file, setFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [parseResult, setParseResult] = useState(null)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState(null)

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0])
    }
  }

  const handleFileSelect = (selectedFile) => {
    // Validate file type
    const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    const validExtensions = ['.csv', '.xls', '.xlsx']
    const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase()

    if (!validTypes.includes(selectedFile.type) && !validExtensions.includes(fileExtension)) {
      setError('Format file tidak valid. Gunakan CSV atau Excel (.csv, .xls, .xlsx)')
      return
    }

    // Validate file size (max 5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('Ukuran file terlalu besar. Maksimal 5MB')
      return
    }

    setFile(selectedFile)
    setError(null)
    setParseResult(null)
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    setError(null)

    const result = await BulkUploadService.uploadFile(file)

    if (result.success) {
      setParseResult(result.data)
    } else {
      setError(result.error.message)
    }

    setUploading(false)
  }

  const handleConfirm = async () => {
    if (!parseResult || parseResult.valid.length === 0) return

    setImporting(true)
    setError(null)

    const result = await BulkUploadService.confirmUpload(parseResult.valid)

    if (result.success) {
      alert(`Berhasil mengimpor ${result.data.imported_count} data!`)
      onSuccess()
      // Reset state
      setFile(null)
      setParseResult(null)
    } else {
      setError(result.error.message)
    }

    setImporting(false)
  }

  const handleDownloadTemplate = () => {
    const sheetId = '1MPCecetH_IjMozFTuqR23DClaX3-SwZg'
    
    // Buka Google Sheets di tab baru
    window.open(`https://docs.google.com/spreadsheets/d/${sheetId}/edit?usp=sharing`, '_blank')
    
    // Download sebagai XLSX dengan delay
    setTimeout(() => {
      const xlsxUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`
      
      // Gunakan fetch + blob untuk download yang lebih reliable
      fetch(xlsxUrl)
        .then(response => response.blob())
        .then(blob => {
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = 'data-template.xlsx'
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
        })
        .catch(error => console.error('Download gagal:', error))
    }, 500)
  }

  const handleReset = () => {
    setFile(null)
    setParseResult(null)
    setError(null)
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Template Download */}
      <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div>
          <h3 className="font-medium text-blue-900">Download Template Excel</h3>
          <p className="text-sm text-blue-700">Klik tombol untuk melihat template di Google Sheets dan download file XLSX</p>
        </div>
        <button
          onClick={handleDownloadTemplate}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
        >
          Download Template
        </button>
      </div>

      {!parseResult ? (
        <>
          {/* File Upload Area */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive
                ? 'border-bps-primary bg-blue-50'
                : 'border-gray-300 bg-gray-50'
            }`}
          >
            <input
              type="file"
              onChange={handleFileInput}
              accept=".csv,.xls,.xlsx"
              className="hidden"
              id="file-upload"
            />

            <div className="space-y-2">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {file ? (
                <div>
                  <p className="text-sm font-medium text-gray-900">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer text-bps-primary hover:text-bps-primary-dark font-medium"
                  >
                    Pilih file
                  </label>
                  <span className="text-gray-600"> atau drag & drop di sini</span>
                  <p className="text-xs text-gray-500">CSV, XLS, XLSX (max. 5MB)</p>
                </>
              )}
            </div>
          </div>

          {/* Upload Button */}
          {file && (
            <div className="flex gap-2">
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="flex-1 px-4 py-2 bg-bps-primary text-white rounded-lg hover:bg-bps-primary-dark disabled:opacity-50 font-medium"
              >
                {uploading ? 'Memproses...' : 'Upload & Preview'}
              </button>
              <button
                onClick={handleReset}
                disabled={uploading}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Reset
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Preview Results */}
          <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-2xl font-bold text-blue-900">
                  {parseResult.stats.total}
                </div>
                <div className="text-sm text-blue-700">Total Baris</div>
              </div>
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="text-2xl font-bold text-green-900">
                  {parseResult.stats.valid}
                </div>
                <div className="text-sm text-green-700">Valid</div>
              </div>
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="text-2xl font-bold text-red-900">
                  {parseResult.stats.invalid}
                </div>
                <div className="text-sm text-red-700">Error</div>
              </div>
            </div>

            {/* Error List */}
            {parseResult.errors.length > 0 && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <h3 className="font-medium text-red-900 mb-2">
                  Error ({parseResult.errors.length} baris)
                </h3>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {parseResult.errors.map((err, idx) => (
                    <div key={idx} className="text-sm text-red-700">
                      Baris {err.row}: {err.message}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Valid Data Preview */}
            {parseResult.valid.length > 0 && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">
                  Preview Data Valid ({parseResult.valid.length} baris)
                </h3>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto max-h-96">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Indikator
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Wilayah
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Periode
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Vervar
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Nilai
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Satuan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {parseResult.valid.slice(0, 50).map((record, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="px-3 py-2 text-sm text-gray-900">
                              {record.indikator_nama}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900">
                              {record.wilayah_nama}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900">
                              {record.periode_label}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-500">
                              {record.vervar_value || '-'}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 font-medium">
                              {record.nilai}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-500">
                              {record.satuan}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parseResult.valid.length > 50 && (
                    <div className="px-3 py-2 bg-gray-50 text-sm text-gray-500 text-center">
                      ... dan {parseResult.valid.length - 50} baris lainnya
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              {parseResult.valid.length > 0 && (
                <button
                  onClick={handleConfirm}
                  disabled={importing}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
                >
                  {importing ? 'Mengimpor...' : `Konfirmasi & Impor ${parseResult.valid.length} Data`}
                </button>
              )}
              <button
                onClick={handleReset}
                disabled={importing}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Batal
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
