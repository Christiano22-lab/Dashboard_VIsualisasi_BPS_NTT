import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Header() {
  const { user, loading, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false)
  const location = useLocation()
  const dropdownRef = useRef(null)

  // Determine active page for nav highlighting
  const isActive = (path) => location.pathname === path

  const handleMobileMenuToggle = () => {
    if (mobileMenuOpen) {
      // Trigger closing animation
      setIsClosing(true)
      setTimeout(() => {
        setMobileMenuOpen(false)
        setIsClosing(false)
      }, 300) // Match animation duration
    } else {
      setMobileMenuOpen(true)
    }
  }

  useEffect(() => {
    // Close mobile menu when route changes
    if (mobileMenuOpen) {
      setIsClosing(true)
      setTimeout(() => {
        setMobileMenuOpen(false)
        setIsClosing(false)
      }, 300)
    }
    setAdminDropdownOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setAdminDropdownOpen(false)
      }
    }

    if (adminDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [adminDropdownOpen])

  const handleLogout = async () => {
    setAdminDropdownOpen(false)
    await logout()
  }

  const handleGoToDashboard = () => {
    setAdminDropdownOpen(false)
    window.location.href = '/admin'
  }

  const headerHeight = 80

  return (
    <>
      <header className="bg-gradient-to-r from-[#002855] to-[#003D7A] shadow-lg w-full fixed top-0 inset-x-0 z-50">
        <div className="px-8 py-4 flex justify-between items-center w-full mx-auto">
        {/* Logo & Title */}
        <Link to="/" className="flex items-center gap-4 hover:opacity-90 transition-opacity">
          <div className="w-12 h-12 flex items-center justify-center flex-shrink-0">
            <img src="/assets/images/logo-bps.png" alt="Logo BPS" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-white text-lg md:text-xl font-bold italic font-['Arial'] leading-tight">BADAN PUSAT STATISTIK</h1>
            <p className="text-white text-sm md:text-xl font-bold italic font-['Arial']">PROVINSI NUSA TENGGARA TIMUR</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-8 items-center">
          <Link 
            to="/" 
            className={`nav-link transition-colors ${isActive('/') || isActive('/beranda') ? 'text-bps-accent font-semibold border-b-2 border-bps-accent' : 'text-white hover:text-bps-accent'}`}
          >
            Beranda
          </Link>
          <Link 
            to="/feedback" 
            className={`nav-link transition-colors ${isActive('/feedback') ? 'text-bps-accent font-semibold border-b-2 border-bps-accent' : 'text-white hover:text-bps-accent'}`}
          >
            Feedback
          </Link>
          <a 
            href="https://sirusa.web.bps.go.id/metadata/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="nav-link text-white hover:text-bps-accent transition-colors"
          >
            Metadata
          </a>
          <a 
            href="https://ppid.bps.go.id/app/konten/5300/Profil-BPS.html" 
            target="_blank" 
            rel="noopener noreferrer"
            className="nav-link text-white hover:text-bps-accent transition-colors"
          >
            Tentang Kami
          </a>
          {!loading && user ? (
            <div className="relative pl-4 border-l border-white/20" ref={dropdownRef}>
              <button
                onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="w-10 h-10 rounded-full bg-white/80 text-gray-400 flex items-center justify-center font-semibold">
                  {user?.username?.substring(0, 2).toUpperCase() || 'AD'}
                </div>
                <span className="hidden sm:inline text-sm text-white">{user?.username || 'Admin BPS'}</span>
                <svg
                  className={`w-4 h-4 text-white transition-transform ${adminDropdownOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {adminDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                  <button
                    onClick={handleGoToDashboard}
                    className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                  >
                    <svg className="w-5 h-5 text-bps-primary" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                    </svg>
                    Dashboard Admin
                  </button>
                  <div className="border-t border-gray-100 my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Keluar
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/masuk"
              className={`nav-link transition-colors ${isActive('/masuk') ? 'text-bps-accent font-semibold border-b-2 border-bps-accent' : 'text-white hover:text-bps-accent'}`}
            >
              Masuk
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          onClick={handleMobileMenuToggle}
          className="md:hidden text-white hover:text-[#4FC3F7] transition-colors"
        >
          <svg
            className={`w-6 h-6 transition-transform duration-300 ${mobileMenuOpen ? 'rotate-90' : 'rotate-0'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className={`md:hidden bg-[#002855] border-t border-white/10 ${isClosing ? 'animate-slideUp' : 'animate-slideDown'}`}>
          <nav className="flex flex-col p-4 space-y-2">
            <Link 
              to="/" 
              className="text-white py-2 px-4 rounded hover:bg-white/10 transition-colors"
            >
              Beranda
            </Link>
            <Link 
              to="/feedback" 
              className="text-white py-2 px-4 rounded hover:bg-white/10 transition-colors"
            >
              Feedback
            </Link>
            <a 
              href="https://sirusa.web.bps.go.id/metadata/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-white py-2 px-4 rounded hover:bg-white/10 transition-colors block"
            >
              Metadata
            </a>
            <a 
              href="https://ppid.bps.go.id/app/konten/5300/Profil-BPS.html" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-white py-2 px-4 rounded hover:bg-white/10 transition-colors block"
            >
              Tentang Kami
            </a>
            {!loading && user ? (
              <>
                <div className="border-t border-white/10 pt-3 px-4 pb-2">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-bps-accent text-white flex items-center justify-center font-semibold">
                      {user?.username?.substring(0, 2).toUpperCase() || 'AD'}
                    </div>
                    <span className="text-bps-light text-sm">{user?.username || 'Admin BPS'}</span>
                  </div>
                  <button
                    onClick={handleGoToDashboard}
                    className="w-full text-white py-2 px-4 rounded hover:bg-white/10 transition-colors text-left flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                    </svg>
                    Kembali ke Dashboard Admin
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-red-300 hover:text-red-200 py-2 px-4 rounded hover:bg-white/10 transition-colors text-left flex items-center gap-2 mt-1"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Keluar
                  </button>
                </div>
              </>
            ) : (
              <Link
                to="/masuk"
                className="text-white py-2 px-4 rounded hover:bg-white/10 transition-colors"
              >
                Masuk
              </Link>
            )}
          </nav>
        </div>
      )}
      </header>
      {/* Spacer to offset fixed header height so content tidak tertutup */}
      <div style={{ height: `${headerHeight}px` }} aria-hidden />
    </>
  )
}
