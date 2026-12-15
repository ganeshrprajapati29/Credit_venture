import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, KeyRound, MessageSquareText, ShieldCheck, Smartphone } from 'lucide-react'
import { api, errorText } from '../lib/api'
import { useStore } from '../lib/store'
import { RX } from '../lib/constants'
import { Button, Card, Check, Field } from '../components/ui'

const device = () => ({
  os: 'web',
  model: (navigator.userAgentData?.platform || navigator.platform || 'Browser').slice(0, 40),
  brand: 'Web browser',
  appVersion: 'web-1.0.0',
})

export default function Login() {
  const { user, authReady, loginWith } = useStore()
  const [params] = useSearchParams()
  const next = params.get('next') || '/account'
  const nav = useNavigate()
  const [mobile, setMobile] = useState('')
  const [agree, setAgree] = useState(true)
  const [bureau, setBureau] = useState(true)
  const [sent, setSent] = useState(null) // response of /otp/send
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const otpRef = useRef(null)

  useEffect(() => {
    if (!resendIn) return
    const t = setTimeout(() => setResendIn((v) => v - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  if (authReady && user) return <Navigate to={next.startsWith('/') ? next : '/account'} replace />

  const send = async (e) => {
    e?.preventDefault()
    if (!RX.mobile.test(mobile)) return toast.error('Enter a valid 10 digit mobile number')
    if (!agree) return toast.error('Please accept the Terms & Privacy Policy')
    setBusy(true)
    try {
      const r = await api.post('/auth/otp/send', { mobile })
      setSent(r.data.data)
      setOtp('')
      setResendIn(r.data.data.resendIn || 30)
      toast.success(r.data.message)
      setTimeout(() => otpRef.current?.focus(), 50)
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e) => {
    e?.preventDefault()
    if (!/^\d{6}$/.test(otp)) return toast.error('Enter the 6 digit OTP')
    setBusy(true)
    try {
      const r = await api.post('/auth/otp/verify', {
        mobile,
        otp,
        consent: { termsAccepted: true, privacyAccepted: true, creditBureauConsent: bureau, permissions: [] },
        device: device(),
      })
      loginWith(r.data.data)
      toast.success(r.data.data.isNew ? 'Welcome to Credit Ventures!' : 'Welcome back!')
      nav(next.startsWith('/') ? next : '/account', { replace: true })
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-lav-100">
      <div className="container-x grid min-h-[78vh] items-center gap-10 py-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <h1 className="text-4xl font-extrabold tracking-tight">Login or sign up in seconds</h1>
          <p className="mt-4 max-w-md text-lg text-muted">Use your mobile number. The same account works on this website and in the Credit Ventures app.</p>
          <ul className="mt-8 space-y-4">
            {[
              [Smartphone, 'One account', 'Start on the website, continue in the app – or the other way round.'],
              [ShieldCheck, 'Secure', 'OTP verification and encrypted HTTPS connection.'],
              [KeyRound, 'No password to remember', 'We send a fresh one-time password every time.'],
            ].map(([Icon, t, d]) => (
              <li key={t} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                  <Icon className="size-5" />
                </span>
                <span>
                  <b className="block">{t}</b>
                  <span className="text-sm text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
          {!sent ? (
            <form onSubmit={send} className="space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold">Enter your mobile number</h2>
                <p className="mt-1 text-sm text-muted">We will send you a 6 digit OTP to verify it.</p>
              </div>
              <Field
                label="Mobile number"
                prefix="+91"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10 digit mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="[&_input]:pl-12"
                autoFocus
              />
              <Check checked={agree} onChange={setAgree}>
                I agree to the{' '}
                <Link to="/terms" target="_blank" className="font-semibold text-brand-600 underline">
                  Terms & Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" target="_blank" className="font-semibold text-brand-600 underline">
                  Privacy Policy
                </Link>
                .
              </Check>
              <Check checked={bureau} onChange={setBureau}>
                I allow Credit Ventures and its lending partner to fetch my credit report to evaluate my loan application.
              </Check>
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                Get OTP
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-5">
              <button type="button" className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink" onClick={() => setSent(null)}>
                <ArrowLeft className="size-4" /> Change number
              </button>
              <div>
                <h2 className="text-2xl font-extrabold">Verify OTP</h2>
                <p className="mt-1 text-sm text-muted">Sent to +91 {mobile}</p>
              </div>
              {sent.otp && (
                <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_6px_18px_rgba(0,0,0,0.1)] ring-1 ring-[#eee8f6]">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <MessageSquareText className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block text-[11px] font-semibold text-muted">CV-CRDVNT · now</span>
                    Your Credit Ventures OTP is <b className="tracking-widest text-brand-600">{sent.otp}</b>
                  </span>
                  <button type="button" className="text-sm font-bold text-brand-600 hover:underline" onClick={() => setOtp(String(sent.otp))}>
                    Auto-fill
                  </button>
                </div>
              )}
              <Field
                label="6 digit OTP"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                ref={otpRef}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="[&_input]:text-center [&_input]:text-2xl [&_input]:font-extrabold [&_input]:tracking-[0.5em]"
              />
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                Verify & continue
              </Button>
              <p className="text-center text-sm text-muted">
                Didn&apos;t get it?{' '}
                {resendIn > 0 ? (
                  <span>Resend in {resendIn}s</span>
                ) : (
                  <button type="button" className="font-bold text-brand-600" onClick={send} disabled={busy}>
                    Resend OTP
                  </button>
                )}
              </p>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
