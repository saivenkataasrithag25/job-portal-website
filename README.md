# CareerConnect – Full Stack Job Portal

CareerConnect is a role-based job portal built with HTML, CSS, vanilla JavaScript, Node.js, Express and MySQL.

## Features

### Job Seekers
- Register, log in and manage profiles.
- Browse jobs with keyword, location, type, category and experience filters.
- Sort and paginate job results.
- Apply for jobs and prevent duplicate applications.
- Track application dates and statuses.
- Withdraw eligible applications.
- Save and remove bookmarked jobs.
- Upload PDF resumes.
- Receive in-app notifications.
- Report suspicious job postings.

### Employers
- Maintain company profiles.
- Create and manage job postings.
- View applicants and update application statuses.
- Receive notifications for new applications.
- Access resumes of candidates who applied.

### Administrators
- View dashboard statistics and users.
- Activate or deactivate accounts.
- Moderate job postings.
- Review job reports.
- Delete non-admin accounts.

### Platform
- JWT authentication.
- Password hashing using bcrypt.
- Role-based authorization.
- Password reset workflow.
- PDF resume upload validation.
- Security headers and rate limiting.
- MySQL database integration.

## Requirements

- Node.js 18 or newer
- MySQL 8 or compatible
- npm
- Visual Studio Code

## Installation

1. Open the project folder in VS Code.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the database by running `database/schema.sql` in MySQL Workbench if this is a fresh installation.
4. Copy `.env.example` to `.env`.
5. Enter your MySQL credentials and a strong JWT secret.
6. Start the project:

   ```bash
   npm run dev
   ```

7. Open:

   http://localhost:3000

## Existing Database

If upgrading an older CareerConnect database:

1. Back up the existing database.
2. Run `database/upgrade_existing.sql` once.
3. Keep your existing `.env` credentials.
4. Run `npm install`.
5. Start using `npm run dev`.

Do not run the fresh schema and upgrade script together.

## Creating the First Admin

Admin registration is disabled.

1. Register a normal account.
2. Open MySQL Workbench.
3. Execute:

   ```sql
   USE job_portal;

   UPDATE users
   SET role = 'admin'
   WHERE email = 'your-email@example.com';
   ```

4. Log out and log in again.

## API Overview

- `/api/auth` – Authentication and password reset.
- `/api/jobs` – Job search and management.
- `/api/applications` – Job applications.
- `/api/profile` – User profiles and resumes.
- `/api/saved-jobs` – Saved jobs.
- `/api/notifications` – Notifications.
- `/api/reports` – Job reports.
- `/api/admin` – Admin operations.
- `/api/health` – Server health check.

## Security

- Never upload `.env` to GitHub.
- Never upload real resumes or private user data.
- Use strong passwords and JWT secrets.
- Use HTTPS in production.
- Configure SMTP before enabling production password reset emails.

## Project Structure

```text
CareerConnect/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── uploads/
│   ├── utils/
│   └── server.js
│
├── database/
│   ├── schema.sql
│   └── upgrade_existing.sql
│
├── public/
│   ├── css/
│   ├── js/
│   └── HTML pages
│
├── package.json
├── .env.example
├── .gitignore
└── README.md
```
