import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Briefcase, Car, ChevronDown, Download, Gem, GraduationCap, Home, LogOut, Mail, MapPin, Menu, Phone, User, Wallet, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { cx } from './ui'

export const APK_URL = '/CreditVentures.apk'

const ICONS = { personal: Wallet, business: Briefcase, home: Home, gold: Gem, vehicle: Car, education: GraduationCap }
export const productIcon = (p) => ICONS[p?.icon] || ICONS[p?.key] || Wallet

export function Logo({ light }) {
  const { settings } = useStore()
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <img src="/logo.svg" alt="" className="size-9 rounded-xl" />
      <span className={cx('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-brand-700')}>{settings?.appName || 'Credit Ventures'}</span>
    </Link>
  )
}

function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) return el.scrollIntoView({ behavior: 'smooth' })
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function Header() {
  const { user, products, unread, logout } = useStore()
  const [open, setOpen] = useState(false)
  const [loansOpen, setLoansOpen] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => {
    setOpen(false)
    setLoansOpen(false)
  }, [loc.pathname, loc.hash])

  const link = ({ isActive }) => cx('rounded-lg px-3 py-2 text-[15px] font-semibold transition hover:text-brand-600', isActive ? 'text-brand-600' : 'text-ink/80')

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          <div className="relative" onMouseLeave={() => setLoansOpen(false)}>
            <button className="flex items-center gap-1 rounded-lg px-3 py-2 text-[15px] font-semibold text-ink/80 hover:text-brand-600" onMouseEnter={() => setLoansOpen(true)} onClick={() => setLoansOpen((v) => !v)}>
              Loans <ChevronDown className="size-4" />
            </button>
            {loansOpen && (
              <div className="absolute left-0 top-full w-72 pt-2">
                <div className="rounded-2xl border border-black/5 bg-white p-2 shadow-xl">
                  {products.map((p) => {
                    const Icon = productIcon(p)
                    return (
                      <Link key={p.key} to={`/loans/${p.key}`} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-brand-50">
                        <span className="flex size-9 items-center justify-center rounded-lg text-white" style={{ background: p.color || '#0f4f3c' }}>
                          <Icon className="size-4" />
                        </span>
                        <span>
                          <span className="block text-sm font-bold">{p.name}</span>
                          <span className="block text-xs text-muted">{p.tagline}</span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
          <NavLink to="/emi-calculator" className={link}>
            EMI Calculator
          </NavLink>
          <NavLink to="/how-it-works" className={link}>
            How it works
          </NavLink>
          <NavLink to="/about" className={link}>
            About
          </NavLink>
          <NavLink to="/contact" className={link}>
            Contact
          </NavLink>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <a href={APK_URL} download className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-600 hover:bg-brand-50">
            <Download className="size-4" /> Get the app
          </a>
          {user ? (
            <>
              <Link to="/account/notifications" className="relative rounded-xl p-2.5 text-ink/70 hover:bg-brand-50" aria-label="Notifications">
                <Bell className="size-5" />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-red-500" />}
              </Link>
              <Link to="/account" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
                <User className="size-4" /> My account
              </Link>
            </>
          ) : (
            <Link to="/login" className="inline-flex h-10 items-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
              Login / Apply
            </Link>
          )}
        </div>
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-black/5 bg-white lg:hidden">
          <div className="container-x flex flex-col gap-1 py-3">
            <p className="px-3 pt-1 text-xs font-bold uppercase tracking-wide text-muted">Loans</p>
            <div className="grid grid-cols-2 gap-1">
              {products.map((p) => (
                <Link key={p.key} to={`/loans/${p.key}`} className="rounded-lg px-3 py-2 text-[15px] font-semibold text-ink/80 hover:bg-brand-50">
                  {p.name}
                </Link>
              ))}
            </div>
            <div className="my-1 border-t border-black/5" />
            {[
              ['/emi-calculator', 'EMI Calculator'],
              ['/how-it-works', 'How it works'],
              ['/about', 'About us'],
              ['/contact', 'Contact'],
            ].map(([to, l]) => (
              <Link key={to} to={to} className="rounded-lg px-3 py-2 text-[15px] font-semibold text-ink/80 hover:bg-brand-50">
                {l}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={APK_URL} download className="flex h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-brand-600 text-sm font-semibold text-brand-600">
                <Download className="size-4" /> Get the app
              </a>
              {user ? (
                <Link to="/account" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white">
                  <User className="size-4" /> My account
                </Link>
              ) : (
                <Link to="/login" className="flex h-11 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white">
                  Login / Apply
                </Link>
              )}
            </div>
            {user && (
              <button
                onClick={() => {
                  logout()
                  nav('/')
                }}
                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600"
              >
                <LogOut className="size-4" /> Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  const { settings, products } = useStore()
  const s = settings || {}
  const sup = s.support || {}
  return (
    <footer className="bg-brand-700 text-white/80">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 text-sm leading-relaxed text-white/70">{s.tagline || 'Instant personal loans, made simple'}. 100% digital application, transparent charges and quick decisions.</p>
          <a href={APK_URL} download className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-brand-700 hover:bg-brand-50">
            <Download className="size-4" /> Download Android app
          </a>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Loans</h4>
          <ul className="space-y-2.5 text-sm">
            {products.map((p) => (
              <li key={p.key}>
                <Link to={`/loans/${p.key}`} className="hover:text-white">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Company</h4>
          <ul className="space-y-2.5 text-sm">
            {[
              ['/about', 'About us'],
              ['/how-it-works', 'How it works'],
              ['/emi-calculator', 'EMI calculator'],
              ['/contact', 'Contact us'],
              ['/privacy-policy', 'Privacy policy'],
              ['/terms', 'Terms & conditions'],
              ['/loan-policy', 'Loan policy'],
              ['/grievance', 'Grievance redressal'],
            ].map(([to, l]) => (
              <li key={to}>
                <Link to={to} className="hover:text-white">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Contact</h4>
          <ul className="space-y-3 text-sm">
            {sup.email && (
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0" />
                <a href={`mailto:${sup.email}`} className="break-all hover:text-white">
                  {sup.email}
                </a>
              </li>
            )}
            {sup.phone && (
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0" />
                <a href={`tel:${sup.phone.replace(/\s/g, '')}`} className="hover:text-white">
                  {sup.phone}
                </a>
              </li>
            )}
            {sup.address && (
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                <span>{sup.address}</span>
              </li>
            )}
            {sup.hours && <li className="text-white/60">{sup.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x space-y-3 py-6 text-xs leading-relaxed text-white/55">
          <p>
            {s.lendingPartner
              ? `Loans are provided by our lending partner ${s.lendingPartner}${s.nbfcRegistration ? ` (Reg. no. ${s.nbfcRegistration})` : ''}. `
              : 'Loans are subject to eligibility, verification and approval by our lending partner. '}
            Interest rate, APR, processing fee and all charges are shown in the Key Fact Statement before you accept a loan. The EMI calculator is for illustration only and is not a loan offer. We never ask for any payment before your loan is approved.
          </p>
          <p>© {new Date().getFullYear()} {s.companyName || 'Credit Ventures'}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
