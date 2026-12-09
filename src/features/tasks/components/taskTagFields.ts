import { z } from 'zod'

export const taskTagFields = {
  tags: z.array(z.string()),
  tagDraft: z.string(),
}

export function addTaskTag(tags: string[], draft: string) {
  const tag = draft.trim()
  return tag && !tags.includes(tag) ? [...tags, tag] : tags
}
