# Campus Desk — Student Management System

A responsive student administration dashboard built with React, Vite, Express, and SQLite.

## Features

- Add, edit, and delete student records
- Search by name, email, or course and filter by enrollment status
- Dashboard totals for all, active, and graduated students
- Persistent SQLite storage and a REST API
- Responsive layouts and accessible form labels

## Run locally

Use Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The database is created automatically in `data/students.db` when the server starts. Add a student to populate the directory.

For a production build, run `npm run build`, then `npm start`.

## API

| Method | Endpoint | Action |
| --- | --- | --- |
| GET | `/api/students` | List records |
| POST | `/api/students` | Add a record |
| PUT | `/api/students/:id` | Update a record |
| DELETE | `/api/students/:id` | Delete a record |

This is a local learning project. The database is excluded from Git so personal student records are not published.
