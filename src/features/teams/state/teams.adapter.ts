import { createEntityAdapter } from '@reduxjs/toolkit'
import type { Team } from '@/domain/teams/team.types'

export const teamsAdapter = createEntityAdapter<Team>()
