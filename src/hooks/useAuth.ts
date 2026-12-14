import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { apiClient } from '../lib/apiClient'
import { useRegistrationStore } from '../store/useRegistrationStore'
import { toast } from 'sonner'

export interface LoginPayload {
  email: string
  password?: string
}

export interface VerifyLoginOtpPayload {
  email: string
  otp: string
}

export function useFinalizeLogin() {
  const navigate = useNavigate()
  const { setToken, setStep1Values, setAccountStatus } = useRegistrationStore()

  return (data: any) => {
    if (data?.token) {
      setToken(data.token)
    }

    if (data?.data) {
      const user = data.data
      setStep1Values({
        email: user.email,
        fullName: user.fullName || user.firstName,
        firm: user.firm || '',
        phone: user.phone || '',
      })
      if (user.status) {
        setAccountStatus(user.status)
      }

      toast.success(`Welcome back, ${user.firstName || 'Counsel'}!`)

      // Route appropriately based on role and status
      if (user.role === 'ROLE_ADMIN') {
        navigate({ to: '/admin-dashboard' })
      } else if (user.role === 'ROLE_ASSISTING_LAWYER') {
        navigate({ to: '/assisting-dashboard' })
      } else {
        navigate({ to: '/engaging-dashboard' })
      }
    } else {
      toast.success('Logged in successfully!')
      navigate({ to: '/engaging-dashboard' })
    }
  }
}

export function useLogin() {
  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const response = await apiClient.post('/auth/login', payload)
      return response.data
    },
    onError: (error: any) => {
      const errorMsg =
        error.response?.data?.message ||
        'Invalid email or password. Please try again.'
      toast.error(errorMsg)
    },
  })
}

export function useVerifyLoginOtp() {
  const finalizeLogin = useFinalizeLogin()

  return useMutation({
    mutationFn: async (payload: VerifyLoginOtpPayload) => {
      const response = await apiClient.post('/auth/login/verify-otp', payload)
      return response.data
    },
    onSuccess: (data) => {
      finalizeLogin(data)
    },
    onError: (error: any) => {
      const errorMsg =
        error.response?.data?.message ||
        'Invalid or expired verification code. Please try again.'
      toast.error(errorMsg)
    },
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (payload: { email: string }) => {
      const response = await apiClient.post('/auth/forgot-password', payload)
      return response.data
    },
    onError: (error: any) => {
      const errorMsg =
        error.response?.data?.message ||
        'Unable to send password reset code. Please try again.'
      toast.error(errorMsg)
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (payload: {
      email: string
      otp: string
      newPassword: string
    }) => {
      const response = await apiClient.post('/auth/reset-password', payload)
      return response.data
    },
    onError: (error: any) => {
      const errorMsg =
        error.response?.data?.message ||
        'Invalid or expired reset code. Please try again.'
      toast.error(errorMsg)
    },
  })
}
