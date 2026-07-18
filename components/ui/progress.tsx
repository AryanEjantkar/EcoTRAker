import * as React from "react";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  indicatorClassName?: string;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value = 0, indicatorClassName, ...props }, ref) => {
    // Dynamic color based on value if no class is overridden
    const getIndicatorColor = (val: number) => {
      if (val >= 85) return 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]';
      if (val >= 70) return 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]';
      return 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]';
    };

    return (
      <div
        ref={ref}
        className={`relative h-2 w-full overflow-hidden rounded-full bg-slate-800 border border-white/5 ${className || ""}`}
        {...props}
      >
        <div
          className={`h-full w-full flex-1 transition-all duration-500 ${indicatorClassName || getIndicatorColor(value)}`}
          style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
        />
      </div>
    );
  }
);
Progress.displayName = "Progress";

export { Progress };
