export interface TaskDraft {
  id: string
  title: string
  description: string
  practiceArea: string
  customPracticeArea: string
  isCustomArea: boolean
  courtLocation: string
  customCourtLocation: string
  isCustomCourt: boolean
  deadline: string
  proposedFee: string
  confidentiality: 'standard' | 'restricted'
  updatedAt: string
}

function getDraftsStorageKey(userKey?: string | number | null): string {
  const normalized = userKey ? String(userKey).trim().toLowerCase() : 'anonymous'
  return `counsel_task_drafts_${normalized}`
}

export function loadTaskDrafts(userKey?: string | number | null): TaskDraft[] {
  try {
    const raw = localStorage.getItem(getDraftsStorageKey(userKey))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.sort(
      (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime(),
    )
  } catch {
    return []
  }
}

export function saveTaskDraft(
  userKey: string | number | null | undefined,
  draft: Omit<TaskDraft, 'id' | 'updatedAt'> & { id?: string },
): TaskDraft {
  const existing = loadTaskDrafts(userKey)
  const now = new Date().toISOString()
  const id = draft.id || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const saved: TaskDraft = {
    ...draft,
    id,
    updatedAt: now,
  }
  const filtered = existing.filter((item) => item.id !== id)
  const updated = [saved, ...filtered]
  localStorage.setItem(getDraftsStorageKey(userKey), JSON.stringify(updated))
  return saved
}

export function deleteTaskDraft(
  userKey: string | number | null | undefined,
  draftId: string,
): TaskDraft[] {
  const existing = loadTaskDrafts(userKey)
  const updated = existing.filter((item) => item.id !== draftId)
  localStorage.setItem(getDraftsStorageKey(userKey), JSON.stringify(updated))
  return updated
}
