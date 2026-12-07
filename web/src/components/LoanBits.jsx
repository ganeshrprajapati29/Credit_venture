import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import toast from 'react-hot-toast'
import { CheckCircle2, Copy, FileText, Hourglass, ShieldCheck, XCircle } from 'lucide-react'
import { api, errorText, formData } from '../lib/api'
import { useStore } from '../lib/store'
import { RX } from '../lib/constants'
import { aprOf, dateTime, inr, num, tenure } from '../lib/format'
import { Banner, Button, Field, FileDrop, KV, Modal, Select, cx } from './ui'

/* ------------------------------------------------------------ status label + tracker (same logic as the app) */

export function loanStatusLabel(loan, product) {
  const fee = loan.feePayment || {}
  switch (loan.status) {
    case 'submitted':
      return 'Pending'
    case 'under_review': {
      const steps = product?.reviewSteps || []
      const i = num(loan.stage)
      return i < steps.length ? steps[i] : 'In review'
    }
    case 'approved':
      if (fee.required) return { unpaid: 'Approved · Pay fee', rejected: 'Fee payment failed', submitted: 'Verifying payment' }[fee.status] || 'Disbursal in process'
      return 'Disbursal in process'
    case 'disbursed':
      return 'Active'
    case 'draft':
      return 'Incomplete'
    default:
      return String(loan.status || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }
}

export function trackerSteps(loan, product) {
  const status = loan.status
  const review = product?.reviewSteps?.length ? product.reviewSteps : ['Document verification']
  const fee = loan.feePayment || {}
  const feeRequired = fee.required === true || !['approved', 'disbursed', 'closed'].includes(status)
  const labels = ['Application submitted', ...review, 'Loan approved', ...(feeRequired && fee.status !== 'waived' ? ['Processing fee'] : []), 'Money disbursed']
  let current
  if (status === 'submitted') current = 1
  else if (status === 'under_review') {
    const st = num(loan.stage)
    current = 1 + (st < 0 ? 0 : st >= review.length ? review.length - 1 : st)
  } else if (status === 'approved') {
    const feeIdx = labels.indexOf('Processing fee')
    const feeDone = ['verified', 'waived'].includes(fee.status)
    current = feeIdx >= 0 && !feeDone ? feeIdx : labels.length - 1
  } else if (status === 'disbursed' || status === 'closed') current = labels.length
  else current = 1

  const captions = {}
  const approvedIdx = labels.indexOf('Loan approved')
  if (current > approvedIdx && loan.approved?.amount) captions[approvedIdx] = `${inr(loan.approved.amount)} for ${tenure(loan.approved.tenureMonths)}`
  const feeIdx = labels.indexOf('Processing fee')
  if (feeIdx >= 0 && status === 'approved')
    captions[feeIdx] = { unpaid: `Pay ${inr(fee.amount)} to continue`, submitted: 'Payment received, verifying', rejected: 'Payment could not be verified' }[fee.status] || 'Paid'
  if (current > 0 && current <= review.length && current < labels.length && loan.stageNote) captions[current] = loan.stageNote
  return labels.map((l, i) => ({ label: l, state: i < current ? 'done' : i === current ? 'current' : 'todo', caption: captions[i] }))
}

export function Tracker({ loan, product }) {
  const steps = trackerSteps(loan, product)
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.label} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={cx(
                'flex size-6 shrink-0 items-center justify-center rounded-full border-2',
                s.state === 'done' ? 'border-accent-500 bg-accent-500 text-white' : s.state === 'current' ? 'border-amber-500 bg-amber-50' : 'border-[#dcd5e6] bg-white'
              )}
            >
              {s.state === 'done' ? <CheckCircle2 className="size-4" /> : s.state === 'current' ? <span className="size-2 animate-pulse rounded-full bg-amber-500" /> : null}
            </span>
            {i < steps.length - 1 && <span className={cx('my-1 w-0.5 flex-1', s.state === 'done' ? 'bg-accent-500' : 'bg-[#e6e0ee]')} style={{ minHeight: 22 }} />}
          </div>
          <div className="pb-4">
            <p className={cx('text-sm', s.state === 'current' ? 'font-extrabold' : 'font-semibold', s.state === 'todo' && 'text-muted')}>{s.label}</p>
            {s.caption && <p className="text-xs text-muted">{s.caption}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function StatusPill({ text }) {
  const good = text === 'Active' || text.startsWith('Disbursal')
  const bad = text.includes('failed')
  return <span className={cx('rounded-full px-3 py-1 text-xs font-bold', good ? 'bg-accent-50 text-accent-600' : bad ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700')}>{text}</span>
}

/* ------------------------------------------------------------ Key Fact Statement */

export function Kfs({ loan }) {
  const { settings } = useStore()
  const approved = !!loan.approved?.amount
  const t = approved ? loan.approved : loan.offer || {}
  const fee = approved ? num(loan.feePayment?.amount ?? t.processingFee) : num(t.totalFee)
  const amount = num(t.amount)
  const months = num(t.tenureMonths)
  const emi = num(t.emi)
  const total = num(t.totalPayable) || emi * months
  const disbursal = approved ? amount : num(t.disbursalAmount) || amount - fee
  const apr = aprOf(amount, fee, emi, months)
  return (
    <div>
      <Banner tone={approved ? 'success' : 'warn'} icon={approved ? ShieldCheck : FileText} className="mb-3">
        {approved ? 'Final terms approved by the lender' : 'Indicative terms – final terms are shared after approval'}
      </Banner>
      <KV k="Sanctioned loan amount" v={inr(amount)} bold />
      <KV k="Amount disbursed to your bank" v={inr(disbursal)} bold />
      <KV k="Interest rate (reducing)" v={`${t.interestRate ?? '—'}% p.a.`} />
      <KV k="Tenure" v={tenure(months)} />
      <KV k="Monthly EMI" v={inr(emi)} />
      <KV k="Processing fee (incl. GST)" v={fee > 0 ? inr(fee) : 'Nil'} />
      {approved && fee > 0 && <KV k="Fee payment" v="By UPI, before disbursal" />}
      <KV k="Total interest" v={inr(total - amount)} />
      <KV k="Total amount repayable" v={inr(total)} bold />
      <KV k="APR (incl. fee)" v={`${apr.toFixed(2)}%`} bold />
      <KV k="Cooling-off period" v="3 days" />
      {settings?.lendingPartner && <KV k="Lender" v={settings.lendingPartner} />}
      {loan.approved?.termsAcceptedAt && <KV k="Accepted on" v={dateTime(loan.approved.termsAcceptedAt)} />}
    </div>
  )
}

export function KfsModal({ open, onClose, loan, onAccepted }) {
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const accepted = !!loan.approved?.termsAcceptedAt
  const accept = async () => {
    setBusy(true)
    try {
      const r = await api.post(`/loans/${loan._id}/accept-terms`)
      toast.success('Key Fact Statement accepted')
      onAccepted(r.data.data.loan)
    } catch (e) {
      toast.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Key Fact Statement">
      <Kfs loan={loan} />
      {!accepted ? (
        <>
          <label className="mt-5 flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-[18px] accent-brand-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I have read and understood the Key Fact Statement and accept these loan terms.</span>
          </label>
          <Button className="mt-5 w-full" size="lg" disabled={!agree} loading={busy} onClick={accept}>
            Accept terms
          </Button>
        </>
      ) : (
        <Banner tone="success" icon={CheckCircle2} className="mt-5">
          You accepted these terms on {dateTime(loan.approved.termsAcceptedAt)}.
        </Banner>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------ UPI QR */

function UpiQr({ uri, image }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    if (image) return setSrc(image)
    QRCode.toDataURL(uri, { width: 260, margin: 1, color: { dark: '#0a3a2c' } })
      .then(setSrc)
      .catch(() => setSrc(null))
  }, [uri, image])
  return src ? <img src={src} alt="UPI QR code" className="mx-auto size-56 rounded-xl border border-black/5 bg-white p-2" /> : <div className="mx-auto size-56 animate-pulse rounded-xl bg-gray-100" />
}

const copy = (t) => navigator.clipboard?.writeText(t).then(() => toast.success('Copied'))

/* ------------------------------------------------------------ processing fee */

export function FeeModal({ open, onClose, loan, onPaid }) {
  const { settings } = useStore()
  const fp = settings?.feePayment || {}
  const amount = num(loan.feePayment?.amount)
  const upiId = fp.upiId || ''
  const demo = fp.demo || (!upiId && !fp.qrImageUrl)
  const payee = fp.payeeName || settings?.companyName || 'Credit Ventures'
  const uri = `upi://pay?${new URLSearchParams({ pa: upiId || 'demo.creditventures@upi', pn: payee, am: amount.toFixed(2), cu: 'INR', tn: `Processing fee ${loan.loanNumber}` })}`
  const [utr, setUtr] = useState('')
  const [proof, setProof] = useState(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!RX.utr.test(utr)) return toast.error('Enter a valid UTR / transaction ID')
    if (!proof) return toast.error('Please upload the payment screenshot')
    setBusy(true)
    try {
      const r = await api.post(`/loans/${loan._id}/fee-payment`, formData({ utr: utr.trim(), mode: 'upi' }, { proof }))
      toast.success('Payment submitted. We will verify it shortly.')
      onPaid(r.data.data.loan)
    } catch (e) {
      toast.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Pay processing fee" wide>
      <div className="hero-grad rounded-2xl p-5 text-white">
        <p className="text-sm text-white/70">Processing fee</p>
        <p className="text-3xl font-extrabold">{inr(amount)}</p>
        <p className="text-xs text-white/70">
          {loan.productName} · {loan.loanNumber}
        </p>
      </div>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-3 font-extrabold">Step 1: Scan & pay</p>
          <UpiQr uri={uri} image={fp.qrImageUrl} />
          {demo && <p className="mt-2 text-center text-xs font-semibold text-amber-700">Demo QR – payment details will be added by the company</p>}
          {upiId && (
            <button className="mx-auto mt-3 flex items-center gap-1.5 text-sm font-bold text-brand-600" onClick={() => copy(upiId)}>
              {upiId} <Copy className="size-3.5" />
            </button>
          )}
          <a href={uri} className="mt-3 block text-center text-sm font-semibold text-brand-600 underline sm:hidden">
            Open UPI app
          </a>
          {fp.instructions && <p className="mt-3 text-xs leading-relaxed text-muted">{fp.instructions}</p>}
        </div>
        <div className="space-y-4">
          <p className="font-extrabold">Step 2: Share payment details</p>
          <Field label="UTR / Transaction ID" placeholder="12 digit UTR" value={utr} onChange={(e) => setUtr(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 30))} />
          <FileDrop label="Payment screenshot" file={proof} onChange={setProof} accept="image/*" hint="Screenshot of the successful payment" />
          <Button className="w-full" size="lg" loading={busy} onClick={submit}>
            Submit payment
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------ EMI payment */

export function EmiPayModal({ open, onClose, loan, installment, onDone }) {
  const { settings } = useStore()
  const rp = settings?.repayment || {}
  const [amount, setAmount] = useState(String(installment?.amount || ''))
  const [mode, setMode] = useState('upi')
  const [utr, setUtr] = useState('')
  const [proof, setProof] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setAmount(String(installment?.amount || ''))
    setUtr('')
    setProof(null)
  }, [installment])
  const uri = rp.upiId ? `upi://pay?${new URLSearchParams({ pa: rp.upiId, pn: rp.accountName || 'Credit Ventures', am: num(amount).toFixed(2), cu: 'INR', tn: `EMI ${installment?.installmentNo} ${loan.loanNumber}` })}` : null
  const submit = async () => {
    if (!(num(amount) > 0)) return toast.error('Enter the amount paid')
    if (!RX.utr.test(utr)) return toast.error('Enter a valid UTR / transaction ID')
    if (!proof) return toast.error('Please upload the payment screenshot')
    setBusy(true)
    try {
      await api.post(`/loans/${loan._id}/payments`, formData({ amount: num(amount), utr: utr.trim(), mode, installmentNo: installment?.installmentNo }, { proof }))
      toast.success('Payment submitted for verification')
      onDone()
    } catch (e) {
      toast.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title={`Pay EMI #${installment?.installmentNo || ''}`} wide>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 font-extrabold">Pay to</p>
          <div className="rounded-xl bg-lav-50 p-4">
            {rp.accountName && <KV k="Account name" v={rp.accountName} />}
            {rp.accountNumber && <KV k="Account no." v={rp.accountNumber} />}
            {rp.ifsc && <KV k="IFSC" v={rp.ifsc} />}
            {rp.bankName && <KV k="Bank" v={rp.bankName} />}
            {rp.upiId && <KV k="UPI ID" v={rp.upiId} />}
          </div>
          {uri && (
            <div className="mt-4">
              <UpiQr uri={uri} />
            </div>
          )}
          {rp.instructions && <p className="mt-3 text-xs leading-relaxed text-muted">{rp.instructions}</p>}
        </div>
        <div className="space-y-4">
          <Field label="Amount paid" prefix="₹" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
          <Select
            label="Payment mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            options={[
              { value: 'upi', label: 'UPI' },
              { value: 'neft', label: 'NEFT' },
              { value: 'imps', label: 'IMPS' },
              { value: 'rtgs', label: 'RTGS' },
            ]}
          />
          <Field label="UTR / Transaction ID" value={utr} onChange={(e) => setUtr(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 30))} />
          <FileDrop label="Payment screenshot" file={proof} onChange={setProof} accept="image/*" />
          <Button className="w-full" size="lg" loading={busy} onClick={submit}>
            Submit payment
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export const FeeStatusIcon = { submitted: Hourglass, rejected: XCircle, verified: CheckCircle2 }
