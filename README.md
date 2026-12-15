# TodoApp (Full-Stack To-Do App)

A React Native Todo app built for the training curriculum. It uses a development build (Expo dev client) with React Native Firebase for email/password authentication and per-user Firestore data, plus TanStack Query, Zustand and React Context for state.

## What this app includes

- Email/password **sign up**, **sign in**, and **sign out** (Firebase Auth)
- Per-user todo list stored in Firestore (`users/{uid}/todos/{todoId}`)
- Optimistic create/toggle/delete with automatic rollback on failure
- One-shot **Fail next save** switch to demo the rollback path
- Persisted theme (light/dark) and to-do filter (`all` / `active` / `completed`)
- Error boundary around the app with a retry fallback
- Firestore security rules that allow users to read/write only their own todos
- Dev / Staging / Prod app variants (bundle ID, app name, Firebase config)

## Tech stack

- Expo SDK 58 + React Native 0.88.2
- React 19 / TypeScript
- `expo-dev-client` (development build; not Expo Go)
- React Native Firebase: `app`, `auth`, `firestore`, `messaging`
- `@tanstack/react-query` (server state), `zustand` (client state), `zod` (service-edge validation)
- `@react-native-async-storage/async-storage` (persistence, wrapped by the service layer)
- ESLint + typescript-eslint (with an import-boundary rule for Firebase)
- EAS Build profiles (`development`, `staging`, `production`)

## Project structure

```text
.
├── App.tsx                # Providers: QueryClient, Theme, AuthSession, ErrorBoundary
├── app.config.js          # Expo config + APP_VARIANT (dev/staging/prod)
├── eas.json               # EAS build profiles
├── eslint.config.mjs      # Lint rules, including the Firebase import boundary
├── firestore.rules        # Firestore security rules (publish to Firebase Console)
├── firebase/              # LOCAL ONLY (gitignored) - Firebase config files
├── src/
│   ├── api/               # TanStack Query hooks (todos: query + optimistic mutations)
│   ├── components/        # UI screens + ErrorBoundary
│   ├── context/           # AuthSessionContext + ThemeContext
│   ├── navigation/        # Auth gate / routing (RootNavigator)
│   ├── services/          # Firebase/Auth/Firestore/storage wrappers + Zod schemas
│   ├── store/             # Zustand client state (filter, fail-next-save switch)
│   └── utils/             # Shared helpers (error mapping)
└── assets/
```

## State architecture

State has exactly three homes:

| Home | Owns | Examples |
|---|---|---|
| Zustand | Client state | to-do filter, one-shot fail switch (persisted filter) |
| React Context | App-wide session/settings | auth session, light/dark theme |
| TanStack Query | Server state | Firestore todo cache, mutations, retries, invalidation |

No screen or store imports Firebase. Only `src/services/**` may, and `npm run lint` fails the build if that boundary is crossed. AsyncStorage has the same rule: use `src/services/storage.ts`.

## Prerequisites

- Node.js 24 LTS
- npm
- Xcode (iOS) / Android Studio + Android emulator (Android)
- Expo CLI via `npx expo ...`
- EAS CLI (for cloud builds): `npm install -g eas-cli`
- A Firebase project with iOS/Android apps configured for this app

## Firebase setup (required)

### 1) Create local Firebase config files (do not commit)

This repo is public, so Firebase config files are **not committed**. Place your own files locally in `firebase/`:

```text
firebase/
  google-services-dev.json
  google-services-staging.json
  google-services-prod.json
  GoogleService-Info-Dev.plist
  GoogleService-Info-Staging.plist
  GoogleService-Info-Prod.plist
```

`app.config.js` selects the correct file based on `APP_VARIANT`.

> Do not commit `firebase/`, service account JSON files, or any private keys.

### 2) Enable Firebase products

In Firebase Console:

