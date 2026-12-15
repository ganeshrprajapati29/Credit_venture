const Enquiry = require('../models/Enquiry');
const Setting = require('../models/Setting');
const { ApiError, asyncHandler, ok, escapeRegex, paginate } = require('../utils/http');
const { RX } = require('../utils/validators');
const { DEFAULT_ENQUIRY_FORM } = require('../config/enquiryForm');

const STATUSES = ['new', 'contacted', 'converted', 'closed'];
const formOf = (s) => (s.enquiryForm && Array.isArray(s.enquiryForm.fields) ? s.enquiryForm : DEFAULT_ENQUIRY_FORM);

/* ---------------------------------------------------------------- public: website form */

exports.submit = asyncHandler(async (req, res) => {
  const body = req.body || {};
  // hidden "website" field: real people leave it empty, bots fill it
  if (body.website) return ok(res, {}, 'Thank you');

  const s = await Setting.get();
  const form = formOf(s);
  if (form.enabled === false) throw ApiError.badRequest('This form is not accepting requests right now');
  const values = body.data && typeof body.data === 'object' ? body.data : {};
  const products = (s.loanProducts || []).filter((p) => p.active !== false);

  const answers = [];
  let name = '';
  let mobile = '';
  let loanType = '';
  for (const f of form.fields) {
    let v = String(values[f.key] ?? '').trim().slice(0, f.type === 'textarea' ? 1000 : 200);
    if (!v) {
      if (f.required) throw ApiError.badRequest(`Please enter ${f.label.toLowerCase()}`);
      continue;
    }
    if (f.type === 'tel') {
      v = v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
      if (!RX.mobile.test(v)) throw ApiError.badRequest(`Enter a valid 10 digit ${f.label.toLowerCase()}`);
      if (!mobile) mobile = v;
    } else if (f.type === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) throw ApiError.badRequest(`Enter a valid ${f.label.toLowerCase()}`);
    } else if (f.type === 'number') {
      const n = Number(v.replace(/[,\s₹]/g, ''));
      if (!Number.isFinite(n) || n < 0) throw ApiError.badRequest(`Enter a valid ${f.label.toLowerCase()}`);
      v = String(n);
    } else if (f.type === 'select') {
      if (!f.options.includes(v)) throw ApiError.badRequest(`Choose a valid ${f.label.toLowerCase()}`);
    } else if (f.type === 'loanType') {
      const p = products.find((x) => x.key === v || x.name === v);
      if (!p) throw ApiError.badRequest(`Choose a valid ${f.label.toLowerCase()}`);
      v = p.name;
      loanType = p.name;
    }
    if (!name && f.type === 'text' && /name/i.test(f.key + f.label)) name = v;
    answers.push({ key: f.key, label: f.label, value: v });
  }
  if (!answers.length) throw ApiError.badRequest('Please fill the form');

  // same number again within 10 minutes → update instead of creating duplicates
  const recent = mobile && (await Enquiry.findOne({ mobile, createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) } }));
  const doc = {
    name,
    mobile,
    loanType,
    answers,
    page: String(body.page || '').slice(0, 120),
    ip: req.ip,
    userAgent: String(req.get('user-agent') || '').slice(0, 200),
  };
  if (recent) {
    Object.assign(recent, doc);
    await recent.save();
  } else {
    await Enquiry.create(doc);
  }
  ok(res, {}, form.successMessage || 'Thank you');
});

/* ---------------------------------------------------------------- admin */

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const q = {};
  if (req.query.status && STATUSES.includes(req.query.status)) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    q.$or = [{ mobile: rx }, { name: rx }, { loanType: rx }, { 'answers.value': rx }];
  }
  const [items, total, counts] = await Promise.all([
    Enquiry.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('handledBy', 'name').lean(),
    Enquiry.countDocuments(q),
    Enquiry.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  ok(res, { items, total, page, pages: Math.ceil(total / limit), counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

exports.update = asyncHandler(async (req, res) => {
  const e = await Enquiry.findById(req.params.id);
  if (!e) throw ApiError.notFound('Enquiry not found');
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw ApiError.badRequest('Invalid status');
    e.status = req.body.status;
  }
  if (req.body.notes !== undefined) e.notes = String(req.body.notes).slice(0, 2000);
  e.handledBy = req.admin?._id;
  await e.save();
  await e.populate('handledBy', 'name');
  ok(res, { enquiry: e }, 'Enquiry updated');
});

exports.remove = asyncHandler(async (req, res) => {
  const e = await Enquiry.findByIdAndDelete(req.params.id);
  if (!e) throw ApiError.notFound('Enquiry not found');
  ok(res, {}, 'Enquiry deleted');
});
