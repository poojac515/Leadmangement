# Leadflow — Lead Management System

Responsive lead management app with a React + Tailwind CSS frontend and CodeIgniter 4 REST API backed by MySQL. The frontend starts in a self-contained demo workspace; configuring the API enables real login and persistent data.

## Prerequisites
- Node.js 20+ and npm
- PHP 8.1+ with MySQLi, Composer, and MySQL 8+

## Frontend
```bash
npm install
npm run dev
```
Open the Vite URL, usually `http://localhost:5173`. Run `npm run build` for a production bundle.

## API and database
```bash
cd backend
composer install
copy .env.example .env
```
Configure MySQL in `backend/.env`, then run:
```bash
php spark migrate
php spark db:seed LeadflowSeeder
php spark serve --host 0.0.0.0 --port 8080
```
Set root `VITE_API_URL` if the API is at a different address. Authentication uses bearer tokens. Lead ownership and Admin access are checked in the API on every request. Country-code and phone combinations are unique.

## Local seed accounts
| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@leadflow.local` | `Admin123!` |
| User | `user@leadflow.local` | `User12345!` |

## API routes
- `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST /api/leads`, `GET/PUT/DELETE /api/leads/{id}`
- `GET/POST /api/leads/{id}/updates`
- `GET /api/dashboard`
- Admin: `GET/POST /api/users`, `PUT /api/users/{id}`, `GET/POST /api/roles`, `POST /api/leads/import`, `GET /api/leads/export`

The built-in `Admin` and `User` roles are seeded by the migration. Admins can create custom roles and select individual permissions in Role Management, then assign those roles from the Add a user form. The API enforces selected permissions on each request. Separate `view all`, `edit any`, and `delete any` permissions control cross-owner lead access.

Lead listing accepts `search`, `status`, `page`, and `per_page`; it returns pagination metadata. CSV import reports successful and failed row counts with row-level errors. Export respects search and status filters.
