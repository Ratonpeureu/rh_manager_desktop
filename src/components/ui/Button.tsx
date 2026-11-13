import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:shadow-focus whitespace-nowrap select-none rounded-md active:translate-y-px',
  {
    variants: {
      variant: {
        primary:
          'text-white border border-ink-900 bg-gradient-to-b from-ink-800 to-ink-900 hover:from-ink-700 hover:to-ink-800 shadow-[0_1px_0_0_rgb(15_14_10_/_0.5),inset_0_1px_0_0_rgb(255_255_255_/_0.08)]',
        accent:
          'text-ink-900 border border-accent-600 bg-gradient-to-b from-accent-300 to-accent-400 hover:from-accent-400 hover:to-accent-500 shadow-[0_1px_0_0_rgb(184_136_0_/_0.6),inset_0_1px_0_0_rgb(255_255_255_/_0.7),0_2px_6px_-1px_rgb(245_197_24_/_0.45)] hover:shadow-[0_1px_0_0_rgb(184_136_0_/_0.6),inset_0_1px_0_0_rgb(255_255_255_/_0.6),0_4px_12px_-2px_rgb(245_197_24_/_0.6)]',
        outline:
          'bg-white text-ink-900 hover:bg-ink-50 active:bg-ink-100 border border-ink-300 hover:border-ink-400 shadow-flat',
        ghost:
          'bg-transparent text-ink-700 hover:bg-ink-100 hover:text-ink-900 active:bg-ink-150 border border-transparent',
        link: 'bg-transparent text-ink-900 hover:text-accent-700 border-b-2 border-dashed border-ink-300 hover:border-accent-500 rounded-none px-0 py-0 h-auto',
        danger:
          'bg-white text-red-700 hover:bg-red-50 active:bg-red-100 border border-red-200 hover:border-red-300 shadow-flat',
        'danger-solid':
          'bg-gradient-to-b from-red-500 to-red-600 text-white hover:from-red-400 hover:to-red-500 border border-red-700 shadow-[0_1px_0_0_rgb(127_29_29_/_0.5),inset_0_1px_0_0_rgb(255_255_255_/_0.15)]',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-base',
        icon: 'h-10 w-10 p-0',
        'icon-sm': 'h-8 w-8 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

/** Classes « crochets » ciblées par desktop.css (densité desktop, sans effet sur le web). */
const SIZE_HOOK: Record<string, string> = {
  sm: 'ui-btn-sm',
  md: 'ui-btn-md',
  lg: 'ui-btn-lg',
  icon: 'ui-btn-icon',
  'icon-sm': 'ui-btn-icon-sm',
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  asChild?: boolean
  /** Indication de raccourci clavier affichée dans le bouton, ex. "Ctrl+S" */
  shortcut?: string
}

function cn(...parts: Array<string | undefined | false | null>) {
  return parts.filter(Boolean).join(' ')
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, asChild, shortcut, children, disabled, ...props }, ref) => {
    const classes = cn(
      buttonVariants({ variant, size }),
      'ui-btn',
      SIZE_HOOK[size ?? 'md'],
      className,
    )

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<any>
      return React.cloneElement(child, {
        className: cn(classes, child.props.className),
        ...props,
      })
    }

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 size={14} className="animate-spin" aria-hidden />}
        {children}
        {shortcut && !loading && (
          <kbd className="ms-1 rounded border border-black/10 bg-black/5 px-1 py-px font-mono text-[10px] font-medium opacity-70">
            {shortcut}
          </kbd>
        )}
      </button>
    )
  },
)
Button.displayName = 'Button'

export { buttonVariants }