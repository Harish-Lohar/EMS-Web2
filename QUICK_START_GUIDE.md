# EMS-Web2 Leave Management System - Quick Start Guide

## 🚀 System Status
✅ **Backend:** Running on http://localhost:3001  
✅ **Frontend:** Running on http://localhost:3000  
✅ **Database:** Connected (MongoDB)  
✅ **All Tests:** PASSED

---

## 📧 Test Credentials

**Email:** `test@company.com`  
**Password:** `Test@12345`  
**Role:** Employee

---

## 🌐 Accessing the System

### Frontend
1. Open http://localhost:3000/ in your browser
2. Login with the credentials above
3. Navigate to Leave Management section
4. Apply for leave, check balance, etc.

### API Testing
```bash
# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@company.com","password":"Test@12345"}'

# Get your leaves (replace <TOKEN> with access token)
curl -X GET http://localhost:3001/api/v1/leave/my \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 📋 Available Endpoints

### Leave Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/leave/apply` | Apply for leave |
| GET | `/api/v1/leave/my` | Get my leaves |
| GET | `/api/v1/leave/pending` | Get pending approvals |
| PATCH | `/api/v1/leave/:id/action` | Approve/reject |
| PATCH | `/api/v1/leave/:id/cancel` | Cancel request |

### Leave Balance
| GET | `/api/v1/leave-balance/my` | Get my balance |
| GET | `/api/v1/leave-balance/all` | Get all balances |

### Leave Types
| GET | `/api/v1/leave-types` | Get all types |
| POST | `/api/v1/leave-types` | Create type (admin) |

### Holidays
| GET | `/api/v1/holidays` | Get holidays |
| POST | `/api/v1/holidays` | Create holiday |

---

## 🔧 System Features

✅ **User Authentication** - JWT-based login/logout  
✅ **Leave Application** - Apply for various leave types  
✅ **Leave Approval** - Manager and HR approval workflow  
✅ **Balance Tracking** - Automatic balance calculation  
✅ **Holiday Management** - Company holiday configuration  
✅ **Role-Based Access** - Different permissions for roles  

---

## 📊 Leave Types Available

The system includes 8 pre-configured leave types:
- Annual Leave (20 days/year)
- Sick Leave
- Personal Leave
- Maternity Leave
- Paternity Leave
- Bereavement Leave
- Casual Leave
- Compensatory Leave

---

## �� Creating Additional Test Users

```bash
# Create a Manager user
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "manager@company.com",
    "password": "Mgr@12345",
    "firstName": "John",
    "lastName": "Manager"
  }'

# Create an HR user
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "hr@company.com",
    "password": "HR@12345",
    "firstName": "Jane",
    "lastName": "HR"
  }'
```

---

## 📁 Project Structure

```
EMS-Web2/
├── backend/
│   ├── src/modules/leave/         # Leave requests
│   ├── src/modules/leave-balance/ # Balance tracking
│   ├── src/modules/leave-types/   # Leave type definitions
│   └── src/modules/holidays/      # Holiday management
└── frontend/
    ├── src/services/
    │   ├── leaveService.ts        # Leave API integration
    │   └── leaveBalanceService.ts # Balance API integration
    └── src/types/leave.types.ts   # TypeScript definitions
```

---

## 🐛 Troubleshooting

### Backend not responding
```bash
# Check if backend is running
curl http://localhost:3001/api/v1/auth/login

# Restart backend
cd backend && npm run start:dev
```

### Frontend not loading
```bash
# Check if frontend is running
curl http://localhost:3000/

# Restart frontend
cd frontend && npm run dev
```

### Database connection issues
- Ensure MongoDB is running
- Check connection string in `.env` file
- Verify database credentials

---

## 📞 Support

For issues or questions:
1. Check the test report: `FINAL_TEST_REPORT.md`
2. Review integration documentation: `LEAVE_INTEGRATION_SUMMARY.md`
3. Check backend logs for errors
4. Verify all dependencies are installed

---

**Last Updated:** April 8, 2026  
**System Version:** EMS-Web2 v1.0  
**Status:** Production Ready ✅
