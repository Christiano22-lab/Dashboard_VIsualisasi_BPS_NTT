import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { ToastContainer } from '../components/ToastContainer'
import {
  HomeIcon,
  CircleStackIcon,        // mirip database
  ChartBarIcon,
  UsersIcon,
  ChatBubbleLeftRightIcon, // icon message/chat
  ComputerDesktopIcon,
} from '@heroicons/react/24/outline'


// Import admin page components
import Dashboard from './admin/Dashboard'
import KelolaData from './admin/KelolaData'
import KonfigurasiVisualisasi from './admin/KonfigurasiVisualisasi'
import KelolaAkun from './admin/KelolaAkun'
import FeedbackAdmin from './admin/FeedbackAdmin'
import MonitoringAktivitas from './admin/MonitoringAktivitas'

export default function Admin() {
  const { user, logout } = useAuth()
  const [currentPage, setCurrentPage] = useState(() => {
    // Ambil halaman terakhir dari localStorage, default ke 'dashboard'
    return localStorage.getItem('adminCurrentPage') || 'dashboard'
  })
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 1024 : false))
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true))
  const [showExitModal, setShowExitModal] = useState(false)
  const { toasts, showToast } = useToast()

  useEffect(() => {
    localStorage.setItem('adminCurrentPage', currentPage)
    // Scroll ke atas setiap kali berpindah halaman
    window.scrollTo(0, 0)
  }, [currentPage])

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      if (mobile) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: HomeIcon, isComponent: true },
    { id: 'data', label: 'Kelola Data', icon: CircleStackIcon, isComponent: true },
    { id: 'visualization', label: 'Konfigurasi Visualisasi', icon: ChartBarIcon, isComponent: true },
    { id: 'users', label: 'Kelola Akun', icon: UsersIcon, isComponent: true },
    { id: 'feedback', label: 'Feedback', icon: ChatBubbleLeftRightIcon, isComponent: true },
    { id: 'monitoring', label: 'Monitoring Aktivitas', icon: ComputerDesktopIcon, isComponent: true },
  ]

  const handleLogout = async () => {
    setShowExitModal(false)
    showToast('Sedang logout...', 'info')
    await logout()
  }

  const handleBackToHome = () => {
    setShowExitModal(false)
    window.location.href = '/'
  }

  const headerHeight = 72

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'translate-x-0 w-[260px] md:w-[280px]' : '-translate-x-full w-[260px] md:w-[280px]'
        } bg-bps-primary text-white flex flex-col fixed h-screen overflow-hidden transition-transform duration-300 ease-in-out z-40`}
      >
        <div className={`${sidebarOpen ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300 flex flex-col h-full`}>
          <div className="p-6 border-b border-white/10">
            <h1 className="text-base font-bold mb-1 whitespace-nowrap">Admin Dashboard</h1>
            <p className="text-bps-light text-xs whitespace-nowrap">BPS Provinsi NTT</p>
          </div>

          <nav className="flex-1 py-5 overflow-y-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full px-6 py-3.5 cursor-pointer transition-colors flex items-center gap-3 text-sm font-medium ${
                  currentPage === item.id
                    ? 'bg-white/15 border-l-4 border-bps-accent'
                    : 'hover:bg-white/10'
                }`}
              >
                {item.isComponent ? (
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                ) : (
                  <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d={item.icon} />
                  </svg>
                )}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="border-t border-white/10">
            <button
              onClick={() => setShowExitModal(true)}
              className="w-full px-6 py-3.5 flex items-center gap-3 text-sm font-medium text-white hover:bg-white/10 transition-colors"
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
              </svg>
              <span className="whitespace-nowrap">Keluar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {sidebarOpen && isMobile && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div
        className={`${
          sidebarOpen && !isMobile ? 'ml-[260px] md:ml-[280px]' : 'ml-0'
        } flex-1 min-h-screen bg-gray-50 transition-all duration-300 ease-in-out`}
      >
        {/* Header */}
        <div
          className="bg-white px-4 sm:px-6 py-4 shadow-sm flex justify-between items-center gap-2 sm:gap-3 w-full"
          style={{
            position: 'fixed',
            top: 0,
            left: sidebarOpen && !isMobile ? '280px' : '0',
            right: 0,
            zIndex: 50,
            backgroundColor: 'white',
            transition: 'left 0.3s ease'
          }}
        >
          <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
            {/* Toggle Sidebar Button */}
            <button
              onClick={toggleSidebar}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              aria-label="Toggle Sidebar"
            >
              <svg
                className={`w-6 h-6 text-gray-600 transition-transform duration-300 ${sidebarOpen ? 'rotate-90' : 'rotate-0'}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {sidebarOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <h2 className="text-bps-primary text-xl sm:text-2xl md:text-2xl font-bold truncate">
              {menuItems.find((m) => m.id === currentPage)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-gray-600 text-sm flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-bps-primary text-white flex items-center justify-center font-semibold">
              {user?.username?.substring(0, 2).toUpperCase() || 'AD'}
            </div>
            <span className="hidden sm:inline">{user?.username || 'Admin BPS'}</span>
          </div>
        </div>

        {/* Spacer for fixed header */}
        <div style={{ height: `${headerHeight}px` }} aria-hidden />

        {/* Page Content */}
        <div className="p-4 md:p-8 lg:p-10 w-full max-w-7xl mx-auto">
          {currentPage === 'dashboard' && <Dashboard />}
          {currentPage === 'data' && <KelolaData />}
          {currentPage === 'visualization' && <KonfigurasiVisualisasi />}
          {currentPage === 'users' && <KelolaAkun />}
          {currentPage === 'feedback' && <FeedbackAdmin />}
          {currentPage === 'monitoring' && <MonitoringAktivitas />}
        </div>
      </div>

      <ToastContainer toasts={toasts} />

      {/* Exit Modal */}
      {showExitModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fadeIn relative">
            {/* Close Button */}
            <button
              onClick={() => setShowExitModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-bps-primary/10 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-bps-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </div>
            </div>

            {/* Title */}
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              Keluar dari Halaman Admin
            </h3>

            {/* Description */}
            <p className="text-gray-600 text-center mb-6 text-sm">
              Pilih tindakan yang ingin Anda lakukan
            </p>

            {/* Buttons */}
            <div className="space-y-3">
              {/* Back to Home Button */}
              <button
                onClick={handleBackToHome}
                className="w-full py-3 px-4 bg-bps-primary hover:bg-bps-primary-dark text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Kembali ke Beranda
              </button>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout (Keluar Sistem)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
