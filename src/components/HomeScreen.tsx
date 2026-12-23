import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCreateTodo,
  useDeleteTodo,
  useTodosQuery,
  useUpdateTodo,
} from '../api/todoQueries';
import { useTheme } from '../context/ThemeContext';
import { signOutUser, type AuthUser } from '../services/authService';
import type { Todo } from '../services/todoService';
import {
  useFailNextSave,
  useSetTodoFilter,
  useTodoFilter,
  useToggleFailNextSave,
  type TodoFilter,
} from '../store/uiStore';
import { getAuthErrorMessage, getFirestoreErrorMessage } from '../utils/firebaseErrors';

type Props = {
  user: AuthUser;
};

const FILTERS: { value: TodoFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

export function HomeScreen({ user }: Props) {
  const { isDark, mode, toggleTheme } = useTheme();
  const [title, setTitle] = useState('');
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const filter = useTodoFilter();
  const setFilter = useSetTodoFilter();
  const failNextSave = useFailNextSave();
  const toggleFailNextSave = useToggleFailNextSave();

  // Server state lives in TanStack Query; the store is not a second copy of it.
  const todosQuery = useTodosQuery(user.uid);
  const createTodo = useCreateTodo(user.uid);
  const updateTodo = useUpdateTodo(user.uid);
  const deleteTodo = useDeleteTodo(user.uid);

  const saving = createTodo.isPending || updateTodo.isPending || deleteTodo.isPending;

  const visibleTodos = useMemo(() => {
    const todos = todosQuery.data ?? [];
    if (filter === 'active') return todos.filter((todo) => !todo.completed);
    if (filter === 'completed') return todos.filter((todo) => todo.completed);
    return todos;
  }, [todosQuery.data, filter]);

  const activeError = todosQuery.error ?? createTodo.error ?? updateTodo.error ?? deleteTodo.error;
  const errorMessage = activeError
    ? getFirestoreErrorMessage(activeError, 'Something went wrong with the to-do service.')
    : signOutError;

  const dismissError = () => {
    createTodo.reset();
    updateTodo.reset();
    deleteTodo.reset();
    setSignOutError(null);
  };

  const handleAdd = () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    setSignOutError(null);
    // Clear the input only once the write succeeds; a failure keeps the draft.
    createTodo.mutate({ title: trimmed }, { onSuccess: () => setTitle('') });
  };

  const handleToggle = (todo: Todo) => {
    setSignOutError(null);
    updateTodo.mutate({ id: todo.id, completed: !todo.completed });
  };

  const handleDelete = (todoId: string) => {
    setSignOutError(null);
    deleteTodo.mutate({ id: todoId });
  };

  const handleSignOut = async () => {
    setSignOutError(null);
    try {
      await signOutUser();
      // Drop cached server data so the next user never sees this user's todos.
      queryClient.clear();
    } catch (error) {
      setSignOutError(getAuthErrorMessage(error, 'Could not sign out.'));
    }
  };

  const emptyText =
    filter === 'all'
      ? 'No todos yet. Add your first one.'
      : filter === 'active'
        ? 'No active todos. Nice work.'
        : 'No completed todos yet.';

  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-950">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 gap-3 px-5 py-4"
      >
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-3xl font-bold text-slate-900 dark:text-slate-50">My To-Dos</Text>
            <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Signed in as {user.email ?? user.uid}
            </Text>
            {saving ? <Text className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">Saving…</Text> : null}
          </View>
          <View className="flex-row flex-wrap justify-end gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={toggleTheme}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
            >
              <Text className="font-semibold text-slate-800 dark:text-slate-100">
                {mode === 'dark' ? 'Light' : 'Dark'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleSignOut}
              className="rounded-lg bg-red-100 px-3 py-2 dark:bg-red-950"
              style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
            >
              <Text className="font-semibold text-red-600 dark:text-red-400">Sign out</Text>
            </Pressable>
          </View>
        </View>

        <View className="flex-row gap-2">
          <TextInput
            accessibilityLabel="New todo"
            placeholder="Add a todo..."
            placeholderTextColor={isDark ? '#94a3b8' : '#9ca3af'}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleAdd}
            className={`justify-center rounded-xl px-5 ${saving ? 'bg-blue-400' : 'bg-blue-600'}`}
            style={({ pressed }) => (pressed && !saving ? { opacity: 0.9 } : undefined)}
          >
            <Text className="text-base font-semibold text-white">{saving ? '...' : 'Add'}</Text>
          </Pressable>
        </View>

        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <View className="flex-row gap-1.5">
            {FILTERS.map((option) => {
              const active = filter === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilter(option.value)}
                  className={`rounded-full border px-3 py-1.5 ${
                    active
                      ? 'border-blue-600 bg-blue-600'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-white' : 'text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: failNextSave }}
            onPress={toggleFailNextSave}
            className={`flex-row items-center gap-2 rounded-lg border px-3 py-1.5 ${
              failNextSave
                ? 'border-red-400 bg-red-100 dark:border-red-700 dark:bg-red-950'
                : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <View
              className={`h-2.5 w-2.5 rounded-full ${failNextSave ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-600'}`}
            />
            <Text
              className={`text-xs font-semibold ${
                failNextSave ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Fail next save
            </Text>
          </Pressable>
        </View>

        {failNextSave ? (
          <Text className="rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Demo armed: the next add, toggle, or delete will be rejected and rolled back.
          </Text>
        ) : null}

        {errorMessage ? (
          <View className="flex-row items-center gap-2 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-950">
            <Text className="flex-1 text-xs text-red-700 dark:text-red-300">{errorMessage}</Text>
            <Pressable accessibilityRole="button" onPress={dismissError} className="px-2 py-1">
              <Text className="text-xs font-bold text-red-700 dark:text-red-300">Dismiss</Text>
            </Pressable>
          </View>
        ) : null}

        {todosQuery.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={isDark ? '#60a5fa' : '#2563eb'} />
          </View>
        ) : (
          <FlatList
            data={visibleTodos}
            keyExtractor={(item) => item.id}
            refreshing={todosQuery.isRefetching}
            onRefresh={() => {
              void todosQuery.refetch();
            }}
            contentContainerStyle={visibleTodos.length === 0 ? { flexGrow: 1, justifyContent: 'center' } : { gap: 8, paddingBottom: 16 }}
            ListEmptyComponent={
              <Text className="text-center text-base text-slate-500 dark:text-slate-400">{emptyText}</Text>
            }
            renderItem={({ item }) => (
              <View className="flex-row items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.completed }}
                  onPress={() => handleToggle(item)}
                  className="flex-1 flex-row items-center gap-3"
                >
                  <View
                    className={`h-6 w-6 items-center justify-center rounded-md border-2 ${
                      item.completed
                        ? 'border-green-500 bg-green-500'
                        : 'border-slate-400 dark:border-slate-500'
                    }`}
                  >
                    {item.completed ? <Text className="text-xs font-bold text-white">✓</Text> : null}
                  </View>
                  <Text
                    className={`flex-1 text-base ${
                      item.completed
                        ? 'text-slate-400 line-through dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.title}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleDelete(item.id)}
                  className="px-2 py-1.5"
                  style={({ pressed }) => (pressed ? { opacity: 0.7 } : undefined)}
                >
                  <Text className="font-medium text-red-600 dark:text-red-400">Delete</Text>
                </Pressable>
              </View>
            )}
          />
        )}

        <Text className="text-center text-xs text-slate-500 dark:text-slate-400">
          Data path: users/{user.uid}/todos/{'{todoId}'} (only this signed-in user should have
          access).
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
