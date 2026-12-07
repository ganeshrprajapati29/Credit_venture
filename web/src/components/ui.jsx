import { useEffect, useId, useRef, useState } from 'react'
import { Camera, CheckCircle2, Loader2, Upload, X } from 'lucide-react'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function Button({ variant = 'primary', size = 'md', loading, className, children, icon: Icon, ...rest }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap'
  const sizes = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-13 px-7 text-base' }
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    accent: 'bg-accent-500 text-white hover:bg-accent-600 shadow-sm',
    outline: 'border-[1.5px] border-brand-600 text-brand-600 hover:bg-brand-50',
    ghost: 'text-brand-600 hover:bg-brand-50',
    white: 'bg-white text-brand-700 hover:bg-brand-50 shadow-sm',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return (
    <button className={cx(base, sizes[size], variants[variant], className)} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </button>
  )
}

export function Card({ className, children, ...rest }) {
  return (
    <div className={cx('rounded-2xl border border-black/5 bg-white p-5 shadow-[0_2px_16px_rgba(15,79,60,0.06)] sm:p-6', className)} {...rest}>
      {children}
    </div>
  )
}

export function Spinner({ className }) {
  return <Loader2 className={cx('size-6 animate-spin text-brand-600', className)} />
}

export function PageLoader({ text = 'Loading…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted">
      <Spinner />
      <span className="text-sm">{text}</span>
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 text-center">
      <p className="max-w-md text-sm text-red-600">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Label({ htmlFor, children, hint }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children}
      {hint && <span className="ml-1 font-normal text-muted">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full rounded-xl border border-[#d9d3e3] bg-white px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-[#a49eae] focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-gray-50'

export function Field({ label, hint, error, help, prefix, className, ...rest }) {
  const id = useId()
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      )}
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-semibold text-muted">{prefix}</span>}
        <input id={id} className={cx(inputCls, prefix && 'pl-8', error && 'border-red-400')} {...rest} />
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : help ? <p className="mt-1 text-xs text-muted">{help}</p> : null}
    </div>
  )
}

export function TextArea({ label, error, className, ...rest }) {
  const id = useId()
  return (
    <div className={className}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <textarea id={id} rows={3} className={cx(inputCls, 'resize-y', error && 'border-red-400')} {...rest} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export function Select({ label, hint, options = [], placeholder = 'Select', error, className, value, ...rest }) {
  const id = useId()
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      )}
      <select id={id} className={cx(inputCls, 'appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9', error && 'border-red-400')} value={value ?? ''} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2366616f' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...rest}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => {
          const v = typeof o === 'string' ? o : o.value
          const l = typeof o === 'string' ? o : o.label
          return (
            <option key={v} value={v}>
              {l}
            </option>
          )
        })}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export function Check({ checked, onChange, children, className }) {
  return (
    <label className={cx('flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink/85', className)}>
      <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-brand-600" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

export function ChoiceGroup({ value, onChange, options, cols = 2 }) {
  return (
    <div className={cx('grid gap-2.5', cols === 3 ? 'grid-cols-3' : cols === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2')}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition',
            value === o.value ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#d9d3e3] bg-white hover:border-brand-500'
          )}
        >
          {o.icon && <o.icon className="size-4 shrink-0" />}
          <span className="text-center">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/** Document picker with preview. `capture` opens the camera on phones. */
export function FileDrop({ label, file, existing, onChange, capture, accept = 'image/*,application/pdf', hint }) {
  const ref = useRef(null)
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (file && file.type?.startsWith('image/')) {
      const u = URL.createObjectURL(file)
      setUrl(u)
      return () => URL.revokeObjectURL(u)
    }
    setUrl(null)
  }, [file])
  const has = file || existing
  return (
    <div>
      <Label>{label}</Label>
      <div
        className={cx(
          'relative flex min-h-28 items-center gap-3 rounded-xl border-[1.5px] border-dashed p-3 transition',
          has ? 'border-accent-500 bg-accent-50/60' : 'border-[#cfc6dc] bg-lav-50 hover:border-brand-500'
        )}
      >
        {url ? (
          <img src={url} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
        ) : (
          <div className={cx('flex size-14 shrink-0 items-center justify-center rounded-xl', has ? 'bg-accent-500 text-white' : 'bg-white text-brand-600')}>
            {has ? <CheckCircle2 className="size-6" /> : capture ? <Camera className="size-6" /> : <Upload className="size-6" />}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{file ? file.name : existing ? 'Uploaded' : capture ? 'Take a photo or upload' : 'Upload photo / PDF'}</p>
          <p className="text-xs text-muted">{hint || 'JPG, PNG or PDF · max 8 MB'}</p>
          <div className="mt-2 flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => ref.current?.click()}>
              {has ? 'Change' : 'Choose file'}
            </Button>
            {file && (
              <Button type="button" size="sm" variant="ghost" icon={X} onClick={() => onChange(null)}>
                Remove
              </Button>
            )}
          </div>
        </div>
        <input
          ref={ref}
          type="file"
          className="hidden"
          accept={accept}
          {...(capture ? { capture } : {})}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            if (f.size > 8 * 1024 * 1024) return alert('File is larger than 8 MB')
            onChange(f)
          }}
        />
      </div>
    </div>
  )
}

export function KV({ k, v, bold }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed border-black/8 py-2.5 text-sm last:border-0">
      <span className="text-muted">{k}</span>
      <span className={cx('text-right', bold ? 'font-bold' : 'font-semibold')}>{v}</span>
    </div>
  )
}

const STATUS_STYLES = {
  draft: 'bg-gray-100 text-gray-700',
  submitted: 'bg-amber-50 text-amber-700',
  under_review: 'bg-amber-50 text-amber-700',
  approved: 'bg-accent-50 text-accent-600',
  disbursed: 'bg-brand-100 text-brand-700',
  closed: 'bg-gray-100 text-gray-700',
  rejected: 'bg-red-50 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
  paid: 'bg-accent-50 text-accent-600',
  verified: 'bg-accent-50 text-accent-600',
  pending: 'bg-amber-50 text-amber-700',
  overdue: 'bg-red-50 text-red-700',
}
export function StatusChip({ status, label }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold', STATUS_STYLES[status] || 'bg-gray-100 text-gray-700')}>
      {label || String(status).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
    </span>
  )
}

export function Banner({ tone = 'info', icon: Icon, children, className }) {
  const tones = {
    info: 'bg-brand-50 text-brand-700 border-brand-100',
    warn: 'bg-amber-50 text-amber-800 border-amber-100',
    danger: 'bg-red-50 text-red-700 border-red-100',
    success: 'bg-accent-50 text-accent-600 border-accent-50',
  }
  return (
    <div className={cx('flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm', tones[tone], className)}>
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" />}
      <div>{children}</div>
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', esc)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-lg font-extrabold">{title}</h3>
          <button className="rounded-lg p-1 text-muted hover:bg-gray-100" onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