1. **Authentication → Sign-in method**: enable **Email/Password**.
2. **Firestore Database**: create a Firestore database (Native mode).
3. **Firestore Database → Rules**: publish the rules from [`firestore.rules`](./firestore.rules).

Current rules (per-user access only):

```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/todos/{todoId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Environment variants

`APP_VARIANT` controls app identity and Firebase config selection:

| Variant | `APP_VARIANT` | App name | Bundle ID / Package |
|---|---|---|---|
| Development | `development` | Todo Dev | `com.cvillamer13.todoapp.dev` |
| Staging | `staging` | Todo Staging | `com.cvillamer13.todoapp.staging` |
| Production | `production` (or default) | Todo | `com.cvillamer13.todoapp` |

## Install

```bash
npm install
```

## Run locally (development build)

This project uses native Firebase modules, so use a **development build** (not Expo Go).

### 1) Start Metro (JS-only changes)

```bash
npx expo start --dev-client
```

Open the installed dev build on your iOS simulator/device or Android emulator/device and connect to Metro.

### 2) Build/run a dev client locally (native/config changes)

If you changed native dependencies/config (Firebase setup, plugins, app.config native fields, etc.), rebuild the native app.

Use a disposable prebuild copy (do not run `prebuild --clean` in the main repo):

```bash
SRC="/path/to/TodoApp"
rm -rf /tmp/todoapp-dev
cp -R "$SRC" /tmp/todoapp-dev
cd /tmp/todoapp-dev

APP_VARIANT=development npx expo prebuild --clean
npx expo run:ios      # or: npx expo run:android
```

After the dev client is installed, go back to the main repo for normal JS development:

```bash
cd /path/to/TodoApp
npx expo start --dev-client
```

## EAS cloud builds (optional)

EAS profiles are configured in `eas.json`.

```bash
eas login
eas build --profile development --platform android
eas build --profile development --platform ios
```

For staging/production:

```bash
eas build --profile staging --platform all
eas build --profile production --platform all
```

**Note:** Because `firebase/` is gitignored, EAS cloud builds will not include local Firebase config files by default. Provide the required config files securely (for example via EAS file/environment secrets) before running cloud builds. Do not commit secrets to the repo.

## Data model

Todos are stored per user:

```text
users/{uid}/todos/{todoId}
  title: string
  completed: boolean
  ownerUid: string
  createdAt: serverTimestamp()
  updatedAt: serverTimestamp()
```

The app reads/writes only the signed-in user's `users/{uid}/todos` collection.

## Quality checks

```bash
npm run lint       # ESLint, including the Firebase import boundary
npm run typecheck  # tsc --noEmit
```

To prove the boundary rule works, temporarily add this to a file outside `src/services/`
(for example `App.tsx` or `src/store/uiStore.ts`):

```ts
import { getFirestore } from '@react-native-firebase/firestore';
```

`npm run lint` must fail with a `no-restricted-imports` error. Remove the import and lint passes again.

## Demo the optimistic rollback

1. Sign in and load the list.
2. Arm **Fail next save** in the toolbar.
3. Add a todo, or toggle/delete one.
4. The list updates immediately (optimistic), then the item snaps back after the forced failure.
5. A red error banner shows the simulated failure. The switch disarms itself so the next action succeeds.

## Troubleshooting

- **`auth/operation-not-allowed` on sign up/sign in**: enable Email/Password in Firebase Console → Authentication → Sign-in method.
- **Add todo hangs / permission or missing Firestore errors**: make sure Firestore Database is created and `firestore.rules` are published.
- **Firebase native config errors / wrong app**: confirm the local `firebase/` files match the app bundle ID/package for the selected `APP_VARIANT`, then rebuild.
- **Native module/config changes not reflected**: rebuild the dev client (prebuild + run). JS-only changes only need Metro reload.
- **Android emulator cannot reach Metro**: run `adb reverse tcp:8081 tcp:8081`.
- **`REVERSED_CLIENT_ID` warning**: expected unless you configure Google Sign-In; email/password auth does not need it.
