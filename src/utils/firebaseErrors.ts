export const getAuthErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code?: string }).code);
    switch (code) {
      case 'auth/invalid-email':
        return 'Enter a valid email address.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email or password.';
      case 'auth/email-already-in-use':
        return 'An account already exists for this email.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Try again later.';
      default:
        return `${fallback} (${code}).`;
    }
  }
  return fallback;
};

export const getFirestoreErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code?: string }).code);
    switch (code) {
      case 'firestore/permission-denied':
        return 'You do not have permission to change this to-do.';
      case 'firestore/unavailable':
        return 'The server is unreachable. Check your connection and try again.';
      default:
        break;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};
