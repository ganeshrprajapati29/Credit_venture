export const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
export const inr = (v, dec = 0) =>
  v === undefined || v === null || v === '' || !Number.isFinite(Number(v))
    ? '—'
    : '₹' + Number(v).toLocaleString('en-IN', { maximumFractionDigits: dec, minimumFractionDigits: 0 })
export const compactInr = (v) => {
  const n = num(v)
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(2)} L`
  if (n >= 1e3) return `₹${+(n / 1e3).toFixed(1)}K`
  return inr(n)
}
export const tenure = (m) => {
  const n = num(m)
  if (!n) return '—'
  if (n >= 12 && n % 12 === 0) return `${n / 12} year${n / 12 > 1 ? 's' : ''}`
  return `${n} month${n > 1 ? 's' : ''}`
}
export const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const dateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
export const titleCase = (s) => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

/* ---------- loan maths (same as the API / app) */
export const calcEmi = (P, rate, n) => {
  P = num(P); n = num(n)
  const r = num(rate) / 12 / 100
  if (!P || !n) return 0
  if (r === 0) return Math.ceil(P / n)
  return Math.ceil((P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1))
}
export const processingFee = (amount, p, gstPercent = 18) => {
  const base = Math.max(num(p?.minProcessingFee), (num(amount) * num(p?.processingFeePercent)) / 100)
  const gst = (base * num(gstPercent)) / 100
  return Math.round(base) + Math.round(gst)
}
/** APR (IRR incl. fee) */
export const aprOf = (amount, fee, emi, months) => {
  const net = amount - fee
  if (net <= 0 || emi <= 0 || months <= 0) return 0
  let r = 0.02
  for (let i = 0; i < 100; i++) {
    let f = -net, d = 0
    for (let k = 1; k <= months; k++) {
      f += emi / Math.pow(1 + r, k)
      d += (-k * emi) / Math.pow(1 + r, k + 1)
    }
    if (d === 0) break
    const nr = r - f / d
    if (Math.abs(nr - r) < 1e-9) { r = nr; break }
    r = nr
  }
  return Number.isFinite(r) && r > 0 ? r * 12 * 100 : 0
}
