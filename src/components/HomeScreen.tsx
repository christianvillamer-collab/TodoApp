import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCreateTodo,
  useDeleteTodo,
  useTodosQuery,
  useUpdateTodo,
} from '../api/todoQueries';
import { useTheme, type ThemeColors } from '../context/ThemeContext';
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
  const { colors, mode, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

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
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>My To-Dos</Text>
            <Text style={styles.subtitle}>Signed in as {user.email ?? user.uid}</Text>
            {saving ? <Text style={styles.savingText}>Saving…</Text> : null}
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              onPress={toggleTheme}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryButtonText}>{mode === 'dark' ? 'Light' : 'Dark'}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleSignOut}
              style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}
            >
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="New todo"
            placeholder="Add a todo..."
            placeholderTextColor={colors.mutedText}
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleAdd}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.pressed,
              saving && styles.disabled,
            ]}
          >
            <Text style={styles.addButtonText}>{saving ? '...' : 'Add'}</Text>
          </Pressable>
        </View>

        <View style={styles.toolbar}>
          <View style={styles.filters}>
            {FILTERS.map((option) => {
              const active = filter === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilter(option.value)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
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
            style={[styles.failToggle, failNextSave && styles.failToggleActive]}
          >
            <View style={[styles.failDot, failNextSave && styles.failDotActive]} />
            <Text style={[styles.failText, failNextSave && styles.failTextActive]}>
              Fail next save
            </Text>
          </Pressable>
        </View>

        {failNextSave ? (
          <Text style={styles.warning}>
            Demo armed: the next add, toggle, or delete will be rejected and rolled back.
          </Text>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable accessibilityRole="button" onPress={dismissError} style={styles.dismissButton}>
              <Text style={styles.dismissText}>Dismiss</Text>
            </Pressable>
          </View>
        ) : null}

        {todosQuery.isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={visibleTodos}
            keyExtractor={(item) => item.id}
            refreshing={todosQuery.isRefetching}
            onRefresh={() => {
              void todosQuery.refetch();
            }}
            contentContainerStyle={
              visibleTodos.length === 0 ? styles.emptyContainer : styles.list
            }
            ListEmptyComponent={<Text style={styles.emptyText}>{emptyText}</Text>}
            renderItem={({ item }) => (
              <View style={styles.todoRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.completed }}
                  onPress={() => handleToggle(item)}
                  style={styles.todoMain}
                >
                  <View style={[styles.checkbox, item.completed && styles.checkboxChecked]}>
                    {item.completed ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <Text style={[styles.todoTitle, item.completed && styles.todoTitleDone]}>
                    {item.title}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleDelete(item.id)}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            )}
          />
        )}

        <Text style={styles.hint}>
          Data path: users/{user.uid}/todos/{'{todoId}'} (only this signed-in user should have
          access).
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1, padding: 20, gap: 12 },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    headerText: { flex: 1 },
    headerActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    subtitle: { marginTop: 4, fontSize: 14, color: colors.mutedText },
    savingText: { marginTop: 4, fontSize: 13, color: colors.primary },
    secondaryButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    secondaryButtonText: { color: colors.text, fontWeight: '600' },
    signOutButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.dangerSurface,
    },
    signOutText: { color: colors.danger, fontWeight: '600' },
    composer: { flexDirection: 'row', gap: 8 },
    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.surface,
    },
    addButton: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 18,
      justifyContent: 'center',
    },
    addButtonText: { color: colors.onPrimary, fontWeight: '600', fontSize: 16 },
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
    },
    filters: { flexDirection: 'row', gap: 6 },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    filterText: { fontSize: 13, color: colors.mutedText, fontWeight: '600' },
    filterTextActive: { color: colors.onPrimary },
    failToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    failToggleActive: { borderColor: colors.danger, backgroundColor: colors.dangerSurface },
    failDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.border,
    },
    failDotActive: { backgroundColor: colors.danger },
    failText: { fontSize: 13, color: colors.mutedText, fontWeight: '600' },
    failTextActive: { color: colors.danger },
    warning: {
      fontSize: 13,
      color: colors.warningText,
      backgroundColor: colors.warningSurface,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 8,
      backgroundColor: colors.dangerSurface,
    },
    errorText: { flex: 1, color: colors.danger, fontSize: 13 },
    dismissButton: { paddingHorizontal: 8, paddingVertical: 4 },
    dismissText: { color: colors.danger, fontWeight: '700', fontSize: 13 },
    pressed: { opacity: 0.9 },
    disabled: { opacity: 0.7 },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    list: { gap: 8, paddingBottom: 16 },
    emptyContainer: { flexGrow: 1, justifyContent: 'center' },
    emptyText: { textAlign: 'center', color: colors.mutedText, fontSize: 15 },
    todoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 12,
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    todoMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: colors.mutedText,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxChecked: { backgroundColor: colors.success, borderColor: colors.success },
    checkmark: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
    todoTitle: { flex: 1, fontSize: 16, color: colors.text },
    todoTitleDone: {
      textDecorationLine: 'line-through',
      color: colors.mutedText,
    },
    deleteButton: { paddingHorizontal: 8, paddingVertical: 6 },
    deleteText: { color: colors.danger, fontWeight: '500' },
    hint: { fontSize: 12, color: colors.mutedText, textAlign: 'center' },
  });
