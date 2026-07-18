import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'stable' | 'warning' | 'critical' | 'outline' | 'info';
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  let baseStyles = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";
  
  let variantStyles = "";
  switch(variant) {
    case 'default':
      variantStyles = "bg-slate-800 text-slate-200 border border-slate-700";
      break;
    case 'stable':
      variantStyles = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      break;
    case 'warning':
      variantStyles = "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      break;
    case 'critical':
      variantStyles = "bg-red-500/10 text-red-400 border border-red-500/20";
      break;
    case 'info':
      variantStyles = "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20";
      break;
    case 'outline':
      variantStyles = "text-slate-200 border border-white/10";
      break;
  }

  return (
    <span
      className={`${baseStyles} ${variantStyles} ${className || ""}`}
      {...props}
    />
  );
}

export { Badge };
