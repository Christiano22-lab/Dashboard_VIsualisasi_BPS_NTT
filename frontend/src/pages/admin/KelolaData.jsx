import { useState } from 'react'
import ManualEntryForm from '../../components/manual-data/ManualEntryForm'
import BulkUploadForm from '../../components/manual-data/BulkUploadForm'
import IndikatorList from '../../components/manual-data/IndikatorList'
import IndikatorDetail from './IndikatorDetail'

export default function KelolaData() {
  const [activeTab, setActiveTab] = useState('data')
  const [selectedIndikatorId, setSelectedIndikatorId] = useState(null)
  const [indikatorListVersion, setIndikatorListVersion] = useState(0)

  const handleDataSuccess = () => {
    // Reload data table when manual entry or upload succeeds
    setActiveTab('data')
    setSelectedIndikatorId(null)
    // TODO: Refresh data table
  }

  const handleSelectIndikator = (indikatorId) => {
    setSelectedIndikatorId(indikatorId)
  }

  const handleBackToList = () => {
    setSelectedIndikatorId(null)
  }

  const handleIndikatorDeleted = () => {
    setSelectedIndikatorId(null)
    setIndikatorListVersion((prev) => prev + 1)
  }

  const tabs = [
    {
      id: 'data',
      label: 'Daftar Indikator',
      icon: (
        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
          <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
          <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
          <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
        </svg>
      )
    },
    {
      id: 'manual',
      label: 'Input Manual',
      icon: (
        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
      )
    },
    {
      id: 'upload',
      label: 'Upload CSV/Excel',
      icon: (
        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
        </svg>
      )
    }
  ]

  return (
    <div className="space-y-4">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-4 md:mb-6">
        <nav className="flex flex-wrap -mb-px gap-3 md:gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 py-2 md:py-3 px-1 border-b-2 font-medium text-sm transition-colors
                ${activeTab === tab.id
                  ? 'border-bps-primary text-bps-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'data' && (
          selectedIndikatorId ? (
            <IndikatorDetail
              indikatorId={selectedIndikatorId}
              onBack={handleBackToList}
              onDeleted={handleIndikatorDeleted}
            />
          ) : (
            <IndikatorList
              onSelectIndikator={handleSelectIndikator}
              refreshKey={indikatorListVersion}
            />
          )
        )}

        {activeTab === 'manual' && (
          <div className="max-w-3xl mx-auto">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Input Data Manual</h2>
              <p className="text-sm text-gray-600 mt-1">
                Tambahkan data observasi secara manual untuk indikator tertentu
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <ManualEntryForm onSuccess={handleDataSuccess} />
            </div>
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="max-w-4xl mx-auto">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Upload CSV/Excel</h2>
              <p className="text-sm text-gray-600 mt-1">
                Impor data dalam jumlah besar menggunakan file CSV atau Excel
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <BulkUploadForm onSuccess={handleDataSuccess} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
