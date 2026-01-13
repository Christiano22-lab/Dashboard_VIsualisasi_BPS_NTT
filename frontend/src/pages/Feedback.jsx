import React, { useState, useEffect } from 'react'
import { useToast } from '../hooks/useToast'
import { ToastContainer } from '../components/ToastContainer'
import { submitFeedback } from '../services/api'

export default function Feedback() {
  const [formData, setFormData] = useState({
    email: '',
    nama: '',
    instansi: '',
    pengalaman: '',
  })
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { toasts, showToast } = useToast()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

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

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    clearError(name)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    // Validasi client-side
    let hasError = false
    if (!formData.email.trim()) {
      showError('email', 'Email wajib diisi')
      hasError = true
    }
    if (!formData.nama.trim()) {
      showError('nama', 'Nama wajib diisi')
      hasError = true
    }
    if (!formData.instansi.trim()) {
      showError('instansi', 'Instansi wajib diisi')
      hasError = true
    }
    if (!formData.pengalaman.trim()) {
      showError('pengalaman', 'Pengalaman wajib diisi')
      hasError = true
    }

    if (hasError) return

    setIsLoading(true)
    try {
      const feedbackData = {
        email: formData.email.trim(),
        nama: formData.nama.trim(),
        nama_instansi: formData.instansi.trim(),
        pesan: formData.pengalaman.trim(),
      }

      const res = await submitFeedback(feedbackData)

      if (res.success) {
        showToast('Terima kasih atas feedback Anda!', 'success')
        setSubmitted(true)
        setFormData({
          email: '',
          nama: '',
          instansi: '',
          pengalaman: '',
        })

        // Hide success message after 5 seconds
        setTimeout(() => {
          setSubmitted(false)
        }, 5000)
      } else {
        if (res.errors) {
          // Map backend field names to frontend
          const fieldMapping = {
            email: 'email',
            nama: 'nama',
            nama_instansi: 'instansi',
            pesan: 'pengalaman',
          }

          for (const [backendField, frontendField] of Object.entries(fieldMapping)) {
            if (res.errors[backendField]) {
              showError(frontendField, res.errors[backendField][0])
            }
          }
        } else {
          showToast(res.message || 'Gagal mengirim feedback', 'error')
        }
      }
    } catch (error) {
      console.error('Feedback error:', error)
      showToast('Terjadi kesalahan. Silakan coba lagi.', 'error')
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
            <a href="/beranda" className="text-bps-accent text-sm hover:underline">
              Beranda
            </a>
            <span className="text-bps-light mx-2">›</span>
            <span className="text-white text-sm">Feedback</span>
          </div>

          {/* Title */}
          <div className="text-center">
            <h2 className="text-white text-4xl md:text-5xl font-bold mb-4 relative inline-block pb-4">
              Feedback
              <span className="absolute bottom-0 left-0 w-full h-1 bg-bps-accent"></span>
            </h2>
            <p className="text-bps-light text-base mt-8">
              Bagikan pengalaman menarik Anda kepada kami melalui halaman ini
            </p>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="max-w-4xl mx-auto px-10 py-16">
        {/* Feedback Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden relative">
          {/* Top Border */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-bps-accent to-bps-primary"></div>

          <div className="p-12">
            {/* Form */}
            {submitted ? (
              <div className="p-6 bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-500 rounded-xl">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <p className="text-green-800 font-semibold text-base">Terima kasih atas feedback Anda!</p>
                    <p className="text-green-700 text-sm mt-1">
                      Masukan Anda sangat berharga untuk pengembangan dashboard ini.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="nama@email.com"
                    className={`form-input ${errors.email ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                  {errors.email && <div className="error-message">{errors.email}</div>}
                </div>

                {/* Nama */}
                <div>
                  <label htmlFor="nama" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                    Nama
                  </label>
                  <input
                    type="text"
                    id="nama"
                    name="nama"
                    value={formData.nama}
                    onChange={handleChange}
                    required
                    placeholder="Nama lengkap Anda"
                    className={`form-input ${errors.nama ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                  {errors.nama && <div className="error-message">{errors.nama}</div>}
                </div>

                {/* Instansi */}
                <div>
                  <label htmlFor="instansi" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                    Instansi
                  </label>
                  <input
                    type="text"
                    id="instansi"
                    name="instansi"
                    value={formData.instansi}
                    onChange={handleChange}
                    required
                    placeholder="Nama instansi/organisasi"
                    className={`form-input ${errors.instansi ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                  {errors.instansi && <div className="error-message">{errors.instansi}</div>}
                </div>

                {/* Pengalaman */}
                <div>
                  <label htmlFor="pengalaman" className="block text-bps-secondary text-sm font-semibold mb-2 tracking-wide">
                    Tulis pengalaman Anda.....
                  </label>
                  <textarea
                    id="pengalaman"
                    name="pengalaman"
                    value={formData.pengalaman}
                    onChange={handleChange}
                    required
                    rows="5"
                    placeholder="Ceritakan pengalaman Anda menggunakan dashboard ini..."
                    className={`form-input resize-y min-h-[120px] ${errors.pengalaman ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  ></textarea>
                  {errors.pengalaman && <div className="error-message">{errors.pengalaman}</div>}
                </div>

                {/* Submit Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-bps-secondary to-bps-primary text-white py-4 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed"
                  >
                    <span className="flex items-center justify-center gap-2">
                      {isLoading ? (
                        <>
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Mengirim...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                          </svg>
                          Kirim Feedback
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-8 bg-blue-50 border-l-4 border-bps-primary p-6 rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-bps-primary flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <p className="text-bps-primary font-semibold text-sm">Informasi</p>
              <p className="text-gray-700 text-sm mt-1">
                Feedback Anda akan membantu kami meningkatkan kualitas layanan dan dashboard data strategis BPS Provinsi NTT.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ToastContainer toasts={toasts} />
    </div>
  )
}
