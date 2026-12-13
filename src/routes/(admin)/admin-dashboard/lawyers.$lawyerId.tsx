import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, ExternalLink, Eye, FileText, Loader2, ShieldCheck, X, XCircle } from 'lucide-react'
import { apiClient } from '#/lib/apiClient'
import { getFileDownloadUrl, openSecureFile } from '#/lib/fileUpload'
import { toast } from 'sonner'
import { useHasPermission } from '#/hooks/useAdminRoles'

export const Route = createFileRoute(
  '/(admin)/admin-dashboard/lawyers/$lawyerId',
)({
  component: AdminLawyerDetailPage,
})

interface AdminLawyerDto {
  id: string
  rawId: number
  name: string
  fullName: string
  email: string
  phone: string
  location: string
  firm: string
  role: string
  verification: string
  status: string
  joined: string
  bio: string
  callToBarDate: string
  enrolmentNumber: string
  practiceAreas: string
  practisingFeeReceipt: string
  governmentId: string
  practisingFeeReceiptUrl?: string
  governmentIdUrl?: string
  supportingCredentialsUrl?: string
  rejectionReason?: string
  totalTasksCompleted: number
  currentActiveTasks: number
  disputesInvolved: number
  tasksPosted: number
  activeTasks: number
  completedTasks: number
  disputesRaised: number
  recentTasks: Array<{
    id: string
    title: string
    status: string
    statusType: string
    budget: string
    date: string
  }>
  disputes: Array<{
    id: string
    task: string
    status: string
    date: string
  }>
}

