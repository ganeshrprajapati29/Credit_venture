import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { aprOf, calcEmi, inr, num, processingFee, tenure as fmtTenure } from '../lib/format'
import { Button, cx } from './ui'

const stepFor = (max) => (max >= 5000000 ? 50000 : max >= 1000000 ? 10000 : max >= 200000 ? 5000 : 1000)

export default function EmiCalculator({ initialProduct, compact }) {
  const { products, settings } = useStore()
  const nav = useNavigate()
  const [key, setKey] = useState(initialProduct || products[0]?.key)
  const p = products.find((x) => x.key === key) || products[0]
  const min = num(p?.minAmount) || 5000
  const max = num(p?.maxAmount) || 200000
  const step = stepFor(max)
  const tenures = p?.tenureOptions?.length ? p.tenureOptions : [3, 6, 12]
  const [amount, setAmount] = useState(Math.round((min + max) / 2 / step) * step)
  const [months, setMonths] = useState(tenures[Math.min(2, tenures.length - 1)])

  useEffect(() => {
    if (!key && products[0]) setKey(initialProduct || products[0].key)
  }, [products, key, initialProduct])
  useEffect(() => {
    if (!p) return
    setAmount(Math.round((min + Math.min(max, min * 10)) / 2 / step) * step || min)
    setMonths(tenures[Math.min(2, tenures.length - 1)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const r = useMemo(() => {
    const emi = calcEmi(amount, p?.interestRate, months)
    const total = emi * months
    const fee = processingFee(amount, p, settings?.loan?.gstPercent ?? 18)
    return { emi, total, interest: total - amount, fee, apr: aprOf(amount, fee, emi, months) }
  }, [amount, months, p, settings])

  if (!p) return null
  const pct = ((amount - min) / (max - min || 1)) * 100

  return (
    <div className={cx('grid overflow-hidden rounded-3xl border border-black/5 bg-white shadow-[0_10px_40px_rgba(15,79,60,0.10)]', !compact && 'lg:grid-cols-[1.25fr_1fr]')}>
      <div className="p-5 sm:p-8">
        {!initialProduct && (
          <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
            {products.map((x) => (
              <button
                key={x.key}
                onClick={() => setKey(x.key)}
                className={cx('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition', x.key === key ? 'border-brand-600 bg-brand-600 text-white' : 'border-[#d9d3e3] hover:border-brand-500')}
              >
                {x.name}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end justify-between gap-3">
          <label className="text-sm font-semibold text-muted">Loan amount</label>
          <div className="flex items-center rounded-xl border border-[#d9d3e3] px-3 py-1.5">
            <span className="font-bold text-muted">₹</span>
            <input
              type="number"
              className="w-28 bg-transparent text-right text-lg font-extrabold outline-none sm:w-32"
              value={amount}
              min={min}
              max={max}
              step={step}
              onChange={(e) => setAmount(Math.min(max, Math.max(0, num(e.target.value))))}
              onBlur={() => setAmount((a) => Math.min(max, Math.max(min, Math.round(a / step) * step)))}
            />
          </div>
        </div>
        <input
          type="range"
          className="mt-4 w-full"
          min={min}
          max={max}
          step={step}
          value={Math.min(max, Math.max(min, amount))}
          onChange={(e) => setAmount(num(e.target.value))}
          style={{ background: `linear-gradient(90deg,#2fb67c ${pct}%,#e5e0ec ${pct}%)`, height: 6, borderRadius: 9, appearance: 'none' }}
        />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{inr(min)}</span>
          <span>{inr(max)}</span>
        </div>

        <p className="mt-7 text-sm font-semibold text-muted">Tenure</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {tenures.map((m) => (
            <button
              key={m}
              onClick={() => setMonths(m)}
              className={cx('rounded-xl border px-4 py-2 text-sm font-bold transition', m === months ? 'border-accent-500 bg-accent-50 text-accent-600' : 'border-[#d9d3e3] hover:border-brand-500')}
            >
              {fmtTenure(m)}
            </button>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">
          Interest from <b className="text-ink">{p.interestRate}% p.a.</b> (reducing balance) · Processing fee {p.processingFeePercent}% + GST
        </p>
      </div>
      <div className="hero-grad flex flex-col justify-between gap-6 p-6 text-white sm:p-8">
        <div>
          <p className="text-sm text-white/70">Your monthly EMI</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">{inr(r.emi)}</p>
          <div className="mt-6 space-y-3 text-sm">
            {[
              ['Principal amount', inr(amount)],
              ['Total interest', inr(r.interest)],
              ['Processing fee (incl. GST)', inr(r.fee)],
              ['Total amount payable', inr(r.total)],
              ['APR (incl. fee)', `${r.apr.toFixed(2)}%`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <span className="text-white/70">{k}</span>
                <span className="font-bold">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <Button variant="white" size="lg" className="w-full" onClick={() => nav(`/apply?product=${p.key}`)}>
          Apply for {p.name} <ArrowRight className="size-4" />
        </Button>
        <p className="-mt-3 text-[11px] leading-snug text-white/55">Illustration only. Final amount, rate and fee are decided after verification and shown in the Key Fact Statement.</p>
      </div>
    </div>
  )
}
