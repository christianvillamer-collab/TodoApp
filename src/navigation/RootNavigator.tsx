import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet } from 'react-native';
import { HomeScreen } from '../components/HomeScreen';
import { SignInScreen } from '../components/SignInScreen';
import { SignUpScreen } from '../components/SignUpScreen';
import { subscribeToAuthChanges, type AuthUser } from '../services/authService';

type AuthScreen = 'sign-in' | 'sign-up';

export function RootNavigator() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authScreen, setAuthScreen] = useState<AuthScreen>('sign-in');

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      setUser(nextUser);
      setInitializing(false);
    });

    return unsubscribe;
  }, []);

  if (initializing) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return authScreen === 'sign-in' ? (
      <SignInScreen onGoToSignUp={() => setAuthScreen('sign-up')} />
    ) : (
      <SignUpScreen onGoToSignIn={() => setAuthScreen('sign-in')} />
    );
  }

  return <HomeScreen user={user} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f6f7fb',
  },
});
