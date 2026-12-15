import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { CheckCircle2, PhoneCall } from 'lucide-react'
import { api, errorText } from '../lib/api'
import { useStore } from '../lib/store'
import { Button, Card, Field, Select, TextArea } from './ui'

/** "Get a call back" form – fields come from the admin panel (Website Leads → Form builder). */
export default function EnquiryForm({ className }) {
  const { settings, products } = useStore()
  const form = settings?.enquiryForm
  const loc = useLocation()
  const [data, setData] = useState({})
  const [hp, setHp] = useState('') // honeypot
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  if (!form || form.enabled === false || !form.fields?.length) return null

  const set = (k, v) => setData((d) => ({ ...d, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    for (const f of form.fields) {
      const v = String(data[f.key] || '').trim()
      if (f.required && !v) return toast.error(`Please enter ${f.label.toLowerCase()}`)
      if (f.type === 'tel' && v && !/^[6-9]\d{9}$/.test(v)) return toast.error(`Enter a valid 10 digit ${f.label.toLowerCase()}`)
    }
    setBusy(true)
    try {
      const r = await api.post('/app/enquiries', { data, website: hp, page: loc.pathname })
      setDone(r.data.message || form.successMessage)
      setData({})
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className={`p-5 shadow-[0_20px_50px_rgba(15,79,60,0.12)] sm:p-7 ${className || ''}`}>
      {done ? (
        <div className="py-8 text-center">
          <CheckCircle2 className="mx-auto size-14 text-accent-500" />
          <p className="mt-4 text-xl font-extrabold">Request received</p>
          <p className="mx-auto mt-2 max-w-xs text-muted">{done}</p>
          <button className="mt-6 text-sm font-bold text-brand-600 hover:underline" onClick={() => setDone(null)}>
            Submit another request
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5" noValidate>
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <PhoneCall className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold leading-tight">{form.title}</h2>
              {form.subtitle && <p className="mt-1 text-sm text-muted">{form.subtitle}</p>}
            </div>
          </div>
          {form.fields.map((f) => {
            const label = `${f.label}${f.required ? ' *' : ''}`
            const common = { label, value: data[f.key] || '', placeholder: f.placeholder || undefined }
            if (f.type === 'loanType')
              return <Select key={f.key} {...common} placeholder={f.placeholder || 'Select loan type'} options={products.map((p) => ({ value: p.key, label: p.name }))} onChange={(e) => set(f.key, e.target.value)} />
            if (f.type === 'select') return <Select key={f.key} {...common} placeholder={f.placeholder || 'Select'} options={f.options} onChange={(e) => set(f.key, e.target.value)} />
            if (f.type === 'textarea') return <TextArea key={f.key} {...common} rows={2} maxLength={1000} onChange={(e) => set(f.key, e.target.value)} />
            if (f.type === 'tel')
              return (
                <Field
                  key={f.key}
                  {...common}
                  prefix="+91"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  className="[&_input]:pl-12"
                  onChange={(e) => set(f.key, e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              )
            if (f.type === 'number') return <Field key={f.key} {...common} inputMode="numeric" onChange={(e) => set(f.key, e.target.value.replace(/[^\d]/g, '').slice(0, 12))} />
            return <Field key={f.key} {...common} type={f.type === 'email' ? 'email' : 'text'} maxLength={200} autoComplete={/name/i.test(f.key) ? 'name' : undefined} onChange={(e) => set(f.key, e.target.value)} />
          })}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden="true" />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {form.buttonText || 'Submit'}
          </Button>
          <p className="text-center text-[11px] text-muted">By submitting you agree to be contacted by Credit Ventures about your loan enquiry.</p>
        </form>
      )}
    </Card>
  )
}
