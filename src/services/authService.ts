import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from '@react-native-firebase/auth';

export type AuthUser = NonNullable<ReturnType<typeof getAuth>['currentUser']>;

export const subscribeToAuthChanges = (onChange: (user: AuthUser | null) => void) => {
  return onAuthStateChanged(getAuth(), onChange);
};

export const signIn = async (email: string, password: string) => {
  await signInWithEmailAndPassword(getAuth(), email.trim(), password);
};

export const signUp = async (email: string, password: string) => {
  await createUserWithEmailAndPassword(getAuth(), email.trim(), password);
};

export const signOutUser = async () => {
  await signOut(getAuth());
};
