import { z } from 'zod'
import { cardTypes } from '@/domain/tasks/cardTypes'
import { taskTagFields } from './taskTagFields'

export const taskCreateSchema = z.object({
  ...taskTagFields,
  title: z.string().trim().min(1, 'Enter a title.'),
  description: z.string(),
  priority: z.enum(['low', 'medium', 'high']),
  label: z.union([z.enum(cardTypes), z.literal('')]),
  taskOwner: z.string(),
  teamId: z.string().optional(),
})

export type TaskCreateValues = z.infer<typeof taskCreateSchema>
