import { z } from 'zod'

export const userProfileSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  email: z.string().trim().pipe(z.union([z.literal(''), z.email('Enter a valid email address.')])),
  imgSrc: z.string().trim(),
  type: z.enum(['user', 'admin']),
  title: z.union([z.enum(['qa', 'engineer', 'product', 'lead']), z.literal('')]),
  description: z.string(),
})

export type UserProfileValues = z.infer<typeof userProfileSchema>

export const userEditSchema = userProfileSchema.extend({
  directTeamIds: z.array(z.string()),
  assignedProjects: z.array(z.string()),
})

export type UserEditValues = z.infer<typeof userEditSchema>
