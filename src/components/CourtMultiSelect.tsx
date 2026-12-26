import { useMemo, useState } from 'react'
import { Plus, X, CheckCircle2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { COURT_CATEGORIES, DEFAULT_COURTS } from '#/lib/constants'

interface CourtMultiSelectProps {
  selectedCourts: string[]
  onChange: (courts: string[]) => void
}

const QUICK_PICK_COURTS = [
  { label: 'Lagos High Court (Ikeja)', value: 'High Court of Lagos State, Ikeja Division' },
  { label: 'FCT High Court (Maitama)', value: 'High Court of the FCT, Maitama Judicial Division' },
  { label: 'FHC Lagos', value: 'Federal High Court, Lagos Division' },
  { label: 'FHC Abuja', value: 'Federal High Court, Abuja Division' },
  { label: 'Rivers High Court (PH)', value: 'Rivers State High Court, Port Harcourt Judicial Division' },
  { label: 'Kano High Court', value: 'High Court of Kano State, Kano Judicial Division' },
]

export function CourtMultiSelect({ selectedCourts, onChange }: CourtMultiSelectProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(COURT_CATEGORIES[0]?.category || '')
  const [courtSearch, setCourtSearch] = useState('')
  const [customCourtInput, setCustomCourtInput] = useState('')
  const [isAddingCustom, setIsAddingCustom] = useState(false)

  const courtsInCategory = useMemo(() => {
    const group = COURT_CATEGORIES.find((c) => c.category === selectedCategory)
    const list = group ? group.courts : DEFAULT_COURTS
    if (!courtSearch.trim()) return list
    const q = courtSearch.toLowerCase()
    return list.filter((c) => c.toLowerCase().includes(q))
  }, [selectedCategory, courtSearch])

  const addCourt = (court: string) => {
    const trimmed = court.trim()
    if (!trimmed) return
    if (!selectedCourts.includes(trimmed)) {
      onChange([...selectedCourts, trimmed])
    }
  }

  const removeCourt = (court: string) => {
    onChange(selectedCourts.filter((c) => c !== court))
  }

  const toggleCourt = (court: string) => {
    if (selectedCourts.includes(court)) {
      removeCourt(court)
    } else {
      addCourt(court)
    }
  }

  const handleAddCustom = () => {
    if (!customCourtInput.trim()) return
    addCourt(customCourtInput)
    setCustomCourtInput('')
    setIsAddingCustom(false)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Two-step Court Type + Location / Division picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-gray-500">Court Type</span>
          <Select
            value={selectedCategory}
            onValueChange={(val) => {
              if (!val) return
              setSelectedCategory(val)
              setCourtSearch('')
            }}
          >
            <SelectTrigger className="w-full h-10 rounded-xl border-gray-200 bg-white text-xs">
              <SelectValue placeholder="Select court type" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {COURT_CATEGORIES.map((group) => (
                <SelectItem key={group.category} value={group.category}>
                  {group.category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-gray-500">
            Location / Judicial Division (add to list)
          </span>
          <Select
            value=""
            onValueChange={(val) => {
              if (!val) return
              addCourt(val)
            }}
          >
            <SelectTrigger className="w-full h-10 rounded-xl border-gray-200 bg-white text-xs">
              <SelectValue placeholder="Select state / division to add..." />
            </SelectTrigger>
            <SelectContent className="max-h-72 w-[var(--radix-select-trigger-width)]">
              <div className="p-2 border-b border-gray-100 sticky top-0 bg-white z-20">
                <input
                  type="text"
                  value={courtSearch}
                  onChange={(e) => setCourtSearch(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Search state or division..."
                  className="h-8 w-full rounded-md border border-gray-200 px-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#00726D] focus:outline-none"
                />
              </div>
              {courtsInCategory.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-gray-500">
                  No matching courts in this category.
                </div>
              ) : (
                courtsInCategory.map((court) => (
                  <SelectItem key={court} value={court}>
                    {selectedCourts.includes(court) ? `✓ ${court}` : court}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick picks across Nigeria */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-gray-400">Quick add:</span>
        {QUICK_PICK_COURTS.map((item) => {
          const isSelected = selectedCourts.includes(item.value)
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => toggleCourt(item.value)}
              className={`h-8 px-3 rounded-full text-xs font-medium transition cursor-pointer flex items-center gap-1 select-none ${
                isSelected
                  ? 'bg-[#041626] text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50/60'
              }`}
            >
              {isSelected && <CheckCircle2 className="w-3 h-3" />}
              <span>{item.label}</span>
            </button>
          )
        })}

        {!isAddingCustom ? (
          <button
            type="button"
            onClick={() => setIsAddingCustom(true)}
            className="h-8 px-3 rounded-full text-xs font-medium border border-dashed border-[#00726D]/50 text-[#00726D] bg-[#00726D]/5 hover:bg-[#00726D]/10 hover:border-[#00726D] transition cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Court</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 bg-white border border-[#00726D] rounded-full p-1 pl-3 shadow-xs">
            <input
              type="text"
              autoFocus
              placeholder="e.g. Magistrate Court, Ibadan"
              value={customCourtInput}
              onChange={(e) => setCustomCourtInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddCustom()
                } else if (e.key === 'Escape') {
                  setIsAddingCustom(false)
                  setCustomCourtInput('')
                }
              }}
              className="text-xs bg-transparent outline-none w-44 sm:w-56 text-gray-800 placeholder:text-gray-400"
            />
            <button
              type="button"
              onClick={handleAddCustom}
              className="h-6.5 px-2.5 rounded-full bg-[#00726D] text-white text-xs font-medium hover:bg-[#005c58] transition cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingCustom(false)
                setCustomCourtInput('')
              }}
              className="p-1 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Selected courts list */}
      {selectedCourts.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {selectedCourts.map((court) => (
            <span
              key={court}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F5F3] border border-[#96D2CD] text-[#00726D] text-xs font-medium"
            >
              <span>{court}</span>
              <button
                type="button"
                onClick={() => removeCourt(court)}
                className="p-0.5 rounded-full hover:bg-[#00726D]/15 transition cursor-pointer"
                aria-label={`Remove ${court}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
