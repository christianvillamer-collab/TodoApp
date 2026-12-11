import { useEffect, useState } from 'react';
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
import { signOutUser, type AuthUser } from '../services/authService';
import { addTodo, deleteTodo, subscribeToTodos, toggleTodo, type Todo } from '../services/todoService';

type Props = {
  user: AuthUser;
};

export function HomeScreen({ user }: Props) {
  const [title, setTitle] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToTodos(
      user.uid,
      (nextTodos) => {
        setTodos(nextTodos);
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [user.uid]);

  const handleAdd = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);
    try {
      await addTodo(user.uid, trimmed);
      setTitle('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add todo.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (todo: Todo) => {
    setError(null);
    try {
      await toggleTodo(user.uid, todo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update todo.');
    }
  };

  const handleDelete = async (todoId: string) => {
    setError(null);
    try {
      await deleteTodo(user.uid, todoId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete todo.');
    }
  };

  const handleSignOut = async () => {
    setError(null);
    try {
      await signOutUser();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign out.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>My To-Dos</Text>
            <Text style={styles.subtitle}>Signed in as {user.email ?? user.uid}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={handleSignOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="New todo"
            placeholder="Add a todo..."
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
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed, saving && styles.disabled]}
          >
            <Text style={styles.addButtonText}>{saving ? '...' : 'Add'}</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator />
          </View>
        ) : (
          <FlatList
            data={todos}
            keyExtractor={(item) => item.id}
            contentContainerStyle={todos.length === 0 ? styles.emptyContainer : styles.list}
            ListEmptyComponent={<Text style={styles.emptyText}>No todos yet. Add your first one.</Text>}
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
                  <Text style={[styles.todoTitle, item.completed && styles.todoTitleDone]}>{item.title}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => handleDelete(item.id)} style={styles.deleteButton}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            )}
          />
        )}

        <Text style={styles.hint}>Data path: users/{user.uid}/todos/{'{todoId}'} (only this signed-in user should have access).</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f6f7fb' },
  container: { flex: 1, padding: 20, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  headerText: { flex: 1 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827' },
  subtitle: { marginTop: 4, fontSize: 14, color: '#6b7280' },
  signOutButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#fee2e2' },
  signOutText: { color: '#b91c1c', fontWeight: '600' },
  composer: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  addButton: { backgroundColor: '#2563eb', borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  addButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  pressed: { opacity: 0.9 },
  disabled: { opacity: 0.7 },
  error: { color: '#dc2626', fontSize: 14 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { gap: 8, paddingBottom: 16 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  emptyText: { textAlign: 'center', color: '#6b7280', fontSize: 15 },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  todoMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  todoTitle: { flex: 1, fontSize: 16, color: '#1f2937' },
  todoTitleDone: { textDecorationLine: 'line-through', color: '#9ca3af' },
  deleteButton: { paddingHorizontal: 8, paddingVertical: 6 },
  deleteText: { color: '#dc2626', fontWeight: '500' },
  hint: { fontSize: 12, color: '#6b7280', textAlign: 'center' },
});
