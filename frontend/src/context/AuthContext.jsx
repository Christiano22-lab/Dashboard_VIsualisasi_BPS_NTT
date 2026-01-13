import React, { createContext, useContext, useEffect, useState } from 'react'
import AuthService from '../services/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Start as logged-out to avoid flicker; we'll verify token on mount
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function verify() {
      // If no token or no admin, ensure clean state
      if (!AuthService.getToken() || !AuthService.getAdmin()) {
        AuthService.clearAuth()
        setUser(null)
        setLoading(false)
        return
      }

      const ok = await AuthService.verifyToken()
      setUser(ok ? AuthService.getCurrentAdmin() : null)
      setLoading(false)
    }
    verify()
  }, [])

  const login = async (username, password) => {
    const res = await AuthService.login(username, password)
    if (res.success) setUser(res.data?.admin || res.admin)
    return res
  }

  const logout = async () => {
    await AuthService.logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
