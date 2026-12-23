import './global.css';

import { cssInterop } from 'nativewind';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthSessionProvider } from './src/context/AuthSessionContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { RootNavigator } from './src/navigation/RootNavigator';

cssInterop(SafeAreaView, { className: 'style' });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
    mutations: {
      // Mutations are optimistic; retrying one would hide rollback, so turn it off.
      retry: 0,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthSessionProvider>
          <ErrorBoundary>
            <RootNavigator />
          </ErrorBoundary>
        </AuthSessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
