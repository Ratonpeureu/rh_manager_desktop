"use client"

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/tools_rh/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:shadow-focus whitespace-nowrap select-none rounded-md active:translate-y-px',
  {
    variants: {
      variant: {
        primary:
          'text-white border border-ink-900 bg-gradient-to-b from-ink-800 to-ink-900 hover:from-ink-700 hover:to-ink-800 shadow-[0_1px_0_0_rgb(15_14_10_/_0.5),inset_0_1px_0_0_rgb(255_255_255_/_0.08)]',
        accent:
          'text-ink-900 border border-accent-600 bg-gradient-to-b from-accent-200 to-accent-400 hover:from-accent-300 hover:to-accent-500 shadow-[0_1px_0_0_rgb(184_136_0_/_0.6),inset_0_1px_0_0_rgb(255_255_255_/_0.7),0_2px_6px_-1px_rgb(245_197_24_/_0.45)]',
        outline:
          'bg-white text-ink-900 hover:bg-ink-50 active:bg-ink-100 border border-ink-300 hover:border-ink-400 shadow-flat',
        ghost:
          'bg-transparent text-ink-700 hover:bg-ink-100 hover:text-ink-900 active:bg-ink-150 border border-transparent',
        danger:
          'bg-white text-danger hover:bg-red-50 active:bg-red-100 border border-ink-300 hover:border-red-300 shadow-flat',
        'danger-solid':
          'bg-gradient-to-b from-red-500 to-red-600 text-white hover:from-red-400 hover:to-red-500 border border-red-700',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-base',
        icon: 'h-10 w-10 p-0',
        'icon-sm': 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 size={14} className="animate-spin" />}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'

export { buttonVariants }
