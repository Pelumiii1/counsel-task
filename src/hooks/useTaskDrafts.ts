import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../lib/apiClient'
import { toast } from 'sonner'

export interface TaskDraft {
  id: number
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
  createdAt?: string
  updatedAt?: string
}

export type SaveTaskDraftPayload = Omit<TaskDraft, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: number
}

export function useTaskDrafts() {
  return useQuery({
    queryKey: ['task-drafts'],
    queryFn: async () => {
      const response = await apiClient.get<TaskDraft[]>('/engaging-lawyer/drafts')
      return response.data
    },
  })
}

export function useSaveTaskDraft() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: SaveTaskDraftPayload) => {
      if (payload.id) {
        const response = await apiClient.put<{
          success: boolean
          message: string
          data?: TaskDraft
        }>(`/engaging-lawyer/drafts/${payload.id}`, payload)
        return response.data
      }
      const response = await apiClient.post<{
        success: boolean
        message: string
        data?: TaskDraft
      }>('/engaging-lawyer/drafts', payload)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['task-drafts'] })
      toast.success(data.message || 'Draft saved! You can resume it anytime from Saved Drafts.')
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Failed to save draft. Please try again.'
      toast.error(msg)
    },
  })
}

export function useDeleteTaskDraft() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (draftId: number) => {
      const response = await apiClient.delete<{ success: boolean; message: string }>(
        `/engaging-lawyer/drafts/${draftId}`,
      )
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-drafts'] })
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message || 'Failed to delete draft.'
      toast.error(msg)
    },
  })
}
