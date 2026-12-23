import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const FIREBASE_MESSAGE =
  'Firebase must stay behind the service layer. Move this import into src/services/**.';

const STORAGE_MESSAGE =
  'Use src/services/storage.ts instead of importing AsyncStorage directly.';

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'android/**',
      'ios/**',
      '.expo/**',
      'dist/**',
      'firebase/**',
      'app.config.js',
      'babel.config.js',
      'metro.config.js',
      'tailwind.config.js',
      'eslint.config.mjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // M07 boundary: no screen, store, hook, component or app root may import Firebase.
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/services/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@react-native-firebase/*'], message: FIREBASE_MESSAGE },
            { group: ['@react-native-async-storage/async-storage'], message: STORAGE_MESSAGE },
          ],
        },
      ],
    },
  },
);
