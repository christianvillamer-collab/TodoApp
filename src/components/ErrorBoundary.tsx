import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

type Props = {
  children: ReactNode;
  title?: string;
};

type State = {
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught a render error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }

    return (
      <View className="flex-1 items-center justify-center bg-slate-100 p-6 dark:bg-slate-950">
        <View className="w-full max-w-md gap-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            {this.props.title ?? 'Something went wrong'}
          </Text>
          <Text className="text-base text-slate-600 dark:text-slate-300">
            The screen hit an unexpected error. Your saved data is still in Firestore.
          </Text>
          <Text className="text-sm text-red-700 dark:text-red-400">{error.message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={this.handleReset}
            className="mt-2 items-center rounded-xl bg-blue-600 py-3 active:bg-blue-700"
          >
            <Text className="text-base font-semibold text-white">Try again</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}
