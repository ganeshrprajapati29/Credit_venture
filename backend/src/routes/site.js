/**
 * Public website served by the same Node app:
 *   /                 landing page        (public/site/index.html)
 *   /download         Android APK         (public/downloads/CreditVentures.apk, else APK_URL redirect)
 *   /privacy-policy, /terms, /loan-policy, /grievance   legal pages (text from admin Settings)
 *   /admin            admin panel (React build in public/admin)
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const Setting = require('../models/Setting');

const PUBLIC_ROOT = path.join(__dirname, '..', '..', 'public');
const SITE_DIR = path.join(PUBLIC_ROOT, 'site');
const ADMIN_DIR = path.join(PUBLIC_ROOT, 'admin');
const APK_FILE = path.join(PUBLIC_ROOT, 'downloads', 'CreditVentures.apk');
const APK_URL =
  process.env.APK_URL ||
  'https://github.com/ganeshrprajapati29/Credit_venture/releases/latest';

const router = express.Router();

/* ------------------------------------------------------------ landing page */
if (fs.existsSync(path.join(SITE_DIR, 'index.html'))) {
  router.get(['/', '/index.php', '/index.html'], (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(SITE_DIR, 'index.html'));
  });
  router.use('/site', express.static(SITE_DIR, { maxAge: '1d' }));
}

/* ------------------------------------------------------------ APK download */
router.get(['/download', '/download/app', '/app.apk', '/CreditVentures.apk'], (_req, res) => {
  if (fs.existsSync(APK_FILE)) {
    res.set('Cache-Control', 'no-cache');
    return res.download(APK_FILE, 'CreditVentures.apk', {
      headers: { 'Content-Type': 'application/vnd.android.package-archive' },
    });
  }
  return res.redirect(302, APK_URL);
});

/* ------------------------------------------------------------ legal pages */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const paras = (text) =>
  String(text)
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('\n');

async function loadSettings() {
  if (mongoose.connection.readyState !== 1) return {};
  try {
    return (await Setting.get()).toObject();
  } catch {
    return {};
  }
}

const PAGES = {
  'privacy-policy': {
    title: 'Privacy Policy',
    body: (s) =>
      s.privacyText
        ? paras(s.privacyText)
        : paras(`${s.appName || 'Credit Ventures'} collects only the information you provide while applying for a loan – such as your name, mobile number, PAN, Aadhaar, address, employment and bank details and the documents you upload – and uses it only to process and service your loan application.

The app asks for camera access (to capture documents and a selfie), optional location and notifications, only with your consent. We do not read your SMS, contacts or call logs.

Your information is shared only with our lending partner and as required by law, and is stored securely. You can ask us to correct or delete your data by writing to ${s.supportEmail || 'our support team'}.`),
  },
  terms: {
    title: 'Terms & Conditions',
    body: (s) =>
      s.termsText
        ? paras(s.termsText)
        : paras(`By using ${s.appName || 'Credit Ventures'} you confirm that the information and documents you submit are true and belong to you.

Submitting an application does not guarantee a loan. Every application is subject to eligibility checks, verification and approval by the lending partner. The approved amount, tenure, interest rate, processing fee and all other charges are shown in the Key Fact Statement before you accept the loan.

Repay your EMIs on time. Late payment may attract charges as disclosed in your loan agreement and may affect your credit score.`),
  },
  'loan-policy': {
    title: 'Loan Policy',
    body: (s) =>
      paras(`Loan amounts from ₹${Number(s.minLoanAmount || 5000).toLocaleString('en-IN')} to ₹${Number(s.maxLoanAmount || 200000).toLocaleString('en-IN')}, subject to eligibility.

Eligibility: Indian resident, 21 years or older, with a valid PAN, Aadhaar and an active bank account in your own name.

All interest rates, the annual percentage rate (APR), the processing fee and other charges are disclosed upfront in the Key Fact Statement. No amount is charged before you accept the approved offer.

The loan amount is credited only to your verified bank account. You may contact us at any time about your loan.${s.lendingPartner ? `\n\nLending partner: ${s.lendingPartner}${s.nbfcRegistration ? ` (Reg. no. ${s.nbfcRegistration})` : ''}.` : ''}`),
  },
  grievance: {
    title: 'Grievance Redressal',
    body: (s) => {
      const g = s.grievanceOfficer || {};
      return `${paras('We want to resolve your concern quickly. Please contact us with your registered mobile number and loan ID (if any).')}
<ul>
  <li><strong>Customer support:</strong> ${esc(s.supportEmail || 'info@creditventure.in')}${s.supportPhone ? ` · ${esc(s.supportPhone)}` : ''}</li>
  ${s.supportHours ? `<li><strong>Hours:</strong> ${esc(s.supportHours)}</li>` : ''}
  ${g.name || g.email || g.phone ? `<li><strong>Grievance Officer:</strong> ${esc([g.name, g.email, g.phone].filter(Boolean).join(' · '))}</li>` : ''}
  ${s.officeAddress ? `<li><strong>Address:</strong> ${esc(s.officeAddress)}</li>` : ''}
</ul>
${paras('We acknowledge complaints within 48 hours and aim to resolve them within 30 days. If you are not satisfied with the resolution, you may approach the lending partner or the RBI Integrated Ombudsman (cms.rbi.org.in).')}`;
    },
  },
};

const page = (title, body, s) => `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} – ${esc(s.appName || 'Credit Ventures')}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<style>
  body{margin:0;font-family:Inter,system-ui,sans-serif;background:#f6f7fb;color:#1f2937;line-height:1.7}
  header{background:#2b1b6b;color:#fff;padding:16px 20px}
  header a{color:#fff;text-decoration:none;font-weight:800;font-size:20px}
  main{max-width:820px;margin:32px auto;padding:0 16px}
  .card{background:#fff;border-radius:16px;padding:28px;box-shadow:0 4px 20px rgba(0,0,0,.05)}
  h1{margin-top:0;font-size:28px}
  footer{text-align:center;color:#6b7280;font-size:14px;padding:24px 16px}
  .dl{display:inline-block;margin-top:12px;background:#22b573;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600}
</style></head>
<body>
<header><a href="/">← ${esc(s.appName || 'Credit Ventures')}</a></header>
<main><div class="card"><h1>${esc(title)}</h1>
${body}
<a class="dl" href="/download">Download the app</a>
</div></main>
<footer>© ${new Date().getFullYear()} ${esc(s.companyName || 'Credit Ventures')}. All Rights Reserved.</footer>
</body></html>`;

for (const [slug, def] of Object.entries(PAGES)) {
  router.get([`/${slug}`, `/${slug}.php`], async (_req, res) => {
    const s = await loadSettings();
    res.type('html').send(page(def.title, def.body(s), s));
  });
}

/* ------------------------------------------------------------ admin panel (React SPA) */
if (fs.existsSync(path.join(ADMIN_DIR, 'index.html'))) {
  const adminIndex = (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(ADMIN_DIR, 'index.html'));
  };
  router.get('/admin', (req, res, next) => (req.originalUrl.endsWith('/') ? next() : res.redirect(301, '/admin/')));
  router.use('/admin', express.static(ADMIN_DIR, { index: false, maxAge: '7d' }));
  router.get('/admin/assets/*', (_req, res) => res.status(404).type('text').send('Not found'));
  router.get('/admin/*', adminIndex);
  router.get('/admin/', adminIndex);
}

module.exports = router;
