import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center p-6 bg-[var(--paper-2)] text-[var(--ink)]"
        >
          <div className="max-w-lg w-full p-6 rounded-2xl bg-[var(--paper)] border-2 border-[var(--lsc-red)] shadow-sm">
            <h1 className="font-display text-2xl font-extrabold text-[var(--lsc-blue)] m-0">
              Something went wrong
            </h1>
            <p className="text-sm text-[var(--muted)] mt-2 mb-4 leading-relaxed">
              The portal encountered a database or display error. Reload the page
              to continue safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--lsc-blue)] text-white text-sm font-bold cursor-pointer"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
