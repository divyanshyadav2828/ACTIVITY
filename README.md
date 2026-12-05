# Activity Report Management System

A full-stack web application for creating, managing, and viewing school activity reports with LDAP authentication, rich-text editing, media uploads, and PDF/DOCX export support.

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router, Axios, React Quill, Lucide React, `@react-pdf/renderer`, `jspdf`, `docx-preview`, `mammoth`
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT, LDAP (`ldapjs` / `ldapts`), Multer, Sharp, Helmet, `express-rate-limit`
- **Reverse Proxy:** Nginx (`nginx.conf`)

## Project Structure

```text
ACTIVITY/
├── backend/
│   ├── config/          # Database & LDAP configuration
│   ├── data/            # Seed/reference data
│   ├── middleware/      # Auth & upload middleware
│   ├── models/          # Mongoose models (Report.js)
│   ├── routes/          # API routes (/api/auth, /api/data, /api/reports, /api/public)
│   ├── services/        # Business logic & LDAP services
│   ├── uploads/         # Uploaded media files
│   ├── .env.example     # Environment variable template
│   ├── seed.js          # Database seed script
│   └── server.js        # Express entry point
├── frontend/
│   ├── public/          # Static assets
│   ├── src/             # React application source
│   ├── package.json
│   └── vite.config.js   # Vite dev server & /api, /uploads proxy to :5501
└── nginx.conf           # Production Nginx reverse proxy configuration
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB instance
- LDAP server (or set `MOCK_LDAP=true` in `backend/.env` for local development)

### 1. Configure Environment Variables

Copy the example environment file in `backend/` and fill in your values:

```bash
cp backend/.env.example backend/.env
```

Available variables in `backend/.env.example`:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Backend server port | `5501` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/activity_portal` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `change-this-to-a-strong-jwt-secret` |
| `LDAP_URL` | LDAP/LDAPS server URL | `ldaps://ldap.example.com:636` |
| `LDAP_BIND_DN_TEMPLATE` | Bind DN template with `{username}` | `uid={username},ou=people,dc=example,dc=com` |
| `LDAP_BASE_DN` | Base DN for LDAP searches | `dc=example,dc=com` |
| `TEACHER_LDAP_GROUPS` | Comma-separated teacher group names | `teachers,staff` |
| `ADMIN_LDAP_GROUPS` | Comma-separated admin group names | `admins` |
| `NODE_TLS_REJECT_UNAUTHORIZED` | Set to `0` for self-signed LDAPS certs | `0` |
| `MOCK_LDAP` | Enable mock LDAP for local dev (`true`/`false`) | `false` |

### 2. Install & Run the Backend

```bash
cd backend
npm install
npm run dev   # or: npm start
```

### 3. Install & Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` and `/uploads` requests to `http://localhost:5501`.

### 4. Production Build

```bash
cd frontend
npm run build
```

Serve the built `frontend/dist` and proxy `/api` and `/uploads` to the backend using `nginx.conf`.

## API Endpoints

- `GET /api/health` — Server health check
- `/api/auth` — Authentication (LDAP/JWT login, session verification)
- `/api/data` — Reference & lookup data
- `/api/reports` — Authenticated CRUD operations for activity reports
- `/api/public` — Publicly accessible report endpoints

## Screenshots

### Home
![Home](screenshots/01_home.png)

### After Login
![After Login](screenshots/02_after_login.png)

### Admin Dashboard
![Admin Dashboard](screenshots/03_admin_dashboard.png)

### Reports
![Reports](screenshots/04_reports.png)

### Create Report
![Create Report](screenshots/05_create_report.png)

### View Report
![View Report](screenshots/06_view.png)

### Read Full Report
![Read Full Report](screenshots/07_read_full_report.png)
