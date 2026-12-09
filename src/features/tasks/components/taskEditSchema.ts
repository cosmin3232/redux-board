import { z } from 'zod'
import { taskStatuses } from '@/domain/tasks/taskStatus'
import { taskTagFields } from './taskTagFields'

export const taskEditSchema = z.object({
  ...taskTagFields,
  statusId: z.enum(taskStatuses),
  priority: z.enum(['low', 'medium', 'high']),
  taskOwner: z.string(),
  creationDate: z.iso.date('Choose a valid creation date.'),
  description: z.string(),
})

export type TaskEditValues = z.infer<typeof taskEditSchema>
