import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export function Label({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('label-base', className)}>
      {children}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn('input-base', className)} {...props} />
  )
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn('input-base resize-y min-h-[88px] py-2', className)} {...props} />
  )
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'input-base appearance-none cursor-pointer pr-9',
        // petite chevron jaune en SVG inline
        "bg-[url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 20 20' fill='none' stroke='%23C8A028' stroke-width='2'><path d='M6 8l4 4 4-4'/></svg>\")]",
        'bg-no-repeat bg-[right_12px_center]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export function Field({
  label,
  children,
  hint,
  className,
  required,
  error,
}: {
  label?: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <Label>
          {label}
          {required && <span className="text-accent-600 ml-1">*</span>}
        </Label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[11px] text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}


export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      <AlertTriangle size={15} className="shrink-0 mt-0.5" />
      <span className="break-words">{message}</span>
    </div>
  )
}