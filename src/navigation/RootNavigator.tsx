import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { HomeScreen } from '../components/HomeScreen';
import { SignInScreen } from '../components/SignInScreen';
import { SignUpScreen } from '../components/SignUpScreen';
import { useAuthSession } from '../context/AuthSessionContext';
import { useTheme } from '../context/ThemeContext';

type AuthScreen = 'sign-in' | 'sign-up';

export function RootNavigator() {
  const { user, initializing } = useAuthSession();
  const { mode, isDark } = useTheme();
  const [authScreen, setAuthScreen] = useState<AuthScreen>('sign-in');

  if (initializing) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-100 dark:bg-slate-950">
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={isDark ? '#60a5fa' : '#2563eb'} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 bg-slate-100 dark:bg-slate-950">
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        {authScreen === 'sign-in' ? (
          <SignInScreen onGoToSignUp={() => setAuthScreen('sign-up')} />
        ) : (
          <SignUpScreen onGoToSignIn={() => setAuthScreen('sign-in')} />
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-100 dark:bg-slate-950">
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <HomeScreen user={user} />
    </View>
  );
}
