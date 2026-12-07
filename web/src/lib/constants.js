export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]

export const DEFAULT_STEPS = ['basic', 'offer', 'personal', 'employment', 'address', 'kyc', 'bank', 'review']

export const STEP_LABELS = {
  basic: 'Basic details',
  offer: 'Choose offer',
  personal: 'Personal',
  product: 'Loan details',
  employment: 'Work',
  address: 'Address',
  kyc: 'KYC documents',
  bank: 'Bank account',
  review: 'Review & sign',
}

export const RX = {
  mobile: /^[6-9]\d{9}$/,
  name: /^[A-Za-z][A-Za-z .'-]{0,49}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  pincode: /^[1-9]\d{5}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  account: /^\d{9,18}$/,
  utr: /^[A-Za-z0-9]{6,30}$/,
}

/** Verhoeff check used for Aadhaar numbers */
const d = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]]
const p = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]]
export const isValidAadhaar = (v) => {
  const s = String(v || '').replace(/\s/g, '')
  if (!/^[2-9]\d{11}$/.test(s)) return false
  let c = 0
  s.split('').reverse().forEach((ch, i) => { c = d[c][p[i % 8][Number(ch)]] })
  return c === 0
}
