import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowRight, Building2, Home as HomeIcon, Info, Users, BedDouble, Tag } from 'lucide-react'
import { api, errorText, formData } from '../../lib/api'
import { useStore } from '../../lib/store'
import { INDIAN_STATES, RX, isValidAadhaar } from '../../lib/constants'
import { date, inr, num, tenure as fmtTenure } from '../../lib/format'
import { Banner, Button, Card, Check, ChoiceGroup, Field, FileDrop, KV, Select, TextArea, cx } from '../../components/ui'

/* ------------------------------------------------------------------ helpers */

function StepCard({ title, sub, children, footer }) {
  return (
    <Card className="p-5 sm:p-8">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      <div className="mt-6 space-y-5">{children}</div>
      {footer && <div className="mt-8">{footer}</div>}
    </Card>
  )
}

function useSave(onSaved, from) {
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const run = async (fn) => {
    setBusy(true)
    setErrors({})
    try {
      const r = await fn()
      onSaved(r.data.data.loan, from, r.data)
    } catch (e) {
      const d = e?.response?.data?.details
      if (d && typeof d === 'object') setErrors(d)
      toast.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return { busy, errors, setErrors, run }
}

const Grid = ({ children }) => <div className="grid gap-5 sm:grid-cols-2">{children}</div>

/** client side required check → toast + field errors */
function check(rules, setErrors) {
  const errs = {}
  for (const [k, [ok, msg]] of Object.entries(rules)) if (!ok) errs[k] = msg
  setErrors(errs)
  const first = Object.values(errs)[0]
  if (first) toast.error(first)
  return !first
}

/* ------------------------------------------------------------------ 1. basic + eligibility */

export function BasicStep({ loan, productKey, onSaved, onNotEligible }) {
  const { product, options, user } = useStore()
  const p = product(productKey)
  const b = loan?.basic || {}
  const c = b.consents || {}
  const [f, setF] = useState({
    firstName: b.firstName || user?.fullName?.split(' ')[0] || '',
    lastName: b.lastName || user?.fullName?.split(' ').slice(1).join(' ') || '',
    dob: b.dob ? String(b.dob).slice(0, 10) : '',
    gender: b.gender || '',
    email: b.email || user?.email || '',
    education: b.education || '',
    maritalStatus: b.maritalStatus || '',
    employmentType: b.employmentType || '',
    monthlyIncome: b.monthlyIncome || '',
    salaryMode: b.salaryMode || '',
    preferredAmount: b.preferredAmount || '',
  })
  const [cons, setCons] = useState({
    creditBureau: c.creditBureau ?? true,
    ckyc: c.ckyc ?? true,
    incomeDeclaration: c.incomeDeclaration ?? true,
    disabilityDeclaration: c.disabilityDeclaration ?? true,
  })
  const { busy, errors, setErrors, run } = useSave(onSaved, 'basic')
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e?.target ? e.target.value : e }))
  const maxDob = new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10)

  const submit = (e) => {
    e.preventDefault()
    const ok = check(
      {
        firstName: [RX.name.test(f.firstName.trim()), 'Enter first name as per PAN'],
        lastName: [RX.name.test(f.lastName.trim()), 'Enter last name as per PAN'],
        dob: [!!f.dob, 'Enter your date of birth'],
        gender: [!!f.gender, 'Select your gender'],
        email: [RX.email.test(f.email.trim()), 'Enter a valid email'],
        education: [!!f.education, 'Select your education'],
        maritalStatus: [!!f.maritalStatus, 'Select marital status'],
        employmentType: [!!f.employmentType, 'Select employment type'],
        monthlyIncome: [num(f.monthlyIncome) > 0, 'Enter your monthly income'],
        salaryMode: [!!f.salaryMode, 'Select how you get your income'],
      },
      setErrors
    )
    if (!ok) return
    if (!cons.creditBureau || !cons.ckyc) return toast.error('Please accept the credit bureau and CKYC consent')
    run(async () => {
      const r = await api.put('/loans/current/basic', {
        product: productKey,
        ...f,
        firstName: f.firstName.trim(),
        lastName: f.lastName.trim(),
        email: f.email.trim(),
        monthlyIncome: num(f.monthlyIncome),
        preferredAmount: f.preferredAmount ? num(f.preferredAmount) : undefined,
        consents: cons,
      })
      if (r.data.data.eligible === false) {
        onNotEligible(r.data.data.reasons || [r.data.message])
        throw Object.assign(new Error(r.data.message), { silent: true })
      }
      return r
    }).catch(() => {})
  }

  return (
    <form onSubmit={submit}>
      <StepCard
        title={`Let's check your ${p?.name || 'loan'} offer`}
        sub="Enter details exactly as on your PAN card. It takes less than 2 minutes."
        footer={
          <Button size="lg" className="w-full sm:w-auto" loading={busy} type="submit">
            Get my offer <ArrowRight className="size-4" />
          </Button>
        }
      >
        <Grid>
          <Field label="First name" help="As per PAN card" value={f.firstName} onChange={set('firstName')} error={errors.firstName} autoComplete="given-name" />
          <Field label="Last name" help="As per PAN card" value={f.lastName} onChange={set('lastName')} error={errors.lastName} autoComplete="family-name" />
          <Field label="Date of birth" type="date" max={maxDob} value={f.dob} onChange={set('dob')} error={errors.dob} />
          <Field label="Email address" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        </Grid>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Gender</p>
          <ChoiceGroup
            cols={3}
            value={f.gender}
            onChange={set('gender')}
            options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' },
            ]}
          />
          {errors.gender && <p className="mt-1 text-xs text-red-600">{errors.gender}</p>}
        </div>
        <Grid>
          <Select label="Education" options={options('education')} value={f.education} onChange={set('education')} error={errors.education} />
          <Select label="Marital status" options={options('maritalStatus')} value={f.maritalStatus} onChange={set('maritalStatus')} error={errors.maritalStatus} />
          <Select label="Employment type" options={options('employmentType')} value={f.employmentType} onChange={set('employmentType')} error={errors.employmentType} />
          <Select label="How do you get your income?" options={options('salaryMode')} value={f.salaryMode} onChange={set('salaryMode')} error={errors.salaryMode} />
          <Field label={p?.incomeLabel || 'Monthly income (in-hand)'} prefix="₹" inputMode="numeric" value={f.monthlyIncome} onChange={(e) => set('monthlyIncome')(e.target.value.replace(/\D/g, ''))} error={errors.monthlyIncome} />
          <Field label="Preferred loan amount" hint="(optional)" prefix="₹" inputMode="numeric" value={f.preferredAmount} onChange={(e) => set('preferredAmount')(e.target.value.replace(/\D/g, ''))} />
        </Grid>
        <div className="space-y-3 rounded-xl bg-lav-50 p-4">
          <Check checked={cons.creditBureau} onChange={(v) => setCons((o) => ({ ...o, creditBureau: v }))}>
            I agree to the T&Cs of CIBIL, Equifax, Experian and CRIF and consent to Credit Ventures and its lending partner fetching my credit information to evaluate this application.
          </Check>
          <Check checked={cons.ckyc} onChange={(v) => setCons((o) => ({ ...o, ckyc: v }))}>
            I consent to the lending partner downloading my KYC records from the CKYC registry for verification.
          </Check>
          <Check checked={cons.incomeDeclaration} onChange={(v) => setCons((o) => ({ ...o, incomeDeclaration: v }))}>
            I confirm that my household income is above ₹3,00,000 per annum.
          </Check>
          <Check checked={cons.disabilityDeclaration} onChange={(v) => setCons((o) => ({ ...o, disabilityDeclaration: v }))}>
            I declare that I do not have any disability that requires special assistance for this application.
          </Check>
        </div>
      </StepCard>
    </form>
  )
}

