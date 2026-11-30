import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Kuch galat ho gaya',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('BusinessOne ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-white text-slate-900 text-center">
          <div className="max-w-md w-full rounded-2xl border-2 border-red-200 bg-red-50 p-6">
            <h1 className="text-heading text-red-700 mb-2">Kuch galat ho gaya</h1>
            <p className="text-base text-slate-700 mb-6">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-xl bg-navy text-white font-semibold px-6 py-3"
            >
              App Dobara Chalayein (Reload)
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
