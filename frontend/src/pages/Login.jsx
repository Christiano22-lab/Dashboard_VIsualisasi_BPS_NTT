import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const { login, user } = useAuth()
  const navigate = useNavigate()

  // Scroll ke atas saat halaman dimuat
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Redirect jika sudah login
  useEffect(() => {
    if (user) {
      navigate('/admin')
    }
  }, [user, navigate])

  const clearError = (field) => {
    setErrors((prev) => {
      const updated = { ...prev }
      delete updated[field]
      return updated
    })
  }

  const showError = (field, message) => {
    setErrors((prev) => ({
      ...prev,
      [field]: message,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    // Validasi client-side
    let hasError = false
    if (!username.trim()) {
      showError('username', 'Username wajib diisi')
      hasError = true
    }
    if (!password.trim()) {
      showError('password', 'Password wajib diisi')
      hasError = true
    }

    if (hasError) return

    setIsLoading(true)
    try {
      const result = await login(username, password)
      if (result.success) {
        // Login berhasil - redirect ke admin atau redirect_url yang disimpan
        const redirectUrl = sessionStorage.getItem('redirect_after_login') || '/admin'
        sessionStorage.removeItem('redirect_after_login')
        navigate(redirectUrl)
      } else {
        // Login gagal
        if (result.errors) {
          if (result.errors.username) {
            showError('username', result.errors.username[0])
          }
          if (result.errors.password) {
            showError('password', result.errors.password[0])
          }
        } else {
          showError('username', result.message || 'Login gagal')
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      showError('username', 'Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-bps py-16">
        <div className="max-w-7xl mx-auto px-10">
          {/* Breadcrumb */}
          <div className="text-left mb-8">
            <a href="/" className="text-bps-accent text-sm hover:underline">Beranda</a>
            <span className="text-bps-light mx-2">›</span>
            <span className="text-white text-sm">Masuk</span>
          </div>

          {/* Title */}
          <div className="text-center">
            <h2 className="text-white text-4xl md:text-5xl font-bold mb-4 relative inline-block pb-4">
              Masuk
              <span className="absolute bottom-0 left-0 w-full h-1 bg-bps-accent"></span>
            </h2>
            <p className="text-bps-light text-base mt-8">
              Gunakan akun admin untuk masuk
            </p>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="max-w-4xl mx-auto px-10 py-16">
        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden relative max-w-[600px] mx-auto">
          {/* Top Border */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-bps-accent to-bps-primary"></div>

          <div className="p-12 md:p-16">
            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Username */}
              <div>
                <label htmlFor="username" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    clearError('username')
                  }}
                  placeholder="Masukkan username"
                  className={`form-input ${errors.username ? 'border-red-500' : ''}`}
                  disabled={isLoading}
                />
                {errors.username && (
                  <div className="error-message">{errors.username}</div>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    clearError('password')
                  }}
                  placeholder="Masukkan password"
                  className={`form-input ${errors.password ? 'border-red-500' : ''}`}
                  disabled={isLoading}
                />
                {errors.password && (
                  <div className="error-message">{errors.password}</div>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-bps-secondary to-bps-primary text-white py-4 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Memproses...
                    </span>
                  ) : (
                    'Masuk'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
