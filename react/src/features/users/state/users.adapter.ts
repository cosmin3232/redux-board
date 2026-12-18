import type { User } from '@/domain/users/user.types'
import { createEntityAdapter } from '@reduxjs/toolkit'


export const usersAdapter = createEntityAdapter<User>()
