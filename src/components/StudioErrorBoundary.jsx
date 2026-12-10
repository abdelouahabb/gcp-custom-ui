import React from 'react';
import { AlertTriangle, RefreshCw, LayoutDashboard } from 'lucide-react';

export default class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    if (typeof console !== 'undefined' && console.error) {
      console.error(
        `[StudioErrorBoundary] Error in studio "${this.props.studioTitle || 'Workspace'}":`,
        error,
        errorInfo
      );
    }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({
        hasError: false,
        error: null,
      });
    }
  }

  handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      retryCount: prev.retryCount + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      const studioLabel = this.props.studioTitle || 'Active Studio';
      const errMsg =
        this.state.error?.message ||
        String(this.state.error || 'Unexpected studio rendering failure');
      return (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-900/70 bg-white dark:bg-[#0e121b] p-6 shadow-sm space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {studioLabel} encountered an isolated runtime error
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Your global navigation rail, project switcher, and live cloud session remain active. Retry mounting this studio or return to Project Overview.
              </p>
            </div>
          </div>

          <pre className="p-3 rounded-lg bg-zinc-950 text-red-300 border border-zinc-800 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap break-words max-h-40">
            {errMsg}
          </pre>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Studio</span>
            </button>
            {typeof this.props.onReturnOverview === 'function' && (
              <button
                type="button"
                onClick={this.props.onReturnOverview}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-[#171d2b] dark:hover:bg-[#1f2738] text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-[#2a3348] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-500" />
                <span>Return to Overview</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <React.Fragment key={this.state.retryCount}>
        {this.props.children}
      </React.Fragment>
    );
  }
}
