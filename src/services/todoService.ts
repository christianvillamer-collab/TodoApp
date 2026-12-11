import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from '@react-native-firebase/firestore';

export type Todo = {
  id: string;
  title: string;
  completed: boolean;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

const todosCollection = (uid: string) => collection(getFirestore(), 'users', uid, 'todos');
const todoDoc = (uid: string, todoId: string) => doc(getFirestore(), 'users', uid, 'todos', todoId);

export const subscribeToTodos = (
  uid: string,
  onChange: (todos: Todo[]) => void,
  onError: (error: Error) => void,
) => {
  const q = query(todosCollection(uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const todos = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Todo, 'id'>),
      }));
      onChange(todos);
    },
    (error) => onError(error as Error),
  );
};

export const addTodo = async (uid: string, title: string) => {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Todo title is required.');
  }

  await addDoc(todosCollection(uid), {
    title: trimmed,
    completed: false,
    ownerUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const toggleTodo = async (uid: string, todo: Todo) => {
  await updateDoc(todoDoc(uid, todo.id), {
    completed: !todo.completed,
    updatedAt: serverTimestamp(),
  });
};

export const deleteTodo = async (uid: string, todoId: string) => {
  await deleteDoc(todoDoc(uid, todoId));
};
