import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowDown, ArrowUp, Inbox, ListChecks, Phone, Plus, Save, Search, Trash2 } from 'lucide-react'
import { api, get, errMsg } from '../lib/api'
import { useAuth } from '../lib/auth'
import { dateTime } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Input, Modal, Pagination, Select, Spinner, Table, Textarea, Toggle, cx } from '../components/ui'

const STATUSES = ['new', 'contacted', 'converted', 'closed']
const TYPES = [
  ['text', 'Text'],
  ['tel', 'Mobile number'],
  ['email', 'Email'],
  ['number', 'Number / amount'],
  ['loanType', 'Loan type (from your loan products)'],
  ['select', 'Dropdown (your options)'],
  ['textarea', 'Long text / message'],
]

export default function Enquiries() {
  const { can } = useAuth()
  const [tab, setTab] = useState('leads')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Leads from the &ldquo;call back&rdquo; form on the website home page. You decide which fields the form shows.</p>
        <div className="flex rounded-xl bg-slate-100 p-1">
          {[
            ['leads', 'Leads', Inbox],
            ['form', 'Form builder', ListChecks],
          ].map(([k, l, Icon]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={cx('flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer', tab === k ? 'bg-white text-brand-700 shadow' : 'text-slate-500')}
            >
              <Icon className="size-4" /> {l}
            </button>
          ))}
        </div>
      </div>
      {tab === 'leads' ? <Leads canDelete={can('superadmin', 'manager')} /> : <FormBuilder canEdit={can('superadmin')} />}
    </div>
  )
}

/* ------------------------------------------------------------------ leads */

