import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected UI rendering errors without exposing internal stack traces.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleResetLocalWorkspace = () => {
    try {
      localStorage.removeItem('sankalp_app_state_v2');
      localStorage.removeItem('sankalp_app_session_auth');
      localStorage.removeItem('sankalp_auth_lockout_v1');
      sessionStorage.removeItem('sankalp_web_session_auth');
    } catch {
      // Ignore storage error
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#EEF0FA] dark:bg-[#0E0C1D] p-6 text-center">
          <div className="max-w-md rounded-2xl bg-white dark:bg-[#191635] p-6 shadow-xl border border-[#E6E8F6] dark:border-[#342E66]">
            <h1 className="text-base font-bold text-[#1B1740] dark:text-white">
              Something went wrong
            </h1>
            <p className="text-xs text-[#5B577D] dark:text-[#B8B3DC] mt-2">
              SANKALP encountered an unexpected display error. Reload first, or reset corrupted local
              storage if the issue persists.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
              >
                Reload SANKALP
              </button>
              <button
                type="button"
                onClick={this.handleResetLocalWorkspace}
                className="px-4 py-2 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold cursor-pointer"
              >
                Reset Local Data
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
