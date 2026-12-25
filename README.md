# S3 Publications – Journal & Research Publication Management Platform

A complete, dynamic, database-driven journal publishing website and admin dashboard built for **S3 Publications**.

## Tech Stack

- **Frontend:** React.js + Vite, Tailwind CSS, React Router, Axios, TipTap rich text editor, Lucide React icons
- **Backend:** Node.js + Express.js
- **Database:** MySQL / TiDB Cloud compatible (via `mysql2`)
- **Auth:** JWT + bcrypt
- **Uploads:** Multer (local persistent uploads folder, served by backend)

## Project Structure

```text
S3-Publications/
  backend/
    src/
      config/         # DB connection
      controllers/    # API controllers
      middleware/     # auth, upload, error handling
      migrations/     # schema.sql + run/seed scripts
      routes/         # Express routes
      utils/          # helpers (mailer, slug, errors)
      app.js
      server.js
    uploads/          # uploaded images/PDFs (persistent)
    .env.example
    package.json
  frontend/
    src/
      api/            # Axios client
      components/     # shared UI components
      context/        # auth context
      layouts/        # public/admin layouts
      pages/          # public pages
      pages/admin/    # admin dashboard pages
      App.jsx
      main.jsx
    .env.example
    package.json
  README.md
```

## Key Features

### Public Website
- White + navy blue professional academic theme
- Dynamic navbar (managed from admin)
- Home page with editable sections (hero, about, journals, latest articles, why publish, process, join editor, announcements, contact)
- Journals listing page
- Individual journal details page with dynamic sidebar menu
- Journal-specific pages (Aims & Scope, Editorial Board, Guidelines, Policies, Archives, custom pages)
- Volume/issue/archive display
- Article details page with DOI, dates, abstract, PDF download
- Article submission form with PDF upload and reference ID generation
- Submission tracking by reference ID + email
- Publisher policies listing and detail pages
- Join as Editor application form with CV upload
- Contact page with form and map embed
- SEO-friendly routes, sitemap.xml, robots.txt

### Admin Dashboard (`/admin/login`)
- Secure JWT login
- Dashboard stats overview
- Navbar management
- Home page section management
- Journal management (create/edit/delete)
- Per-journal management:
  - Journal details
  - Journal content (Aims & Scope, guidelines, policies, indexing, charges, etc.)
  - Dynamic sidebar menu management (add/edit/delete/reorder/enable/disable/custom links/pages)
  - Editorial board management
  - Volumes & issues management
- Article management (with authors, volume/issue assignment, PDF upload)
- Submission management (status updates, notes, manuscript download)
- Reviewer management
- Review assignment management
- Publisher policy management
- Editor applications management
- Contact enquiries management
- Announcements/news management
- Media library uploads
- SEO metadata management
- Website settings (branding, contact, footer, hero defaults)
- Admin users & roles management
- Profile & password management

## Database

The schema includes tables for:
`roles`, `admins`, `permissions`, `role_permissions`, `journals`, `journal_settings`, `journal_menu_items`, `journal_pages`, `editorial_board`, `volumes`, `issues`, `articles`, `article_authors`, `article_submissions`, `reviewers`, `review_assignments`, `review_comments`, `publisher_policies`, `editor_applications`, `contact_enquiries`, `announcements`, `media`, `website_settings`, `navigation_menus`, `seo_metadata`, `home_sections`.

Migrations are in `backend/src/migrations/schema.sql`.

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ (tested with Node 20+)
- MySQL 8+ or TiDB Cloud (MySQL compatible)

### 2. Database Setup
Create a database (example):

```sql
CREATE DATABASE s3_publications CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Backend Setup

```bash
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` with your database credentials and JWT secret.

Run migrations and seed:

```bash
npm run migrate
npm run seed
```

Start backend:

```bash
npm run dev
```

Backend runs on `http://localhost:5000` by default.

### 4. Frontend Setup

```bash
cd frontend
npm install
copy .env.example .env
```

For local development, the default Vite proxy is configured (frontend calls `/api`, proxied to `http://localhost:5000`).

Start frontend:

```bash
npm run dev
```

Frontend runs on `http://localhost:5173`.

## Default Admin Login

The seed script creates a default Super Admin **only if no admins exist**.

