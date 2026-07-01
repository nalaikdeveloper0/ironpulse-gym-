# IronPulse Gym — Full-Stack Website

A production-ready gym website with **Node.js backend**, **SQLite/PostgreSQL database**, **secure admin dashboard**, and free deployment support.

## What's included

| Feature | Details |
|---------|---------|
| Public website | Hero, services, trainers, live class schedule, membership plans, FAQ, contact |
| Backend API | Express.js REST API with validation and rate limiting |
| Database | JSON file locally (`data/store.json`); PostgreSQL on production (Neon recommended) |
| Admin panel | `/admin` — view contacts, memberships, bookings, newsletter stats |
| Security | Helmet, bcrypt passwords, JWT httpOnly cookies, input sanitization, honeypot anti-spam, rate limits |

> **Honest note:** No website is 100% "unhackable." This project uses industry-standard security practices to protect against common attacks (XSS, SQL injection, brute force, spam bots).

---

## Run locally (5 minutes)

### 1. Install dependencies

```bash
npm install
```

### 2. Create your environment file

Copy `.env.example` to `.env` and edit the admin password:

```bash
copy .env.example .env
```

### 3. Start the server

```bash
npm start
```

Open:
- **Website:** http://localhost:3000
- **Admin:** http://localhost:3000/admin

**Default admin login** (from `.env`):
- Email: `admin@ironpulsegym.com`
- Password: whatever you set in `ADMIN_PASSWORD`

Try submitting the contact form — it saves to the database. Log into admin to see it.

---

## Deploy FREE on the internet (show your boss)

Use **GitHub + Render + Neon** (all have free tiers).

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "IronPulse Gym full-stack website"
```

Create a repo on [github.com](https://github.com/new), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/ironpulse-gym.git
git branch -M main
git push -u origin main
```

### Step 2 — Free PostgreSQL database (Neon)

1. Sign up at [neon.tech](https://neon.tech) (free)
2. Create a project → copy the **connection string**
3. It looks like: `postgresql://user:pass@host/dbname?sslmode=require`

> SQLite works locally but **not** on free cloud hosting (data gets wiped). Use PostgreSQL in production via Neon.

### Step 3 — Deploy on Render (free)

1. Sign up at [render.com](https://render.com)
2. Click **New → Blueprint** (or Web Service)
3. Connect your GitHub repo
4. Render reads `render.yaml` automatically
5. Set these environment variables in Render dashboard:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your Neon connection string |
| `ADMIN_EMAIL` | Your email |
| `ADMIN_PASSWORD` | Strong password (12+ chars) |
| `SESSION_SECRET` | Random 32+ char string |
| `JWT_SECRET` | Another random 32+ char string |
| `SITE_URL` | Your Render URL (e.g. `https://ironpulse-gym.onrender.com`) |

6. Click **Deploy**

After ~2–3 minutes you'll get a live URL like:
`https://ironpulse-gym.onrender.com`

Share that link with your boss.

### Step 4 — Optional custom domain

In Render → Settings → Custom Domain, add your domain. Render provides free HTTPS automatically.

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/classes` | Class schedule |
| POST | `/api/contact` | Contact form |
| POST | `/api/membership` | Membership application |
| POST | `/api/book-class` | Class booking |
| POST | `/api/newsletter` | Newsletter signup |
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/stats` | Dashboard stats (auth required) |

---

## Project structure

```
├── server.js           # Express server
├── db/                 # Database schema & layer
├── routes/             # Public & admin API routes
├── middleware/         # Auth & security
├── public/             # Frontend (HTML, CSS, JS)
│   └── admin/          # Admin dashboard
├── render.yaml         # Render deployment config
└── .env.example        # Environment template
```

---

## Security checklist for production

- [ ] Change `ADMIN_PASSWORD` to a strong unique password
- [ ] Set long random `SESSION_SECRET` and `JWT_SECRET`
- [ ] Use PostgreSQL (`DATABASE_URL`) on Render — not the local JSON store
- [ ] Never commit `.env` to GitHub
- [ ] HTTPS is automatic on Render

---

Built with Node.js, Express, PostgreSQL, and vanilla HTML/CSS/JS.
