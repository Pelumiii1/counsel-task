import React, { useState, useMemo, useEffect } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Upload,
  Info,
  Plus,
  FileText,
  Trash2,
  ShieldCheck,
} from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { RichTextEditor } from '#/components/ui/RichTextEditor'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  inputClass,
  labelClass,
  requiredMark,
} from '#/components/engaging-lawyers/constants'
import { useCreateTask } from '#/hooks/useTasks'
import { useEngagingProfile } from '#/hooks/useProfile'
import { DEFAULT_PRACTICE_AREAS, COURT_CATEGORIES, DEFAULT_COURTS } from '#/lib/constants'
import { uploadFile } from '#/lib/fileUpload'
import {
  useTaskDrafts,
  useSaveTaskDraft,
  useDeleteTaskDraft,
  type TaskDraft,
} from '#/hooks/useTaskDrafts'
import { toast } from 'sonner'

export const Route = createFileRoute('/(engaging-laywers)/engaging-dashboard/post-job')({
  validateSearch: (search: Record<string, unknown>): { draftId?: string } => ({
    ...(typeof search.draftId === 'string' ? { draftId: search.draftId } : {}),
  }),
  component: PostJobPage,
})

function PostJobPage() {
  const navigate = useNavigate()
  const { draftId: initialDraftId } = Route.useSearch()
  const { data: profile } = useEngagingProfile()
  const firstName = profile?.fullName?.trim().split(' ')[0] || 'Counsel'
  const createTaskMutation = useCreateTask()
  const { data: savedDrafts = [] } = useTaskDrafts()
  const saveDraftMutation = useSaveTaskDraft()
  const deleteDraftMutation = useDeleteTaskDraft()
  const [activeDraftId, setActiveDraftId] = useState<number | undefined>(undefined)
  const [hasLoadedInitialDraft, setHasLoadedInitialDraft] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [practiceArea, setPracticeArea] = useState('Litigation')
  const [customPracticeArea, setCustomPracticeArea] = useState('')
  const [isCustomArea, setIsCustomArea] = useState(false)
  const [courtType, setCourtType] = useState('')
  const [courtLocation, setCourtLocation] = useState('')
  const [customCourtLocation, setCustomCourtLocation] = useState('')
  const [isCustomCourt, setIsCustomCourt] = useState(false)
  const [courtSearch, setCourtSearch] = useState('')

  const courtsForSelectedType = useMemo(() => {
    const group = COURT_CATEGORIES.find((g) => g.category === courtType)
    const list = group ? group.courts : DEFAULT_COURTS
    if (!courtSearch.trim()) return list
    const query = courtSearch.toLowerCase()
    return list.filter((c) => c.toLowerCase().includes(query))
  }, [courtType, courtSearch])

  const findCourtCategory = (court: string) => {
    const match = COURT_CATEGORIES.find((g) => g.courts.includes(court))
    return match ? match.category : ''
  }

  const [deadline, setDeadline] = useState('')
  const [proposedFee, setProposedFee] = useState('')
  const [confidentiality, setConfidentiality] = useState<
    'standard' | 'restricted'
  >('standard')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')

  const activePracticeArea = (isCustomArea ? customPracticeArea : practiceArea).trim()
  const isRealEstateArea =
    activePracticeArea.toLowerCase() === 'real estate' ||
    activePracticeArea.toLowerCase() === 'property law'
  const isNonLitigationArea =
    Boolean(activePracticeArea) && activePracticeArea.toLowerCase() !== 'litigation'

  const loadDraftIntoForm = (draft: TaskDraft) => {
    setActiveDraftId(draft.id)
    setTitle(draft.title || '')
    setDescription(draft.description || '')
    setIsCustomArea(Boolean(draft.isCustomArea))
    setPracticeArea(draft.practiceArea || 'Litigation')
    setCustomPracticeArea(draft.customPracticeArea || '')
    setIsCustomCourt(Boolean(draft.isCustomCourt))
    setCourtLocation(draft.courtLocation || '')
    setCourtType(draft.courtLocation ? findCourtCategory(draft.courtLocation) : '')
    setCustomCourtLocation(draft.customCourtLocation || '')
    setDeadline(draft.deadline || '')
    setProposedFee(draft.proposedFee || '')
    setConfidentiality(draft.confidentiality === 'restricted' ? 'restricted' : 'standard')
    setError('')
  }

  useEffect(() => {
    if (!initialDraftId || hasLoadedInitialDraft || savedDrafts.length === 0) return
    const target = savedDrafts.find((d) => String(d.id) === String(initialDraftId))
    if (target) {
      loadDraftIntoForm(target)
      setHasLoadedInitialDraft(true)
    }
  }, [initialDraftId, hasLoadedInitialDraft, savedDrafts])

  const handleSaveDraft = () => {
    setError('')
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('Please enter at least a Task Title before saving a draft.')
      return
    }

    if (deadline && isNaN(Date.parse(deadline))) {
      setError('Please provide a valid deadline date or leave it blank for now.')
      return
    }

    if (proposedFee.trim()) {
      const feeAmount = parseFloat(proposedFee.replace(/[^0-9]/g, ''))
      if (isRealEstateArea && !isNaN(feeAmount) && feeAmount < 30000) {
        setError('Proposed fee is below the ₦30,000 minimum limit for Real Estate.')
        return
      }
    }

    saveDraftMutation.mutate(
      {
        id: activeDraftId,
        title: trimmedTitle,
        description,
        practiceArea,
        customPracticeArea,
        isCustomArea,
        courtLocation,
        customCourtLocation,
        isCustomCourt,
        deadline,
        proposedFee,
        confidentiality,
      },
      {
        onSuccess: (res) => {
          if (res.data?.id) {
            setActiveDraftId(res.data.id)
          }
        },
        onError: (err: any) => {
          setError(err?.response?.data?.message || 'Failed to save draft.')
        },
      },
    )
  }

  const handleDeleteDraft = (draftId: number) => {
    deleteDraftMutation.mutate(draftId, {
      onSuccess: () => {
        if (activeDraftId === draftId) {
          setActiveDraftId(undefined)
        }
        toast.success('Draft deleted.')
      },
    })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFile(e.target.files[0])
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const finalPracticeArea = isCustomArea
      ? customPracticeArea.trim()
      : practiceArea.trim()

    const finalCourtLocation = isCustomCourt
      ? customCourtLocation.trim()
      : courtLocation.trim()

    const plainDescription = description.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
    const missingFields: string[] = []
    if (!title.trim()) missingFields.push('Task Title')
    if (!plainDescription) missingFields.push('Service Description')
    if (!finalPracticeArea) missingFields.push(isCustomArea ? 'Custom Practice Area' : 'Practice Area')
    if (!finalCourtLocation) missingFields.push(isCustomCourt ? 'Custom Court Location' : 'Court & Location')
    if (!deadline) missingFields.push('Deadline')
    if (!proposedFee.trim()) missingFields.push('Proposed Fee')

    if (missingFields.length > 0) {
      setError(`Please complete the following required fields: ${missingFields.join(', ')}.`)
      return
    }

    if (isNaN(Date.parse(deadline))) {
      setError('Please provide a valid deadline date.')
      return
    }

    const feeAmount = parseFloat(proposedFee.replace(/[^0-9]/g, ''))
    if (
      (finalPracticeArea.toLowerCase() === 'real estate' ||
        finalPracticeArea.toLowerCase() === 'property law') &&
      (isNaN(feeAmount) || feeAmount < 30000)
    ) {
      setError('Proposed fee is below the minimum limit for Real Estate.')
      return
    }

    let finalAttachmentUrl: string | undefined = undefined

    const submitTask = (attachmentUrlToUse?: string) => {
      createTaskMutation.mutate(
        {
          title,
          description,
          practiceArea: finalPracticeArea,
          courtLocation: finalCourtLocation,
          deadline,
          proposedFee,
          confidentiality,
          attachmentUrl: attachmentUrlToUse,
        },
        {
          onSuccess: () => {
            setIsUploading(false)
            if (activeDraftId) {
              deleteDraftMutation.mutate(activeDraftId)
              setActiveDraftId(undefined)
            }
            navigate({ to: '/engaging-dashboard' })
          },
          onError: (err: any) => {
            setIsUploading(false)
            setError(err?.message || 'Failed to create task')
          },
        },
      )
    }

    if (uploadedFile) {
      setIsUploading(true)
      const toastId = toast.loading(`Uploading ${uploadedFile.name} to secure storage...`)
      uploadFile(uploadedFile, 'tasks')
        .then((res) => {
          toast.dismiss(toastId)
          toast.success('Document uploaded successfully')
          submitTask(res.url)
        })
        .catch((err) => {
          toast.dismiss(toastId)
          setIsUploading(false)
          setError(err?.message || 'Failed to upload document. Please try again.')
        })
    } else {
      submitTask()
    }
  }

  return (
    <div className="flex flex-col w-full min-h-full font-secondary">
      {/* Welcome Banner Header */}
      <section className="w-full bg-[#f3f4f6]/50 px-6 py-6 sm:px-12 sm:py-8 border-b border-gray-100 flex flex-col gap-1 select-none">
        <h1 className="font-secondary text-xl sm:text-2xl font-semibold text-black leading-tight">
          Welcome {firstName}!
        </h1>
        <p className="font-secondary text-[13px] text-gray-500 font-normal">
          What action are you taking today
        </p>
      </section>

      {/* Main post form block */}
      <section className="flex-1 w-full px-6 py-10 sm:px-12">
        <div className="flex flex-col gap-1.5 select-none">
          <h2 className="font-primary text-2xl font-semibold text-black">
            Post a task
          </h2>
          <p className="text-sm text-gray-500 font-normal leading-relaxed">
            Describe what you need. Verified lawyers matching your practice area
            will be able to submit proposals.
          </p>
        </div>

        {/* Saved Drafts List */}
        {savedDrafts.length > 0 && (
          <div className="mt-6 bg-white border border-gray-150 rounded-2xl p-5 shadow-[0_4px_25px_rgba(0,0,0,0.02)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#00726D]" />
                <h3 className="font-secondary text-sm font-semibold text-gray-900">
                  Saved Drafts ({savedDrafts.length})
                </h3>
              </div>
              {activeDraftId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDraftId(undefined)
                    setTitle('')
                    setDescription('')
                    setPracticeArea('Litigation')
                    setCustomPracticeArea('')
                    setIsCustomArea(false)
                    setCourtLocation('')
                    setCustomCourtLocation('')
                    setIsCustomCourt(false)
                    setDeadline('')
                    setProposedFee('')
                    setConfidentiality('standard')
                    setError('')
                  }}
                  className="text-xs font-medium text-[#00726D] hover:underline cursor-pointer"
                >
                  + Start Fresh
                </button>
              )}
            </div>
            <div className="divide-y divide-gray-100">
              {savedDrafts.map((draft) => {
                const isEditing = activeDraftId === draft.id
                return (
                  <div
                    key={draft.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 truncate">
                          {draft.title || 'Untitled Draft'}
                        </span>
                        {isEditing && (
                          <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#E8F5F3] text-[#00726D]">
                            Editing
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {(draft.isCustomArea ? draft.customPracticeArea : draft.practiceArea) || 'No practice area'}
                        {draft.proposedFee ? ` • ${draft.proposedFee}` : ''}
                        {draft.deadline ? ` • Due ${draft.deadline}` : ' • No deadline set'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          loadDraftIntoForm(draft)
                          toast.info(`Loaded draft "${draft.title}"`)
                        }}
                        className="inline-flex h-8 items-center justify-center rounded-lg bg-[#E8F5F3] px-3 text-xs font-semibold text-[#00726D] hover:bg-[#D8EFEA] transition cursor-pointer"
                      >
                        {isEditing ? 'Loaded' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(draft.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 transition cursor-pointer"
                        title="Delete draft"
                        aria-label="Delete draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Large White Form Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 bg-white border border-gray-150 rounded-2xl shadow-[0_4px_25px_rgba(0,0,0,0.02)] p-6 sm:p-8 flex flex-col gap-6"
        >
          {/* Task Title */}
          <label className={labelClass}>
            <span>Task Title {requiredMark}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g Hold brief - Land Dispute"
              className={inputClass}
            />
          </label>

          {/* Service Description with Custom Editor mock */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[#080a0f]">
              Service Description {requiredMark}
            </span>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Enter a description..."
              minHeight="128px"
            />
          </div>

          {/* Row 1: Practice Area + Court Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <span className="font-secondary text-sm font-semibold text-[#080a0f]">
                Practice Area {requiredMark}
              </span>
              <Select
                key={`practice-area-${activeDraftId || 'new'}`}
                value={isCustomArea ? '__CUSTOM__' : practiceArea}
                onValueChange={(val) => {
                  if (!val) return
                  if (val === '__CUSTOM__') {
                    setIsCustomArea(true)
                  } else {
                    setIsCustomArea(false)
                    setPracticeArea(val)
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Practice Area" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectGroup>
                    <SelectLabel>Practice Areas</SelectLabel>
                    {DEFAULT_PRACTICE_AREAS.map((area) => (
                      <SelectItem key={area} value={area}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectItem value="__CUSTOM__" className="text-[#00726D] font-medium">
                    + Other (Custom Practice Area)...
                  </SelectItem>
                </SelectContent>
              </Select>

              {/* Quick Select Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-gray-400 mr-0.5">Quick pick:</span>
                {DEFAULT_PRACTICE_AREAS.map((area) => {
                  const isSelected = !isCustomArea && practiceArea === area
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setIsCustomArea(false)
                        setPracticeArea(area)
                      }}
                      className={`h-6 px-2 rounded text-[11px] font-medium transition cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[#00726D] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {area}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setIsCustomArea(true)}
                  className={`h-6 px-2 rounded text-[11px] font-medium transition cursor-pointer select-none flex items-center gap-0.5 ${
                    isCustomArea
                      ? 'bg-[#00726D] text-white'
                      : 'bg-gray-100 text-[#00726D] hover:bg-gray-200 border border-dashed border-[#00726D]/30'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Custom</span>
                </button>
              </div>

              {isCustomArea && (
                <div className="flex flex-col gap-1 mt-1">
                  <input
                    type="text"
                    autoFocus
                    value={customPracticeArea}
                    onChange={(e) => setCustomPracticeArea(e.target.value)}
                    placeholder="Enter custom practice area (e.g. Maritime Law, Tax)"
                    className={inputClass}
                  />
                  <p className="text-[11px] text-gray-500">
                    Specify the practice area for this task.
                  </p>
                </div>
              )}
            </div>

            {/* Court / Task Location (2-step selection: Category -> Location / Division) */}
            <div className="flex flex-col gap-2">
              <span className="font-secondary text-sm font-semibold text-[#080a0f]">
                {isNonLitigationArea
                  ? 'Task Location (Remote, Registry, or Court)'
                  : 'Court & Location'}{' '}
                {requiredMark}
              </span>
              {isNonLitigationArea && (
                <p className="text-[11px] text-gray-500 -mt-1">
                  For non-litigation briefs, you can choose <strong>Remote / Online</strong>, a registry/agency (CAC, Land Registry, AGIS), or enter any custom location.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Step 1: Location / Court Type */}
                <Select
                  key={`court-type-${activeDraftId || 'new'}`}
                  value={isCustomCourt ? '__CUSTOM__' : courtType}
                  onValueChange={(val) => {
                    if (!val) return
                    if (val === '__CUSTOM__') {
                      setIsCustomCourt(true)
                      setCourtType('')
                      setCourtLocation('')
                    } else {
                      setIsCustomCourt(false)
                      setCourtType(val)
                      setCourtLocation('')
                      setCourtSearch('')
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        isNonLitigationArea
                          ? '1. Select Location / Court Type'
                          : '1. Select Court Type'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectGroup>
                      <SelectLabel>Location / Court Type</SelectLabel>
                      {COURT_CATEGORIES.map((group) => (
                        <SelectItem key={group.category} value={group.category}>
                          {group.category}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    <SelectSeparator />
                    <SelectItem value="__CUSTOM__" className="text-[#00726D] font-medium">
                      + Other / Custom Location...
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Step 2: Specific Location / Judicial Division */}
                <Select
                  key={`court-location-${activeDraftId || 'new'}-${courtType}`}
                  disabled={isCustomCourt}
                  value={isCustomCourt ? '' : courtLocation}
                  onValueChange={(val) => {
                    if (!val) return
                    if (val === '__CUSTOM__') {
                      setIsCustomCourt(true)
                    } else {
                      setIsCustomCourt(false)
                      setCourtLocation(val)
                      if (!courtType) {
                        const detected = findCourtCategory(val)
                        if (detected) setCourtType(detected)
                      }
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        courtType === 'Remote & Non-Court Locations'
                          ? '2. Select Remote / Registry'
                          : courtType
                            ? '2. Select State / Division'
                            : '2. Select Specific Location'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-80 w-[var(--radix-select-trigger-width)]">
                    <div className="p-2 border-b border-gray-100 sticky top-0 bg-white z-20">
                      <input
                        type="text"
                        value={courtSearch}
                        onChange={(e) => setCourtSearch(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder="Search court, registry, or state..."
                        className="h-8 w-full rounded-md border border-gray-200 px-2.5 text-xs font-secondary text-[#242424] placeholder:text-gray-400 focus:border-[#00726D] focus:ring-1 focus:ring-[#00726D]/20 focus:outline-none"
                      />
                    </div>
                    <SelectItem value="__CUSTOM__" className="text-[#00726D] font-medium my-1">
                      + Other (Add custom location)...
                    </SelectItem>
                    <SelectSeparator />
                    {courtsForSelectedType.length === 0 ? (
                      <div className="px-3 py-4 text-center text-xs text-gray-500">
                        No matching locations found. Try another search or add a custom location.
                      </div>
                    ) : (
                      courtsForSelectedType.map((court) => (
                        <SelectItem key={court} value={court}>
                          {court}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Quick Select Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-gray-400 mr-0.5">Quick pick:</span>
                {(isNonLitigationArea
                  ? [
                      {
                        name: 'Remote / Online',
                        value: 'Remote / Online (No Physical Attendance Required)',
                      },
                      {
                        name: 'Lagos Land Registry',
                        value: 'Lagos State Land Registry (Alausa)',
                      },
                      {
                        name: 'CAC Abuja',
                        value: 'Corporate Affairs Commission (CAC) — Abuja',
                      },
                      {
                        name: 'AGIS Abuja',
                        value: 'Abuja Geographic Information Systems (AGIS)',
                      },
                      {
                        name: 'Ikeja High Court',
                        value: 'High Court of Lagos State, Ikeja Division',
                      },
                    ]
                  : [
                      {
                        name: 'Ikeja High Court',
                        value: 'High Court of Lagos State, Ikeja Division',
                      },
                      {
                        name: 'FCT Maitama',
                        value: 'High Court of the FCT, Maitama Judicial Division',
                      },
                      {
                        name: 'FHC Lagos',
                        value: 'Federal High Court, Lagos Division',
                      },
                      {
                        name: 'NICN Lagos',
                        value: 'National Industrial Court, Lagos Division',
                      },
                      {
                        name: 'Remote / Online',
                        value: 'Remote / Online (No Physical Attendance Required)',
                      },
                    ]
                ).map((item) => {
                  const isSelected = !isCustomCourt && courtLocation === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      title={item.value}
                      onClick={() => {
                        setIsCustomCourt(false)
                        setCourtType(findCourtCategory(item.value))
                        setCourtLocation(item.value)
                      }}
                      className={`h-6 px-2 rounded text-[11px] font-medium transition cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[#00726D] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {item.name}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setIsCustomCourt(true)}
                  className={`h-6 px-2 rounded text-[11px] font-medium transition cursor-pointer select-none flex items-center gap-0.5 ${
                    isCustomCourt
                      ? 'bg-[#00726D] text-white'
                      : 'bg-gray-100 text-[#00726D] hover:bg-gray-200 border border-dashed border-[#00726D]/30'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Custom Court</span>
                </button>
              </div>

              {isCustomCourt && (
                <div className="flex flex-col gap-1 mt-1">
                  <input
                    type="text"
                    list="nigerian-courts-datalist"
                    autoFocus
                    value={customCourtLocation}
                    onChange={(e) => setCustomCourtLocation(e.target.value)}
                    placeholder="Enter custom court (e.g. Magistrate Court 4, Yaba or Customary Court)"
                    className={inputClass}
                  />
                  <datalist id="nigerian-courts-datalist">
                    {DEFAULT_COURTS.map((court) => (
                      <option key={court} value={court} />
                    ))}
                  </datalist>
                  <p className="text-[11px] text-gray-500">
                    Type a custom court name or select from suggestions if not listed.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Deadline + Proposed Fee */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className={labelClass}>
              <span>Deadline {requiredMark}</span>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={inputClass}
              />
            </label>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>
                <span>Proposed Fee {requiredMark}</span>
                <input
                  type="text"
                  value={proposedFee}
                  onChange={(e) => setProposedFee(e.target.value)}
                  placeholder="e.g N35000"
                  className={inputClass}
                />
              </label>

              {/* Warning/Alert box — only shown for Real Estate / Property Law */}
              {isRealEstateArea && (
                <div className="flex gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-800 items-start select-none leading-relaxed">
                  <Info className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <p>
                    The minimum fee for Real Estate tasks is ₦30,000. Proposed
                    fees below this amount cannot be submitted.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Document Upload Area */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-[#080a0f]">
              Required Documents (optional){' '}
              <span className="ml-1 text-[11px] text-gray-500 font-normal bg-gray-100 px-2 py-0.5 rounded">
                Only upload client instructions. Do not upload confidential
                documents.
              </span>
            </span>
            <div className="border border-dashed border-gray-300 rounded-xl bg-[#f9fafb] p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-100/50 transition">
              <label className="flex flex-col items-center cursor-pointer w-full">
                <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center mb-3">
                  <Upload className="w-5 h-5 text-gray-400" />
                </div>
                <span className="text-xs font-semibold text-gray-600">
                  {uploadedFile
                    ? uploadedFile.name
                    : 'Upload Supporting Documents (Optional)'}
                </span>
                <span className="mt-1 text-[11px] text-gray-400 font-normal">
                  Accepted formats: PDF, Word Documents, and Images
                </span>
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              <strong className="text-gray-700">Data Protection Notice:</strong> All uploaded files and task instructions are processed in accordance with the Nigeria Data Protection Act (NDPA) and protected by encrypted private storage. Redact sensitive client personal data where not required for brief evaluation.
            </p>
          </div>

          {/* Confidentiality Level selector cards */}
          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold text-[#080a0f]">
              Confidentiality Level {requiredMark}
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Standard */}
              <div
                onClick={() => setConfidentiality('standard')}
                className={`border p-4 rounded-xl cursor-pointer select-none transition-all flex flex-col gap-1 text-left ${
                  confidentiality === 'standard'
                    ? 'border-[#00726d] bg-[#f0faf9]'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <span
                  className={`text-xs font-bold ${
                    confidentiality === 'standard'
                      ? 'text-[#00726d]'
                      : 'text-gray-800'
                  }`}
                >
                  Standard
                </span>
                <span className="text-[11px] text-gray-500 font-normal">
                  Visible to lawyers who apply
                </span>
              </div>

              {/* Restricted */}
              <div
                onClick={() => setConfidentiality('restricted')}
                className={`border p-4 rounded-xl cursor-pointer select-none transition-all flex flex-col gap-1 text-left ${
                  confidentiality === 'restricted'
                    ? 'border-[#00726d] bg-[#f0faf9]'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <span
                  className={`text-xs font-bold ${
                    confidentiality === 'restricted'
                      ? 'text-[#00726d]'
                      : 'text-gray-800'
                  }`}
                >
                  Restricted
                </span>
                <span className="text-[11px] text-gray-500 font-normal">
                  Details shared only after selection
                </span>
              </div>
            </div>
          </div>

          {/* Accountability & Professional Safeguards Notice */}
          <div className="rounded-xl border border-[#96D2CD]/70 bg-[#E8F5F3]/50 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#00726D] shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1 text-xs text-gray-700 leading-relaxed">
              <span className="font-semibold text-[#00726D]">
                Verified Counsel &amp; Professional Accountability
              </span>
              <p>
                Every lawyer on CounselTask is identity- and enrolment-verified before accessing tasks. Escrow funds are only released upon your approval, and all communications, deliverables, and disputes are logged for accountability under our{' '}
                <Link to="/terms-of-use" className="text-[#00726D] font-medium underline hover:no-underline">
                  Terms of Use
                </Link>{' '}
                and{' '}
                <Link to="/complaints-policy" className="text-[#00726D] font-medium underline hover:no-underline">
                  Complaints Policy
                </Link>
                .
              </p>
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-sm text-red-700">
              {error}
            </div>
          ) : null}

          {/* Form action triggers */}
          <div className="mt-4 flex justify-end gap-3 select-none">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saveDraftMutation.isPending}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-gray-300 bg-white px-6 font-secondary text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:scale-[0.98] focus:outline-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saveDraftMutation.isPending
                ? 'Saving Draft...'
                : activeDraftId
                  ? 'Update draft'
                  : 'Save to draft'}
            </button>
            <button
              type="submit"
              disabled={createTaskMutation.isPending}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#00726d] px-6 font-secondary text-sm font-medium text-white transition hover:bg-[#005c58] active:scale-[0.98] focus:outline-none cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {createTaskMutation.isPending ? 'Posting Task...' : 'Post Task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
