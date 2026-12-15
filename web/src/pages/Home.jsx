import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CheckCircle2, ShieldCheck, Smartphone, Zap } from 'lucide-react'
import { useStore } from '../lib/store'
import { compactInr, num } from '../lib/format'
import EmiCalculator from '../components/EmiCalculator'
import EnquiryForm from '../components/EnquiryForm'
import { AppBand, Faq, Features, HowItWorks, ProductGrid, SectionHead } from '../components/Sections'
import { PageLoader, ErrorBox } from '../components/ui'

export default function Home() {
  const { settings, products, banners, configError, loadConfig, user, activeLoan } = useStore()
  if (configError && !settings) return <ErrorBox message={configError} onRetry={loadConfig} />
  if (!settings) return <PageLoader />

  const maxAll = Math.max(...products.map((p) => num(p.maxAmount)), 0)
  const minRate = Math.min(...products.map((p) => num(p.interestRate)).filter(Boolean))
  const showForm = settings.enquiryForm?.enabled !== false && settings.enquiryForm?.fields?.length > 0
  const stats = [
    { k: 'Loans up to', v: compactInr(maxAll), icon: BadgeCheck },
    { k: 'Interest from', v: `${minRate}% p.a.`, icon: Zap },
    { k: 'Loan types', v: `${products.length}`, icon: Smartphone },
    { k: 'Application', v: '100% online', icon: ShieldCheck },
  ]
  const applyTo = user ? (activeLoan ? '/account' : '/apply') : '/login?next=/apply'

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-lav-100">
        <div className="absolute -right-40 -top-40 size-[34rem] rounded-full bg-accent-500/10" />
        <div className="absolute -bottom-48 -left-32 size-[28rem] rounded-full bg-brand-500/10" />
        <div className={`container-x relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 ${showForm ? 'pb-8 pt-12 lg:pb-10 lg:pt-16' : 'py-14 lg:py-20'}`}>
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-brand-600 shadow-sm">
              <Zap className="size-3.5 text-accent-500" /> 100% digital · No branch visit
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              Loans made <span className="text-brand-600">simple</span>, fast and <span className="text-accent-600">transparent</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              {settings.tagline || 'Instant personal loans, made simple'}. Check your offer in minutes, upload documents online and track every step – on the web or in our app.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={applyTo} className="inline-flex h-13 items-center gap-2 rounded-xl bg-brand-600 px-7 text-base font-bold text-white shadow-lg shadow-brand-600/20 hover:bg-brand-700">
                {activeLoan ? 'Continue my application' : 'Apply now'} <ArrowRight className="size-5" />
              </Link>
              <Link to="/emi-calculator" className="inline-flex h-13 items-center rounded-xl border-[1.5px] border-brand-600 bg-white px-7 text-base font-bold text-brand-600 hover:bg-brand-50">
                Calculate EMI
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/75">
              {['No hidden charges', 'Pay fee only after approval', 'Track status online'].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-accent-500" /> {t}
                </span>
              ))}
            </div>
          </div>
          {showForm ? <EnquiryForm /> : <StatCards stats={stats} />}
        </div>
        {showForm && (
          <div className="container-x relative pb-14 lg:pb-20">
            <StatCards stats={stats} strip />
          </div>
        )}
      </section>

      {banners.length > 0 && (
        <section className="container-x pt-14">
          <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
            {banners.map((b) => (
              <div key={b._id} className="relative w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl text-white sm:w-[48%] lg:w-[32%]" style={{ background: b.bgColor || '#0f4f3c' }}>
                {b.imageUrl && <img src={b.imageUrl} alt="" className="absolute inset-0 size-full object-cover opacity-90" />}
                <div className="relative min-h-36 bg-gradient-to-r from-black/45 to-transparent p-5">
                  <p className="text-lg font-extrabold">{b.title}</p>
                  {b.subtitle && <p className="mt-1 max-w-[80%] text-sm text-white/85">{b.subtitle}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PRODUCTS */}
      <section className="container-x py-16 sm:py-20" id="loans">
        <SectionHead eyebrow="Our loans" title="A loan for every need" sub="Choose the loan that fits you. Each loan has its own amount range, tenure and transparent pricing." />
        <ProductGrid />
      </section>

      {/* CALCULATOR */}
      <section className="bg-lav-100 py-16 sm:py-20" id="calculator">
        <div className="container-x">
          <SectionHead eyebrow="EMI calculator" title="Plan your EMI before you apply" sub="Move the slider to see your monthly EMI, total interest and fee – calculated exactly the way your loan will be." />
          <EmiCalculator />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-x py-16 sm:py-20" id="how-it-works">
        <SectionHead eyebrow="How it works" title="Get your loan in 4 simple steps" />
        <HowItWorks />
        <div className="mt-10 text-center">
          <Link to={applyTo} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">
            Start your application <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-brand-50 py-16 sm:py-20">
        <div className="container-x">
          <SectionHead eyebrow="Why Credit Ventures" title="Built on trust and transparency" />
          <Features />
        </div>
      </section>

      {/* APP */}
      <section className="container-x py-16 sm:py-20" id="download">
        <AppBand />
      </section>

      {/* FAQ */}
      <section className="bg-lav-100 py-16 sm:py-20" id="faq">
        <div className="container-x">
          <SectionHead eyebrow="FAQ" title="Frequently asked questions" />
          <Faq />
        </div>
      </section>
    </>
  )
}

function StatCards({ stats, strip }) {
  return (
    <div className={strip ? 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4' : 'grid grid-cols-2 gap-4'}>
      {stats.map((x, i) => (
        <div key={x.k} className={`rounded-3xl bg-white p-5 shadow-[0_10px_30px_rgba(15,79,60,0.08)] sm:p-6 ${!strip && i % 2 ? 'translate-y-6' : ''}`}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <x.icon className="size-5" />
          </span>
          <p className="mt-4 text-sm text-muted">{x.k}</p>
          <p className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{x.v}</p>
        </div>
      ))}
    </div>
  )
}
