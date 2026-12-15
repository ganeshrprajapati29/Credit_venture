/** Home-page enquiry ("Get a call back") form – edited from the admin panel. */
const FIELD_TYPES = ['text', 'tel', 'email', 'number', 'select', 'loanType', 'textarea'];

const DEFAULT_ENQUIRY_FORM = {
  enabled: true,
  title: 'Get a free call back',
  subtitle: 'Share a few details and our loan expert will call you within 24 hours.',
  buttonText: 'Request call back',
  successMessage: 'Thank you! Our team will call you shortly.',
  fields: [
    { key: 'name', label: 'Full name', type: 'text', required: true, placeholder: 'Your name', options: [] },
    { key: 'mobile', label: 'Mobile number', type: 'tel', required: true, placeholder: '10 digit mobile number', options: [] },
    { key: 'loanType', label: 'Loan type', type: 'loanType', required: true, placeholder: '', options: [] },
    { key: 'amount', label: 'Loan amount (₹)', type: 'number', required: false, placeholder: 'e.g. 200000', options: [] },
    { key: 'city', label: 'City', type: 'text', required: false, placeholder: 'Your city', options: [] },
  ],
};

const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40);

/** Validates/cleans a form definition sent by the admin. Throws Error with a readable message. */
function cleanForm(f = {}) {
  const str = (v, max, d = '') => String(v ?? d).trim().slice(0, max);
  const seen = new Set();
  const fields = (Array.isArray(f.fields) ? f.fields : []).slice(0, 12).map((x, i) => {
    const label = str(x.label, 80);
    if (!label) throw new Error(`Field ${i + 1}: label is required`);
    const key = slug(x.key || label);
    if (!key) throw new Error(`Field "${label}": invalid key`);
    if (seen.has(key)) throw new Error(`Two fields use the key "${key}" – keep keys unique`);
    seen.add(key);
    const type = FIELD_TYPES.includes(x.type) ? x.type : 'text';
    const options = type === 'select' ? [...new Set((x.options || []).map((o) => str(o, 80)).filter(Boolean))].slice(0, 30) : [];
    if (type === 'select' && !options.length) throw new Error(`Field "${label}": add at least one option`);
    return { key, label, type, required: !!x.required, placeholder: str(x.placeholder, 120), options };
  });
  if (!fields.length) throw new Error('Add at least one field');
  if (!fields.some((x) => x.type === 'tel')) throw new Error('Keep a mobile number field (type "Mobile") so your team can call back');
  return {
    enabled: f.enabled !== false,
    title: str(f.title, 80, DEFAULT_ENQUIRY_FORM.title) || DEFAULT_ENQUIRY_FORM.title,
    subtitle: str(f.subtitle, 240),
    buttonText: str(f.buttonText, 40) || 'Submit',
    successMessage: str(f.successMessage, 240) || DEFAULT_ENQUIRY_FORM.successMessage,
    fields,
  };
}

module.exports = { DEFAULT_ENQUIRY_FORM, FIELD_TYPES, cleanForm };
