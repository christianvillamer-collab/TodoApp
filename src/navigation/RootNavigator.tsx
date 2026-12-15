import { useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { HomeScreen } from '../components/HomeScreen';
import { SignInScreen } from '../components/SignInScreen';
import { SignUpScreen } from '../components/SignUpScreen';
import { useAuthSession } from '../context/AuthSessionContext';
import { useTheme } from '../context/ThemeContext';

type AuthScreen = 'sign-in' | 'sign-up';

export function RootNavigator() {
  const { user, initializing } = useAuthSession();
  const { mode, colors } = useTheme();
  const [authScreen, setAuthScreen] = useState<AuthScreen>('sign-in');

  if (initializing) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        {authScreen === 'sign-in' ? (
          <SignInScreen onGoToSignUp={() => setAuthScreen('sign-up')} />
        ) : (
          <SignUpScreen onGoToSignIn={() => setAuthScreen('sign-in')} />
        )}
      </>
    );
  }

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <HomeScreen user={user} />
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
