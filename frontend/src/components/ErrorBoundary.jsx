import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="retro-card p-6 bg-white border border-rose-300 max-w-xl mx-auto my-8 shadow-sm">
          <div className="flex items-center gap-3 text-rose-600 mb-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h3 className="font-bold text-sm">Something went wrong in this section</h3>
          </div>
          <p className="text-xs text-neutral-600 mb-4 font-mono bg-rose-50 p-3 rounded border border-rose-200 break-words">
            {this.state.error?.message || "An unexpected rendering error occurred."}
          </p>
          <button
            onClick={this.handleReset}
            className="retro-button px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry Section
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
