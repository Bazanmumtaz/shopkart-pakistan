import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 10000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('shopkart_token')
  if (token && token !== 'demo-token') config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      const demo = localStorage.getItem('shopkart_demo_mode')
      if (!demo) {
        localStorage.removeItem('shopkart_token')
        localStorage.removeItem('shopkart_user')
        if (!window.location.pathname.startsWith('/login')) window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export async function healthCheck() {
  try {
    const res = await api.get('/health', { timeout: 4000 })
    return res?.data?.success !== false
  } catch {
    return false
  }
}

export default api
