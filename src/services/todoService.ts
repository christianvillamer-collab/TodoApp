import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from '@react-native-firebase/firestore';
import { z } from 'zod';

/**
 * Service layer between the UI/query hooks and Firestore.
 *
 * Zod validates at both edges:
 * - input is validated before a write reaches Firestore
 * - documents are validated after they are read back from Firestore
 *
 * No screen or store should import Firebase; they call the functions below.
 */

export const todoSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  completed: z.boolean(),
  ownerUid: z.string().min(1),
  createdAt: z.unknown().optional(),
  updatedAt: z.unknown().optional(),
});

export type Todo = z.infer<typeof todoSchema>;

const todoDocumentSchema = todoSchema.omit({ id: true });

const todoTitleSchema = z
  .string()
  .trim()
  .min(1, 'Todo title is required.')
  .max(200, 'Todo title must be 200 characters or fewer.');

const todoPatchSchema = z
  .object({
    title: todoTitleSchema.optional(),
    completed: z.boolean().optional(),
  })
  .refine((patch) => patch.title !== undefined || patch.completed !== undefined, {
    message: 'Nothing to update.',
  });

export type TodoPatch = z.infer<typeof todoPatchSchema>;

type TodoRequestOptions = {
  /** Demo switch used by M07 to prove optimistic rollback. */
  forceFailure?: boolean;
};

const FORCED_FAILURE_DELAY_MS = 600;

const parseWithMessage = <T>(schema: z.ZodType<T>, value: unknown, fallback: string): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? fallback);
  }
  return result.data;
};

const rejectIfForced = async (options: TodoRequestOptions) => {
  if (!options.forceFailure) return;
  // Delay so the optimistic state is visible before it rolls back.
  await new Promise((resolve) => setTimeout(resolve, FORCED_FAILURE_DELAY_MS));
  throw new Error('Simulated save failure: the server rejected this change.');
};

const todosCollection = (uid: string) => collection(getFirestore(), 'users', uid, 'todos');

const todoDoc = (uid: string, todoId: string) =>
  doc(getFirestore(), 'users', uid, 'todos', todoId);

const toTodo = (id: string, data: unknown): Todo => {
  const parsed = parseWithMessage(todoDocumentSchema, data, 'Received invalid to-do data.');
  return { id, ...parsed };
};

export const fetchTodos = async (uid: string): Promise<Todo[]> => {
  const snapshot = await getDocs(query(todosCollection(uid), orderBy('createdAt', 'desc')));
  return snapshot.docs.map((document) => toTodo(document.id, document.data()));
};

export const createTodo = async (
  uid: string,
  input: { title: string },
  options: TodoRequestOptions = {},
): Promise<Todo> => {
  const title = parseWithMessage(todoTitleSchema, input.title, 'Todo title is required.');
  await rejectIfForced(options);

  const reference = await addDoc(todosCollection(uid), {
    title,
    completed: false,
    ownerUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return todoSchema.parse({
    id: reference.id,
    title,
    completed: false,
    ownerUid: uid,
  });
};

export const updateTodo = async (
  uid: string,
  todoId: string,
  patch: TodoPatch,
  options: TodoRequestOptions = {},
): Promise<void> => {
  const parsedPatch = parseWithMessage(todoPatchSchema, patch, 'Invalid to-do update.');
  await rejectIfForced(options);

  await updateDoc(todoDoc(uid, todoId), {
    ...parsedPatch,
    updatedAt: serverTimestamp(),
  });
};

export const deleteTodo = async (
  uid: string,
  todoId: string,
  options: TodoRequestOptions = {},
): Promise<void> => {
  await rejectIfForced(options);
  await deleteDoc(todoDoc(uid, todoId));
};
