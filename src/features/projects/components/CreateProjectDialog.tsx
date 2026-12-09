import { DirectoryCreateButton } from '@/shared/components/DirectoryGrid'
import { NameDescriptionCreateDialog } from '@/shared/components/NameDescriptionCreateDialog'
import { useCreateProjectMutation } from '../state/projects.api'

export function CreateProjectDialog() {
  const [createProject] = useCreateProjectMutation()
  return (
    <NameDescriptionCreateDialog
      area="Project"
      onSubmit={(values) => createProject(values).unwrap()}
      trigger={<DirectoryCreateButton>Create workspace</DirectoryCreateButton>}
    />
  )
}
