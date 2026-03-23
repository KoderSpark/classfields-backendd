# Hyderabad Services — Backend

Simple Node.js + Express backend with MongoDB for the Hyderabad Services frontend.

Main features
- Providers CRUD (create/list/get)
- Admin login (JWT) and status update for providers

Quick start

1. Copy `.env.example` to `.env` and fill values (MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD).
2. Install dependencies:

```powershell
cd Backend
npm install
```

3. Run in development (requires nodemon):

```powershell
npm run dev
```

API
- POST /api/providers — create a provider (public)
- GET /api/providers — list providers, supports `?status=approved` and `?limit=6`
- GET /api/providers/:id — get provider by id
- PATCH /api/providers/:id/status — update provider status (requires Bearer token from /api/admin/login)
- POST /api/admin/login — { email, password } -> returns { token }

- POST /api/admin/register — { email, password, registrationKey? } -> register an admin.
	- If `ADMIN_REGISTRATION_KEY` is set in `.env`, the request must include that key as `registrationKey`.
	- If `ADMIN_REGISTRATION_KEY` is not set, open registration is allowed only for the very first admin (prevents accidental open registration).
- POST /api/admin/login — { email, password } -> returns { token }
