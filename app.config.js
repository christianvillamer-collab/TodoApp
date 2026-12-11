const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_STAGING = process.env.APP_VARIANT === 'staging';

const getName = () => {
  if (IS_DEV) return 'Todo Dev';
  if (IS_STAGING) return 'Todo Staging';
  return 'Todo';
};

const getBundleId = () => {
  if (IS_DEV) return 'com.cvillamer13.todoapp.dev';
  if (IS_STAGING) return 'com.cvillamer13.todoapp.staging';
  return 'com.cvillamer13.todoapp';
};

const getGoogleServicesFile = () => {
  if (IS_DEV) return './firebase/google-services-dev.json';
  if (IS_STAGING) return './firebase/google-services-staging.json';
  return './firebase/google-services-prod.json';
};

const getGoogleServiceInfoPlist = () => {
  if (IS_DEV) return './firebase/GoogleService-Info-Dev.plist';
  if (IS_STAGING) return './firebase/GoogleService-Info-Staging.plist';
  return './firebase/GoogleService-Info-Prod.plist';
};

export default {
  expo: {
    name: getName(),
    slug: 'todo-app-cvillamer13',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: IS_DEV ? 'todoapp-dev' : IS_STAGING ? 'todoapp-staging' : 'todoapp',
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      bundleIdentifier: getBundleId(),
      googleServicesFile: getGoogleServiceInfoPlist(),
    },
    android: {
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      package: getBundleId(),
      googleServicesFile: getGoogleServicesFile(),
    },
    plugins: [
      'expo-dev-client',
      '@react-native-firebase/app',
      '@react-native-firebase/auth',
      '@react-native-firebase/messaging',
      ['expo-build-properties', { ios: { useFrameworks: 'dynamic' }, android: { kotlinVersion: '2.3.0' } }],
    ],
    extra: {
      eas: {
        projectId: '056d2a3f-b4cc-409f-9270-9513df8c6fb6',
      },
    },
    owner: 'cvillamer31s-team',
  },
};
