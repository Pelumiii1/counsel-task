import axios from 'axios'
import { getStoredSessionToken } from './authGuard'

function getNormalizedApiUrl(): string {
  let url = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'https://api.counseltask.com/api'
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `https://${url}`
  }
  // Ensure the /api suffix is present since all endpoints are mapped under /api
  if (!url.endsWith('/api') && !url.includes('/api/')) {
    url = url.replace(/\/+$/, '') + '/api'
  }
  return url.replace(/\/+$/, '')
}

export const apiClient = axios.create({
  baseURL: getNormalizedApiUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach session token (or registration step token) if present
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    let token = getStoredSessionToken()
    if (!token) {
      try {
        const regStorage = window.localStorage.getItem('counseltask-registration-storage')
        if (regStorage) {
          const parsed = JSON.parse(regStorage)
          token = parsed?.state?.token || null
        }
      } catch {
        // ignore JSON parse errors
      }
    }
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})
