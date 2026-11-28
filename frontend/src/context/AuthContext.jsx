import { createContext, useContext, useEffect, useState } from 'react'
import api, { healthCheck } from '../api/client'
import { isDemoMode, enableDemoMode, disableDemoMode } from '../services/demoService'
import { DEMO_CREDENTIALS } from '../data/demoData'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('shopkart_user') || 'null') } catch { return null } })
  const [token, setToken] = useState(() => localStorage.getItem('shopkart_token') || null)
  const [demoMode, setDemoMode] = useState(() => isDemoMode())
  const [loading, setLoading] = useState(true)
  const [apiAvailable, setApiAvailable] = useState(true)

  useEffect(() => {
    healthCheck().then((ok) => { setApiAvailable(ok); setLoading(false) })
  }, [])

  function enterDemo(u) {
    enableDemoMode()
    setDemoMode(true)
    setUser(u)
    localStorage.setItem('shopkart_user', JSON.stringify(u))
    localStorage.setItem('shopkart_token', 'demo-token')
    setToken('demo-token')
  }
  function exitDemo() { disableDemoMode(); setDemoMode(false) }

  async function login(email, password) {
    const demo = DEMO_CREDENTIALS.find((d) => d.email === email && d.password === password)
    if (demo) { enterDemo(demo.user); return demo.user }
    try {
      const res = await api.post('/auth/login', { email, password })
      const { user: u, token: t } = res.data.data || {}
      exitDemo()
      localStorage.setItem('shopkart_token', t); localStorage.setItem('shopkart_user', JSON.stringify(u))
      setToken(t); setUser(u); return u
    } catch (err) {
      if (!err.response) { enterDemo(DEMO_CREDENTIALS[0].user); return DEMO_CREDENTIALS[0].user }
      throw new Error(err.response?.data?.message || 'Login failed')
    }
  }

  async function register(name, email, password, phone) {
    try {
      const res = await api.post('/auth/register', { name, email, password, phone })
      const { user: u, token: t } = res.data.data || {}
      exitDemo()
      localStorage.setItem('shopkart_token', t); localStorage.setItem('shopkart_user', JSON.stringify(u))
      setToken(t); setUser(u); return u
    } catch (err) {
      if (!err.response) { enterDemo({ id: 'demo-user', name, email, role: 'customer' }); return { id: 'demo-user', name, email, role: 'customer' } }
      throw new Error(err.response?.data?.message || 'Registration failed')
    }
  }

  function logout() {
    localStorage.removeItem('shopkart_token'); localStorage.removeItem('shopkart_user')
    exitDemo(); setToken(null); setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, demoMode, apiAvailable, loading, login, register, logout, enterDemo }}>
      {children}
    </AuthContext.Provider>
  )
}
