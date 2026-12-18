import { X } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { addTaskTag } from './taskTagFields'

export function TaskTagsField({ showLabel = true }: { showLabel?: boolean }) {
  const { control, getValues, register, setValue } = useFormContext<{ tags: string[]; tagDraft: string }>()
  const tags = useWatch({ control, name: 'tags' })
  const draft = useWatch({ control, name: 'tagDraft' })

  function addTag() {
    const values = getValues()
    setValue('tags', addTaskTag(values.tags, values.tagDraft), { shouldDirty: true })
    setValue('tagDraft', '', { shouldDirty: true })
  }

  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className={showLabel ? undefined : 'sr-only'}>Tags</span>
        <Input
          {...register('tagDraft')}
          placeholder="e.g. Frontend"
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            addTag()
          }}
        />
      </label>
      <Button type="button" size="sm" variant="outline" disabled={!draft?.trim()} onClick={addTag}>Add tag</Button>
      {!!tags?.length && (
        <ul className="flex flex-wrap gap-1">
          {tags.map((tag, index) => (
            <li key={index} className="min-w-0 max-w-full">
              <Badge variant="outline" className="max-w-full">
                <span className="truncate" title={tag}>{tag}</span>
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  className="shrink-0 rounded-sm focus-visible:outline focus-visible:outline-ring"
                  onClick={() => setValue('tags', tags.filter((_, position) => position !== index), { shouldDirty: true })}
                >
                  <X aria-hidden="true" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
