import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileUp,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import logoNew from '#/assets/logo-new.png'
import { apiClient } from '#/lib/apiClient'
import { uploadFile } from '#/lib/fileUpload'
import type { ProfileData } from '#/hooks/useProfile'

interface VerificationGateProps {
  profile?: ProfileData
  isLoading: boolean
  onRefresh: () => void
  onLogout: () => void
}

export function VerificationGate({
  profile,
  isLoading,
  onRefresh,
  onLogout,
}: VerificationGateProps) {
  const queryClient = useQueryClient()
  const status = (profile?.status || '').toUpperCase()
  const isRejected = status === 'REJECTED'
  const isPendingReview = status === 'PENDING_REVIEW'

  const [callToBarDate, setCallToBarDate] = useState(profile?.callToBarDate || '')
  const [enrolmentNumber, setEnrolmentNumber] = useState(profile?.enrolmentNumber || '')
  const [practisingFeeReceipt, setPractisingFeeReceipt] = useState<File | null>(null)
  const [governmentId, setGovernmentId] = useState<File | null>(null)
  const [supportingCredentials, setSupportingCredentials] = useState<File | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isLoading && !profile) {
    return (
      <div className="min-h-screen bg-[#f9fafb] flex flex-col items-center justify-center gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#00726D]" />
        <span className="text-sm font-medium">Checking account verification status...</span>
      </div>
    )
  }

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile?.email) return

    if (!callToBarDate.trim() || !enrolmentNumber.trim()) {
      toast.error('Please enter your Year of Call to Bar and SCN Enrolment Number.')
      return
    }
    if (!practisingFeeReceipt || !governmentId) {
      toast.error('Please upload both your Practising Fee Receipt and Government ID.')
      return
    }

    setIsSubmitting(true)
    try {
      const receiptRes = await uploadFile(practisingFeeReceipt, 'credentials')
      const govIdRes = await uploadFile(governmentId, 'credentials')
      let supportUrl: string | undefined
      if (supportingCredentials) {
        const supportRes = await uploadFile(supportingCredentials, 'credentials')
        supportUrl = supportRes.url
      }

      const res = await apiClient.post('/auth/register/credentials', {
        email: profile.email,
        callToBarDate: callToBarDate.trim(),
        enrolmentNumber: enrolmentNumber.trim(),
        practisingFeeReceiptUrl: receiptRes.url,
        governmentIdUrl: govIdRes.url,
        supportingCredentialsUrl: supportUrl,
      })

      if (res.data?.success) {
        toast.success('Documents submitted! Your account is now under admin review.')
        setPractisingFeeReceipt(null)
        setGovernmentId(null)
        setSupportingCredentials(null)
        await queryClient.invalidateQueries({ queryKey: ['profile'] })
        onRefresh()
      } else {
        toast.error(res.data?.message || 'Failed to submit documents')
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to upload and submit documents. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f9fafb] flex flex-col font-secondary">
      {/* Top Bar */}
      <header className="w-full bg-white border-b border-gray-200/80 px-6 sm:px-10 py-4 flex items-center justify-between">
        <img src={logoNew} alt="CounselTask" className="h-9 w-auto object-contain" />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 px-3.5 py-2 text-xs font-semibold text-gray-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Status</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3.5 py-2 text-xs font-semibold text-red-700 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-2xl bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 sm:p-10">
          {isPendingReview ? (
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#E8F7F5] text-[#00726D] flex items-center justify-center mb-5">
                <Clock className="w-8 h-8" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00726D]">
                VERIFICATION IN PROGRESS
              </span>
              <h1 className="mt-2 font-primary text-2xl sm:text-3xl font-medium text-[#101828]">
                Your documents are under review
              </h1>
              <p className="mt-3 text-sm text-[#667085] max-w-md leading-relaxed">
                Hello <span className="font-semibold text-[#101828]">{profile?.fullName || 'Counsel'}</span>, our compliance team is reviewing your NBA credentials and identity documents. You will receive an email as soon as your account is approved.
              </p>

              {/* Progress Stepper */}
              <div className="mt-8 w-full max-w-md grid grid-cols-3 gap-2 pt-6 border-t border-gray-100">
                <div className="flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-[#00726D]" />
                  <span className="text-[11px] font-medium text-gray-800">Account Created</span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-[#00726D]" />
                  <span className="text-[11px] font-medium text-gray-800">Docs Submitted</span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Clock className="w-5 h-5 text-[#CF6A52]" />
                  <span className="text-[11px] font-semibold text-[#CF6A52]">Admin Review</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    isRejected
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {isRejected ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : (
                    <AlertTriangle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.18em] ${
                      isRejected ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {isRejected ? 'VERIFICATION REJECTED' : 'ACTION REQUIRED'}
                  </span>
                  <h1 className="mt-1 font-primary text-2xl font-medium text-[#101828]">
                    {isRejected
                      ? 'Please resubmit your verification documents'
                      : 'Complete your lawyer verification'}
                  </h1>
                  <p className="mt-1.5 text-sm text-[#667085]">
                    {isRejected
                      ? 'Your previous submission could not be approved. Review the reason below and upload updated documents for re-review.'
                      : 'Upload your Nigerian Bar Association credentials and Government ID to unlock full access to CounselTask.'}
                  </p>
                </div>
              </div>

              {isRejected && (
                <div className="rounded-xl border border-red-200 bg-red-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-800">
                    Reason Provided by Compliance Team
                  </p>
                  <p className="mt-1 text-sm text-red-900 leading-relaxed">
                    {profile?.rejectionReason ||
                      'Your submitted credentials could not be verified. Please upload clear, valid documents.'}
                  </p>
                </div>
              )}

              <form onSubmit={handleResubmit} className="space-y-4 pt-2 border-t border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Year of Call to Bar <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={callToBarDate}
                      onChange={(e) => setCallToBarDate(e.target.value)}
                      placeholder="e.g. 2019"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00726D]/20 focus:border-[#00726D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      SCN Enrolment Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={enrolmentNumber}
                      onChange={(e) => setEnrolmentNumber(e.target.value)}
                      placeholder="e.g. SCN/118492"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00726D]/20 focus:border-[#00726D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Practising Fee Receipt (PDF, PNG, JPG) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    required
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setPractisingFeeReceipt(e.target.files?.[0] || null)}
                    className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#E8F7F5] file:text-[#00726D] hover:file:bg-[#d5eee9] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Government-Issued ID (NIN / Passport / Driver&apos;s License){' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    required
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setGovernmentId(e.target.files?.[0] || null)}
                    className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#E8F7F5] file:text-[#00726D] hover:file:bg-[#d5eee9] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Supporting Credentials (Optional — Call to Bar Certificate, etc.)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setSupportingCredentials(e.target.files?.[0] || null)}
                    className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#00726D] hover:bg-[#005c58] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading &amp; Submitting...</span>
                      </>
                    ) : (
                      <>
                        <FileUp className="w-4 h-4" />
                        <span>
                          {isRejected ? 'Resubmit Documents for Review' : 'Submit Documents for Review'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
