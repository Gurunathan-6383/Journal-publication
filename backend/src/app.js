const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Load backend/.env when running from the backend root (or other CWDs).
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config();

const app = express();

const allowedOrigins = Array.from(new Set([
  'https://journal-publication.vercel.app',
  'https://ijctm.vercel.app',
  'http://localhost:5173',
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean) : []),
]));

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'S3 Publications API running' }));

// Basic robots.txt
app.get('/robots.txt', (req, res) => {
  const base = process.env.CLIENT_URL || 'http://localhost:5173';
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
});

// Basic sitemap.xml (dynamic)
app.get('/sitemap.xml', async (req, res) => {
  try {
    const base = process.env.CLIENT_URL || 'http://localhost:5173';
    const { query } = require('./config/db');
    const journals = await query('SELECT slug, updated_at FROM journals WHERE is_active = 1');
    const articles = await query("SELECT a.slug, a.updated_at, j.slug AS journal_slug FROM articles a JOIN journals j ON j.id=a.journal_id WHERE a.status='published'");
    const policies = await query('SELECT slug, updated_at FROM publisher_policies WHERE is_published = 1');
    const staticUrls = ['/', '/journals', '/submit-article', '/policies', '/join-as-editor', '/contact', '/track-submission'];
    const urls = [
      ...staticUrls.map((p) => `<url><loc>${base}${p}</loc></url>`),
      ...journals.map((j) => `<url><loc>${base}/journals/${j.slug}</loc></url>`),
      ...articles.map((a) => `<url><loc>${base}/journals/${a.journal_slug}/article/${a.slug}</loc></url>`),
      ...policies.map((p) => `<url><loc>${base}/policies/${p.slug}</loc></url>`),
    ];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
  } catch (err) {
    res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));
app.use('/api/admin/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/admin/navigation', require('./routes/navigationRoutes'));
app.use('/api/admin/home-sections', require('./routes/homeSectionRoutes'));
app.use('/api/admin/journals', require('./routes/journalRoutes'));
app.use('/api/admin/articles', require('./routes/articleRoutes'));
app.use('/api/admin/submissions', require('./routes/submissionRoutes'));
app.use('/api/admin/reviewers', require('./routes/reviewerRoutes'));
app.use('/api/admin/review-assignments', require('./routes/reviewAssignmentRoutes'));
app.use('/api/admin/policies', require('./routes/policyRoutes'));
app.use('/api/admin/editor-applications', require('./routes/editorApplicationRoutes'));
app.use('/api/admin/contact', require('./routes/contactRoutes'));
app.use('/api/admin/announcements', require('./routes/announcementRoutes'));
app.use('/api/admin/media', require('./routes/mediaRoutes'));
app.use('/api/admin/settings', require('./routes/settingsRoutes'));
app.use('/api/admin/seo', require('./routes/seoRoutes'));
app.use('/api/admin/users', require('./routes/userRoutes'));
app.use('/api/admin/upload', require('./routes/uploadRoutes'));

const { authenticate } = require('./middleware/auth');
const { query: dbQuery } = require('./config/db');
const { ensureNotificationColumns } = require('./migrations/notificationsMigration');

function isUnknownColumnError(err) {
  return !!(err && (err.code === 'ER_BAD_FIELD_ERROR' || /unknown column/i.test(String(err.message || ''))));
}

async function countUnread(table) {
  const sql = `SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE is_read = 0`;
  try {
    const rows = await dbQuery(sql);
    return Number(rows[0]?.cnt || 0);
  } catch (err) {
    // Self-heal if production schema is missing notification columns.
    if (isUnknownColumnError(err)) {
      await ensureNotificationColumns();
      try {
        const rows = await dbQuery(sql);
        return Number(rows[0]?.cnt || 0);
      } catch (retryErr) {
        console.error(`Notification count retry failed for ${table}:`, retryErr.message);
        return 0;
      }
    }
    // Missing table or transient DB issue: log and return 0 so the dashboard still loads.
    console.error(`Notification count failed for ${table}:`, err.message);
    return 0;
  }
}

app.get('/api/admin/notifications', authenticate, async (req, res, next) => {
  try {
    const [submissions, publisherPolicies, contactEnquiries, editorApplications] = await Promise.all([
      countUnread('article_submissions'),
      countUnread('publisher_policy_enquiries'),
      countUnread('contact_enquiries'),
      countUnread('editor_applications'),
    ]);
    res.json({
      success: true,
      notifications: { submissions, publisherPolicies, contactEnquiries, editorApplications },
    });
  } catch (err) {
    next(err);
  }
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
