import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowRight, Bell, CheckCircle2, ChevronLeft, ChevronRight, FileText, Hourglass, Info, LayoutDashboard, LogOut, User, XCircle } from 'lucide-react'
import { api, errorText } from '../lib/api'
import { useStore } from '../lib/store'
import { DEFAULT_STEPS, RX, STEP_LABELS } from '../lib/constants'
import { date, dateTime, inr, tenure, titleCase } from '../lib/format'
import { productIcon } from '../components/Layout'
import { EmiPayModal, FeeModal, Kfs, KfsModal, StatusPill, Tracker, loanStatusLabel } from '../components/LoanBits'
import { Banner, Button, Card, ErrorBox, Field, KV, PageLoader, StatusChip, cx } from '../components/ui'

/* ------------------------------------------------------------------ layout */

export function AccountLayout() {
  const { user, authReady, logout, unread } = useStore()
  const nav = useNavigate()
  if (!authReady) return <PageLoader />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(window.location.pathname)}`} replace />
  const link = ({ isActive }) => cx('flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition', isActive ? 'bg-brand-600 text-white' : 'text-ink/75 hover:bg-white')
  return (
    <div className="min-h-[75vh] bg-lav-100">
      <div className="container-x grid grid-cols-1 gap-6 py-8 lg:grid-cols-[230px_1fr]">
        <aside className="min-w-0">
          <div className="mb-4 hidden rounded-2xl bg-white p-4 lg:block">
            <p className="text-xs text-muted">Signed in as</p>
            <p className="truncate font-extrabold">{user.fullName || 'Customer'}</p>
            <p className="text-sm text-muted">+91 {user.mobile}</p>
          </div>
          <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-col">
            <NavLink end to="/account" className={link}>
              <LayoutDashboard className="size-4" /> Dashboard
            </NavLink>
            <NavLink to="/account/notifications" className={link}>
              <Bell className="size-4" /> Notifications
              {unread > 0 && <span className="ml-auto rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}
            </NavLink>
            <NavLink to="/account/profile" className={link}>
              <User className="size-4" /> Profile
            </NavLink>
            <button
              className="flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 hover:bg-white"
              onClick={() => {
                logout()
                nav('/')
                toast.success('Logged out')
              }}
            >
              <LogOut className="size-4" /> Logout
            </button>
          </nav>
        </aside>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ dashboard */

export function Dashboard() {
  const { user, product, products, setActiveLoan } = useStore()
  const [state, setState] = useState({ loading: true })
  const load = useCallback(async () => {
    try {
      const [cur, list] = await Promise.all([api.get('/loans/current'), api.get('/loans')])
      const loan = cur.data.data.loan
      setActiveLoan(loan ? { _id: loan._id, loanNumber: loan.loanNumber, status: loan.status, currentStep: loan.currentStep } : null)
      setState({ loan, loans: list.data.data.loans || [] })
    } catch (e) {
      setState({ error: errorText(e) })
    }
  }, [setActiveLoan])
  useEffect(() => {
    load()
  }, [load])
  if (state.loading) return <PageLoader />
  if (state.error) return <ErrorBox message={state.error} onRetry={load} />
  const { loan, loans } = state
  const p = loan ? product(loan.product) : null
  const past = loans.filter((l) => !loan || l._id !== loan._id)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Hi {user.fullName?.split(' ')[0] || 'there'} 👋</h1>
        <p className="mt-1 text-muted">Here is everything about your loans.</p>
      </div>

      {!loan && (
        <Card className="hero-grad border-0 text-white">
          <h2 className="text-2xl font-extrabold">Need money? Apply in minutes</h2>
          <p className="mt-2 max-w-lg text-white/75">Check your eligible amount instantly. Upload documents online and track every step here.</p>
          <Link to="/apply" className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 font-bold text-brand-700 hover:bg-brand-50">
            Apply for a loan <ArrowRight className="size-4" />
          </Link>
        </Card>
      )}

      {loan?.status === 'draft' && <DraftCard loan={loan} product={p} />}

      {loan && loan.status !== 'draft' && (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted">
                {loan.productName} · {loan.loanNumber}
              </p>
              <p className="mt-1 text-3xl font-extrabold">{inr((loan.approved?.amount ? loan.approved : loan.offer)?.amount)}</p>
            </div>
            <StatusPill text={loanStatusLabel(loan, p)} />
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto]">
            <Tracker loan={loan} product={p} />
            <div className="self-end">
              <Link to={`/account/loans/${loan._id}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-white hover:bg-brand-700">
                {loan.status === 'approved' ? 'Review & continue' : 'View details'} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div>
        <h2 className="mb-3 text-lg font-extrabold">My loans</h2>
        {past.length === 0 && !(loan && loan.status !== 'draft') ? (
          <Card className="text-center text-sm text-muted">No loans yet.</Card>
        ) : (
          <div className="space-y-3">
            {loans.map((l) => {
              const Icon = productIcon(product(l.product) || { key: l.product })
              const t = l.approved?.amount ? l.approved : l.offer || {}
              return (
                <Link key={l._id} to={`/account/loans/${l._id}`} className="flex items-center gap-4 rounded-2xl bg-white p-4 transition hover:shadow-md">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: product(l.product)?.color || '#0f4f3c' }}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {l.productName || 'Loan'} · {inr(t.amount)}
                    </span>
                    <span className="block text-xs text-muted">
                      {l.loanNumber} · {date(l.submittedAt || l.createdAt)}
                    </span>
                  </span>
                  <StatusChip status={l.status} />
                  <ChevronRight className="size-4 text-muted" />
                </Link>
              )
            })}
          </div>
        )}
      </div>

      {!loan && products.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-extrabold">Explore loans</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((x) => {
              const Icon = productIcon(x)
              return (
                <Link key={x.key} to={`/apply?product=${x.key}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 hover:shadow-md">
                  <span className="flex size-10 items-center justify-center rounded-xl text-white" style={{ background: x.color }}>
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{x.name}</span>
                    <span className="block text-xs text-muted">from {x.interestRate}% p.a.</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function DraftCard({ loan, product }) {
  const steps = loan.steps?.length ? loan.steps : DEFAULT_STEPS
  const cur = loan.currentStep === 'done' ? 'review' : loan.currentStep || 'basic'
  const i = Math.max(0, steps.indexOf(cur))
  const Icon = productIcon(product || { key: loan.product })
  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: product?.color || '#0f4f3c' }}>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">Your {loan.productName || 'loan'} application is incomplete</p>
          <p className="text-sm text-muted">
            {loan.offer?.amount ? `Offer: ${inr(loan.offer.amount)} · ` : ''}Next: {STEP_LABELS[cur]} (step {i + 1} of {steps.length})
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-lav-100">
            <div className="h-full rounded-full bg-accent-500" style={{ width: `${(i / steps.length) * 100}%` }} />
          </div>
        </div>
      </div>
      <Link to="/apply" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-white hover:bg-brand-700">
        Continue application <ArrowRight className="size-4" />
      </Link>
    </Card>
  )
}

/* ------------------------------------------------------------------ loan detail */

export function LoanDetail() {
  const { id } = useParams()
  const { product } = useStore()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [modal, setModal] = useState(null) // 'kfs' | 'fee' | {emi}
  const load = useCallback(async () => {
    try {
      setError(null)
      const r = await api.get(`/loans/${id}`)
      setData(r.data.data)
    } catch (e) {
      setError(errorText(e))
    }
  }, [id])
  useEffect(() => {
    load()
  }, [load])
  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!data) return <PageLoader />
  const l = data.loan
  const payments = data.payments || []
  const p = product(l.product)
  const approved = !!l.approved?.amount
  const terms = approved ? l.approved : l.offer || {}
  const fee = l.feePayment || {}
  const accepted = !!l.approved?.termsAcceptedAt
  const needsPay = fee.required && ['unpaid', 'rejected'].includes(fee.status)
  const pending = new Set(payments.filter((x) => x.status === 'pending').map((x) => x.installmentNo))
  const history = [...(l.history || [])].reverse()

  const setLoan = (loan) => setData((d) => ({ ...d, loan }))

  return (
    <div className="space-y-6">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" /> Dashboard
      </Link>
      {l.status === 'draft' && (
        <Banner tone="warn" icon={Info}>
          This application is not submitted yet.{' '}
          <Link to="/apply" className="font-bold underline">
            Continue application
          </Link>
        </Banner>
      )}
      <div className="hero-grad rounded-3xl p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-white/70">
            {approved ? 'Approved amount' : 'Requested amount'} · {l.productName} · {l.loanNumber}
          </p>
          <span className="rounded-full bg-white px-1">
            <StatusChip status={l.status} />
          </span>
        </div>
        <p className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">{inr(terms.amount)}</p>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            ['Tenure', tenure(terms.tenureMonths)],
            ['EMI', inr(terms.emi)],
            ['Interest', `${terms.interestRate ?? '—'}% p.a.`],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-white/65">{k}</p>
              <p className="font-extrabold sm:text-lg">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {l.status === 'rejected' && l.rejectionReason && (
        <Banner tone="danger" icon={XCircle}>
          Reason: {l.rejectionReason}
        </Banner>
      )}

      {l.status === 'approved' && (
        <Card>
          <div className="rounded-2xl border border-accent-50 bg-gradient-to-r from-accent-50 to-white p-5">
            <p className="flex items-center gap-2 font-extrabold text-accent-600">
              <CheckCircle2 className="size-5" /> Your approved loan
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                ['Amount', inr(l.approved?.amount)],
                ['Tenure', tenure(l.approved?.tenureMonths)],
                ['EMI', inr(l.approved?.emi)],
                ['Interest', `${l.approved?.interestRate ?? '—'}% p.a.`],
                ['Processing fee', fee.required ? inr(fee.amount) : 'Nil'],
                ['You get', inr(l.approved?.amount)],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-muted">{k}</p>
                  <p className="font-extrabold">{v}</p>
                </div>
              ))}
            </div>
            {l.approved?.remarks && <p className="mt-3 text-xs text-muted">Note: {l.approved.remarks}</p>}
          </div>
          {fee.status === 'rejected' && fee.remarks && (
            <Banner tone="danger" icon={XCircle} className="mt-4">
              Payment not verified: {fee.remarks}
            </Banner>
          )}
          {!accepted || needsPay ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Button variant="outline" size="lg" icon={accepted ? CheckCircle2 : FileText} onClick={() => setModal('kfs')} className={accepted ? 'border-accent-500 text-accent-600' : ''}>
                {accepted ? 'Accepted' : 'Accept'}
              </Button>
              <Button
                size="lg"
                onClick={() => {
                  if (!accepted) return toast.error('Please tap Accept and review the Key Fact Statement first')
                  if (!fee.required) return
                  setModal('fee')
                }}
              >
                {fee.status === 'rejected' ? 'Pay again' : 'Continue'} <ArrowRight className="size-4" />
              </Button>
            </div>
          ) : fee.required && fee.status === 'submitted' ? (
            <Banner tone="warn" icon={Hourglass} className="mt-4">
              We received your payment details. Our team will verify it and disburse your loan shortly.
            </Banner>
          ) : (
            <Banner tone="success" icon={CheckCircle2} className="mt-4">
              Terms accepted. Your loan is being disbursed to your bank account.
            </Banner>
          )}
        </Card>
      )}

      {['submitted', 'under_review', 'approved', 'disbursed'].includes(l.status) && (
        <Card>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Application status</h2>
            <StatusPill text={loanStatusLabel(l, p)} />
          </div>
          <Tracker loan={l} product={p} />
        </Card>
      )}

      {['approved', 'disbursed', 'closed'].includes(l.status) && approved && (
        <Card>
          <h2 className="mb-3 text-lg font-extrabold">Key Fact Statement</h2>
          <Kfs loan={l} />
        </Card>
      )}

      {l.disbursal?.utr && (
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Disbursal</h2>
          <KV k="Amount credited" v={inr(l.disbursal.amount)} bold />
          <KV k="UTR" v={l.disbursal.utr} />
          <KV k="Date" v={date(l.disbursal.date)} />
        </Card>
      )}

      {l.schedule?.length > 0 && (
        <Card className="p-0 sm:p-0">
          <h2 className="px-5 pt-5 text-lg font-extrabold sm:px-6">Repayment schedule</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="bg-lav-50 text-left text-xs text-muted">
                <tr>
                  <th className="px-5 py-2.5 sm:px-6">#</th>
                  <th className="py-2.5">Due date</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right sm:px-6"></th>
                </tr>
              </thead>
              <tbody>
                {l.schedule.map((i) => {
                  const overdue = i.status !== 'paid' && new Date(i.dueDate) < new Date()
                  const review = pending.has(i.installmentNo)
                  return (
                    <tr key={i.installmentNo} className="border-t border-black/5">
                      <td className="px-5 py-3 font-bold sm:px-6">{i.installmentNo}</td>
                      <td className="py-3">{date(i.dueDate)}</td>
                      <td className="py-3 font-bold">{inr(i.amount)}</td>
                      <td className="py-3">
                        <StatusChip status={i.status === 'paid' ? 'paid' : review ? 'pending' : overdue ? 'overdue' : 'pending'} label={i.status === 'paid' ? `Paid ${date(i.paidAt)}` : review ? 'Verifying' : overdue ? 'Overdue' : 'Due'} />
                      </td>
                      <td className="px-5 py-3 text-right sm:px-6">
                        {i.status !== 'paid' && !review && l.status === 'disbursed' && (
                          <Button size="sm" variant={overdue ? 'danger' : 'outline'} onClick={() => setModal({ emi: i })}>
                            Pay
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {payments.length > 0 && (
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Payments submitted</h2>
          {payments.map((x) => (
            <div key={x._id} className="flex items-center justify-between gap-3 border-b border-dashed border-black/8 py-3 text-sm last:border-0">
              <div>
                <p className="font-bold">
                  {inr(x.amount)} {x.installmentNo ? `· EMI #${x.installmentNo}` : ''}
                </p>
                <p className="text-xs text-muted">
                  UTR {x.utr} · {date(x.createdAt)}
                  {x.remarks ? ` · ${x.remarks}` : ''}
                </p>
              </div>
              <StatusChip status={x.status} />
            </div>
          ))}
        </Card>
      )}

      <ApplicationDetails loan={l} product={p} />

      {history.length > 0 && (
        <Card>
          <h2 className="mb-4 text-lg font-extrabold">Timeline</h2>
          <ol className="space-y-4">
            {history.map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className={cx('mt-1.5 size-2.5 shrink-0 rounded-full', i === 0 ? 'bg-accent-500' : 'bg-brand-500')} />
                <div>
                  <p className="text-sm font-bold">{titleCase(h.status)}</p>
                  {h.remarks && h.by !== 'system' && <p className="text-xs text-muted">{h.remarks}</p>}
                  <p className="text-xs text-muted">{dateTime(h.at)}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <KfsModal
        open={modal === 'kfs'}
        onClose={() => setModal(null)}
        loan={l}
        onAccepted={(loan) => {
          setLoan(loan)
          setModal(loan.feePayment?.required && ['unpaid', 'rejected'].includes(loan.feePayment?.status) ? 'fee' : null)
        }}
      />
      <FeeModal
        open={modal === 'fee'}
        onClose={() => setModal(null)}
        loan={l}
        onPaid={(loan) => {
          setLoan(loan)
          setModal(null)
        }}
      />
      <EmiPayModal
        open={!!modal?.emi}
        installment={modal?.emi}
        onClose={() => setModal(null)}
        loan={l}
        onDone={() => {
          setModal(null)
          load()
        }}
      />
    </div>
  )
}

function ApplicationDetails({ loan, product }) {
  const v = (x) => (x === undefined || x === null || String(x).trim() === '' ? '—' : String(x))
  const b = loan.basic || {}
  const pe = loan.personal || {}
  const e = loan.employment || {}
  const a = loan.address || {}
  const k = loan.kyc || {}
  const bank = loan.bank || {}
  const acc = String(bank.accountNumber || '')
  const sections = [
    [
      'Personal',
      [
        ['Name', `${v(b.firstName)} ${b.lastName || ''}`],
        ['Date of birth', date(b.dob)],
        ['Gender', titleCase(b.gender)],
        ['Email', v(b.email)],
        ['Monthly income', inr(b.monthlyIncome)],
        ['Employment', v(b.employmentType)],
        ["Father's name", v(pe.fatherName)],
        ['Purpose', v(pe.purpose)],
      ],
    ],
    product?.fields?.length && loan.productDetails
      ? [product.detailsTitle || 'Loan details', product.fields.filter((f) => loan.productDetails[f.key] !== undefined).map((f) => [f.label.replace(/\s*\(.*\)$/, ''), f.label.includes('₹') ? inr(loan.productDetails[f.key]) : v(loan.productDetails[f.key])])]
      : null,
    e.companyName
      ? [
          'Employment',
          [
            ['Company', v(e.companyName)],
            ['Designation', v(e.designation)],
            ['Industry', v(e.industryType)],
            ['Office PIN', v(e.companyPincode)],
          ],
        ]
      : null,
    a.line1 ? ['Address', [['Address', [a.line1, a.line2, a.landmark, a.city, a.state, a.pincode].filter(Boolean).join(', ')]]] : null,
    [
      'KYC & bank',
      [
        ['PAN', v(k.panNumber)],
        ['Aadhaar', v(k.aadhaarNumber)],
        ['Bank', bank.bankName ? `${bank.bankName} · XXXX${acc.slice(-4)}` : '—'],
        ['IFSC', v(bank.ifsc)],
      ],
    ],
  ].filter(Boolean)
  return (
    <Card>
      <h2 className="mb-2 text-lg font-extrabold">Application details</h2>
      <div className="grid gap-x-8 md:grid-cols-2">
        {sections.map(([t, rows]) => (
          <div key={t} className="mt-3">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-600">{t}</p>
            {rows.map(([kk, vv]) => (
              <KV key={kk} k={kk} v={vv} />
            ))}
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ notifications */

export function Notifications() {
  const { setUnread } = useStore()
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(async () => {
    try {
      const r = await api.get('/notifications')
      setItems(r.data.data.notifications)
      setUnread(r.data.data.unread)
      if (r.data.data.unread) {
        await api.put('/notifications/all/read')
        setUnread(0)
      }
    } catch (e) {
      setError(errorText(e))
    }
  }, [setUnread])
  useEffect(() => {
    load()
  }, [load])
  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!items) return <PageLoader />
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">Notifications</h1>
      {items.length === 0 ? (
        <Card className="text-center text-sm text-muted">No notifications yet.</Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n._id} className={cx('p-4 sm:p-5', !n.read && 'border-l-4 border-l-accent-500')}>
              <p className="font-bold">{n.title}</p>
              <p className="mt-1 text-sm text-ink/75">{n.body}</p>
              <p className="mt-2 text-xs text-muted">{dateTime(n.createdAt)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ profile */

export function Profile() {
  const { user, setUser } = useStore()
  const [name, setName] = useState(user.fullName || '')
  const [email, setEmail] = useState(user.email || '')
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    if (email && !RX.email.test(email)) return toast.error('Enter a valid email')
    setBusy(true)
    try {
      const r = await api.put('/auth/profile', { fullName: name.trim(), email: email.trim() || undefined })
      setUser(r.data.data.user)
      toast.success('Profile updated')
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="max-w-xl">
      <h1 className="mb-5 text-2xl font-extrabold">Profile</h1>
      <Card>
        <form onSubmit={save} className="space-y-5">
          <Field label="Mobile number" value={`+91 ${user.mobile}`} disabled />
          <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-xs text-muted">Member since {date(user.createdAt)}. To delete your account or data, contact our support team.</p>
    </div>
  )
}

