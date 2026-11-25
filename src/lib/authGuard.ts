import { useEffect, useState } from 'react'
import { redirect, useLocation, useNavigate } from '@tanstack/react-router'

/**
 * JWT payload decoder and session token manager.
 * Migrated to use `sessionToken` across localStorage, sessionStorage, and document cookies.
 */

export interface JwtPayload {
  sub: string
  role: string
  exp?: number
  iat?: number
  firstName?: string
  lastName?: string
  email?: string
  fullName?: string
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const matches = document.cookie.match(
    new RegExp('(?:^|; )' + name.replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1') + '=([^;]*)')
  )
  return matches ? decodeURIComponent(matches[1]) : null
}

export function setCookie(name: string, value: string, days = 7): void {
  if (typeof document === 'undefined') return
  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  const secureFlag =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${secureFlag}`
}

export function removeCookie(name: string): void {
  if (typeof document === 'undefined') return
  const secureFlag =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax${secureFlag}`
}

export function getStoredSessionToken(): string | null {
  if (typeof window === 'undefined') return null
  return (
    sessionStorage.getItem('sessionToken') ||
    localStorage.getItem('sessionToken') ||
    localStorage.getItem('counsel_session_token') ||
    localStorage.getItem('counsel_auth_token') ||
    getCookie('sessionToken') ||
    getCookie('counsel_auth_token') ||
    null
  )
}

export function storeSessionToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (token) {
    localStorage.setItem('sessionToken', token)
    sessionStorage.setItem('sessionToken', token)
    localStorage.setItem('counsel_session_token', token)
    localStorage.setItem('counsel_auth_token', token)
    setCookie('sessionToken', token, 7)
    setCookie('counsel_auth_token', token, 7)
  } else {
    localStorage.removeItem('sessionToken')
    sessionStorage.removeItem('sessionToken')
    localStorage.removeItem('counsel_session_token')
    localStorage.removeItem('counsel_auth_token')
    localStorage.removeItem('counsel_registration_store')
    removeCookie('sessionToken')
    removeCookie('counsel_auth_token')
  }
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const decoded = atob(padded)
    const parsed = JSON.parse(decoded) as JwtPayload
    if (!parsed || typeof parsed.sub !== 'string' || !parsed.sub.trim()) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function isExpired(payload: JwtPayload): boolean {
  if (!payload.exp) return false
  const expSeconds = payload.exp > 1e11 ? payload.exp / 1000 : payload.exp
  return Date.now() / 1000 > expSeconds
}

/**
 * Returns the current user's JWT payload, or null if there is no valid/non-expired token.
 */
export function getAuthPayload(): JwtPayload | null {
  if (typeof window === 'undefined') return null
  const token = getStoredSessionToken()
  if (!token) return null
  const payload = decodeToken(token)
  if (!payload || isExpired(payload)) {
    storeSessionToken(null)
    return null
  }
  return payload
}

/**
 * Auth guard validator for TanStack Router `beforeLoad`.
 * Safe against SSR kicks: only executes redirect on client side when window is defined.
 */
export function requireAuthGuard() {
  if (typeof window === 'undefined') {
    return
  }
  const auth = getAuthPayload()
  if (!auth) {
    throw redirect({ to: '/auth/login' })
  }
  return auth
}

/**
 * Admin role guard for `/admin-dashboard` routes.
 * Ensures the user is authenticated AND has `ROLE_ADMIN`.
 */
export function requireAdminGuard() {
  if (typeof window === 'undefined') {
    return
  }
  const auth = requireAuthGuard()
  if (auth && auth.role !== 'ROLE_ADMIN') {
    throw redirect({ to: dashboardPathForRole(auth.role) })
  }
  return auth
}

/**
 * Guest guard for Login / Register pages (redirects if already logged in).
 */
export function requireGuestGuard() {
  if (typeof window === 'undefined') {
    return
  }
  const auth = getAuthPayload()
  if (auth) {
    throw redirect({ to: dashboardPathForRole(auth.role) })
  }
}

/**
 * Returns the dashboard path for a given role.
 */
export function dashboardPathForRole(role?: string): string {
  switch (role) {
    case 'ROLE_ADMIN':
      return '/admin-dashboard'
    case 'ROLE_ASSISTING_LAWYER':
      return '/assisting-dashboard'
    default:
      return '/engaging-dashboard'
  }
}

/**
 * Client-side reactive auth guard hook for dashboard layouts.
 * Prevents SSR hydration bypass, direct URL access after logout, and browser back-button access.
 */
export function useRequireAuth(options?: { requiredRole?: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const requiredRole = options?.requiredRole

  const [isHydrated, setIsHydrated] = useState(false)
  const [auth, setAuth] = useState<JwtPayload | null>(() =>
    typeof window !== 'undefined' ? getAuthPayload() : null,
  )

  useEffect(() => {
    setIsHydrated(true)

    const verify = () => {
      const currentAuth = getAuthPayload()
      setAuth(currentAuth)

      if (!currentAuth) {
        navigate({ to: '/auth/login', replace: true })
        return
      }

      if (requiredRole && currentAuth.role !== requiredRole) {
        navigate({ to: dashboardPathForRole(currentAuth.role), replace: true })
      }
    }

    verify()

    const handlePageShow = () => verify()
    const handleStorage = () => verify()

    window.addEventListener('pageshow', handlePageShow)
    window.addEventListener('storage', handleStorage)
    window.addEventListener('popstate', handlePageShow)

    return () => {
      window.removeEventListener('pageshow', handlePageShow)
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('popstate', handlePageShow)
    }
  }, [location.pathname, navigate, requiredRole])

  const isAuthorized =
    isHydrated &&
    Boolean(auth) &&
    (!requiredRole || auth?.role === requiredRole)

  return { auth, isAuthorized }
}
