import { useState, useRef, useEffect } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { requireGuestGuard } from '#/lib/authGuard'
import { ArrowLeft, ChevronRight, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import logoNew from '../../../../assets/logo-new.png'
import logoWhite from '../../../../assets/logo-white.svg'
import {
  inputClass,
  labelClass,
  requiredMark,
} from '#/components/engaging-lawyers/constants'
import { useLogin, useVerifyLoginOtp } from '#/hooks/useAuth'
import { buildSeoHead } from '#/lib/seo'

export const Route = createFileRoute('/(auth)/auth/login/')({
  head: () =>
    buildSeoHead({
      title: 'Sign In',
      description:
        'Sign in to your CounselTask account to post legal tasks, accept briefs, and manage escrow-protected engagements.',
      path: '/auth/login',
    }),
  beforeLoad: () => {
    requireGuestGuard()
  },
  component: RouteComponent,
})

function RouteComponent() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  // 4-digit Login OTP state
  const [showOtpStep, setShowOtpStep] = useState(false)
  const [otp, setOtp] = useState<string[]>(['', '', '', ''])
  const [resendCountdown, setResendCountdown] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  const loginMutation = useLogin()
  const verifyLoginOtpMutation = useVerifyLoginOtp()

  useEffect(() => {
    if (!showOtpStep || resendCountdown <= 0) return
    const timer = window.setInterval(() => {
      setResendCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [showOtpStep, resendCountdown])

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please complete all required fields.')
      return
    }

    loginMutation.mutate(
      {
        email: email.trim(),
        password,
      },
      {
        onSuccess: () => {
          setOtp(['', '', '', ''])
          setError('')
          setShowOtpStep(true)
          setResendCountdown(60)
          toast.info('A 4-digit verification code has been sent to your email.')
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

    if (cleanVal !== '' && index < 3) {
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
      .slice(0, 4)
    if (pasted.length > 0) {
      const nextOtp = ['', '', '', '']
      for (let i = 0; i < pasted.length && i < 4; i++) {
        nextOtp[i] = pasted[i]
      }
      setOtp(nextOtp)
      setError('')
      otpRefs.current[Math.min(pasted.length, 3)]?.focus()
    }
  }

  const handleResendOtp = () => {
    if (resendCountdown > 0 || loginMutation.isPending) return
    setError('')
    loginMutation.mutate(
      {
        email: email.trim(),
        password,
      },
      {
        onSuccess: () => {
          setOtp(['', '', '', ''])
          setResendCountdown(60)
          toast.success('A new 4-digit verification code has been sent to your email.')
          setTimeout(() => {
            otpRefs.current[0]?.focus()
          }, 50)
        },
      },
    )
  }

  const handleVerifyOtpSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    const code = otp.join('')

    if (code.length < 4) {
      setError('Please enter the 4-digit verification code.')
      return
    }

    verifyLoginOtpMutation.mutate({
      email: email.trim(),
      otp: code,
    })
  }

  return (
    <main className="min-h-screen bg-[#f9fafb] text-[#242424] grid grid-cols-1 lg:grid-cols-2">
      {/* Left side: Premium Verification Seal Panel */}
      <section className="relative hidden lg:flex h-screen items-center justify-center bg-linear-to-b from-[#011422] to-[#042137] overflow-hidden">
        <img src={logoWhite} alt="CounselTask" />
      </section>

      {/* Right side: Onboarding Form Panel */}
      <section className="flex min-h-screen w-full flex-col bg-white px-6 py-10 sm:px-16 lg:px-20 xl:px-28 justify-between">
        {/* Top Logo Container */}
        <div className="flex justify-end w-full mb-12 lg:mb-0">
          <img
            src={logoNew}
            alt="CounselTask"
            className="h-10 w-auto object-contain sm:h-12"
          />
        </div>

        {/* Main Content Area */}
        <div className="w-full max-w-160 mx-auto my-auto rise-in">
          {!showOtpStep ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-8">
              <div>
                {/* Step indicator */}
                <div className="flex items-center gap-3">
                  <span className="h-0.5 w-8 bg-[#00726D]" />
                  <p className="font-secondary text-[12px] font-bold uppercase tracking-[0.2em] text-[#00726D]">
                    WELCOME BACK
                  </p>
                </div>

                {/* Title & Description */}
                <h1 className="mt-5 font-primary text-3xl sm:text-[36px] font-medium leading-tight text-[#080a0f]">
                  Sign In
                </h1>

                <p className="mt-4 font-secondary text-[15px] font-normal leading-[1.6] text-[#6b7280]">
                  Access your verified CounselTask legal workspace, manage briefs, and review active tasks.
                </p>

                {/* Inputs Group */}
                <div className="mt-8 flex flex-col gap-5">
                  <label className={labelClass}>
                    <span>Email Address {requiredMark}</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="You@gmail.com"
                      className={inputClass}
                    />
                  </label>

                  <label className={labelClass}>
                    <div className="flex items-center justify-between w-full">
                      <span>Password {requiredMark}</span>
                      <Link
                        to="/auth/forgot-password"
                        className="text-xs font-semibold text-[#00726D] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative w-full">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Enter your password"
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition focus:outline-none cursor-pointer"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </label>
                </div>

                {error ? (
                  <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-sm text-red-700">
                    {error}
                  </div>
                ) : null}
              </div>

              {/* Action Buttons & Links */}
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-gray-500 font-normal">
                  Don't have an account?{' '}
                  <Link
                    to="/auth/register"
                    className="font-semibold text-[#00726D] hover:underline"
                  >
                    Register here
                  </Link>
                </p>

                <button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#00726d] px-6 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#00726d]/20 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed w-full sm:w-auto"
                >
                  <span>
                    {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
                  </span>
                  <ChevronRight className="h-4 w-4 stroke-2" aria-hidden />
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtpSubmit} className="flex flex-col gap-8">
              <div>
                {/* Step indicator */}
                <div className="flex items-center gap-3">
                  <span className="h-0.5 w-8 bg-[#00726D]" />
                  <p className="font-secondary text-[12px] font-bold uppercase tracking-[0.2em] text-[#00726D]">
                    SECURITY VERIFICATION
                  </p>
                </div>

                {/* Title & Description */}
                <h1 className="mt-5 font-primary text-3xl sm:text-[36px] font-medium leading-tight text-[#080a0f]">
                  OTP Verification
                </h1>

                <p className="mt-4 font-secondary text-[15px] font-normal leading-[1.6] text-[#6b7280]">
                  Enter the 4-digit verification code sent to{' '}
                  <span className="font-semibold text-[#080a0f]">{email}</span> to access your dashboard.
                </p>

                {/* 4-Digit OTP Inputs */}
                <div className="mt-10 flex flex-col items-center justify-center gap-4">
                  <div className="flex items-center gap-3 sm:gap-4">
                    {[0, 1, 2, 3].map((i) => (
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
                        className="h-14.5 w-13 sm:h-16.5 sm:w-15 rounded-lg border border-[#dedfe3] bg-white text-center font-secondary text-xl sm:text-2xl font-medium text-[#242424] outline-none transition focus:border-[#00726D] focus:ring-2 focus:ring-[#00726D]/10"
                      />
                    ))}
                  </div>

                  <div className="mt-2 flex flex-col items-center gap-1.5 text-center">
                    <p className="font-secondary text-[13px] text-[#6b7280]">
                      Enter your 4-digit one-time password to continue.
                    </p>
                    {resendCountdown > 0 ? (
                      <p className="font-secondary text-xs text-[#6b7280]">
                        Didn&apos;t receive the code? Resend available in{' '}
                        <span className="font-semibold text-[#00726D] tabular-nums">
                          {formatCountdown(resendCountdown)}
                        </span>
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={loginMutation.isPending}
                        onClick={handleResendOtp}
                        className="font-secondary text-xs font-semibold text-[#00726D] hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loginMutation.isPending
                          ? 'Resending code...'
                          : "Didn't receive the code? Resend OTP"}
                      </button>
                    )}
                  </div>
                </div>

                {error ? (
                  <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-sm text-red-700 text-center">
                    {error}
                  </div>
                ) : null}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowOtpStep(false)
                    setOtp(['', '', '', ''])
                    setError('')
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-[#00726D] transition cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Sign In</span>
                </button>

                <button
                  type="submit"
                  disabled={verifyLoginOtpMutation.isPending}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#00726d] px-6 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#00726d]/20 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed w-full sm:w-auto"
                >
                  <span>
                    {verifyLoginOtpMutation.isPending
                      ? 'Verifying...'
                      : 'Verify & Continue'}
                  </span>
                  <ChevronRight className="h-4 w-4 stroke-2" aria-hidden />
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
