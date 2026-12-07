import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || '/api/v1'
const KEY = 'cv_user_token'

export const token = {
  get: () => {
    try { return localStorage.getItem(KEY) } catch { return null }
  },
  set: (t) => {
    try { localStorage.setItem(KEY, t) } catch { /* ignore */ }
  },
  clear: () => {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  },
}

export const api = axios.create({ baseURL: API_URL, timeout: 60000 })

api.interceptors.request.use((cfg) => {
  const t = token.get()
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && token.get()) {
      token.clear()
      onUnauthorized()
    }
    return Promise.reject(err)
  }
)

export const errorText = (e) =>
  e?.response?.data?.message ||
  (e?.code === 'ECONNABORTED' ? 'The server is taking too long. Please try again.' : null) ||
  (e?.message === 'Network Error' ? 'Unable to reach the server. Check your internet connection.' : null) ||
  e?.message ||
  'Something went wrong'

/** multipart helper: fields + files ({name: File}) */
export const formData = (fields = {}, files = {}) => {
  const fd = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v))
  })
  Object.entries(files).forEach(([k, f]) => f && fd.append(k, f))
  return fd
}
