import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Food Rush ErrorBoundary caught:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = window.location.pathname;
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#13112B] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#1E1B4B] border-2 border-[#FB7185]/60 rounded-3xl p-6 text-center shadow-2xl">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#450A0A] border border-[#FCA5A5]/40 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-[#FB7185]" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-2xl mb-2">Pit Stop Required</h1>
            <p className="text-sm text-slate-300 mb-4">
              Something interrupted the race session. Reload to return cleanly to the main menu.
            </p>
            <div className="bg-[#0F172A] border border-white/10 rounded-xl p-3 text-xs text-rose-200 font-mono break-words mb-5 text-left">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full py-3 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] font-display font-bold text-base shadow-[0_4px_0_#B45309] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Return to Main Menu</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