export function NotEligible({ reasons, onBack }) {
  return (
    <Card className="p-6 text-center sm:p-10">
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-50 text-3xl">😔</div>
      <h2 className="mt-4 text-2xl font-extrabold">We can&apos;t offer a loan right now</h2>
      <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-sm text-muted">
        {reasons.map((r) => (
          <li key={r}>• {r}</li>
        ))}
      </ul>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={onBack}>
          Edit my details
        </Button>
        <Link to="/" className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 font-semibold text-white">
          Explore other loans
        </Link>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ 2. offer */

export function OfferStep({ loan, product, onSaved }) {
  const o = loan.offer || {}
  const min = num(o.minAmount)
  const max = num(o.maxAmount)
  const step = max >= 5000000 ? 50000 : max >= 1000000 ? 10000 : max >= 200000 ? 5000 : 1000
  const [amount, setAmount] = useState(num(o.amount) || max)
  const [months, setMonths] = useState(num(o.tenureMonths) || product?.tenureOptions?.[0])
  const [tenures, setTenures] = useState([])
  const [quote, setQuote] = useState(null)
  const [promo, setPromo] = useState(o.promoCode || '')
  const { busy, run } = useSave(onSaved, 'offer')

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const r = await api.get('/loans/quote', { params: { amount, tenure: months, product: loan.product } })
        setQuote(r.data.data.quote)
        setTenures(r.data.data.tenures)
      } catch (e) {
        toast.error(errorText(e))
      }
    }, 250)
    return () => clearTimeout(t)
  }, [amount, months, loan.product])

  const pct = ((amount - min) / (max - min || 1)) * 100
  return (
    <StepCard
      title="Congratulations! Choose your loan"
      sub="You are pre-approved within this range. Pick the amount and tenure that suit you."
      footer={
        <Button size="lg" loading={busy} disabled={!quote} className="w-full sm:w-auto" onClick={() => run(() => api.put('/loans/current/offer', { amount, tenureMonths: months, ...(promo ? { promoCode: promo } : {}) }))}>
          Confirm and proceed <ArrowRight className="size-4" />
        </Button>
      }
    >
      <div className="hero-grad rounded-2xl p-5 text-white sm:p-6">
        <p className="text-sm text-white/70">Loan amount</p>
        <p className="text-4xl font-extrabold">{inr(amount)}</p>
        <input
          type="range"
          className="mt-5 w-full"
          min={min}
          max={max}
          step={step}
          value={amount}
          disabled={min >= max}
          onChange={(e) => setAmount(num(e.target.value))}
          style={{ background: `linear-gradient(90deg,#6ee7b7 ${pct}%,rgba(255,255,255,.25) ${pct}%)`, height: 6, borderRadius: 9, appearance: 'none' }}
        />
        <div className="mt-1 flex justify-between text-xs text-white/70">
          <span>Min {inr(min)}</span>
          <span>Max {inr(max)}</span>
        </div>
      </div>
      <div>
        <p className="mb-3 font-extrabold">Choose tenure</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {tenures.map((t) => (
            <button
              key={t.months}
              type="button"
              onClick={() => setMonths(t.months)}
              className={cx('flex items-center justify-between rounded-xl border p-4 text-left transition', t.months === months ? 'border-accent-500 bg-accent-50 ring-2 ring-accent-500/30' : 'border-[#d9d3e3] hover:border-brand-500')}
            >
              <span className="font-bold">{fmtTenure(t.months)}</span>
              <span className="text-right">
                <span className="block font-extrabold">{inr(t.emi)}/mo</span>
                <span className="text-xs text-muted">Total {inr(t.totalPayable)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {quote && (
        <div className="rounded-xl bg-lav-50 p-4">
          <KV k="Interest rate" v={`${quote.interestRate}% p.a. (reducing)`} />
          <KV k="Monthly EMI" v={inr(quote.emi)} bold />
          <KV k="Total interest" v={inr(quote.totalInterest)} />
          <KV k="Processing fee (incl. GST)" v={inr(quote.totalFee)} />
          <KV k="Total payable" v={inr(quote.totalPayable)} bold />
          <p className="mt-2 text-xs text-muted">Indicative terms. The final amount, rate and fee are confirmed after approval in your Key Fact Statement.</p>
        </div>
      )}
      <Field label="Promo / referral code" hint="(optional)" prefix={<Tag className="size-4" />} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase().slice(0, 30))} className="[&_input]:pl-10 sm:max-w-xs" />
    </StepCard>
  )
}

/* ------------------------------------------------------------------ 3. personal */

export function PersonalStep({ loan, onSaved }) {
  const { options } = useStore()
  const p = loan.personal || {}
  const [f, setF] = useState({ fatherName: p.fatherName || '', motherName: p.motherName || '', residenceType: p.residenceType || '', purpose: p.purpose || '', language: p.language || 'English' })
  const [pep, setPep] = useState(true)
  const { busy, errors, setErrors, run } = useSave(onSaved, 'personal')
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e?.target ? e.target.value : e }))
  const submit = (e) => {
    e.preventDefault()
    if (
      !check(
        {
          fatherName: [/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(f.fatherName.trim()), "Enter your father's name"],
          motherName: [/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(f.motherName.trim()), "Enter your mother's name"],
          residenceType: [!!f.residenceType, 'Please tell us where you live'],
          purpose: [!!f.purpose, 'Select the purpose of the loan'],
          language: [!!f.language, 'Select a language'],
        },
        setErrors
      )
    )
      return
    if (!pep) return toast.error('Please confirm the PEP declaration')
    run(() => api.put('/loans/current/personal', { ...f, fatherName: f.fatherName.trim(), motherName: f.motherName.trim(), pepDeclaration: true }))
  }
  return (
    <form onSubmit={submit}>
      <StepCard title="Personal details" footer={<Button size="lg" type="submit" loading={busy}>Continue <ArrowRight className="size-4" /></Button>}>
        <Grid>
          <Field label="Father's name" value={f.fatherName} onChange={set('fatherName')} error={errors.fatherName} />
          <Field label="Mother's name" value={f.motherName} onChange={set('motherName')} error={errors.motherName} />
        </Grid>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Where do you live?</p>
          <ChoiceGroup
            cols={4}
            value={f.residenceType}
            onChange={set('residenceType')}
            options={[
              { value: 'owned', label: 'Owned house', icon: HomeIcon },
              { value: 'rented', label: 'Rented house', icon: Building2 },
              { value: 'family', label: 'With family', icon: Users },
              { value: 'pg', label: 'PG / Hostel', icon: BedDouble },
            ]}
          />
          {errors.residenceType && <p className="mt-1 text-xs text-red-600">{errors.residenceType}</p>}
        </div>
        <Grid>
          <Select label="Purpose of loan" options={options('loanPurpose')} value={f.purpose} onChange={set('purpose')} error={errors.purpose} />
          <Select label="Language preference" options={options('language')} value={f.language} onChange={set('language')} error={errors.language} />
        </Grid>
        <Check checked={pep} onChange={setPep}>
          I am not a politically exposed person (PEP) or related to one.
        </Check>
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ category specific details */

export function ProductStep({ loan, product, onSaved }) {
  const fields = product?.fields || []
  const saved = loan.productDetails || {}
  const [f, setF] = useState(() => Object.fromEntries(fields.map((x) => [x.key, saved[x.key] ?? ''])))
  const { busy, errors, setErrors, run } = useSave(onSaved, 'product')
  const submit = (e) => {
    e.preventDefault()
    const rules = {}
    fields.forEach((x) => {
      const v = String(f[x.key] ?? '').trim()
      if (x.required) rules[x.key] = [v !== '', `${x.label.replace(/\s*\(.*\)$/, '')} is required`]
      if (v && x.type === 'pincode') rules[x.key] = [RX.pincode.test(v), 'Enter a valid 6 digit PIN code']
      if (v && x.pattern) rules[x.key] = [new RegExp(x.pattern).test(v.toUpperCase()), x.patternMsg || `Invalid ${x.label}`]
    })
    if (!check(rules, setErrors)) return
    const body = {}
    fields.forEach((x) => {
      const v = String(f[x.key] ?? '').trim()
      if (v !== '') body[x.key] = x.type === 'number' ? num(v) : v
    })
    run(() => api.put('/loans/current/product', body))
  }
  return (
    <form onSubmit={submit}>
      <StepCard title={product?.detailsTitle || 'Loan details'} sub={`A few details specific to your ${product?.name || 'loan'}.`} footer={<Button size="lg" type="submit" loading={busy}>Continue <ArrowRight className="size-4" /></Button>}>
        <Grid>
          {fields.map((x) =>
            x.type === 'select' ? (
              <Select key={x.key} label={x.label} options={x.options || []} value={f[x.key]} onChange={(e) => setF((o) => ({ ...o, [x.key]: e.target.value }))} error={errors[x.key]} />
            ) : (
              <Field
                key={x.key}
                label={x.label}
                inputMode={x.type === 'number' || x.type === 'pincode' ? 'numeric' : undefined}
                maxLength={x.type === 'pincode' ? 6 : 200}
                value={f[x.key]}
                onChange={(e) => {
                  let v = e.target.value
                  if (x.type === 'number' || x.type === 'pincode') v = v.replace(/[^\d]/g, '')
                  if (x.pattern) v = v.toUpperCase()
                  setF((o) => ({ ...o, [x.key]: v }))
                }}
                error={errors[x.key]}
              />
            )
          )}
        </Grid>
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ employment */

export function EmploymentStep({ loan, onSaved }) {
  const { options } = useStore()
  const e0 = loan.employment || {}
  const [f, setF] = useState({
    companyName: e0.companyName || '',
    sector: e0.sector || '',
    industryType: e0.industryType || '',
    natureOfWork: e0.natureOfWork || '',
    designation: e0.designation || '',
    officeEmail: e0.officeEmail || '',
    companyAddress: e0.companyAddress || '',
    companyPincode: e0.companyPincode || '',
    workExperienceMonths: e0.workExperienceMonths ?? '',
  })
  const { busy, errors, setErrors, run } = useSave(onSaved, 'employment')
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (
      !check(
        {
          companyName: [!!f.companyName.trim(), 'Enter your company name'],
          sector: [!!f.sector, 'Select the sector'],
          industryType: [!!f.industryType, 'Select the industry'],
          natureOfWork: [!!f.natureOfWork, 'Select the nature of work'],
          officeEmail: [!f.officeEmail.trim() || RX.email.test(f.officeEmail.trim()), 'Enter a valid office email'],
          companyAddress: [!!f.companyAddress.trim(), 'Enter the company address'],
          companyPincode: [RX.pincode.test(f.companyPincode), 'Enter a valid 6 digit PIN code'],
        },
        setErrors
      )
    )
      return
    run(() =>
      api.put('/loans/current/employment', {
        ...f,
        companyName: f.companyName.trim(),
        designation: f.designation.trim(),
        officeEmail: f.officeEmail.trim() || undefined,
        companyAddress: f.companyAddress.trim(),
        workExperienceMonths: f.workExperienceMonths === '' ? undefined : num(f.workExperienceMonths),
      })
    )
  }
  return (
    <form onSubmit={submit}>
      <StepCard title="Work details" sub="Tell us about your current job." footer={<Button size="lg" type="submit" loading={busy}>Continue <ArrowRight className="size-4" /></Button>}>
        <Grid>
          <Field label="Company name" value={f.companyName} onChange={set('companyName')} error={errors.companyName} />
          <Field label="Designation" hint="(optional)" value={f.designation} onChange={set('designation')} />
          <Select label="Sector" options={options('sector')} value={f.sector} onChange={set('sector')} error={errors.sector} />
          <Select label="Industry" options={options('industryType')} value={f.industryType} onChange={set('industryType')} error={errors.industryType} />
          <Select label="Nature of work" options={options('natureOfWork')} value={f.natureOfWork} onChange={set('natureOfWork')} error={errors.natureOfWork} />
          <Field label="Office email" hint="(optional)" type="email" value={f.officeEmail} onChange={set('officeEmail')} error={errors.officeEmail} />
          <Field label="Work experience (months)" hint="(optional)" inputMode="numeric" value={f.workExperienceMonths} onChange={(e) => setF((o) => ({ ...o, workExperienceMonths: e.target.value.replace(/\D/g, '').slice(0, 3) }))} />
          <Field label="Office PIN code" inputMode="numeric" maxLength={6} value={f.companyPincode} onChange={(e) => setF((o) => ({ ...o, companyPincode: e.target.value.replace(/\D/g, '') }))} error={errors.companyPincode} />
        </Grid>
        <TextArea label="Office address" value={f.companyAddress} onChange={set('companyAddress')} error={errors.companyAddress} />
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ address */

export function AddressStep({ loan, onSaved }) {
  const a = loan.address || {}
  const [f, setF] = useState({
    line1: a.line1 || '',
    line2: a.line2 || '',
    landmark: a.landmark || '',
    city: a.city || '',
    state: a.state || '',
    pincode: a.pincode || '',
    yearsAtAddress: a.yearsAtAddress ?? '',
    permanentAddress: a.permanentAddress || '',
  })
  const [same, setSame] = useState(a.sameAsPermanent !== false)
  const { busy, errors, setErrors, run } = useSave(onSaved, 'address')
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (
      !check(
        {
          line1: [!!f.line1.trim(), 'Enter house / flat / street'],
          city: [!!f.city.trim(), 'Enter your city'],
          state: [!!f.state, 'Select your state'],
          pincode: [RX.pincode.test(f.pincode), 'Enter a valid 6 digit PIN code'],
          permanentAddress: [same || !!f.permanentAddress.trim(), 'Enter your permanent address'],
        },
        setErrors
      )
    )
      return
    run(() =>
      api.put('/loans/current/address', {
        line1: f.line1.trim(),
        line2: f.line2.trim(),
        landmark: f.landmark.trim(),
        city: f.city.trim(),
        state: f.state,
        pincode: f.pincode,
        ...(f.yearsAtAddress !== '' ? { yearsAtAddress: num(f.yearsAtAddress) } : {}),
        sameAsPermanent: same,
        ...(!same ? { permanentAddress: f.permanentAddress.trim() } : {}),
      })
    )
  }
  return (
    <form onSubmit={submit}>
      <StepCard title="Current address" footer={<Button size="lg" type="submit" loading={busy}>Continue <ArrowRight className="size-4" /></Button>}>
        <Field label="House / Flat no., Building, Street" value={f.line1} onChange={set('line1')} error={errors.line1} autoComplete="address-line1" />
        <Grid>
          <Field label="Area / Locality" hint="(optional)" value={f.line2} onChange={set('line2')} autoComplete="address-line2" />
          <Field label="Landmark" hint="(optional)" value={f.landmark} onChange={set('landmark')} />
          <Field label="City" value={f.city} onChange={set('city')} error={errors.city} autoComplete="address-level2" />
          <Select label="State" options={INDIAN_STATES} value={f.state} onChange={set('state')} error={errors.state} />
          <Field label="PIN code" inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF((o) => ({ ...o, pincode: e.target.value.replace(/\D/g, '') }))} error={errors.pincode} autoComplete="postal-code" />
          <Field label="Years at this address" hint="(optional)" inputMode="numeric" value={f.yearsAtAddress} onChange={(e) => setF((o) => ({ ...o, yearsAtAddress: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
        </Grid>
        <Check checked={same} onChange={setSame}>
          My permanent address is the same as my current address
        </Check>
        {!same && <TextArea label="Permanent address" value={f.permanentAddress} onChange={set('permanentAddress')} error={errors.permanentAddress} />}
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ KYC */

const KYC_DOCS = [
  { key: 'aadhaarFront', label: 'Aadhaar card – front', required: true },
  { key: 'aadhaarBack', label: 'Aadhaar card – back', required: true },
  { key: 'panCard', label: 'PAN card', required: true },
  { key: 'selfie', label: 'Selfie', required: true, capture: 'user', accept: 'image/*', hint: 'Clear photo of your face, JPG / PNG' },
  { key: 'salarySlip', label: 'Latest salary slip / income proof', required: false },
]

export function KycStep({ loan, onSaved }) {
  const k = loan.kyc || {}
  const [aadhaar, setAadhaar] = useState('')
  const [pan, setPan] = useState(k.panNumber || '')
  const [files, setFiles] = useState({})
  const { busy, errors, setErrors, run } = useSave(onSaved, 'kyc')
  const hasAadhaar = !!k.aadhaarNumber
  const submit = (e) => {
    e.preventDefault()
    const a = aadhaar.replace(/\s/g, '')
    const rules = {
      aadhaarNumber: [(hasAadhaar && !a) || isValidAadhaar(a), 'Enter a valid 12 digit Aadhaar number'],
      panNumber: [RX.pan.test(pan), 'Enter a valid PAN (e.g. ABCDE1234F)'],
    }
    KYC_DOCS.filter((d) => d.required).forEach((d) => {
      rules[d.key] = [!!(files[d.key] || k[d.key]?.filename), `Please upload ${d.label}`]
    })
    if (!check(rules, setErrors)) return
    run(() => api.put('/loans/current/kyc', formData({ ...(a ? { aadhaarNumber: a } : {}), panNumber: pan }, files)))
  }
  return (
    <form onSubmit={submit}>
      <StepCard
        title="KYC documents"
        sub="Upload clear photos or PDFs. On a phone you can take photos with the camera."
        footer={
          <Button size="lg" type="submit" loading={busy}>
            Upload & continue <ArrowRight className="size-4" />
          </Button>
        }
      >
        <Grid>
          <Field
            label="Aadhaar number"
            inputMode="numeric"
            placeholder={hasAadhaar ? `Saved: ${k.aadhaarNumber}` : 'XXXX XXXX XXXX'}
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 '))}
            error={errors.aadhaarNumber}
            help={hasAadhaar ? 'Leave empty to keep the saved number' : undefined}
          />
          <Field label="PAN number" placeholder="ABCDE1234F" maxLength={10} value={pan} onChange={(e) => setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} error={errors.panNumber} />
        </Grid>
        <div className="grid gap-4 sm:grid-cols-2">
          {KYC_DOCS.map((d) => (
            <div key={d.key}>
              <FileDrop
                label={`${d.label}${d.required ? '' : ' (optional)'}`}
                file={files[d.key]}
                existing={k[d.key]?.filename}
                capture={d.capture}
                accept={d.accept}
                hint={d.hint}
                onChange={(f) => setFiles((o) => ({ ...o, [d.key]: f }))}
              />
              {errors[d.key] && <p className="mt-1 text-xs text-red-600">{errors[d.key]}</p>}
            </div>
          ))}
        </div>
        <Banner tone="info" icon={Info}>
          Your documents are uploaded securely and used only to verify your identity for this loan.
        </Banner>
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ bank */

export function BankStep({ loan, onSaved }) {
  const { user } = useStore()
  const b = loan.bank || {}
  const [f, setF] = useState({
    accountHolderName: b.accountHolderName || [loan.basic?.firstName, loan.basic?.lastName].filter(Boolean).join(' ') || user?.fullName || '',
    accountNumber: b.accountNumber || '',
    confirmAccountNumber: b.accountNumber || '',
    ifsc: b.ifsc || '',
    bankName: b.bankName || '',
    branch: b.branch || '',
    accountType: b.accountType || 'savings',
  })
  const [autoDebit, setAutoDebit] = useState(b.autoDebitConsent ?? true)
  const { busy, errors, setErrors, run } = useSave(onSaved, 'bank')
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e?.target ? e.target.value : e }))
  const submit = (e) => {
    e.preventDefault()
    if (
      !check(
        {
          accountHolderName: [!!f.accountHolderName.trim(), 'Enter the account holder name'],
          accountNumber: [RX.account.test(f.accountNumber), 'Account number must be 9 to 18 digits'],
          confirmAccountNumber: [f.confirmAccountNumber === f.accountNumber, 'Account numbers do not match'],
          ifsc: [RX.ifsc.test(f.ifsc), 'Enter a valid IFSC (e.g. SBIN0001234)'],
          bankName: [!!f.bankName.trim(), 'Enter the bank name'],
        },
        setErrors
      )
    )
      return
    run(() => api.put('/loans/current/bank', formData({ ...f, accountHolderName: f.accountHolderName.trim(), bankName: f.bankName.trim(), branch: f.branch.trim(), autoDebitConsent: autoDebit })))
  }
  return (
    <form onSubmit={submit}>
      <StepCard title="Bank account" sub="Your loan will be credited to this account. It must be in your own name." footer={<Button size="lg" type="submit" loading={busy}>Continue <ArrowRight className="size-4" /></Button>}>
        <Grid>
          <Field label="Account holder name" value={f.accountHolderName} onChange={set('accountHolderName')} error={errors.accountHolderName} />
          <Field label="IFSC code" maxLength={11} placeholder="SBIN0001234" value={f.ifsc} onChange={(e) => set('ifsc')(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} error={errors.ifsc} />
          <Field label="Account number" inputMode="numeric" value={f.accountNumber} onChange={(e) => set('accountNumber')(e.target.value.replace(/\D/g, '').slice(0, 18))} error={errors.accountNumber} />
          <Field label="Confirm account number" inputMode="numeric" value={f.confirmAccountNumber} onChange={(e) => set('confirmAccountNumber')(e.target.value.replace(/\D/g, '').slice(0, 18))} onPaste={(e) => e.preventDefault()} error={errors.confirmAccountNumber} />
          <Field label="Bank name" value={f.bankName} onChange={set('bankName')} error={errors.bankName} />
          <Field label="Branch" hint="(optional)" value={f.branch} onChange={set('branch')} />
        </Grid>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Account type</p>
          <ChoiceGroup
            value={f.accountType}
            onChange={set('accountType')}
            options={[
              { value: 'savings', label: 'Savings' },
              { value: 'current', label: 'Current' },
            ]}
          />
        </div>
        <Check checked={autoDebit} onChange={setAutoDebit}>
          I agree to set up auto-debit (NACH / UPI AutoPay) on this account for my EMIs, if offered by the lender.
        </Check>
      </StepCard>
    </form>
  )
}

/* ------------------------------------------------------------------ review & sign */

export function ReviewStep({ loan, product, onSubmitted, goTo }) {
  const { settings } = useStore()
  const o = loan.offer || {}
  const b = loan.basic || {}
  const bank = loan.bank || {}
  const acc = String(bank.accountNumber || '')
  const name = `${b.firstName || ''} ${b.lastName || ''}`.trim()
  const [agree, setAgree] = useState(false)
  const [sign, setSign] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = useMemo(() => {
    const r = [
      ['Name', name, 'basic'],
      ['Date of birth', date(b.dob), 'basic'],
      ['Loan type', loan.productName || product?.name, null],
      ['PAN', loan.kyc?.panNumber || '—', 'kyc'],
      ['Aadhaar', loan.kyc?.aadhaarNumber || '—', 'kyc'],
    ]
    if (loan.employment?.companyName) r.push(['Company', loan.employment.companyName, 'employment'])
    ;(product?.fields || []).forEach((f) => {
      const v = loan.productDetails?.[f.key]
      if (v !== undefined && v !== null && v !== '') r.push([f.label.replace(/\s*\(.*\)$/, ''), f.label.includes('₹') ? inr(v) : String(v), 'product'])
    })
    r.push(['City', loan.address?.city || '—', 'address'])
    r.push(['Bank', `${bank.bankName || ''} · XXXX${acc.slice(-4)}`, 'bank'])
    r.push(['IFSC', bank.ifsc || '—', 'bank'])
    return r
  }, [loan, product, name, b.dob, bank.bankName, bank.ifsc, acc])

  const submit = async () => {
    if (!agree) return toast.error('Please accept the loan agreement')
    if (sign.trim().toLowerCase().replace(/\s+/g, ' ') !== name.toLowerCase().replace(/\s+/g, ' ')) return toast.error(`Type your full name "${name}" to sign`)
    setBusy(true)
    try {
      const r = await api.post('/loans/current/submit', { agreementAccepted: true, signatureName: sign.trim() })
      onSubmitted(r.data.data.loan)
    } catch (e) {
      toast.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="hero-grad rounded-3xl p-6 text-white sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <p className="text-white/70">Loan amount applied</p>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{loan.productName}</span>
        </div>
        <p className="mt-1 text-5xl font-extrabold tracking-tight">{inr(o.amount)}</p>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            ['Tenure', fmtTenure(o.tenureMonths)],
            ['Monthly EMI', inr(o.emi)],
            ['Interest', `${o.interestRate ?? '—'}% p.a.`],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-white/65">{k}</p>
              <p className="text-lg font-extrabold">{v}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-xs text-white/65">Final amount, interest and fee are confirmed after approval in your Key Fact Statement.</p>
      </div>
      <Card>
        <h3 className="text-lg font-extrabold">Your details</h3>
        <div className="mt-3">
          {rows.map(([k, v, step]) => (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-dashed border-black/8 py-2.5 text-sm last:border-0">
              <span className="text-muted">{k}</span>
              <span className="flex items-center gap-3 text-right font-semibold">
                {v}
                {step && goTo && (
                  <button className="text-xs font-bold text-brand-600 hover:underline" onClick={() => goTo(step)}>
                    Edit
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="text-lg font-extrabold">Loan agreement</h3>
        <p className="mt-3 rounded-xl bg-lav-50 p-4 text-sm leading-relaxed text-ink/80">
          I, {name}, apply for a {(loan.productName || 'personal loan').toLowerCase()} of {inr(o.amount)} repayable in {o.tenureMonths} monthly instalments of {inr(o.emi)} at {o.interestRate}% p.a. on reducing balance. I confirm that all information and documents provided by me are true and belong to me. I authorise {settings?.companyName || 'Credit Ventures'} and its lending partner to verify them, obtain my credit report, and disburse the loan only to my bank account listed above. I understand the final sanction is subject to verification, that I may cancel within the cooling-off period by repaying the principal and proportionate interest, and that delayed payments may attract charges as per the agreement and be reported to credit bureaus.
        </p>
        <Check className="mt-4" checked={agree} onChange={setAgree}>
          I have read and accept the loan agreement,{' '}
          <Link to="/terms" target="_blank" className="font-semibold text-brand-600 underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy-policy" target="_blank" className="font-semibold text-brand-600 underline">
            Privacy Policy
          </Link>
          .
        </Check>
        <Field className="mt-5 sm:max-w-sm" label="Type your full name to e-sign" help={`Must match: ${name}`} value={sign} onChange={(e) => setSign(e.target.value)} />
        <Button size="lg" className="mt-6 w-full sm:w-auto" loading={busy} onClick={submit}>
          Sign & submit application
        </Button>
      </Card>
    </div>
  )
}
