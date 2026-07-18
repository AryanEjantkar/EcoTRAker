import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'destructive' | 'ghost' | 'glow' | 'accent';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    let baseStyles = "inline-flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:pointer-events-none disabled:opacity-50 cursor-pointer";
    
    let variantStyles = "";
    switch(variant) {
      case 'default':
        variantStyles = "bg-teal-600 text-white hover:bg-teal-500 shadow-md shadow-teal-900/20";
        break;
      case 'glow':
        variantStyles = "bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] shadow-md";
        break;
      case 'accent':
        variantStyles = "bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 hover:shadow-[0_0_15px_rgba(6,182,212,0.5)] shadow-md";
        break;
      case 'outline':
        variantStyles = "border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white";
        break;
      case 'destructive':
        variantStyles = "bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/25";
        break;
      case 'ghost':
        variantStyles = "text-slate-400 hover:bg-white/5 hover:text-white";
        break;
    }

    let sizeStyles = "";
    switch(size) {
      case 'default':
        sizeStyles = "h-10 px-4 py-2";
        break;
      case 'sm':
        sizeStyles = "h-8 px-3 text-xs rounded-md";
        break;
      case 'lg':
        sizeStyles = "h-12 px-8 rounded-lg text-base";
        break;
      case 'icon':
        sizeStyles = "h-10 w-10 p-0";
        break;
    }

    return (
      <button
        className={`${baseStyles} ${variantStyles} ${sizeStyles} ${className || ""}`}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