- Email: `admin@s3technologies.in` (or `SUPER_ADMIN_EMAIL` from `.env`)
- Password: `Admin@123` (or `SUPER_ADMIN_PASSWORD` from `.env`)

**Change this password immediately after first login.**

## Environment Variables

### Backend (`backend/.env`)
See `backend/.env.example`:

- `PORT` - API port (default 5000)
- `CLIENT_URL` - frontend URL for CORS/sitemap
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `DB_SSL` - set `true` for TiDB Cloud TLS
- `JWT_SECRET` - strong random secret
- `JWT_EXPIRES_IN` - token expiry (e.g. 7d)
- `SUPER_ADMIN_*` - used only on first seed
- `SMTP_*` - optional email notifications

### Frontend (`frontend/.env`)
- `VITE_API_URL` - API base URL (e.g. `http://localhost:5000/api`). In dev you can keep `/api` with Vite proxy.

## Production Deployment Notes

1. **Build frontend**
   ```bash
   cd frontend
   npm run build
   ```
2. **Serve frontend** via a static host (Nginx, Apache, Vercel, etc.) or serve the `dist` folder.
3. **Run backend** with a process manager (PM2/systemd):
   ```bash
   cd backend
   npm run start
   ```
4. **Environment**
   - Set strong `JWT_SECRET`
   - Set production DB credentials
   - Set `CLIENT_URL` to your real domain
   - Set `DB_SSL=true` for TiDB Cloud if required
5. **Uploads persistence**
   - The backend stores uploads in `backend/uploads` and serves them at `/uploads/...`
   - In production, mount this folder as persistent storage (disk/volume). Do not use ephemeral storage or files will be lost on redeploy.
6. **Reverse proxy (recommended)**
   - Proxy `/api` and `/uploads` to the backend
   - Serve frontend SPA with fallback to `index.html`
7. **Safe seeding**
   - `npm run seed` is safe to run: it only inserts defaults when missing and **does not overwrite existing admin/content data**.

## API Overview (Main Endpoints)

### Auth
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/profile`
- `PUT /api/auth/password`

### Public
- `GET /api/public/settings`
- `GET /api/public/home`
- `GET /api/public/journals`
- `GET /api/public/journals/:slug`
- `GET /api/public/journals/:slug/page/:pageSlug`
- `GET /api/public/articles/:slug`
- `GET /api/public/policies`
- `GET /api/public/policies/:slug`
- `POST /api/public/submissions` (multipart, manuscript file)
- `GET /api/public/track-submission?reference_id=&email=`
- `POST /api/public/editor-applications` (multipart, CV)
- `POST /api/public/contact`

### Admin (JWT protected)
- `/api/admin/dashboard/stats`
- `/api/admin/navigation` CRUD
- `/api/admin/home-sections` CRUD
- `/api/admin/journals` CRUD
- `/api/admin/journals/:journalId/menu` CRUD
- `/api/admin/journals/:journalId/pages` CRUD
- `/api/admin/journals/:journalId/editorial-board` CRUD
- `/api/admin/journals/:journalId/volumes` CRUD
- `/api/admin/journals/:journalId/volumes/:volumeId/issues` CRUD
- `/api/admin/articles` CRUD
- `/api/admin/submissions` list/update/delete
- `/api/admin/reviewers` CRUD
- `/api/admin/review-assignments` CRUD
- `/api/admin/policies` CRUD
- `/api/admin/editor-applications` list/update/delete
- `/api/admin/contact` list/update/delete
- `/api/admin/announcements` CRUD
- `/api/admin/media` list/upload/delete
- `/api/admin/seo` CRUD
- `/api/admin/settings` get/update
- `/api/admin/users` CRUD
- `/api/admin/upload` file upload

## Notes

- The admin panel is the source of truth for website content. Public pages render from database content.
- When a new journal is created, default sidebar menu items are automatically created for it.
- Journal sidebar menu items and custom page content are manageable from the admin panel.
- Uploaded PDFs/images are stored in `backend/uploads` and referenced by URL paths in the database.
- For TiDB Cloud, use the TiDB host/port/user/password and set `DB_SSL=true`.

## License

Proprietary / project delivery for S3 Publications (customize as needed).
