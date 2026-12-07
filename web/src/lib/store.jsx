import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, errorText, setUnauthorizedHandler, token } from './api'

const Ctx = createContext(null)

/** Public settings (products, rates, support info) + the logged-in customer. */
export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(null)
  const [banners, setBanners] = useState([])
  const [configError, setConfigError] = useState(null)
  const [user, setUser] = useState(null)
  const [activeLoan, setActiveLoan] = useState(null)
  const [authReady, setAuthReady] = useState(!token.get())
  const [unread, setUnread] = useState(0)

  const loadConfig = useCallback(async () => {
    try {
      setConfigError(null)
      const r = await api.get('/app/config')
      setSettings(r.data.data.settings)
      setBanners(r.data.data.banners || [])
    } catch (e) {
      setConfigError(errorText(e))
    }
  }, [])

  const refreshMe = useCallback(async () => {
    if (!token.get()) return null
    try {
      const r = await api.get('/auth/me')
      setUser(r.data.data.user)
      setActiveLoan(r.data.data.activeLoan || null)
      api.get('/notifications').then((n) => setUnread(n.data.data.unread || 0)).catch(() => {})
      return r.data.data
    } catch {
      return null
    } finally {
      setAuthReady(true)
    }
  }, [])

  const logout = useCallback(() => {
    token.clear()
    setUser(null)
    setActiveLoan(null)
    setUnread(0)
  }, [])

  const loginWith = useCallback((data) => {
    token.set(data.token)
    setUser(data.user)
    setActiveLoan(data.activeLoan || null)
    setAuthReady(true)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => logout())
    loadConfig()
    refreshMe()
  }, [loadConfig, refreshMe, logout])

  const products = useMemo(() => settings?.products || [], [settings])
  const product = useCallback((key) => products.find((p) => p.key === key) || null, [products])
  const options = useCallback((k) => settings?.options?.[k] || [], [settings])

  const value = {
    settings, banners, configError, loadConfig, products, product, options,
    user, setUser, activeLoan, setActiveLoan, authReady, refreshMe, logout, loginWith, unread, setUnread,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