function Leads({ canDelete }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(null)

  const load = useCallback(() => {
    get('/admin/enquiries', { page, status: status === 'all' ? undefined : status, search: q || undefined })
      .then(setData)
      .catch((e) => toast.error(errMsg(e)))
  }, [page, status, q])
  useEffect(() => {
    setData(null)
    load()
  }, [load])

  const counts = data?.counts || {}
  const all = STATUSES.reduce((a, s) => a + (counts[s] || 0), 0)

  return (
    <Card>
      <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatus(s)
              setPage(1)
            }}
            className={cx('rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer', status === s ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
          >
            {s === 'all' ? 'All' : s[0].toUpperCase() + s.slice(1)} ({s === 'all' ? all : counts[s] || 0})
          </button>
        ))}
        <form
          className="relative ml-auto w-full sm:w-72"
          onSubmit={(e) => {
            e.preventDefault()
            setQ(search)
            setPage(1)
          }}
        >
          <Search className="absolute left-3.5 top-3 size-4 text-slate-400" />
          <Input className="pl-10" placeholder="Search name, mobile, city…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </form>
      </div>
      {!data ? (
        <Spinner />
      ) : data.items.length === 0 ? (
        <Empty text="No leads yet" />
      ) : (
        <>
          <Table head={['Customer', 'Loan', 'Details', 'Received', 'Status', '']}>
            {data.items.map((e) => (
              <tr key={e._id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(e)}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{e.name || '—'}</p>
                  <p className="text-xs text-slate-500">{e.mobile ? `+91 ${e.mobile}` : '—'}</p>
                </td>
                <td className="px-5 py-3 text-xs">{e.loanType || '—'}</td>
                <td className="max-w-xs px-5 py-3 text-xs text-slate-500">
                  <p className="truncate">
                    {e.answers
                      .filter((a) => !['name', 'mobile', 'loanType'].includes(a.key))
                      .map((a) => `${a.label}: ${a.value}`)
                      .join(' · ') || '—'}
                  </p>
                </td>
                <td className="px-5 py-3 text-xs text-slate-500">{dateTime(e.createdAt)}</td>
                <td className="px-5 py-3">
                  <Badge status={e.status === 'new' ? 'submitted' : e.status === 'contacted' ? 'pending' : e.status === 'converted' ? 'approved' : 'cancelled'}>{e.status[0].toUpperCase() + e.status.slice(1)}</Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  {e.mobile && (
                    <a href={`tel:+91${e.mobile}`} onClick={(ev) => ev.stopPropagation()} className="inline-flex rounded-lg p-2 text-brand-700 hover:bg-brand-50" title="Call">
                      <Phone className="size-4" />
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
      {open && <LeadModal lead={open} canDelete={canDelete} onClose={() => setOpen(null)} onChanged={load} />}
    </Card>
  )
}

function LeadModal({ lead, canDelete, onClose, onChanged }) {
  const [status, setStatus] = useState(lead.status)
  const [notes, setNotes] = useState(lead.notes || '')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await api.patch(`/admin/enquiries/${lead._id}`, { status, notes })
      toast.success('Lead updated')
      onChanged()
      onClose()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    if (!window.confirm('Delete this lead?')) return
    try {
      await api.delete(`/admin/enquiries/${lead._id}`)
      toast.success('Deleted')
      onChanged()
      onClose()
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={lead.name || 'Lead'}
      footer={
        <>
          {canDelete && (
            <Button variant="ghost" icon={Trash2} className="mr-auto text-rose-600" onClick={remove}>
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button loading={busy} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-sm">
        {lead.answers.map((a) => (
          <div key={a.key} className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-slate-500">{a.label}</dt>
            <dd className="text-right font-semibold break-words">{a.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 px-4 py-2.5">
          <dt className="text-slate-500">Received</dt>
          <dd className="text-right">{dateTime(lead.createdAt)}</dd>
        </div>
        {lead.handledBy?.name && (
          <div className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-slate-500">Last updated by</dt>
            <dd className="text-right">{lead.handledBy.name}</dd>
          </div>
        )}
      </dl>
      {lead.mobile && (
        <a href={`tel:+91${lead.mobile}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-700">
          <Phone className="size-4" /> Call +91 {lead.mobile}
        </a>
      )}
      <div className="mt-4 space-y-3">
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Notes (only visible to your team)">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Called, will apply tomorrow" />
        </Field>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ form builder */

const newField = () => ({ key: '', label: '', type: 'text', required: false, placeholder: '', options: [] })

function FormBuilder({ canEdit }) {
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    get('/admin/settings')
      .then((d) => setForm(JSON.parse(JSON.stringify(d.settings.enquiryForm || { enabled: true, fields: [] }))))
      .catch((e) => toast.error(errMsg(e)))
  }, [])

  if (!form) return <Spinner />
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setField = (i, k, v) => setForm((f) => ({ ...f, fields: f.fields.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }))
  const move = (i, d) =>
    setForm((f) => {
      const fields = [...f.fields]
      const j = i + d
      if (j < 0 || j >= fields.length) return f
      ;[fields[i], fields[j]] = [fields[j], fields[i]]
      return { ...f, fields }
    })

  const save = async () => {
    setBusy(true)
    try {
      const r = await api.put('/admin/settings', { enquiryForm: form })
      setForm(JSON.parse(JSON.stringify(r.data.data.settings.enquiryForm)))
      toast.success('Form saved – the website shows it right away')
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {!canEdit && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">Only a super admin can change the form.</p>}
        <Card title="Form on the home page" action={<Toggle checked={form.enabled !== false} onChange={(v) => set('enabled', v)} label={form.enabled !== false ? 'Shown' : 'Hidden'} />}>
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <Field label="Heading">
              <Input value={form.title || ''} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <Field label="Button text">
              <Input value={form.buttonText || ''} onChange={(e) => set('buttonText', e.target.value)} />
            </Field>
            <Field label="Sub heading" className="sm:col-span-2">
              <Input value={form.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} />
            </Field>
            <Field label="Message after submit" className="sm:col-span-2">
              <Input value={form.successMessage || ''} onChange={(e) => set('successMessage', e.target.value)} />
            </Field>
          </div>
        </Card>
        <Card
          title={`Fields (${form.fields.length})`}
          action={
            <Button size="sm" variant="outline" icon={Plus} disabled={form.fields.length >= 12} onClick={() => set('fields', [...form.fields, newField()])}>
              Add field
            </Button>
          }
        >
          <div className="space-y-3 p-5">
            {form.fields.map((f, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <Field label="Label">
                    <Input value={f.label} placeholder="e.g. City" onChange={(e) => setField(i, 'label', e.target.value)} />
                  </Field>
                  <Field label="Type">
                    <Select value={f.type} onChange={(e) => setField(i, 'type', e.target.value)}>
                      {TYPES.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="flex items-end gap-1">
                    <Button size="sm" variant="ghost" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} title="Move up" />
                    <Button size="sm" variant="ghost" icon={ArrowDown} disabled={i === form.fields.length - 1} onClick={() => move(i, 1)} title="Move down" />
                    <Button size="sm" variant="ghost" icon={Trash2} className="text-rose-600" onClick={() => set('fields', form.fields.filter((_, j) => j !== i))} title="Remove" />
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  {f.type === 'select' ? (
                    <Field label="Options (one per line)">
                      <Textarea className="min-h-20" value={(f.options || []).join('\n')} onChange={(e) => setField(i, 'options', e.target.value.split('\n'))} />
                    </Field>
                  ) : f.type === 'loanType' ? (
                    <p className="text-xs text-slate-500">Shows your active loan products (App Settings → Loan products) as a dropdown.</p>
                  ) : (
                    <Field label="Placeholder">
                      <Input value={f.placeholder || ''} onChange={(e) => setField(i, 'placeholder', e.target.value)} />
                    </Field>
                  )}
                  <div className="pb-2">
                    <Toggle checked={!!f.required} onChange={(v) => setField(i, 'required', v)} label="Required" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        {canEdit && (
          <div className="flex justify-end">
            <Button icon={Save} loading={busy} onClick={save}>
              Save form
            </Button>
          </div>
        )}
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</p>
        <Card className="p-5">
          {form.enabled === false ? (
            <p className="py-8 text-center text-sm text-slate-400">Form is hidden on the website</p>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-lg font-extrabold">{form.title}</p>
                {form.subtitle && <p className="text-sm text-slate-500">{form.subtitle}</p>}
              </div>
              {form.fields.map((f, i) => (
                <div key={i}>
                  <p className="mb-1 text-xs font-semibold text-slate-600">
                    {f.label || 'Untitled'} {f.required && <span className="text-rose-500">*</span>}
                  </p>
                  {f.type === 'textarea' ? (
                    <div className="h-16 rounded-xl border border-slate-200" />
                  ) : (
                    <div className="flex h-10 items-center rounded-xl border border-slate-200 px-3 text-xs text-slate-400">
                      {f.type === 'select' || f.type === 'loanType' ? 'Select…' : f.placeholder}
                    </div>
                  )}
                </div>
              ))}
              <div className="rounded-xl bg-brand-700 py-2.5 text-center text-sm font-bold text-white">{form.buttonText || 'Submit'}</div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
