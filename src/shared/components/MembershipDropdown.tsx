import { ChevronDown } from 'lucide-react'
import { Button } from './ui/button'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuTrigger,
} from './ui/dropdown-menu'

export function MembershipDropdown({ resource, label, menuLabel, options, value, onChange, onBlur, disabled, inheritedIds, showSelection }: {
  resource: 'users' | 'teams' | 'projects'
  label: string
  menuLabel: string
  options: { id: string; name: string }[]
  value: string[]
  onChange: (value: string[]) => void
  onBlur?: () => void
  disabled?: boolean
  inheritedIds?: ReadonlySet<string>
  showSelection?: boolean
}) {
  const selectedIds = new Set([...value, ...(inheritedIds ?? [])])
  const count = selectedIds.size

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={<Button type="button" size="sm" variant="outline" />}
          aria-label={label}
          onBlur={onBlur}
          disabled={disabled}
        >
          {count === 0 ? `Select ${resource}` : `${count} ${count === 1 ? resource.slice(0, -1) : resource}`}
          <ChevronDown aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-max min-w-48 max-w-72">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{menuLabel}</DropdownMenuLabel>
            {options.length === 0 && <DropdownMenuItem disabled>No {resource} available</DropdownMenuItem>}
            {options.map(({ id, name }) => (
              <DropdownMenuCheckboxItem
                key={id}
                label={name}
                checked={value.includes(id)}
                disabled={disabled}
                closeOnClick={false}
                onCheckedChange={(checked) => onChange(checked ? [...value, id].sort() : value.filter((valueId) => valueId !== id))}
              >
                <span className="min-w-0 wrap-break-word">{name}</span>
                {inheritedIds?.has(id) && <span className="ml-auto shrink-0 text-xs opacity-80">Via project</span>}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {showSelection && count > 0 && (
        <p className="wrap-break-word text-sm text-secondary-text">{options.filter(({ id }) => selectedIds.has(id)).map(({ name }) => name).join(', ')}</p>
      )}
    </>
  )
}
