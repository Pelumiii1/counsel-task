import { useState, useRef, useEffect } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2, ChevronRight, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import logoNew from '../../../../assets/logo-new.png'
import logoWhite from '../../../../assets/logo-white.svg'
import { requireGuestGuard } from '#/lib/authGuard'
import { buildSeoHead } from '#/lib/seo'
import {
  inputClass,
  labelClass,
  requiredMark,
} from '#/components/engaging-lawyers/constants'
import { useForgotPassword, useResetPassword } from '#/hooks/useAuth'

export const Route = createFileRoute('/(auth)/auth/forgot-password/')({
  head: () =>
    buildSeoHead({
      title: 'Reset Password',
      description:
        'Reset your CounselTask account password securely using a 6-digit email verification code.',
      path: '/auth/forgot-password',
    }),
  beforeLoad: () => {
    requireGuestGuard()
  },
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', ''])
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [resendCountdown, setResendCountdown] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  const forgotPasswordMutation = useForgotPassword()
  const resetPasswordMutation = useResetPassword()

  useEffect(() => {
    if (step !== 'reset' || resendCountdown <= 0) return
    const timer = window.setInterval(() => {
      setResendCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [step, resendCountdown])

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleRequestCode = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    forgotPasswordMutation.mutate(
      { email: email.trim() },
      {
        onSuccess: (data) => {
          setOtp(['', '', '', '', '', ''])
          setStep('reset')
          setResendCountdown(60)
          toast.success(
            data?.message ||
              'If an account exists for that email, a 6-digit reset code has been sent.',
          )
          setTimeout(() => {
            otpRefs.current[0]?.focus()
          }, 50)
        },
      },
    )
  }

  const handleResendCode = () => {
    if (resendCountdown > 0 || forgotPasswordMutation.isPending) return
    setError('')
    forgotPasswordMutation.mutate(
      { email: email.trim() },
      {
        onSuccess: () => {
          setOtp(['', '', '', '', '', ''])
          setResendCountdown(60)
          toast.success('A new 6-digit password reset code has been sent to your email.')
          setTimeout(() => {
            otpRefs.current[0]?.focus()
          }, 50)
        },
      },
    )
  }

  const handleOtpChange = (value: string, index: number) => {
    const cleanVal = value.replace(/[^0-9]/g, '').slice(-1)
    const nextOtp = [...otp]
    nextOtp[index] = cleanVal
    setOtp(nextOtp)
    setError('')

    if (cleanVal !== '' && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (event.key === 'Backspace') {
      if (otp[index] === '' && index > 0) {
        const nextOtp = [...otp]
        nextOtp[index - 1] = ''
        setOtp(nextOtp)
        otpRefs.current[index - 1]?.focus()
      } else {
        const nextOtp = [...otp]
        nextOtp[index] = ''
        setOtp(nextOtp)
      }
    }
  }

  const handleOtpPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^0-9]/g, '')
      .slice(0, 6)
    if (pasted.length > 0) {
      const nextOtp = ['', '', '', '', '', '']
      for (let i = 0; i < pasted.length && i < 6; i++) {
        nextOtp[i] = pasted[i]
      }
      setOtp(nextOtp)
      setError('')
      otpRefs.current[Math.min(pasted.length, 5)]?.focus()
    }
  }

  const handleResetSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const code = otp.join('')
    if (code.length < 6) {
      setError('Please enter the 6-digit reset code sent to your email.')
      return
    }
    if (newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    resetPasswordMutation.mutate(
      {
        email: email.trim(),
        otp: code,
        newPassword: newPassword.trim(),
      },
      {
        onSuccess: (data) => {
          toast.success(
            data?.message ||
              'Password reset successfully! You can now sign in.',
          )
          setStep('done')
        },
      },
    )
  }

  return (
    <main className="min-h-screen bg-[#f9fafb] text-[#242424] grid grid-cols-1 lg:grid-cols-2">
      {/* Left side: Brand Panel */}
      <section className="relative hidden lg:flex h-screen items-center justify-center bg-linear-to-b from-[#011422] to-[#042137] overflow-hidden">
        <img src={logoWhite} alt="CounselTask" />
      </section>

      {/* Right side: Reset Form Panel */}
      <section className="flex min-h-screen w-full flex-col bg-white px-6 py-10 sm:px-16 lg:px-20 xl:px-28 justify-between">
        {/* Top Logo */}
        <div className="flex justify-end w-full mb-12 lg:mb-0">
          <img
            src={logoNew}
            alt="CounselTask"
            className="h-10 w-auto object-contain sm:h-12"
          />
        </div>

        {/* Main Content */}
        <div className="w-full max-w-160 mx-auto my-auto rise-in">
          {step === 'request' && (
            <form onSubmit={handleRequestCode} className="flex flex-col gap-8">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-0.5 w-8 bg-[#00726D]" />
                  <p className="font-secondary text-[12px] font-bold uppercase tracking-[0.2em] text-[#00726D]">
                    ACCOUNT RECOVERY
                  </p>
                </div>

                <h1 className="mt-5 font-primary text-3xl sm:text-[36px] font-medium leading-tight text-[#080a0f]">
                  Forgot Password
                </h1>

                <p className="mt-4 font-secondary text-[15px] font-normal leading-[1.6] text-[#6b7280]">
                  Enter the email address associated with your CounselTask account and we&apos;ll send you a 6-digit code to reset your password.
                </p>

                <div className="mt-8 flex flex-col gap-5">
                  <label className={labelClass}>
                    <span>Email Address {requiredMark}</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="You@gmail.com"
                      className={inputClass}
                    />
                  </label>
                </div>

                {error ? (
                  <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-sm text-red-700">
                    {error}
                  </div>
                ) : null}
              </div>

              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-[#00726D] transition"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Sign In</span>
                </Link>

                <button
                  type="submit"
                  disabled={forgotPasswordMutation.isPending}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#00726d] px-6 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] active:scale-[0.98] cursor-pointer disabled:opacity-70 w-full sm:w-auto"
                >
                  <span>
                    {forgotPasswordMutation.isPending
                      ? 'Sending Code...'
                      : 'Send Reset Code'}
                  </span>
                  <ChevronRight className="h-4 w-4 stroke-2" aria-hidden />
                </button>
              </div>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetSubmit} className="flex flex-col gap-6">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-0.5 w-8 bg-[#00726D]" />
                  <p className="font-secondary text-[12px] font-bold uppercase tracking-[0.2em] text-[#00726D]">
                    RESET PASSWORD
                  </p>
                </div>

                <h1 className="mt-5 font-primary text-3xl sm:text-[36px] font-medium leading-tight text-[#080a0f]">
                  Enter Reset Code
                </h1>

                <p className="mt-3 font-secondary text-[15px] font-normal leading-[1.6] text-[#6b7280]">
                  Enter the 6-digit code sent to{' '}
                  <span className="font-semibold text-[#080a0f]">{email}</span> and choose a new password.
                </p>

                {/* 6-Digit OTP Inputs */}
                <div className="mt-7 flex flex-col items-center gap-2.5">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={otp[i]}
                        onChange={(e) => handleOtpChange(e.target.value, i)}
                        onKeyDown={(e) => handleOtpKeyDown(e, i)}
                        onPaste={i === 0 ? handleOtpPaste : undefined}
                        className="h-13 w-11 sm:h-14.5 sm:w-12.5 rounded-lg border border-[#dedfe3] bg-white text-center font-secondary text-lg sm:text-xl font-medium text-[#242424] outline-none transition focus:border-[#00726D] focus:ring-2 focus:ring-[#00726D]/10"
                      />
                    ))}
                  </div>

                  {resendCountdown > 0 ? (
                    <p className="font-secondary text-xs text-[#6b7280] mt-1">
                      Didn&apos;t receive the code? Resend available in{' '}
                      <span className="font-semibold text-[#00726D] tabular-nums">
                        {formatCountdown(resendCountdown)}
                      </span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={forgotPasswordMutation.isPending}
                      onClick={handleResendCode}
                      className="font-secondary text-xs font-semibold text-[#00726D] hover:underline cursor-pointer mt-1 disabled:opacity-50"
                    >
                      {forgotPasswordMutation.isPending
                        ? 'Resending code...'
                        : "Didn't receive the code? Resend Code"}
                    </button>
                  )}
                </div>

                {/* New Password Inputs */}
                <div className="mt-7 flex flex-col gap-4">
                  <label className={labelClass}>
                    <span>New Password {requiredMark}</span>
                    <div className="relative w-full">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition cursor-pointer"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </label>

                  <label className={labelClass}>
                    <span>Confirm New Password {requiredMark}</span>
                    <div className="relative w-full">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </label>
                </div>

                {error ? (
                  <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-sm text-red-700">
                    {error}
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setStep('request')
                    setError('')
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-[#00726D] transition cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Change Email</span>
                </button>

                <button
                  type="submit"
                  disabled={resetPasswordMutation.isPending}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#00726d] px-6 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] active:scale-[0.98] cursor-pointer disabled:opacity-70 w-full sm:w-auto"
                >
                  <span>
                    {resetPasswordMutation.isPending
                      ? 'Resetting...'
                      : 'Reset Password'}
                  </span>
                  <ChevronRight className="h-4 w-4 stroke-2" aria-hidden />
                </button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-16 h-16 rounded-full bg-[#E8F7F5] text-[#00726D] flex items-center justify-center mb-5">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="font-primary text-3xl font-medium text-[#080a0f]">
                Password Updated
              </h1>
              <p className="mt-3 font-secondary text-[15px] text-[#6b7280] max-w-md">
                Your CounselTask password has been reset successfully. You can now sign in with your new password.
              </p>
              <button
                type="button"
                onClick={() => navigate({ to: '/auth/login' })}
                className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#00726d] px-7 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] cursor-pointer"
              >
                <span>Go to Sign In</span>
                <ChevronRight className="h-4 w-4 stroke-2" aria-hidden />
              </button>
            </div>
          )}
        </div>

        <div />
      </section>
    </main>
  )
}
