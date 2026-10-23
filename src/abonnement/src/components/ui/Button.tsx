import React, { ReactNode, ButtonHTMLAttributes, forwardRef } from 'react';

import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'dark';
type Size = 'sm' | 'md' | 'lg';
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}
const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-xl'
};
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
{
  variant = 'primary',
  size = 'md',
  loading,
  leftIcon,
  rightIcon,
  fullWidth,
  className,
  children,
  disabled,
  style,
  ...rest
},
ref)
{
  const base = cn(
    'relative inline-flex items-center justify-center font-semibold whitespace-nowrap select-none',
    'transition-all duration-150 active:translate-y-px',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0',
    SIZES[size],
    fullWidth && 'w-full'
  );
  let variantCls = '';
  let inlineStyle: React.CSSProperties | undefined = style;
  switch (variant) {
    case 'accent':
      variantCls =
      'text-ink-900 border border-accent-600 hover:brightness-[1.03]';
      inlineStyle = {
        ...style,
        background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
        boxShadow:
        '0 1px 0 rgba(184,136,0,0.4), inset 0 1px 0 rgba(255,255,255,0.6), 0 6px 14px -4px rgba(245,197,24,0.45)'
      };
      break;
    case 'primary':
      variantCls = 'bg-ink-900 text-white hover:bg-ink-800 shadow-raise';
      break;
    case 'dark':
      variantCls =
      'bg-ink-800 text-white border border-ink-900 hover:bg-ink-900 shadow-raise';
      break;
    case 'outline':
      variantCls =
      'bg-white border border-ink-200 text-ink-800 hover:border-ink-300 hover:bg-ink-50 shadow-flat';
      break;
    case 'ghost':
      variantCls =
      'bg-transparent text-ink-700 hover:bg-ink-100 hover:text-ink-900';
      break;
    case 'danger':
      variantCls = 'bg-red-600 text-white hover:bg-red-700 shadow-raise';
      break;
  }
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(base, variantCls, className)}
      style={inlineStyle}
      {...rest}>
      
      {loading ? <Loader2 className="w-4 h-4 animate-spin-slow" /> : leftIcon}
      <span className="truncate">{children}</span>
      {!loading && rightIcon}
    </button>);

});