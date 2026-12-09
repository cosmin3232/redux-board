import { boardApi, boardMutation, boardQuery } from '@/infrastructure/api/boardApi'
import type { Task, TaskId, TaskStatus } from '@/domain/tasks/task.types'
import { taskService, type TaskChanges } from '@/infrastructure/api/taskService'
import { boardEntitiesLoaded } from '@/app/store/boardEntitiesChanged'
import { taskTable } from '@/infrastructure/persistence/database'
import type { AssignTaskToTeamInput, CreateTaskInput } from '@/domain/tasks/task.commands'

export const tasksApi = boardApi.injectEndpoints({
  endpoints: (build) => ({
    assignTaskToTeam: build.mutation<Awaited<ReturnType<typeof taskService.assignTaskToTeam>>['data'], AssignTaskToTeamInput>({
      queryFn: boardMutation(({ taskId, teamId }) => taskService.assignTaskToTeam(taskId, teamId), 'Could not assign task to team.'),
    }),
    assignTask: build.mutation<
      Awaited<ReturnType<typeof taskService.assignTask>>['data'],
      { taskId: TaskId; userId: string | null }
    >({
      queryFn: boardMutation(({ taskId, userId }) => taskService.assignTask(taskId, userId), 'Could not assign task.'),
    }),
    deleteTask: build.mutation<TaskId, TaskId>({
      queryFn: boardMutation(taskService.deleteTask, 'Could not delete task.'),
    }),
    createTask: build.mutation<Task, CreateTaskInput>({
      queryFn: boardMutation(taskService.createTask, 'Could not create task.'),
    }),
    copyTask: build.mutation<Task, TaskId>({
      queryFn: boardMutation(taskService.copyTask, 'Could not copy task.'),
    }),
    fetchAllTasks: build.query<true, void>({
      queryFn: boardQuery(taskTable, boardEntitiesLoaded.tasks, 'Could not load tasks.'),
      providesTags: ['TaskList'],
    }),
    updateTask: build.mutation<Task, { id: TaskId; changes: TaskChanges }>({
      queryFn: boardMutation(({ id, changes }) => taskService.updateTask(id, changes), 'Could not update task.'),
    }),
    updateTaskStatus: build.mutation<Task, { id: TaskId; statusId: TaskStatus }>({
      queryFn: boardMutation(({ id, statusId }) => taskService.updateTaskStatus(id, statusId), 'Could not move task.'),
    }),
  }),
})

export const {
  useAssignTaskToTeamMutation,
  useAssignTaskMutation,
  useCopyTaskMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useFetchAllTasksQuery,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
} = tasksApi
