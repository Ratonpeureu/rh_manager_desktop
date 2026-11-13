interface LoadingSpinnerProps {
  fullScreen?: boolean;
  message?: string;
}

export default function LoadingSpinner({ fullScreen = false, message }: LoadingSpinnerProps) {
  const containerClasses = fullScreen
    ? "h-screen flex items-center justify-center bg-paper"
    : "flex items-center justify-center min-h-screen bg-paper";

  return (
    <div className={containerClasses}>
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-accent-400/30 blur-xl animate-pulse" />
          <div className="relative w-12 h-12 rounded-full bg-white border border-ink-200 shadow-raise flex items-center justify-center">
            <div className="w-6 h-6 border-[3px] border-ink-200 border-t-accent-500 border-e-accent-500 rounded-full animate-spin" />
          </div>
        </div>
        {message && (
          <p className="text-ink-600 text-xs font-mono uppercase tracking-[0.2em] font-semibold">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}