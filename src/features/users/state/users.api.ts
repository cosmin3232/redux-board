import { boardApi, boardMutation, boardQuery } from '@/infrastructure/api/boardApi'
import { userProjectService } from '@/infrastructure/api/userProjectService'
import type { AssignProjectsToUserInput, UserProjectAssignmentResult } from '@/domain/users/user-project.commands'
import { boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { usersTable } from '@/infrastructure/persistence/database'
import { usersService } from '@/infrastructure/api/usersService'
import type { User } from '@/domain/users/user.types'
import type { CreateUserInput, UserChanges } from '@/domain/users/user.commands'
import { userTeamService } from '@/infrastructure/api/userTeamService'
import type { UserTeamInput } from '@/domain/users/user-team.commands'

export const usersApi = boardApi.injectEndpoints({
  endpoints: (build) => ({
    unassignTeamsFromUser: build.mutation<UserProjectAssignmentResult, UserTeamInput>({
      queryFn: boardMutation(userTeamService.unassignTeamsFromUser, 'Could not change user membership.'),
    }),
    assignTeamsToUser: build.mutation<UserProjectAssignmentResult, UserTeamInput>({
      queryFn: boardMutation(userTeamService.assignTeamsToUser, 'Could not change user membership.'),
    }),
    unassignProjectsFromUser: build.mutation<UserProjectAssignmentResult, AssignProjectsToUserInput>({
      queryFn: boardMutation(userProjectService.unassignProjectsFromUser, 'Could not change user membership.'),
    }),
    assignProjectsToUser: build.mutation<UserProjectAssignmentResult, AssignProjectsToUserInput>({
      queryFn: boardMutation(userProjectService.assignProjectsToUser, 'Could not assign users to projects.'),
    }),
    fetchAllUsers: build.query<true, void>({
      queryFn: boardQuery(usersTable, boardEntitiesLoaded.users, 'Could not load users.'),
      providesTags: ['UsersList'],
    }),
    createUser: build.mutation<User, CreateUserInput>({
      queryFn: boardMutation(usersService.createUser, 'Could not create user.'),
    }),
    updateUser: build.mutation<User, { id: string; changes: UserChanges }>({
      queryFn: boardMutation(({ id, changes }) => usersService.updateUser(id, changes), 'Could not update user.'),
    }),
    deleteUser: build.mutation<string, string>({
      queryFn: boardMutation(usersService.deleteUser, 'Could not delete user.'),
    }),
  }),
})

export const {
  useUnassignTeamsFromUserMutation,
  useAssignTeamsToUserMutation,
  useUnassignProjectsFromUserMutation,
  useAssignProjectsToUserMutation,
  useFetchAllUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = usersApi
