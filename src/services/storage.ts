import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small wrapper around AsyncStorage so stores and contexts never touch the
 * storage package directly. Keeping it behind `services/` means the M07
 * import-boundary rule can enforce it the same way it enforces Firebase.
 */
export const storage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};
