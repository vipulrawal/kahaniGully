import React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Something unexpected happened.",
    };
  }

  componentDidCatch(error: Error) {
    console.error("KahaniGully ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F6F2] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#131B31] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-xl font-display font-bold">Story pause!</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              We ran into a quick hiccup loading this screen. Your saved bedtime progress is safe.
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-words bg-slate-100 dark:bg-slate-900/70 p-3 rounded-lg">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition-colors"
            >
              Reload KahaniGully
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