function StatusBadge({
  status,
  type,
}: {
  status: string
  type?: string
}) {
  const styles: Record<string, string> = {
    pending: 'bg-[#FFF8EC] text-[#D97706] border border-[#FEEFC6]',
    'pending verification': 'bg-[#FFF8EC] text-[#D97706] border border-[#FEEFC6]',
    'awaiting approval': 'bg-[#FFF8EC] text-[#D97706] border border-[#FEEFC6]',
    inprogress: 'bg-[#EFF8FF] text-[#175CD3] border border-[#B2DDFF]',
    'in progress': 'bg-[#EFF8FF] text-[#175CD3] border border-[#B2DDFF]',
    active: 'bg-[#EFF8FF] text-[#175CD3] border border-[#B2DDFF]',
    completed: 'bg-[#E8F7F5] text-[#00726D] border border-[#BBEBE6]',
    success: 'bg-[#E8F7F5] text-[#00726D] border border-[#BBEBE6]',
    verified: 'bg-[#E8F7F5] text-[#00726D] border border-[#BBEBE6]',
    resolved: 'bg-[#E8F7F5] text-[#00726D] border border-[#BBEBE6]',
    open: 'bg-[#FFF8EC] text-[#D97706] border border-[#FEEFC6]',
    disputed: 'bg-[#FFF8EC] text-[#D97706] border border-[#FEEFC6]',
    suspended: 'bg-[#FEF3F2] text-[#F04438] border border-[#FECDCA]',
    rejected: 'bg-[#FEF3F2] text-[#F04438] border border-[#FECDCA]',
  }

  const key = status?.toLowerCase() || type?.toLowerCase() || 'pending'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${
        styles[key] || 'bg-[#F2F4F7] text-[#344054] border border-[#EAECF0]'
      }`}
    >
      {status}
    </span>
  )
}

function AdminLawyerDetailPage() {
  const { lawyerId } = Route.useParams()
  const queryClient = useQueryClient()
  const canManageLawyers = useHasPermission('MANAGE_LAWYERS')
  const [previewDoc, setPreviewDoc] = useState<{
    title: string
    fileName: string
    resolvedUrl?: string
    isLoadingUrl?: boolean
  } | null>(null)
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')

  const QUICK_REJECTION_REASONS = [
    'Blurry or unreadable Government ID',
    'Expired or invalid Practising Fee Receipt',
    'SCN Enrolment Number does not match submitted documents',
    'Name on documents does not match account profile',
  ]

  // Fetch single lawyer details from live backend
  const { data: lawyer, isLoading } = useQuery<AdminLawyerDto>({
    queryKey: ['admin', 'lawyer', lawyerId],
    queryFn: async () => {
      const res = await apiClient.get<AdminLawyerDto>(`/admin/lawyers/${lawyerId}`)
      return res.data
    },
  })

  // Toggle status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.patch(`/admin/lawyers/${lawyerId}/toggle-status`)
      return res.data
    },
    onSuccess: (data: any) => {
      toast.success(data?.message || 'Lawyer account status updated')
      queryClient.invalidateQueries({ queryKey: ['admin', 'lawyer', lawyerId] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'lawyers'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] })
    },
    onError: (err: any) => {
      if (err?.response?.status === 403) {
        toast.error('Access Denied: You do not have permission to modify lawyer accounts.')
      } else {
        toast.error('Failed to update lawyer status')
      }
    },
  })

  // Update verification (Approve / Reject) mutation
  const updateVerificationMutation = useMutation({
    mutationFn: async (payload: {
      status: 'VERIFIED' | 'REJECTED' | 'PENDING_REVIEW'
      reason?: string
    }) => {
      const res = await apiClient.patch(`/admin/lawyers/${lawyerId}/verification`, payload)
      return res.data
    },
    onSuccess: (data: any) => {
      toast.success(data?.message || 'Lawyer verification status updated')
      setIsRejectModalOpen(false)
      setRejectionReason('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'lawyer', lawyerId] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'lawyers'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] })
    },
    onError: (err: any) => {
      if (err?.response?.status === 403) {
        toast.error('Access Denied: Requires MANAGE_LAWYERS permission.')
      } else {
        toast.error(err?.response?.data?.message || 'Failed to update lawyer verification')
      }
    },
  })

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#00726D]" />
        <span className="text-sm">Loading lawyer details from database...</span>
      </div>
    )
  }

  if (!lawyer) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-base text-gray-600">Lawyer not found in the database.</p>
        <Link
          to="/admin-dashboard/lawyers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#00726D] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Lawyers</span>
        </Link>
      </div>
    )
  }

  const isSuspended = lawyer.status?.toLowerCase() === 'suspended'
  const isVerified = lawyer.verification?.toLowerCase() === 'verified'
  const isRejected = lawyer.verification?.toLowerCase() === 'rejected'
  const lawyerDisplayName = lawyer.fullName || lawyer.name || 'Lawyer Profile'
  const recentTasks = lawyer.recentTasks || []
  const disputes = lawyer.disputes || []

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* ── Back Button & Header ── */}
      <div>
        <Link
          to="/admin-dashboard/lawyers"
          className="inline-flex items-center gap-1.5 text-gray-700 hover:text-gray-900 transition mb-3 cursor-pointer group no-underline"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="text-sm font-medium">Back to Lawyers</span>
        </Link>

        <div className="flex items-center gap-3">
          <h2 className="text-2xl sm:text-[28px] font-medium text-[#101828] tracking-tight">
            {lawyerDisplayName}
          </h2>
        </div>
        <div className="mt-1.5 flex items-center gap-2.5 text-xs sm:text-sm text-gray-500">
          <span>{lawyer.id}</span>
          <StatusBadge status={lawyer.verification || 'Verified'} />
          <StatusBadge status={lawyer.status || 'Active'} />
        </div>
      </div>

      {/* ── 1. Profile Information Card ── */}
      <section className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-7 shadow-xs">
        <h3 className="text-base sm:text-lg font-semibold text-[#101828]">
          Profile Information
        </h3>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-y-6 gap-x-8 text-sm">
          <div>
            <span className="text-xs text-[#667085] block mb-1">Lawyer ID</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.id}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Full Name</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyerDisplayName}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Email</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base truncate block">
              {lawyer.email}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Phone</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.phone || 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Location</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.location || 'Lagos, Nigeria'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Joined</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.joined || 'Today'}
            </span>
          </div>
        </div>
      </section>

      {/* ── 2. Professional Information Card ── */}
      <section className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-7 shadow-xs">
        <h3 className="text-base sm:text-lg font-semibold text-[#101828]">
          Professional Information
        </h3>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-y-6 gap-x-8 text-sm">
          <div>
            <span className="text-xs text-[#667085] block mb-1">Verification</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.verification || 'Verified'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Account Status</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.status || 'Active'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">SCN Enrolment Number</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.enrolmentNumber || 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">
              Total Tasks Completed
            </span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.totalTasksCompleted ?? 0}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">
              Current Active Tasks
            </span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.currentActiveTasks ?? 0}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">
              Disputes Involved
            </span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.disputesInvolved ?? 0}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Law Firm / Chambers</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.firm || 'N/A'}
            </span>
          </div>

          <div>
            <span className="text-xs text-[#667085] block mb-1">Call to Bar Year</span>
            <span className="font-medium text-[#101828] text-sm sm:text-base">
              {lawyer.callToBarDate || 'N/A'}
            </span>
          </div>
        </div>

        {/* Submitted Credential Documents & Verification Controls */}
        <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[#101828]">
                Submitted Bar &amp; Identity Documents
              </h4>
              <p className="text-xs text-[#667085] mt-0.5">
                Review the lawyer's practising fee receipt, government ID, and supporting credentials before approving.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isVerified && (
                <button
                  type="button"
                  disabled={updateVerificationMutation.isPending || !canManageLawyers}
                  onClick={() => updateVerificationMutation.mutate({ status: 'VERIFIED' })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00726D] hover:bg-[#005c58] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve &amp; Verify Lawyer</span>
                </button>
              )}

              {!isRejected && (
                <button
                  type="button"
                  disabled={updateVerificationMutation.isPending || !canManageLawyers}
                  onClick={() => {
                    setRejectionReason('')
                    setIsRejectModalOpen(true)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2 text-xs sm:text-sm font-semibold text-red-700 transition cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{isVerified ? 'Revoke Verification' : 'Reject Verification'}</span>
                </button>
              )}
            </div>
          </div>

          {isRejected && lawyer.rejectionReason && (
            <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-800">
              <span className="font-semibold block mb-0.5">Last Rejection Reason:</span>
              <span>{lawyer.rejectionReason}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-1">
            {[
              {
                title: 'Practising Fee Receipt',
                url: lawyer.practisingFeeReceiptUrl,
                fallbackLabel: lawyer.practisingFeeReceipt || 'Not uploaded',
              },
              {
                title: 'Government ID',
                url: lawyer.governmentIdUrl,
                fallbackLabel: lawyer.governmentId || 'Not uploaded',
              },
              {
                title: 'Supporting Credentials',
                url: lawyer.supportingCredentialsUrl,
                fallbackLabel: 'Optional / Not provided',
              },
            ].map((doc) => {
              const hasDoc = Boolean(doc.url && doc.url.trim().length > 0)
              const isRemoteFile =
                hasDoc &&
                (doc.url!.includes('/api/files/') ||
                  doc.url!.startsWith('http://') ||
                  doc.url!.startsWith('https://'))
              const displayFileName = hasDoc
                ? doc.url!.split('/').pop() || doc.url!
                : doc.fallbackLabel

              const handleViewDoc = async () => {
                if (!hasDoc) return
                if (isRemoteFile) {
                  setPreviewDoc({
                    title: doc.title,
                    fileName: displayFileName,
                    isLoadingUrl: true,
                  })
                  try {
                    const signedUrl = await getFileDownloadUrl(doc.url!)
                    setPreviewDoc({
                      title: doc.title,
                      fileName: displayFileName,
                      resolvedUrl: signedUrl,
                      isLoadingUrl: false,
                    })
                  } catch {
                    setPreviewDoc({
                      title: doc.title,
                      fileName: displayFileName,
                      isLoadingUrl: false,
                    })
                  }
                } else {
                  setPreviewDoc({
                    title: doc.title,
                    fileName: displayFileName,
                  })
                }
              }

              return (
                <div
                  key={doc.title}
                  onClick={hasDoc ? handleViewDoc : undefined}
                  className={`rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 flex items-center justify-between gap-3 transition ${
                    hasDoc ? 'hover:border-[#00726D]/50 hover:bg-[#E8F7F5]/30 cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#E8F7F5] text-[#00726D] flex items-center justify-center shrink-0">
                      <FileText className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#101828] block truncate">
                        {doc.title}
                      </span>
                      <span className="text-[11px] text-[#667085] block truncate">
                        {displayFileName}
                      </span>
                    </div>
                  </div>
                  {hasDoc && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleViewDoc()
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-gray-200 px-2.5 py-1 text-xs font-semibold text-[#00726D] hover:bg-[#E8F7F5] shrink-0 cursor-pointer shadow-2xs transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── 3. Recent Task Card ── */}
      <section className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-gray-100">
          <h3 className="text-base sm:text-lg font-semibold text-[#101828]">
            Recent Task
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-[#FFFFFF] text-xs font-semibold text-[#344054]">
                <th className="py-4 px-6">Task ID</th>
                <th className="py-4 px-6">Task</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Budget</th>
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs sm:text-sm text-[#344054]">
              {recentTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    No recent tasks associated with this lawyer yet.
                  </td>
                </tr>
              ) : (
                recentTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-4 px-6 font-normal text-[#101828]">
                      {task.id}
                    </td>
                    <td className="py-4 px-6 font-normal text-[#101828]">
                      {task.title}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge
                        status={task.status}
                        type={task.statusType}
                      />
                    </td>
                    <td className="py-4 px-6 font-normal text-[#101828]">
                      {task.budget}
                    </td>
                    <td className="py-4 px-6 text-[#475467]">{task.date}</td>
                    <td className="py-4 px-6">
                      <Link
                        to="/admin-dashboard/tasks/$taskId"
                        params={{ taskId: task.id }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition cursor-pointer shadow-2xs no-underline"
                      >
                        <span>View</span>
                        <Eye className="w-3.5 h-3.5 text-gray-500" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 4. Dispute History Card ── */}
      <section className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-gray-100">
          <h3 className="text-base sm:text-lg font-semibold text-[#101828]">
            Dispute History
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-[#FFFFFF] text-xs font-semibold text-[#344054]">
                <th className="py-4 px-6">Dispute ID</th>
                <th className="py-4 px-6">Task</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs sm:text-sm text-[#344054]">
              {disputes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    No disputes on record for this lawyer.
                  </td>
                </tr>
              ) : (
                disputes.map((dsp) => (
                  <tr key={dsp.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-4 px-6 font-normal text-[#101828]">
                      {dsp.id}
                    </td>
                    <td className="py-4 px-6 font-normal text-[#101828]">
                      {dsp.task}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={dsp.status} />
                    </td>
                    <td className="py-4 px-6 text-[#475467]">{dsp.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 5. Account Activity Card ── */}
      <section className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-7 shadow-xs">
        <h3 className="text-base sm:text-lg font-semibold text-[#101828]">
          Account Activity
        </h3>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#EAF5F3] border border-[#D5EAE6] rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-[#00726D] font-medium">
              Tasks Posted
            </span>
            <p className="text-2xl sm:text-3xl font-bold text-[#00726D] mt-3">
              {lawyer.tasksPosted ?? 0}
            </p>
          </div>

          <div className="bg-[#EAF5F3] border border-[#D5EAE6] rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-[#00726D] font-medium">
              Active Tasks
            </span>
            <p className="text-2xl sm:text-3xl font-bold text-[#00726D] mt-3">
              {lawyer.activeTasks ?? 0}
            </p>
          </div>

          <div className="bg-[#EAF5F3] border border-[#D5EAE6] rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-[#00726D] font-medium">
              Completed Tasks
            </span>
            <p className="text-2xl sm:text-3xl font-bold text-[#00726D] mt-3">
              {lawyer.completedTasks ?? 0}
            </p>
          </div>

          <div className="bg-[#EAF5F3] border border-[#D5EAE6] rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-[#00726D] font-medium">
              Disputes Raised
            </span>
            <p className="text-2xl sm:text-3xl font-bold text-[#00726D] mt-3">
              {lawyer.disputesRaised ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* ── 6. Bottom Action Buttons ── */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {!isVerified && (
          <button
            type="button"
            disabled={updateVerificationMutation.isPending || !canManageLawyers}
            title={!canManageLawyers ? 'Requires MANAGE_LAWYERS permission' : undefined}
            onClick={() => {
              if (!canManageLawyers) {
                toast.error('Permission denied: Action requires MANAGE_LAWYERS')
                return
              }
              updateVerificationMutation.mutate({ status: 'VERIFIED' })
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-medium text-white shadow-xs transition active:scale-[0.99] cursor-pointer disabled:opacity-50 ${
              !canManageLawyers ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#00726D] hover:bg-[#005c58]'
            }`}
          >
            {updateVerificationMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve &amp; Verify Lawyer</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          disabled={toggleStatusMutation.isPending || !canManageLawyers}
          title={!canManageLawyers ? 'Requires MANAGE_LAWYERS permission' : undefined}
          onClick={() => {
            if (!canManageLawyers) {
              toast.error('Permission denied: Action requires MANAGE_LAWYERS')
              return
            }
            toggleStatusMutation.mutate()
          }}
          className={`inline-flex items-center justify-center rounded-xl px-7 py-3 text-sm font-medium text-white shadow-xs transition active:scale-[0.99] cursor-pointer disabled:opacity-50 ${
            !canManageLawyers ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#C85A44] hover:bg-[#b34c37]'
          }`}
        >
          {toggleStatusMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isSuspended ? (
            'Reactivate Account'
          ) : (
            'Suspend Account'
          )}
        </button>
      </div>

      {/* Credential Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl border border-gray-150 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E8F7F5] text-[#00726D] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    {previewDoc.title}
                  </h3>
                  <p className="text-xs text-[#667085]">{previewDoc.fileName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {previewDoc.isLoadingUrl ? (
                <div className="rounded-xl border border-gray-200 bg-[#FAFAFA] py-16 flex flex-col items-center justify-center gap-3 text-gray-500">
                  <Loader2 className="w-7 h-7 animate-spin text-[#00726D]" />
                  <span className="text-xs font-medium">Loading secure document preview...</span>
                </div>
              ) : previewDoc.resolvedUrl ? (
                <div className="rounded-xl border border-gray-200 bg-[#FAFAFA] overflow-hidden">
                  {/\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(previewDoc.resolvedUrl) ||
                  /\.(png|jpe?g|gif|webp|svg)$/i.test(previewDoc.fileName) ? (
                    <div className="max-h-[65vh] overflow-auto flex items-center justify-center p-3 bg-gray-900/5">
                      <img
                        src={previewDoc.resolvedUrl}
                        alt={previewDoc.title}
                        className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-xs"
                      />
                    </div>
                  ) : (
                    <iframe
                      src={previewDoc.resolvedUrl}
                      title={previewDoc.title}
                      className="w-full h-[60vh] border-0 bg-white"
                    />
                  )}
                </div>
              ) : (
                /* Simulated Official Document Sheet Preview (for seeded test records without an uploaded binary) */
                <div className="rounded-xl border border-gray-200 bg-[#FAFAFA] p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#00726D]">
                        CounselTask Credential Vault (Test Record)
                      </span>
                      <h4 className="text-base font-bold text-[#101828] mt-0.5">
                        {previewDoc.title}
                      </h4>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-[#E8F7F5] text-[#00726D] flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-gray-500 block">Practitioner Name</span>
                      <span className="font-semibold text-gray-900 mt-0.5 block">
                        {lawyerDisplayName}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">SCN Enrolment No.</span>
                      <span className="font-semibold text-gray-900 mt-0.5 block">
                        {lawyer.enrolmentNumber || 'SCN/094821'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Year of Call to Bar</span>
                      <span className="font-semibold text-gray-900 mt-0.5 block">
                        {lawyer.callToBarDate || '2018'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Chambers / Firm</span>
                      <span className="font-semibold text-gray-900 mt-0.5 block">
                        {lawyer.firm || 'N/A'}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500 block">Submitted File Record</span>
                      <span className="font-mono text-[11px] text-[#00726D] bg-[#E8F7F5] px-2.5 py-1 rounded mt-1 inline-block">
                        {previewDoc.fileName}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <div>
                  {previewDoc.resolvedUrl && (
                    <a
                      href={previewDoc.resolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00726D] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Original in New Tab</span>
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(null)}
                    className="h-9 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition cursor-pointer"
                  >
                    Close Preview
                  </button>
                  {!isVerified && canManageLawyers && (
                    <button
                      type="button"
                      disabled={updateVerificationMutation.isPending}
                      onClick={() => {
                        updateVerificationMutation.mutate({ status: 'VERIFIED' })
                        setPreviewDoc(null)
                      }}
                      className="h-9 px-4 rounded-xl bg-[#00726D] hover:bg-[#005c58] text-xs font-semibold text-white transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve &amp; Verify Lawyer</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Reject Verification Reason Modal */}
      {isRejectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setIsRejectModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-gray-150 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-red-50/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
                  <XCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    {isVerified ? 'Revoke Verification' : 'Reject Verification'}
                  </h3>
                  <p className="text-xs text-[#667085]">
                    {lawyerDisplayName} will receive this reason via email and can resubmit documents.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold text-gray-700 block mb-2">
                  Quick Reasons
                </span>
                <div className="flex flex-wrap gap-2">
                  {QUICK_REJECTION_REASONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectionReason(preset)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                        rejectionReason === preset
                          ? 'border-red-400 bg-red-50 text-red-800 font-semibold'
                          : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain clearly what the lawyer needs to fix or re-upload..."
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rejectionReason.trim() || updateVerificationMutation.isPending}
                  onClick={() =>
                    updateVerificationMutation.mutate({
                      status: 'REJECTED',
                      reason: rejectionReason.trim(),
                    })
                  }
                  className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {updateVerificationMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  <span>Confirm Rejection</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
