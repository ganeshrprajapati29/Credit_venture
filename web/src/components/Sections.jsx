import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, ChevronDown, Clock, Download, FileCheck2, IdCard, Landmark, Lock, ReceiptIndianRupee, ShieldCheck, Smartphone, Wallet } from 'lucide-react'
import { useStore } from '../lib/store'
import { compactInr } from '../lib/format'
import { APK_URL, productIcon } from './Layout'
import { cx } from './ui'

export function SectionHead({ eyebrow, title, sub, center = true }) {
  return (
    <div className={cx('mb-10 max-w-2xl', center && 'mx-auto text-center')}>
      {eyebrow && <p className="mb-2 text-sm font-bold uppercase tracking-wider text-accent-600">{eyebrow}</p>}
      <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-[16px] leading-relaxed text-muted">{sub}</p>}
    </div>
  )
}

export function ProductGrid() {
  const { products } = useStore()
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => {
        const Icon = productIcon(p)
        return (
          <Link key={p.key} to={`/loans/${p.key}`} className="group flex flex-col rounded-2xl border border-black/5 bg-white p-6 shadow-[0_2px_16px_rgba(15,79,60,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(15,79,60,0.12)]">
            <span className="flex size-12 items-center justify-center rounded-2xl text-white" style={{ background: p.color || '#0f4f3c' }}>
              <Icon className="size-6" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold">{p.name}</h3>
            <p className="mt-1 flex-1 text-sm text-muted">{p.tagline}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-lav-50 p-3 text-sm">
              <div>
                <p className="text-xs text-muted">Up to</p>
                <p className="font-extrabold">{compactInr(p.maxAmount)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Interest from</p>
                <p className="font-extrabold">{p.interestRate}% p.a.</p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600">
              Know more <ArrowRight className="size-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
        )
      })}
    </div>
  )
}

export const STEPS = [
  { icon: Smartphone, title: 'Sign in with mobile OTP', text: 'Verify your mobile number – no long forms, no branch visit.' },
  { icon: Wallet, title: 'Check your offer', text: 'Share basic details and see your eligible amount, EMI and tenure instantly.' },
  { icon: FileCheck2, title: 'Upload KYC & bank details', text: 'Upload Aadhaar, PAN and a selfie, add your bank account and e-sign.' },
  { icon: Landmark, title: 'Get money in your bank', text: 'After approval, accept the Key Fact Statement and the loan is credited to your account.' },
]

export function HowItWorks() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <div key={s.title} className="relative rounded-2xl border border-black/5 bg-white p-6 shadow-[0_2px_16px_rgba(15,79,60,0.06)]">
          <span className="absolute right-5 top-4 text-4xl font-extrabold text-brand-100">{i + 1}</span>
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <s.icon className="size-6" />
          </span>
          <h3 className="mt-4 font-extrabold">{s.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
        </div>
      ))}
    </div>
  )
}

export const FEATURES = [
  { icon: Clock, title: 'Quick decisions', text: 'Simple online application with status updates at every stage.' },
  { icon: ReceiptIndianRupee, title: 'Transparent charges', text: 'Interest, processing fee and APR shown upfront in the Key Fact Statement. No hidden charges.' },
  { icon: ShieldCheck, title: 'Safe & private', text: 'Data travels over HTTPS. We never read your SMS, contacts, gallery or location.' },
  { icon: BadgeCheck, title: 'No payment before approval', text: 'Nothing is charged until your loan is approved and you accept the final terms.' },
  { icon: IdCard, title: 'Minimal documents', text: 'Aadhaar, PAN, a selfie and your bank account details are usually enough.' },
  { icon: Lock, title: 'Your consent first', text: 'Credit checks and documents are used only with your consent, only for your loan.' },
]

export function Features() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((f) => (
        <div key={f.title} className="flex gap-4 rounded-2xl bg-white/70 p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
            <f.icon className="size-5" />
          </span>
          <div>
            <h3 className="font-extrabold">{f.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{f.text}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function faqList(settings) {
  const l = settings?.loan || {}
  return [
    ['Who can apply?', `Indian residents aged ${l.minAge || 21}–${l.maxAge || 58} years with a regular income, a valid PAN, Aadhaar and an active bank account in their own name.`],
    ['How much can I borrow?', 'It depends on the loan type and your income. Each loan page shows its range; your exact eligible amount is shown right after you fill your basic details.'],
    ['What documents do I need?', 'Aadhaar (front and back), PAN card, a selfie and your bank account details. Some loan types ask a few extra details, e.g. about your business, property or vehicle.'],
    ['Are there any charges before approval?', 'No. A processing fee (if any) is payable only after your loan is approved and you have accepted the Key Fact Statement.'],
    ['How do I track my application?', 'Log in on this website or in the app. "My account" shows every stage of your application, the approved terms and your EMI schedule.'],
    ['How do I repay?', 'Pay your EMI by UPI / NEFT / IMPS to the account shown in your loan and upload the payment receipt with the UTR number. We verify and mark it paid.'],
    ['Is my data safe?', 'Yes. Your details are sent over HTTPS, stored securely and shared only with our lending partner and credit bureaus with your consent.'],
  ]
}

export function Faq() {
  const { settings } = useStore()
  const [open, setOpen] = useState(0)
  return (
    <div className="mx-auto max-w-3xl divide-y divide-black/5 rounded-2xl border border-black/5 bg-white">
      {faqList(settings).map(([q, a], i) => (
        <div key={q}>
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold" onClick={() => setOpen(open === i ? -1 : i)}>
            {q}
            <ChevronDown className={cx('size-5 shrink-0 text-muted transition', open === i && 'rotate-180')} />
          </button>
          {open === i && <p className="-mt-1 px-5 pb-5 text-sm leading-relaxed text-muted">{a}</p>}
        </div>
      ))}
    </div>
  )
}

export function AppBand() {
  return (
    <div className="hero-grad relative overflow-hidden rounded-3xl px-6 py-10 text-white sm:px-12 sm:py-14">
      <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/5" />
      <div className="absolute -bottom-20 right-24 size-48 rounded-full bg-accent-500/20" />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your loan in your pocket</h2>
          <p className="mt-3 max-w-xl text-white/75">
            Apply, upload documents with your camera, track every stage and pay EMIs from the Credit Ventures Android app. Same account on the app and this website.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={APK_URL} download className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 font-bold text-brand-700 hover:bg-brand-50">
              <Download className="size-5" /> Download for Android
            </a>
            <Link to="/apply" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 px-5 font-bold hover:bg-white/10">
              Apply on the website <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="hidden justify-center lg:flex">
          <div className="w-56 rounded-[2rem] border-4 border-white/20 bg-white p-4 text-ink shadow-2xl">
            <div className="flex items-center gap-2">
              <img src="/logo.svg" className="size-7 rounded-lg" alt="" />
              <span className="text-sm font-extrabold text-brand-700">Credit Ventures</span>
            </div>
            <div className="hero-grad mt-4 rounded-2xl p-4 text-white">
              <p className="text-[11px] text-white/70">Pre-approved up to</p>
              <p className="text-2xl font-extrabold">₹2,00,000</p>
              <p className="mt-2 text-[11px] text-white/70">EMI from ₹1,876/month</p>
            </div>
            {['Application submitted', 'Document verification', 'Loan approved'].map((t, i) => (
              <div key={t} className="mt-3 flex items-center gap-2 text-xs font-semibold">
                <span className={cx('size-3 rounded-full', i < 2 ? 'bg-accent-500' : 'bg-gray-200')} />
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
