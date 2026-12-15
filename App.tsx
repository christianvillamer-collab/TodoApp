import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthSessionProvider } from './src/context/AuthSessionContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { RootNavigator } from './src/navigation/RootNavigator';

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
