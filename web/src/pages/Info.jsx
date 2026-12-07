import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, FileText, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { compactInr, inr, tenure } from '../lib/format'
import EmiCalculator from '../components/EmiCalculator'
import { productIcon } from '../components/Layout'
import { AppBand, Faq, Features, HowItWorks, SectionHead } from '../components/Sections'
import { Card, ErrorBox, PageLoader } from '../components/ui'

function PageHero({ title, sub, children }) {
  return (
    <section className="bg-lav-100">
      <div className="container-x py-12 sm:py-16">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        {sub && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{sub}</p>}
        {children}
      </div>
    </section>
  )
}

function useReady() {
  const { settings, configError, loadConfig } = useStore()
  if (configError && !settings) return <ErrorBox message={configError} onRetry={loadConfig} />
  if (!settings) return <PageLoader />
  return null
}

const DOCS_BASE = ['Aadhaar card (front & back)', 'PAN card', 'A selfie', 'Bank account details']
const STEP_DOCS = {
  employment: 'Employer name and office address',
  product: null,
}

export function LoanProduct() {
  const { key } = useParams()
  const { product, user, activeLoan } = useStore()
  const wait = useReady()
  if (wait) return wait
  const p = product(key)
  if (!p) return <NotFound />
  const Icon = productIcon(p)
  const applyTo = user ? (activeLoan ? '/account' : `/apply?product=${p.key}`) : `/login?next=${encodeURIComponent(`/apply?product=${p.key}`)}`
  const tenures = p.tenureOptions || []
  const docs = [...DOCS_BASE, ...(p.steps || []).map((s) => STEP_DOCS[s]).filter(Boolean)]
  return (
    <>
      <section className="bg-lav-100">
        <div className="container-x grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="flex size-14 items-center justify-center rounded-2xl text-white" style={{ background: p.color || '#0f4f3c' }}>
              <Icon className="size-7" />
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">{p.name}</h1>
            <p className="mt-3 text-lg text-muted">{p.tagline}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={applyTo} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">
                Apply for {p.name} <ArrowRight className="size-4" />
              </Link>
              <a href="#calculator" className="inline-flex h-12 items-center rounded-xl border-[1.5px] border-brand-600 bg-white px-6 font-bold text-brand-600 hover:bg-brand-50">
                Calculate EMI
              </a>
            </div>
          </div>
          <Card className="grid grid-cols-2 gap-5">
            {[
              ['Loan amount', `${compactInr(p.minAmount)} – ${compactInr(p.maxAmount)}`],
              ['Interest rate', `From ${p.interestRate}% p.a.`],
              ['Tenure', tenures.length ? `${tenure(Math.min(...tenures))} – ${tenure(Math.max(...tenures))}` : '—'],
              ['Processing fee', `${p.processingFeePercent}% + GST${p.minProcessingFee ? ` (min ${inr(p.minProcessingFee)})` : ''}`],
              ['Minimum income', `${inr(p.minMonthlyIncome)} / month`],
              ['Application', '100% online'],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-xs font-semibold text-muted">{k}</p>
                <p className="mt-1 font-extrabold">{v}</p>
              </div>
            ))}
          </Card>
        </div>
      </section>

      <section className="container-x grid gap-6 py-14 lg:grid-cols-3">
        <Card>
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <CheckCircle2 className="size-5 text-accent-500" /> Eligibility
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
            <li>• Indian resident</li>
            <li>• Regular {p.incomeLabel ? p.incomeLabel.toLowerCase() : 'monthly income'} of at least {inr(p.minMonthlyIncome)}</li>
            <li>• Valid PAN and Aadhaar</li>
            <li>• Bank account in your own name</li>
          </ul>
        </Card>
        <Card>
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <FileText className="size-5 text-accent-500" /> Documents
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
            {docs.map((d) => (
              <li key={d}>• {d}</li>
            ))}
            {p.fields?.length > 0 && <li>• {p.detailsTitle || 'A few details about this loan'}</li>}
          </ul>
        </Card>
        <Card>
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <Clock className="size-5 text-accent-500" /> After you apply
          </h3>
          <ol className="mt-4 space-y-2.5 text-sm text-ink/80">
            {['Application submitted', ...(p.reviewSteps || []), 'Loan approved', 'Money disbursed'].map((s, i) => (
              <li key={s}>
                {i + 1}. {s}
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <section className="bg-lav-100 py-14" id="calculator">
        <div className="container-x">
          <SectionHead title={`${p.name} EMI calculator`} />
          <EmiCalculator initialProduct={p.key} />
        </div>
      </section>

      <section className="container-x py-14">
        <SectionHead title="How to apply" />
        <HowItWorks />
      </section>
    </>
  )
}

export function CalculatorPage() {
  const wait = useReady()
  if (wait) return wait
  return (
    <>
      <PageHero title="EMI calculator" sub="Choose a loan, set the amount and tenure, and see your EMI, interest, processing fee and APR instantly." />
      <section className="container-x py-12">
        <EmiCalculator />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            ['What is EMI?', 'Equated Monthly Instalment – the fixed amount you pay every month. It includes part of the principal and the interest.'],
            ['Reducing balance', 'Interest is charged only on the outstanding principal, so the interest part of your EMI falls every month.'],
            ['APR', 'Annual Percentage Rate shows the true yearly cost of the loan including the processing fee.'],
          ].map(([t, d]) => (
            <Card key={t}>
              <h3 className="font-extrabold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}

export function HowItWorksPage() {
  const wait = useReady()
  if (wait) return wait
  return (
    <>
      <PageHero title="How it works" sub="From sign-in to money in your bank – everything happens online, with clear status updates at every step." />
      <section className="container-x py-14">
        <HowItWorks />
      </section>
      <section className="bg-brand-50 py-14">
        <div className="container-x">
          <SectionHead title="Why customers choose us" />
          <Features />
        </div>
      </section>
      <section className="container-x py-14">
        <SectionHead title="Frequently asked questions" />
        <Faq />
      </section>
    </>
  )
}

export function About() {
  const { settings } = useStore()
  const wait = useReady()
  if (wait) return wait
  const s = settings
  return (
    <>
      <PageHero title={`About ${s.appName || 'Credit Ventures'}`} sub={`${s.companyName || 'Credit Ventures'} makes borrowing simple, fast and transparent – a fully digital loan journey with clear terms and real people to help you.`} />
      <section className="container-x grid gap-6 py-14 md:grid-cols-3">
        {[
          ['Our mission', 'To give every Indian quick and fair access to credit – without paperwork, branch visits or hidden charges.'],
          ['How we work', 'You apply online, our team verifies your documents, and our lending partner approves and disburses the loan. You see every stage live.'],
          ['Responsible lending', 'Final terms are shared in a Key Fact Statement before you accept. We follow fair practice guidelines and respect your privacy.'],
        ].map(([t, d]) => (
          <Card key={t}>
            <h3 className="text-lg font-extrabold">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
          </Card>
        ))}
      </section>
      {s.lendingPartner && (
        <section className="container-x pb-6">
          <Card className="flex items-start gap-4">
            <ShieldCheck className="mt-1 size-6 shrink-0 text-accent-500" />
            <div>
              <h3 className="font-extrabold">Lending partner</h3>
              <p className="mt-1 text-sm text-muted">
                {s.lendingPartner}
                {s.nbfcRegistration ? ` · Registration no. ${s.nbfcRegistration}` : ''}
              </p>
            </div>
          </Card>
        </section>
      )}
      <section className="container-x py-14">
        <AppBand />
      </section>
    </>
  )
}

export function Contact() {
  const { settings } = useStore()
  const wait = useReady()
  if (wait) return wait
  const sup = settings.support || {}
  const g = settings.grievanceOfficer || {}
  const items = [
    sup.phone && { icon: Phone, k: 'Call us', v: sup.phone, href: `tel:${sup.phone.replace(/\s/g, '')}` },
    sup.whatsapp && { icon: MessageCircle, k: 'WhatsApp', v: sup.whatsapp, href: `https://wa.me/${sup.whatsapp.replace(/\D/g, '')}` },
    sup.email && { icon: Mail, k: 'Email', v: sup.email, href: `mailto:${sup.email}` },
    sup.address && { icon: MapPin, k: 'Office', v: sup.address },
    sup.hours && { icon: Clock, k: 'Working hours', v: sup.hours },
  ].filter(Boolean)
  return (
    <>
      <PageHero title="Contact us" sub="Questions about a loan, documents or repayments? We are happy to help." />
      <section className="container-x grid gap-5 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <Card key={i.k} className="flex gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <i.icon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-muted">{i.k}</p>
              {i.href ? (
                <a href={i.href} className="break-words font-bold hover:text-brand-600" target={i.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                  {i.v}
                </a>
              ) : (
                <p className="font-bold">{i.v}</p>
              )}
            </div>
          </Card>
        ))}
      </section>
      <section className="container-x pb-16">
        <Card>
          <h3 className="text-lg font-extrabold">Grievance redressal</h3>
          <p className="mt-2 text-sm text-muted">
            Not happy with our service? Write to us with your registered mobile number and loan ID. We reply within 48 hours and aim to resolve every complaint within 30 days.
          </p>
          {(g.name || g.email || g.phone) && (
            <p className="mt-3 text-sm">
              <b>Grievance Officer:</b> {[g.name, g.email, g.phone].filter(Boolean).join(' · ')}
            </p>
          )}
          <Link to="/grievance" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600">
            Read the grievance policy <ArrowRight className="size-4" />
          </Link>
        </Card>
      </section>
    </>
  )
}

const paras = (t) =>
  String(t)
    .split(/\n{2,}/)
    .map((p, i) => (
      <p key={i} className="mb-4 whitespace-pre-line leading-relaxed text-ink/80">
        {p.trim()}
      </p>
    ))

export function Legal({ page }) {
  const { settings } = useStore()
  const wait = useReady()
  if (wait) return wait
  const s = settings
  const name = s.appName || 'Credit Ventures'
  const sup = s.support || {}
  const g = s.grievanceOfficer || {}
  const l = s.loan || {}
  const pages = {
    privacy: {
      title: 'Privacy Policy',
      body:
        s.legal?.privacyText ||
        `${name} collects only the information you provide while applying for a loan – such as your name, mobile number, PAN, Aadhaar, address, employment and bank details and the documents you upload – and uses it only to process and service your loan application.

The website and app use your camera only when you choose to take a photo of a document or a selfie. We do not read your location, SMS, contacts, call logs or photo gallery.

Your information is shared only with our lending partner, credit bureaus (with your consent) and as required by law. It is sent over HTTPS and stored securely. You can ask us to correct or delete your data by writing to ${sup.email || 'our support team'}.`,
    },
    terms: {
      title: 'Terms & Conditions',
      body:
        s.legal?.termsText ||
        `By using ${name} you confirm that the information and documents you submit are true and belong to you.

Submitting an application does not guarantee a loan. Every application is subject to eligibility checks, verification and approval by the lending partner. The approved amount, tenure, interest rate, processing fee and all other charges are shown in the Key Fact Statement before you accept the loan.

Repay your EMIs on time. Late payment may attract charges as disclosed in your loan agreement and may affect your credit score.`,
    },
    loan: {
      title: 'Loan Policy',
      body: `Loan amounts and tenures depend on the loan type you choose – see each loan page for its range. Eligibility: Indian resident aged ${l.minAge || 21}–${l.maxAge || 58} years with a valid PAN, Aadhaar and an active bank account in your own name.

All interest rates, the annual percentage rate (APR), the processing fee and other charges are disclosed upfront in the Key Fact Statement. No amount is charged before you accept the approved offer.

The loan amount is credited only to your verified bank account.${s.lendingPartner ? `\n\nLending partner: ${s.lendingPartner}${s.nbfcRegistration ? ` (Reg. no. ${s.nbfcRegistration})` : ''}.` : ''}`,
    },
    grievance: {
      title: 'Grievance Redressal',
      body: `We want to resolve your concern quickly. Please contact us with your registered mobile number and loan ID (if any).

Customer support: ${[sup.email, sup.phone].filter(Boolean).join(' · ') || '—'}${sup.hours ? `\nHours: ${sup.hours}` : ''}${g.name || g.email || g.phone ? `\nGrievance Officer: ${[g.name, g.email, g.phone].filter(Boolean).join(' · ')}` : ''}${sup.address ? `\nAddress: ${sup.address}` : ''}

We acknowledge complaints within 48 hours and aim to resolve them within 30 days. If you are not satisfied with the resolution, you may approach the lending partner or the RBI Integrated Ombudsman (cms.rbi.org.in).`,
    },
  }
  const pg = pages[page]
  return (
    <>
      <PageHero title={pg.title} />
      <section className="container-x max-w-4xl py-12">
        <Card>{paras(pg.body)}</Card>
      </section>
    </>
  )
}

export function NotFound() {
  return (
    <div className="container-x flex min-h-[55vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-6xl font-extrabold text-brand-100">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 font-bold text-white">
        Go to home
      </Link>
    </div>
  )
}
