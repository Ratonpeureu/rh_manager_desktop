import {
  Fragment,
  InputHTMLAttributes,
  ReactElement,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
} from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Label({
  children,
  htmlFor,
  className,
}: {
  children: ReactNode
  htmlFor?: string
  className?: string
}) {
  return (
    <label htmlFor={htmlFor} className={cn('label-base', className)}>
      {children}
    </label>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn('input-base ui-input', className)} {...props} />,
)
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn('input-base ui-input resize-y min-h-[88px] py-2', className)} {...props} />
  ),
)
Textarea.displayName = 'Textarea'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'input-base ui-input appearance-none cursor-pointer pr-9',
        "bg-[url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 20 20' fill='none' stroke='%23C8A028' stroke-width='2'><path d='M6 8l4 4 4-4'/></svg>\")]",
        'bg-no-repeat bg-[right_12px_center]',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
)
Select.displayName = 'Select'

const FORM_TAGS = ['input', 'select', 'textarea']

export function Field({
  label,
  children,
  hint,
  className,
  required,
  error,
}: {
  label?: string
  children: ReactNode
  hint?: string
  className?: string
  required?: boolean
  error?: string
}) {
  const auto = useId()
  const msgId = `${auto}-msg`

  let control: ReactNode = children
  let htmlFor: string | undefined

  // On relie label ↔ champ uniquement quand l'enfant est un unique champ de formulaire / composant
  if (isValidElement(children) && children.type !== Fragment) {
    const el = children as ReactElement<any>
    const isDomNonField = typeof el.type === 'string' && !FORM_TAGS.includes(el.type)
    if (!isDomNonField) {
      htmlFor = el.props.id ?? `${auto}-ctl`
      const extra: Record<string, unknown> = { id: htmlFor }
      if (error) extra['aria-invalid'] = true
      if (error || hint) extra['aria-describedby'] = msgId
      control = cloneElement(el, extra)
    }
  }

  return (
    <div className={className}>
      {label && (
        <Label htmlFor={htmlFor}>
          {label}
          {required && <span className="text-accent-600 ml-1">*</span>}
        </Label>
      )}
      {control}
      {error ? (
        <p id={msgId} role="alert" className="mt-1.5 text-[11px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={msgId} className="mt-1.5 text-[11px] text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
    >
      <AlertTriangle size={15} className="shrink-0 mt-0.5" />
      <span className="break-words select-text">{message}</span>
    </div>
  )
}