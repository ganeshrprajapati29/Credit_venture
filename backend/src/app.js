const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const env = require('./config/env');
const mongoose = require('mongoose');
const routes = require('./routes');
const health = require('./routes/health');
const site = require('./routes/site');
const { PUBLIC_DIR } = require('./middleware/upload');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.set('trust proxy', 1); // behind nginx on the VPS
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // landing page loads Bootstrap / Font Awesome / Google Fonts from CDNs and has inline script & styles
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com'],
        'script-src-attr': ["'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'data:', 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'],
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'connect-src': ["'self'", 'https:'],
        'frame-src': ["'self'", 'blob:'],
        'object-src': ["'self'", 'blob:'],
        'upgrade-insecure-requests': null,
      },
    },
  })
);
app.use(
  cors({
    origin: env.corsOrigins.includes('*') ? true : env.corsOrigins,
    credentials: false,
  })
);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
if (env.nodeEnv !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));

// Public assets (banners). Private KYC files are NOT served statically.
app.use('/uploads/public', express.static(PUBLIC_DIR, { maxAge: '7d', fallthrough: false }));


// Health checks (work even while the database is still connecting)
app.use('/health', health);
app.use('/api/v1/health', health);

// Until MongoDB is connected, answer API calls with 503 instead of hanging
app.use('/api/v1', (_req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({ success: false, message: 'Database not connected yet. Open /api/v1/health to see the reason.' });
});
app.use('/api/v1', routes);

// Website: landing page, APK download, legal pages and the admin panel (/admin)
app.use(site);
app.get('/', (_req, res) => res.json({ success: true, name: 'Credit Ventures API', health: '/api/v1/health' }));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
