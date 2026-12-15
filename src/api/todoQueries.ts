import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
  type Todo,
  type TodoPatch,
} from '../services/todoService';
import { useUiStore } from '../store/uiStore';

const todoQueryKey = (uid: string) => ['todos', uid] as const;

/** Server state: Firestore todos cached by TanStack Query. */
export const useTodosQuery = (uid: string) =>
  useQuery({
    queryKey: todoQueryKey(uid),
    queryFn: () => fetchTodos(uid),
  });

type CreateTodoVariables = {
  title: string;
};

export const useCreateTodo = (uid: string) => {
  const queryClient = useQueryClient();
  const consumeFailNextSave = useUiStore((state) => state.consumeFailNextSave);

  return useMutation({
    mutationFn: (variables: CreateTodoVariables) =>
      createTodo(uid, variables, { forceFailure: consumeFailNextSave() }),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: todoQueryKey(uid) });
      const previous = queryClient.getQueryData<Todo[]>(todoQueryKey(uid)) ?? [];

      const optimisticTodo: Todo = {
        id: `optimistic-${Date.now()}`,
        title: variables.title.trim(),
        completed: false,
        ownerUid: uid,
      };

      queryClient.setQueryData<Todo[]>(todoQueryKey(uid), [optimisticTodo, ...previous]);
      return { previous };
    },
    onError: (_error, _variables, context) => {
      // Rollback: restore the exact snapshot taken in onMutate.
      if (context) {
        queryClient.setQueryData(todoQueryKey(uid), context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: todoQueryKey(uid) }),
  });
};

type UpdateTodoVariables = TodoPatch & {
  id: string;
};

export const useUpdateTodo = (uid: string) => {
  const queryClient = useQueryClient();
  const consumeFailNextSave = useUiStore((state) => state.consumeFailNextSave);

  return useMutation({
    mutationFn: ({ id, ...patch }: UpdateTodoVariables) =>
      updateTodo(uid, id, patch, { forceFailure: consumeFailNextSave() }),
    onMutate: async ({ id, ...patch }) => {
      await queryClient.cancelQueries({ queryKey: todoQueryKey(uid) });
      const previous = queryClient.getQueryData<Todo[]>(todoQueryKey(uid)) ?? [];

      queryClient.setQueryData<Todo[]>(todoQueryKey(uid), (current) =>
        (current ?? previous).map((todo) => (todo.id === id ? { ...todo, ...patch } : todo)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context) {
        queryClient.setQueryData(todoQueryKey(uid), context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: todoQueryKey(uid) }),
  });
};

type DeleteTodoVariables = {
  id: string;
};

export const useDeleteTodo = (uid: string) => {
  const queryClient = useQueryClient();
  const consumeFailNextSave = useUiStore((state) => state.consumeFailNextSave);

  return useMutation({
    mutationFn: ({ id }: DeleteTodoVariables) =>
      deleteTodo(uid, id, { forceFailure: consumeFailNextSave() }),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: todoQueryKey(uid) });
      const previous = queryClient.getQueryData<Todo[]>(todoQueryKey(uid)) ?? [];

      queryClient.setQueryData<Todo[]>(todoQueryKey(uid), (current) =>
        (current ?? previous).filter((todo) => todo.id !== id),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context) {
        queryClient.setQueryData(todoQueryKey(uid), context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: todoQueryKey(uid) }),
  });
};
