# Signify - Secure PDF Signing Platform

A full-stack application that serves as a frontend interface for an external PDF signing system. Users upload PDFs, an external system signs them, and users download the signed documents.

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: Oracle 12c+
- **Storage**: Local file system

## Project Structure

```
Signify/
├── backend/
│   ├── src/
│   │   ├── config/        # Database connection pool
│   │   ├── controllers/   # Request handlers
│   │   ├── middleware/    # Auth & admin guards
│   │   ├── routes/        # API route definitions
│   │   ├── services/      # Business logic & DB operations
│   │   ├── utils/         # Helpers & seed script
│   │   └── app.js         # Express app setup
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/    # Toast notifications
│   │   ├── context/       # Auth context provider
│   │   ├── pages/         # Login, Admin, User pages
│   │   ├── services/      # API client layer
│   │   ├── App.jsx        # Router & layout
│   │   └── main.jsx       # Entry point
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── database/
    └── schema.sql         # Oracle DDL scripts
```

## Prerequisites

- Node.js 18+
- Oracle Database 12c+
- Oracle Instant Client (for `oracledb` npm package)

## Setup

### 1. Database Setup

Run the SQL schema in your Oracle database:

```bash
sqlplus user/password@connection_string @database/schema.sql
```

This creates:
- `SIGNIFY_USERS` - User accounts with role-based access
- `SIGNIFY_DOC_TYPE` - Document type configurations with input/output paths

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your Oracle credentials and JWT secret

# Start development server
npm run dev
```

Backend runs on `http://localhost:3000`.

### 3. Create Admin User

After the database is set up and the backend is running:

```bash
cd backend
npm run seed
```

This creates an admin user:
- **Email**: `admin@signify.com`
- **Password**: `admin123`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on `http://localhost:5173` with API proxy to backend.

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | No | Login with email/password |
| GET | `/api/auth/me` | Yes | Get current user info |

### Admin (Admin Only)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/admin/create-user` | Admin | Create a new user |
| POST | `/api/admin/document-types` | Admin | Create document type |
| PUT | `/api/admin/document-types/:id` | Admin | Update document type |
| DELETE | `/api/admin/document-types/:id` | Admin | Delete document type |

### Document Types

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/document-types` | Yes | List all document types |

### File Operations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/upload` | Yes | Upload PDF file(s) |
| GET | `/api/status?filename=&typeId=` | Yes | Check signing status |
| GET | `/api/download?filename=&typeId=` | Yes | Download signed PDF |

## Usage Flow

1. **Admin** logs in and creates document types (with input/output folder paths)
2. **Admin** creates user accounts
3. **User** logs in, selects a document type, and uploads PDF(s)
4. Files are saved to the configured input folder
5. External signing system processes files and places signed versions in the output folder
6. Frontend polls every 2 seconds to check if signed file is ready
7. User downloads the signed PDF when status shows "Ready"

## Security Features

- Password hashing with bcrypt (10 rounds)
- JWT authentication with 1-hour expiration
- Role-based access control (admin/user)
- File type validation (PDF only)
- File size limit (10MB)
- Path traversal prevention on downloads
- Oracle bind variables (SQL injection prevention)
- Connection pooling for database efficiency
- IN/OUT bind variable separation in Oracle queries

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `ORACLE_USER` | Oracle database user | - |
| `ORACLE_PASSWORD` | Oracle database password | - |
| `ORACLE_CONNECT_STRING` | Oracle connection string | `localhost:1521/orcl` |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | JWT expiration | `1h` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `10485760` (10MB) |

## Edge Cases Handled

- File not signed within 60 seconds → timeout error with cleanup
- Invalid document type → validation error
- Missing folder paths → auto-created on first use
- Duplicate filenames → UUID-based naming prevents collisions
- File size > 10MB → rejected with error message
- Non-PDF uploads → rejected with file type validation
- Path traversal attacks → resolved path validation
- Polling memory leaks → proper timer cleanup on unmount
- Multer callback race conditions → promise-wrapped middleware
- Oracle bind variable conflicts → separate IN/OUT prefixes
