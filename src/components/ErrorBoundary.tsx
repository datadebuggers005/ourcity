import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught ErrorBoundary exception:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let parsedSummary = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
      if (parsed.error) {
        parsedSummary = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      // Keep plain error message
    }

    return (
      <div className="min-h-screen bg-[#f9f9fc] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#ffffff] rounded-2xl border border-[#eeeef0] shadow-md p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center shrink-0">
              <Icon name="error" className="text-[24px]" />
            </div>
            <div>
              <h1 className="text-[18px] font-bold text-[#1a1c1e]">Something went wrong</h1>
              <p className="text-[12px] text-[#747783]">Our City, Our Responsibility</p>
            </div>
          </div>
          <p className="text-[13px] text-[#434652] bg-[#f3f3f6] rounded-xl p-3 break-words">
            {parsedSummary}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full h-11 rounded-full bg-[#003b95] text-white text-[13px] font-semibold hover:bg-[#002768] transition-colors cursor-pointer"
          >
            Reload Application
          </button>
        </div>
      </div>
    );
  }
}
