import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { signUp } from '../services/authService';
import { getAuthErrorMessage } from '../utils/firebaseErrors';

type Props = {
  onGoToSignIn: () => void;
};

export function SignUpScreen({ onGoToSignIn }: Props) {
  const { isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await signUp(email, password);
    } catch (e) {
      setError(getAuthErrorMessage(e, 'Sign up failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-center bg-slate-100 px-6 dark:bg-slate-950"
    >
      <View className="gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Text className="text-3xl font-bold text-slate-900 dark:text-slate-50">Create account</Text>
        <Text className="mb-2 text-base text-slate-500 dark:text-slate-400">
          Sign up to start your private to-do list.
        </Text>

        <TextInput
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="Email"
          placeholderTextColor={isDark ? '#94a3b8' : '#9ca3af'}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          accessibilityLabel="Password"
          placeholder="Password (min 6 characters)"
          placeholderTextColor={isDark ? '#94a3b8' : '#9ca3af'}
          secureTextEntry
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          accessibilityLabel="Confirm password"
          placeholder="Confirm password"
          placeholderTextColor={isDark ? '#94a3b8' : '#9ca3af'}
          secureTextEntry
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {error ? <Text className="text-sm text-red-600 dark:text-red-400">{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={handleSignUp}
          className={`mt-1 items-center rounded-xl py-3.5 ${loading ? 'bg-green-400' : 'bg-green-600 active:bg-green-700'}`}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-base font-semibold text-white">Create account</Text>}
        </Pressable>

        <Pressable accessibilityRole="button" onPress={onGoToSignIn} className="items-center py-2">
          <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">
            Already have an account? Sign in
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
