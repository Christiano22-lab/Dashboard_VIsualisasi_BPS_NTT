import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Beranda from './pages/Beranda'
import Visualisasi from './pages/Visualisasi'
import Admin from './pages/Admin'
import Feedback from './pages/Feedback'
import { AuthProvider } from './context/AuthContext'
import PublicLayout from './components/PublicLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { initGA, trackPageView } from './utils/analytics'

// Component untuk track page views
function AnalyticsTracker() {
  const location = useLocation()

  useEffect(() => {
    // Initialize GA saat pertama kali load
    initGA()
  }, [])

  useEffect(() => {
    // Track page view setiap kali route berubah
    const pageTitle = document.title || 'Dashboard BPS NTT'
    trackPageView(location.pathname + location.search, pageTitle)
  }, [location])

  return null
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AnalyticsTracker />
        <Routes>
          <Route path="/" element={<Navigate to="/beranda" replace />} />

          {/* Public routes with Header & Footer */}
          <Route element={<PublicLayout />}>
            <Route path="/beranda" element={<Beranda />} />
            <Route path="/masuk" element={<Login />} />
            <Route path="/visualisasi" element={<Visualisasi />} />
            <Route path="/feedback" element={<Feedback />} />
          </Route>

          {/* Admin routes without Header & Footer (has its own sidebar) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
