# Employee Management System

A production-ready full-stack EMS built with NestJS + React + MongoDB.

## 🏗️ Architecture

```
EMS/
├── backend/          # NestJS API
├── frontend/         # React (Vite + TypeScript)
├── nginx/            # Nginx reverse proxy config
└── docker-compose.yml
```

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- MongoDB (Atlas or local)
- Redis 7+
- Docker (for production)

### Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your config
npm install
npm run start:dev
```

### Frontend Setup

```bash
cd frontend
cp .env.example .env
# Edit VITE_API_URL
npm install
npm run dev
```

### Docker (Production)

```bash
cp backend/.env.example backend/.env
# Edit backend/.env
docker-compose up -d
```

## 🔐 Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register |
| POST | `/api/v1/auth/login` | Email/password login |
| POST | `/api/v1/auth/refresh` | Refresh tokens |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/auth/google` | Google OAuth |
| GET | `/api/v1/auth/profile` | Get profile |

## 👥 Roles & Permissions

| Role | Capabilities |
|------|-------------|
| **Admin** | Full access to all modules |
| **HR** | Employee CRUD, payroll, leave approval, documents |
| **Manager** | View team, approve leaves, view attendance |
| **Employee** | View own data, check-in/out, apply leave, view payslips |

## 📚 API Documentation9+

Swagger UI available at: `http://localhost:3001/api/docs`

## 🧩 Modules

### Employee Management
- `GET /api/v1/employees` - List with pagination & filters
- `POST /api/v1/employees` - Create employee (Admin/HR)
- `GET /api/v1/employees/:id` - Get employee details
- `PUT /api/v1/employees/:id` - Update employee
- `PATCH /api/v1/employees/:id/salary` - Update salary structure
- `DELETE /api/v1/employees/:id` - Delete (Admin only)

### Attendance
- `POST /api/v1/attendance/check-in` - Check in
- `POST /api/v1/attendance/check-out` - Check out
- `GET /api/v1/attendance/my?month=&year=` - My attendance
- `GET /api/v1/attendance/team` - Team attendance
- `POST /api/v1/attendance/manual` - Manual entry (Admin/HR)
- `GET /api/v1/attendance/report` - Monthly report

### Leave Management
- `POST /api/v1/leave/apply` - Apply for leave
- `GET /api/v1/leave/my` - My leave history
- `GET /api/v1/leave/balance` - Leave balance
- `GET /api/v1/leave/pending` - Pending approvals
- `PATCH /api/v1/leave/:id/action` - Approve/reject

### Payroll
- `POST /api/v1/payroll/generate` - Generate monthly payroll (queued)
- `GET /api/v1/payroll` - Payroll list
- `GET /api/v1/payroll/my-payslips` - My salary slips
- `GET /api/v1/payroll/:id/slip` - Download PDF slip
- `PATCH /api/v1/payroll/:id/mark-paid` - Mark as paid

### Documents
- `POST /api/v1/documents/upload` - Upload document
- `GET /api/v1/documents/my` - My documents
- `GET /api/v1/documents/:id/download` - Signed download URL
- `POST /api/v1/documents/:id/verify` - Verify (Admin/HR)

### Exit Management
- `POST /api/v1/exit/initiate` - Initiate resignation
- `PATCH /api/v1/exit/:id/approve` - Approve exit
- `PATCH /api/v1/exit/:id/clearance` - Update clearance
- `PATCH /api/v1/exit/:id/settlement` - Final settlement
- `PATCH /api/v1/exit/:id/complete` - Complete exit
- `GET /api/v1/exit/:id/experience-letter` - Download PDF

### Dashboard
- `GET /api/v1/dashboard` - Admin KPIs & charts
- `GET /api/v1/dashboard/attendance-report` - Attendance report
- `GET /api/v1/dashboard/leave-report` - Leave analytics

## 🗄️ MongoDB Schemas

| Collection | Description |
|-----------|-------------|
| `users` | Auth accounts |
| `employees` | Employee profiles |
| `attendance` | Daily attendance records |
| `leaves` | Leave requests |
| `leave_balances` | Per-employee leave balances |
| `payroll` | Monthly payroll records |
| `documents` | Document metadata |
| `exits` | Exit management records |
| `holidays` | Holiday calendar |

## ⚙️ Background Jobs (BullMQ)

| Job | Schedule | Description |
|-----|----------|-------------|
| Auto-mark absent | Mon–Fri 11:59 PM | Marks employees absent if no check-in |
| Monthly payroll | On demand (queued) | Processes payroll for all employees |
| Leave reset | Jan 1 annually | Resets leave balances for new year |

## ☁️ Deployment

### Backend → Docker
```bash
docker build -t ems-backend ./backend
```

### Frontend → Vercel
```bash
cd frontend && npm run build
vercel --prod
```

### Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | ✅ | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | ✅ | JWT access token secret |
| `JWT_REFRESH_SECRET` | ✅ | JWT refresh token secret |
| `GOOGLE_CLIENT_ID` | For OAuth | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | For OAuth | Google OAuth client secret |
| `CLOUDINARY_*` | For file storage | Cloudinary credentials |
| `REDIS_HOST` | ✅ | Redis host |

## 🔒 Security Features

- bcrypt password hashing (rounds: 12)
- JWT access token (15min) + refresh token (7d)
- Hashed refresh tokens stored in DB
- Rate limiting via ThrottlerModule
- Helmet HTTP security headers
- CORS configuration
- Input validation with class-validator
- Role-Based Access Control (RBAC)
- File upload type/size restrictions
- Secure file downloads via signed URLs
