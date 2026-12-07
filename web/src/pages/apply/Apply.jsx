import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Check as CheckIcon, CheckCircle2, ChevronLeft } from 'lucide-react'
import { api, errorText } from '../../lib/api'
import { useStore } from '../../lib/store'
import { DEFAULT_STEPS, STEP_LABELS } from '../../lib/constants'
import { compactInr } from '../../lib/format'
import { productIcon } from '../../components/Layout'
import { Button, Card, ErrorBox, PageLoader, cx } from '../../components/ui'
import { AddressStep, BankStep, BasicStep, EmploymentStep, KycStep, NotEligible, OfferStep, PersonalStep, ProductStep, ReviewStep } from './Steps'

function Stepper({ steps, current, reached, onGo }) {
  const idx = steps.indexOf(current)
  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-bold">
          Step {idx + 1} of {steps.length} · {STEP_LABELS[current]}
        </span>
        <span className="text-muted">{Math.round(((idx + 1) / steps.length) * 100)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
      </div>
      <div className="mt-4 hidden flex-wrap gap-2 md:flex">
        {steps.map((s, i) => {
          const can = i <= reached
          return (
            <button
              key={s}
              disabled={!can}
              onClick={() => onGo(s)}
              className={cx(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition',
                s === current ? 'bg-brand-600 text-white' : can ? 'bg-white text-brand-600 hover:bg-brand-50' : 'bg-white/60 text-muted'
              )}
            >
              {i < reached && s !== current ? <CheckIcon className="size-3.5" /> : <span>{i + 1}.</span>}
              {STEP_LABELS[s]}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ProductPicker({ onPick }) {
  const { products } = useStore()
  return (
    <Card className="p-5 sm:p-8">
      <h2 className="text-2xl font-extrabold">Which loan do you need?</h2>
      <p className="mt-1 text-sm text-muted">Choose a loan type to start your application.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {products.map((p) => {
          const Icon = productIcon(p)
          return (
            <button key={p.key} onClick={() => onPick(p.key)} className="flex items-center gap-4 rounded-2xl border border-[#e4def0] p-4 text-left transition hover:border-brand-500 hover:bg-brand-50">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: p.color || '#0f4f3c' }}>
                <Icon className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold">{p.name}</span>
                <span className="block text-sm text-muted">
                  Up to {compactInr(p.maxAmount)} · from {p.interestRate}% p.a.
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

function Submitted({ loan }) {
  return (
    <Card className="p-6 text-center sm:p-12">
      <CheckCircle2 className="mx-auto size-16 text-accent-500" />
      <h2 className="mt-4 text-3xl font-extrabold">Application submitted!</h2>
      <p className="mx-auto mt-3 max-w-md text-muted">
        Your application <b className="text-ink">{loan.loanNumber}</b> has been received. Our team will verify your documents – you can track every step in your account.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/loans/${loan._id}`} className="inline-flex h-12 items-center rounded-xl bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">
          Track my application
        </Link>
        <Link to="/" className="inline-flex h-12 items-center rounded-xl border-[1.5px] border-brand-600 px-6 font-bold text-brand-600">
          Back to home
        </Link>
      </div>
    </Card>
  )
}

export default function Apply() {
  const { user, authReady, settings, product, setActiveLoan } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const [loan, setLoan] = useState(undefined) // undefined = loading
  const [error, setError] = useState(null)
  const [step, setStep] = useState(null)
  const [pickedProduct, setPickedProduct] = useState(params.get('product'))
  const [notEligible, setNotEligible] = useState(null)
  const [submitted, setSubmitted] = useState(null)
  const [switching, setSwitching] = useState(false)

  const load = useCallback(async () => {
    try {
      setError(null)
      const r = await api.get('/loans/current')
      const l = r.data.data.loan
      setLoan(l)
      setActiveLoan(l ? { _id: l._id, loanNumber: l.loanNumber, status: l.status, currentStep: l.currentStep } : null)
    } catch (e) {
      setError(errorText(e))
    }
  }, [setActiveLoan])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  if (authReady && !user) return <Navigate to={`/login?next=${encodeURIComponent(`/apply${params.get('product') ? `?product=${params.get('product')}` : ''}`)}`} replace />
  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!settings || loan === undefined) return <PageLoader />
  if (submitted) return <Wrap><Submitted loan={submitted} /></Wrap>
  if (loan && loan.status !== 'draft') return <Navigate to={`/account/loans/${loan._id}`} replace />

  if (settings.loan && settings.loan.acceptingApplications === false) {
    return (
      <Wrap>
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-extrabold">Applications are paused</h2>
          <p className="mt-2 text-muted">We are not accepting new applications right now. Please check back soon.</p>
        </Card>
      </Wrap>
    )
  }

  const draftProduct = loan?.product
  // a different loan type was chosen while a draft exists → ask
  if (loan && pickedProduct && draftProduct && pickedProduct !== draftProduct && !switching) {
    return (
      <Wrap>
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-extrabold">Application in progress</h2>
          <p className="mt-2 text-muted">
            You have an incomplete {loan.productName} application. Continue it, or start a {product(pickedProduct)?.name || 'new'} application instead?
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              onClick={() => {
                setPickedProduct(draftProduct)
                setParams({})
              }}
            >
              Continue {loan.productName}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSwitching(true)
                setStep('basic')
              }}
            >
              Start {product(pickedProduct)?.name}
            </Button>
          </div>
        </Card>
      </Wrap>
    )
  }

  const productKey = switching ? pickedProduct : draftProduct || pickedProduct
  if (!productKey) {
    return (
      <Wrap>
        <ProductPicker
          onPick={(k) => {
            setPickedProduct(k)
            setParams({ product: k })
            setStep('basic')
          }}
        />
      </Wrap>
    )
  }
  const p = product(productKey)
  const steps = (switching ? p?.steps : loan?.steps?.length ? loan.steps : p?.steps) || DEFAULT_STEPS
  const reachedStep = !loan || switching ? 'basic' : loan.currentStep === 'done' ? 'review' : loan.currentStep || 'basic'
  const reached = Math.max(0, steps.indexOf(reachedStep))
  const current = step && steps.indexOf(step) >= 0 && steps.indexOf(step) <= reached ? step : steps[reached]

  const onSaved = (l, from) => {
    setLoan(l)
    setSwitching(false)
    setPickedProduct(l.product)
    if (params.get('product')) setParams({})
    setActiveLoan({ _id: l._id, loanNumber: l.loanNumber, status: l.status, currentStep: l.currentStep })
    const st = l.steps?.length ? l.steps : steps
    const i = st.indexOf(from)
    setStep(i >= 0 && i < st.length - 1 ? st[i + 1] : 'review')
  }

  const props = { loan: loan || {}, product: p, productKey, onSaved }
  let body
  if (notEligible) body = <NotEligible reasons={notEligible} onBack={() => setNotEligible(null)} />
  else if (current === 'basic' || !loan) body = <BasicStep {...props} loan={switching ? null : loan} onNotEligible={setNotEligible} />
  else if (current === 'offer') body = <OfferStep {...props} />
  else if (current === 'personal') body = <PersonalStep {...props} />
  else if (current === 'product') body = <ProductStep {...props} />
  else if (current === 'employment') body = <EmploymentStep {...props} />
  else if (current === 'address') body = <AddressStep {...props} />
  else if (current === 'kyc') body = <KycStep {...props} />
  else if (current === 'bank') body = <BankStep {...props} />
  else
    body = (
      <ReviewStep
        loan={loan}
        product={p}
        goTo={setStep}
        onSubmitted={(l) => {
          setSubmitted(l)
          setActiveLoan({ _id: l._id, loanNumber: l.loanNumber, status: l.status })
        }}
      />
    )

  const prevIdx = steps.indexOf(current) - 1
  return (
    <Wrap>
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          className="flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"
          onClick={() => (prevIdx >= 0 && !notEligible ? setStep(steps[prevIdx]) : nav('/account'))}
        >
          <ChevronLeft className="size-4" /> {prevIdx >= 0 && !notEligible ? 'Back' : 'My account'}
        </button>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-600">{p?.name}</span>
      </div>
      {!notEligible && <Stepper steps={steps} current={current} reached={reached} onGo={setStep} />}
      {body}
    </Wrap>
  )
}

function Wrap({ children }) {
  return (
    <div className="min-h-[70vh] bg-lav-100">
      <div className="container-x max-w-3xl py-8 sm:py-12">{children}</div>
    </div>
  )
}
