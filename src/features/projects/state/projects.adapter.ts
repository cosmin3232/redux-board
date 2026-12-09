import { createEntityAdapter } from '@reduxjs/toolkit'
import type { Project } from '@/domain/projects/project.types'

export const projectsAdapter = createEntityAdapter<Project>()
