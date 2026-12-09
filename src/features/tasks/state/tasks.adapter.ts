import { createEntityAdapter } from '@reduxjs/toolkit'
import type { Task } from '@/domain/tasks/task.types'

export const tasksAdapter = createEntityAdapter<Task>()
