import { useSearchParams } from 'react-router'
import { useAppSelector } from '@/shared/hooks/redux'
import { PageHeading } from '@/shared/components/PageHeading'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { CreateUserDialog } from './components/CreateUserDialog'
import { UsersTable } from './components/UsersTable'
import { useFetchAllUsersQuery } from './state/users.api'
import { selectAllUsers } from './state/users.selectors'

export function UsersPage() {
  const query = useFetchAllUsersQuery()
  const users = useAppSelector(selectAllUsers)
  const [searchParams, setSearchParams] = useSearchParams()

  function setNameFilter(value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set('name', value)
      else next.delete('name')
      return next
    }, { replace: true })
  }

  return (
    <section className="space-y-5">
      <PageHeading title="Users" action={<CreateUserDialog />} />
      <QueryFeedback resource="users" {...query} />
      {query.data && <UsersTable users={users} nameFilter={searchParams.get('name') ?? ''} onNameFilterChange={setNameFilter} />}
    </section>
  )
}
