#!/usr/bin/env node
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { ObjectId } = require('mongoose').Types;
const fs = require('fs');
const path = require('path');

// Read .env
const envPath = path.join(__dirname, '..', '.env');
const env = {};
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const m = line.match(/^\s*([^#=]+)=?(.*)$/);
      if (m) env[m[1].trim()] = m[2].trim();
    });
}

const MONGODB_URI = env.MONGODB_URI || 'mongodb://localhost:27017';
const MONGODB_DB_NAME = env.MONGODB_DB_NAME || 'ems_db';
const mongo = MONGODB_URI.endsWith('/') ? MONGODB_URI + MONGODB_DB_NAME : `${MONGODB_URI}/${MONGODB_DB_NAME}`;

const BCRYPT_ROUNDS = 12;
const YEAR = new Date().getFullYear();

// ─── Helper ───────────────────────────────────────────────────
const oid = () => new ObjectId();
const date = (y, m, d) => new Date(y, m - 1, d);

// ─── Raw Data ─────────────────────────────────────────────────
const DEPARTMENTS = ['Engineering', 'Product', 'Design', 'Human Resources', 'Finance', 'Marketing', 'Operations'];

const designationsByRole = {
  admin: ['Chief Technology Officer', 'Director of Operations'],
  hr: ['HR Manager', 'Senior HR Executive'],
  manager: ['Engineering Manager', 'Product Manager', 'Lead Designer'],
  employee: ['Senior Software Engineer', 'Software Engineer', 'UI/UX Designer', 'Accountant', 'Marketing Specialist'],
  trainee: ['Software Trainee'],
  intern: ['Engineering Intern', 'Design Intern'],
};

// ─── USER / EMPLOYEE DEFINITIONS ─────────────────────────────
// Order matters: first entries become reporting managers.
const PEOPLE = [
  // ── Admin ──
  {
    firstName: 'Arjun', lastName: 'Mehta', email: 'arjun@ems.com',
    role: 'admin', department: 'Engineering', designation: 'Chief Technology Officer',
    gender: 'male', phone: '9000000001', dob: date(1985, 3, 15),
    joining: date(2020, 1, 6), employmentType: 'full_time',
    salary: { basic: 120000 }, workLocation: 'Bangalore',
    address: { street: '12 MG Road', city: 'Bangalore', state: 'Karnataka', country: 'India', pincode: '560001' },
    bank: { bankName: 'HDFC Bank', accountNumber: '1234567890', ifscCode: 'HDFC0001234', accountHolderName: 'Arjun Mehta' },
  },
  // ── HR ──
  {
    firstName: 'Sarah', lastName: 'Johnson', email: 'hr@ems.com',
    role: 'hr', department: 'Human Resources', designation: 'HR Manager',
    gender: 'female', phone: '9000000002', dob: date(1990, 7, 22),
    joining: date(2021, 4, 1), employmentType: 'full_time',
    salary: { basic: 80000 }, workLocation: 'Mumbai',
    address: { street: '45 Linking Road', city: 'Mumbai', state: 'Maharashtra', country: 'India', pincode: '400050' },
    bank: { bankName: 'ICICI Bank', accountNumber: '2345678901', ifscCode: 'ICIC0002345', accountHolderName: 'Sarah Johnson' },
  },
  {
    firstName: 'Priyanshu', lastName: 'Jain', email: 'priyanshu@ems.com',
    role: 'hr', department: 'Human Resources', designation: 'Senior HR Executive',
    gender: 'male', phone: '9000000003', dob: date(1992, 11, 8),
    joining: date(2022, 6, 15), employmentType: 'full_time',
    salary: { basic: 60000 }, workLocation: 'Delhi',
    address: { street: '78 Connaught Place', city: 'Delhi', state: 'Delhi', country: 'India', pincode: '110001' },
    bank: { bankName: 'SBI', accountNumber: '3456789012', ifscCode: 'SBIN0003456', accountHolderName: 'Priyanshu Jain' },
  },
  // ── Managers ──
  {
    firstName: 'Michael', lastName: 'Brown', email: 'manager@ems.com',
    role: 'manager', department: 'Engineering', designation: 'Engineering Manager',
    gender: 'male', phone: '9000000004', dob: date(1988, 5, 30),
    joining: date(2021, 2, 10), employmentType: 'full_time',
    salary: { basic: 90000 }, workLocation: 'Bangalore',
    address: { street: '22 Indiranagar', city: 'Bangalore', state: 'Karnataka', country: 'India', pincode: '560038' },
    bank: { bankName: 'Axis Bank', accountNumber: '4567890123', ifscCode: 'UTIB0004567', accountHolderName: 'Michael Brown' },
  },
  {
    firstName: 'Neha', lastName: 'Gupta', email: 'neha@ems.com',
    role: 'manager', department: 'Product', designation: 'Product Manager',
    gender: 'female', phone: '9000000005', dob: date(1989, 9, 12),
    joining: date(2021, 8, 20), employmentType: 'full_time',
    salary: { basic: 85000 }, workLocation: 'Pune',
    address: { street: '5 Koregaon Park', city: 'Pune', state: 'Maharashtra', country: 'India', pincode: '411001' },
    bank: { bankName: 'Kotak Mahindra', accountNumber: '5678901234', ifscCode: 'KKBK0005678', accountHolderName: 'Neha Gupta' },
  },
  // ── Employees ──
  {
    firstName: 'John', lastName: 'Smith', email: 'employee@ems.com',
    role: 'employee', department: 'Engineering', designation: 'Senior Software Engineer',
    gender: 'male', phone: '9000000006', dob: date(1993, 1, 25),
    joining: date(2022, 3, 1), employmentType: 'full_time',
    salary: { basic: 70000 }, workLocation: 'Bangalore',
    address: { street: '9 Koramangala', city: 'Bangalore', state: 'Karnataka', country: 'India', pincode: '560034' },
    bank: { bankName: 'HDFC Bank', accountNumber: '6789012345', ifscCode: 'HDFC0006789', accountHolderName: 'John Smith' },
  },
  {
    firstName: 'Faisal', lastName: 'Khan', email: 'faisal@ems.com',
    role: 'employee', department: 'Engineering', designation: 'Software Engineer',
    gender: 'male', phone: '9000000007', dob: date(1995, 6, 18),
    joining: date(2023, 1, 10), employmentType: 'full_time',
    salary: { basic: 55000 }, workLocation: 'Hyderabad',
    address: { street: '33 Madhapur', city: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500081' },
    bank: { bankName: 'SBI', accountNumber: '7890123456', ifscCode: 'SBIN0007890', accountHolderName: 'Faisal Khan' },
  },
  {
    firstName: 'Priya', lastName: 'Sharma', email: 'priya@ems.com',
    role: 'employee', department: 'Design', designation: 'UI/UX Designer',
    gender: 'female', phone: '9000000008', dob: date(1994, 4, 5),
    joining: date(2022, 7, 15), employmentType: 'full_time',
    salary: { basic: 60000 }, workLocation: 'Mumbai',
    address: { street: '16 Andheri West', city: 'Mumbai', state: 'Maharashtra', country: 'India', pincode: '400053' },
    bank: { bankName: 'ICICI Bank', accountNumber: '8901234567', ifscCode: 'ICIC0008901', accountHolderName: 'Priya Sharma' },
  },
  {
    firstName: 'Rahul', lastName: 'Verma', email: 'rahul@ems.com',
    role: 'employee', department: 'Finance', designation: 'Accountant',
    gender: 'male', phone: '9000000009', dob: date(1991, 8, 20),
    joining: date(2021, 11, 5), employmentType: 'full_time',
    salary: { basic: 50000 }, workLocation: 'Delhi',
    address: { street: '8 Dwarka Sector 7', city: 'Delhi', state: 'Delhi', country: 'India', pincode: '110075' },
    bank: { bankName: 'PNB', accountNumber: '9012345678', ifscCode: 'PUNB0009012', accountHolderName: 'Rahul Verma' },
  },
  {
    firstName: 'Ananya', lastName: 'Iyer', email: 'ananya@ems.com',
    role: 'employee', department: 'Marketing', designation: 'Marketing Specialist',
    gender: 'female', phone: '9000000010', dob: date(1996, 2, 14),
    joining: date(2023, 4, 1), employmentType: 'full_time',
    salary: { basic: 48000 }, workLocation: 'Chennai',
    address: { street: '27 T Nagar', city: 'Chennai', state: 'Tamil Nadu', country: 'India', pincode: '600017' },
    bank: { bankName: 'Axis Bank', accountNumber: '0123456789', ifscCode: 'UTIB0000123', accountHolderName: 'Ananya Iyer' },
  },
  // ── Trainee ──
  {
    firstName: 'Vikram', lastName: 'Patel', email: 'vikram@ems.com',
    role: 'trainee', department: 'Engineering', designation: 'Software Trainee',
    gender: 'male', phone: '9000000011', dob: date(1998, 10, 3),
    joining: date(2024, 2, 1), employmentType: 'full_time',
    salary: { basic: 30000 }, workLocation: 'Bangalore',
    address: { street: '41 HSR Layout', city: 'Bangalore', state: 'Karnataka', country: 'India', pincode: '560102' },
    bank: { bankName: 'HDFC Bank', accountNumber: '1122334455', ifscCode: 'HDFC0001122', accountHolderName: 'Vikram Patel' },
  },
  // ── Interns ──
  {
    firstName: 'Alice', lastName: 'Chen', email: 'intern@ems.com',
    role: 'intern', department: 'Design', designation: 'Design Intern',
    gender: 'female', phone: '9000000012', dob: date(2000, 12, 25),
    joining: date(2024, 6, 1), employmentType: 'intern',
    salary: { basic: 15000 }, workLocation: 'Mumbai',
    address: { street: '6 Bandra', city: 'Mumbai', state: 'Maharashtra', country: 'India', pincode: '400051' },
    bank: { bankName: 'SBI', accountNumber: '2233445566', ifscCode: 'SBIN0002233', accountHolderName: 'Alice Chen' },
  },
  {
    firstName: 'Deepak', lastName: 'Nair', email: 'deepak@ems.com',
    role: 'intern', department: 'Engineering', designation: 'Engineering Intern',
    gender: 'male', phone: '9000000013', dob: date(2001, 7, 9),
    joining: date(2024, 7, 1), employmentType: 'intern',
    salary: { basic: 15000 }, workLocation: 'Bangalore',
    address: { street: '10 Whitefield', city: 'Bangalore', state: 'Karnataka', country: 'India', pincode: '560066' },
    bank: { bankName: 'Kotak Mahindra', accountNumber: '3344556677', ifscCode: 'KKBK0003344', accountHolderName: 'Deepak Nair' },
  },
];

const LEAVE_TYPES_DATA = [
  { name: 'Casual Leave', description: 'For personal work or short absences', maxDaysPerYear: 12, carryForward: true, carryForwardLimit: 12, carryForwardExpiryMonths: 0, accrualType: 'monthly', monthlyAccrualDays: 1, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: true, isPaid: true, allowHalfDay: true, colorCode: '#4CAF50' },
  { name: 'Sick Leave', description: 'For medical reasons', maxDaysPerYear: 12, carryForward: true, carryForwardLimit: 6, carryForwardExpiryMonths: 0, accrualType: 'monthly', monthlyAccrualDays: 1, requiresDoctorCertificateAfter: 2, convertToLOPWhenEmpty: true, isPaid: true, allowHalfDay: true, colorCode: '#FF9800' },
  { name: 'Earned Leave', description: 'Privilege/earned leave for vacation', maxDaysPerYear: 15, carryForward: true, carryForwardLimit: 30, carryForwardExpiryMonths: 12, accrualType: 'yearly', monthlyAccrualDays: 0, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: true, isPaid: true, allowHalfDay: false, colorCode: '#2196F3' },
  { name: 'Maternity Leave', description: 'Maternity benefit leave', maxDaysPerYear: 182, carryForward: false, carryForwardLimit: 0, carryForwardExpiryMonths: 0, accrualType: 'yearly', monthlyAccrualDays: 0, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: false, isPaid: true, applicableRoles: ['hr', 'employee', 'manager'], colorCode: '#E91E63' },
  { name: 'Paternity Leave', description: 'Paternity benefit leave', maxDaysPerYear: 15, carryForward: false, carryForwardLimit: 0, carryForwardExpiryMonths: 0, accrualType: 'yearly', monthlyAccrualDays: 0, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: false, isPaid: true, applicableRoles: ['hr', 'employee', 'manager'], colorCode: '#9C27B0' },
  { name: 'Compensatory Off', description: 'For extra working days / holidays worked', maxDaysPerYear: 30, carryForward: false, carryForwardLimit: 0, carryForwardExpiryMonths: 1, accrualType: 'yearly', monthlyAccrualDays: 0, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: true, isPaid: true, colorCode: '#00BCD4' },
  { name: 'Bereavement Leave', description: 'Leave due to death of a family member', maxDaysPerYear: 5, carryForward: false, carryForwardLimit: 0, carryForwardExpiryMonths: 0, accrualType: 'yearly', monthlyAccrualDays: 0, requiresDoctorCertificateAfter: 0, convertToLOPWhenEmpty: false, isPaid: true, colorCode: '#607D8B' },
];

const HOLIDAYS_DATA = [
  { name: 'Republic Day', date: date(YEAR, 1, 26), type: 'national', description: 'Republic Day of India' },
  { name: 'Holi', date: date(YEAR, 3, 14), type: 'national', description: 'Festival of Colors' },
  { name: 'Good Friday', date: date(YEAR, 4, 18), type: 'national', description: 'Good Friday' },
  { name: 'May Day', date: date(YEAR, 5, 1), type: 'regional', description: 'International Workers Day' },
  { name: 'Independence Day', date: date(YEAR, 8, 15), type: 'national', description: 'Independence Day of India' },
  { name: 'Ganesh Chaturthi', date: date(YEAR, 8, 27), type: 'regional', description: 'Ganesh Chaturthi' },
  { name: 'Gandhi Jayanti', date: date(YEAR, 10, 2), type: 'national', description: 'Birthday of Mahatma Gandhi' },
  { name: 'Dussehra', date: date(YEAR, 10, 20), type: 'national', description: 'Dussehra / Vijaya Dashami' },
  { name: 'Diwali', date: date(YEAR, 11, 8), type: 'national', description: 'Festival of Lights' },
  { name: 'Christmas', date: date(YEAR, 12, 25), type: 'national', description: 'Christmas Day' },
];

// ─── MAIN ──────────────────────────────────────────────────────
(async () => {
  try {
    console.log('Connecting to', mongo);
    await mongoose.connect(mongo, { dbName: MONGODB_DB_NAME });
    console.log('Connected to MongoDB\n');

    // Loose schemas for all collections
    const s = (name) => new mongoose.Schema({}, { strict: false, collection: name });
    const User = mongoose.model('_User', s('users'));
    const Employee = mongoose.model('_Employee', s('employees'));
    const LeaveType = mongoose.model('_LeaveType', s('leave_types'));
    const LeaveBalance = mongoose.model('_LeaveBalance', s('leave_balance'));
    const Attendance = mongoose.model('_Attendance', s('attendance'));
    const Holiday = mongoose.model('_Holiday', s('holidays'));
    const LeaveRequest = mongoose.model('_LeaveRequest', s('leave_requests'));
    const Payroll = mongoose.model('_Payroll', s('payroll'));

    // ── 1. Clear all collections ──────────────────────────────
    console.log('Clearing all collections...');
    const collections = ['users', 'employees', 'leave_types', 'leave_balance', 'attendance', 'holidays', 'leave_requests', 'payroll', 'leaves', 'leave_balances', 'exits', 'documents'];
    for (const col of collections) {
      try { await mongoose.connection.dropCollection(col); } catch (_) {}
    }
    console.log('  All collections cleared.\n');

    // ── 2. Create Users & Employees ───────────────────────────
    console.log('Creating users & employees...');
    const userIds = [];
    const empIds = [];
    const emailToUserId = {};
    const emailToEmpId = {};
    const empIdCounter = { value: 1 };

    for (const p of PEOPLE) {
      const uId = oid();
      const eId = oid();
      const empIdCode = `EMS-${YEAR}-${String(empIdCounter.value).padStart(4, '0')}`;
      empIdCounter.value++;

      const hashed = await bcrypt.hash(p.email, BCRYPT_ROUNDS);

      await User.create({
        _id: uId,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        password: hashed,
        role: p.role,
        isActive: true,
        isEmailVerified: true,
        employeeId: eId,
        lastLogin: date(YEAR, 1, 15),
        createdAt: date(YEAR, 1, 1),
        updatedAt: date(YEAR, 1, 1),
      });

      const salaryBasic = p.salary.basic;
      const hra = Math.round(salaryBasic * 0.4);
      const pf = Math.round(salaryBasic * 0.12);
      const gross = salaryBasic + hra + 1600 + 1250;
      const net = gross - pf;

      await Employee.create({
        _id: eId,
        employeeId: empIdCode,
        userId: uId,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        phone: p.phone,
        dateOfBirth: p.dob,
        gender: p.gender,
        department: p.department,
        designation: p.designation,
        dateOfJoining: p.joining,
        employmentType: p.employmentType,
        status: 'active',
        workLocation: p.workLocation,
        address: p.address,
        emergencyContact: { name: 'Family Contact', relationship: 'Parent', phone: '9000000999' },
        aadharNumber: `${1000 + empIdCounter.value}123456789`,
        panNumber: `ABCDE${empIdCounter.value}234F`,
        totalLeaveBalance: 30,
        isProbation: false,
        addedBy: userIds[0],
        salaryStructure: {
          basic: salaryBasic,
          hra,
          conveyanceAllowance: 1600,
          medicalAllowance: 1250,
          specialAllowance: 0,
          pf,
          esi: 0,
          tds: 0,
          grossSalary: gross,
          netSalary: net,
          ctc: gross * 12,
        },
        bankDetails: p.bank,
        createdAt: date(YEAR, 1, 1),
        updatedAt: date(YEAR, 1, 1),
      });

      userIds.push(uId);
      empIds.push(eId);
      emailToUserId[p.email] = uId;
      emailToEmpId[p.email] = eId;

      console.log(`  ✓ ${empIdCode} | ${p.firstName} ${p.lastName} <${p.email}> [${p.role}]`);
    }

    // Set reporting managers (first admin manages engineering, first HR manages HR dept)
    const adminEmpId = empIds[0];     // Arjun Mehta - CTO
    const hrManagerEmpId = empIds[1]; // Sarah Johnson
    const engManagerEmpId = empIds[3]; // Michael Brown

    await Employee.updateMany({}, { $unset: { reportingManager: '' } });

    // Michael Brown is reporting manager for engineering employees + trainees + interns
    const engPeople = PEOPLE.filter(p => p.department === 'Engineering' && p.role !== 'admin' && p.role !== 'manager');
    for (const p of engPeople) {
      await Employee.updateOne({ email: p.email }, { $set: { reportingManager: engManagerEmpId } });
    }

    // Priyanshu Jain reports to Sarah Johnson
    await Employee.updateOne({ email: 'priyanshu@ems.com' }, { $set: { reportingManager: hrManagerEmpId } });

    // All non-admin, non-hr, non-manager report to their department managers
    const productPeople = PEOPLE.filter(p => p.department === 'Product' && p.role === 'employee');
    const nehEmpId = empIds[4]; // Neha Gupta
    for (const p of productPeople) {
      await Employee.updateOne({ email: p.email }, { $set: { reportingManager: nehEmpId } });
    }

    console.log('  Reporting managers assigned.\n');

    // ── 3. Create Leave Types ─────────────────────────────────
    console.log('Creating leave types...');
    const leaveTypeIds = {};
    for (const lt of LEAVE_TYPES_DATA) {
      const ltId = oid();
      await LeaveType.create({
        _id: ltId,
        name: lt.name,
        description: lt.description,
        maxDaysPerYear: lt.maxDaysPerYear,
        carryForward: lt.carryForward,
        carryForwardLimit: lt.carryForwardLimit || 0,
        carryForwardExpiryMonths: lt.carryForwardExpiryMonths || 0,
        accrualType: lt.accrualType || 'yearly',
        monthlyAccrualDays: lt.monthlyAccrualDays || 0,
        requiresDoctorCertificateAfter: lt.requiresDoctorCertificateAfter || 0,
        convertToLOPWhenEmpty: lt.convertToLOPWhenEmpty || false,
        isPaid: lt.isPaid,
        applicableRoles: lt.applicableRoles || ['admin', 'hr', 'manager', 'employee', 'trainee', 'intern'],
        requiresApproval: true,
        allowHalfDay: lt.allowHalfDay || false,
        minNoticeDays: lt.name === 'Casual Leave' ? 1 : 0,
        isActive: true,
        colorCode: lt.colorCode,
        createdBy: userIds[0],
        createdAt: date(YEAR, 1, 1),
        updatedAt: date(YEAR, 1, 1),
      });
      leaveTypeIds[lt.name] = ltId;
      console.log(`  ✓ ${lt.name} (${lt.maxDaysPerYear} days)`);
    }
    console.log();

    // ── 4. Create Leave Balances ──────────────────────────────
    console.log('Creating leave balances...');
    let lbCount = 0;
    for (const uId of userIds) {
      for (const lt of LEAVE_TYPES_DATA) {
        const isMonthlyAccrual = lt.accrualType === 'monthly';
        const total = isMonthlyAccrual ? 0 : lt.maxDaysPerYear;
        const used = isMonthlyAccrual ? 0 : Math.floor(Math.random() * Math.min(total, 5));
        const currentMonth = new Date().getMonth() + 1;
        const lastAccrualMonth = isMonthlyAccrual ? 0 : 12;

        await LeaveBalance.create({
          employeeId: uId,
          leaveTypeId: leaveTypeIds[lt.name],
          year: YEAR,
          totalDays: total,
          usedDays: used,
          pendingDays: 0,
          remainingDays: total - used,
          carryForwardDays: 0,
          lastAccrualMonth: lastAccrualMonth,
          expiryDate: null,
          createdBy: userIds[0],
          createdAt: date(YEAR, 1, 1),
          updatedAt: date(YEAR, 1, 1),
        });
        lbCount++;
      }
    }
    console.log(`  ✓ ${lbCount} leave balance records created.\n`);

    // ── 5. Create Attendance (previous 3 months + current month) ────
    console.log('Creating attendance records for 4 months...');
    let attCount = 0;
    const now = new Date();
    const currentMonth = now.getMonth(); // 0-indexed

    // Generate for: currentMonth-3, currentMonth-2, currentMonth-1, currentMonth
    const monthsToGenerate = [];
    for (let i = 3; i >= 0; i--) {
      let m = currentMonth - i;
      let y = YEAR;
      if (m < 0) { m += 12; y--; }
      monthsToGenerate.push({ month: m, year: y });
    }

    for (const { month: m, year: y } of monthsToGenerate) {
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      console.log(`  Generating attendance for ${y}-${String(m + 1).padStart(2, '0')}...`);

      for (const empId of empIds) {
        for (let d = 1; d <= daysInMonth; d++) {
          const dt = new Date(y, m, d);
          const dow = dt.getDay();
          if (dow === 0 || dow === 6) continue;

          const r = Math.random();
          let status, checkIn, checkOut, workingHours;

          if (r < 0.82) {
            status = 'present';
            const ciH = 9 + Math.floor(Math.random() * 2);
            const ciM = Math.floor(Math.random() * 60);
            checkIn = new Date(y, m, d, ciH, ciM);
            const coH = 17 + Math.floor(Math.random() * 2);
            const coM = Math.floor(Math.random() * 60);
            checkOut = new Date(y, m, d, coH, coM);
            workingHours = +((coH + coM / 60) - (ciH + ciM / 60)).toFixed(1);
          } else if (r < 0.90) {
            status = 'wfh';
            checkIn = new Date(y, m, d, 9, Math.floor(Math.random() * 30));
            checkOut = new Date(y, m, d, 18, Math.floor(Math.random() * 30));
            workingHours = 8 + +(Math.random() * 1.5).toFixed(1);
          } else {
            status = 'absent';
            workingHours = 0;
          }

          await Attendance.create({
            employeeId: empId,
            date: dt,
            status,
            checkIn: status !== 'absent' ? checkIn : undefined,
            checkOut: status !== 'absent' ? checkOut : undefined,
            workingHours,
            overtimeHours: workingHours > 9 ? +(workingHours - 9).toFixed(1) : 0,
            createdAt: dt,
            updatedAt: dt,
          });
          attCount++;
        }
      }
    }
    console.log(`  ✓ ${attCount} attendance records created (4 months).\n`);

    // ── 6. Create Holidays ────────────────────────────────────
    console.log('Creating holidays...');
    for (const h of HOLIDAYS_DATA) {
      await Holiday.create({ ...h, isActive: true, createdAt: date(YEAR, 1, 1), updatedAt: date(YEAR, 1, 1) });
      console.log(`  ✓ ${h.name} (${h.date.toLocaleDateString('en-IN')})`);
    }
    console.log();

    // ── 7. Create Leave Requests (previous 3 months + current) ─────
    console.log('Creating leave requests for 4 months...');
    const leaveRequests = [];

    // Helper to get month/year offsets
    const getMonthYear = (monthsBack, day) => {
      let m = currentMonth - monthsBack;
      let y = YEAR;
      if (m < 0) { m += 12; y--; }
      return date(y, m + 1, day);
    };

    // ── Month -3 (3 months ago) ──
    leaveRequests.push(
      { email: 'employee@ems.com', ltName: 'Casual Leave', start: getMonthYear(3, 5), end: getMonthYear(3, 6), days: 2, status: 'APPROVED', reason: 'Family event out of town' },
      { email: 'faisal@ems.com', ltName: 'Sick Leave', start: getMonthYear(3, 12), end: getMonthYear(3, 13), days: 2, status: 'APPROVED', reason: 'Doctor visit, feeling unwell' },
      { email: 'priya@ems.com', ltName: 'Casual Leave', start: getMonthYear(3, 18), end: getMonthYear(3, 18), days: 1, status: 'APPROVED', reason: 'Personal appointment' },
      { email: 'rahul@ems.com', ltName: 'Earned Leave', start: getMonthYear(3, 22), end: getMonthYear(3, 26), days: 5, status: 'APPROVED', reason: 'Family vacation' },
      { email: 'ananya@ems.com', ltName: 'Sick Leave', start: getMonthYear(3, 8), end: getMonthYear(3, 8), days: 0.5, halfDay: true, halfDayType: 'FIRST_HALF', status: 'APPROVED', reason: 'Morning doctor visit for routine checkup' },
      { email: 'vikram@ems.com', ltName: 'Casual Leave', start: getMonthYear(3, 15), end: getMonthYear(3, 15), days: 1, status: 'APPROVED', reason: 'College work' },
      { email: 'deepak@ems.com', ltName: 'Sick Leave', start: getMonthYear(3, 24), end: getMonthYear(3, 24), days: 0.5, halfDay: true, halfDayType: 'SECOND_HALF', status: 'APPROVED', reason: 'Afternoon dental appointment' },
      { email: 'deepak@ems.com', ltName: 'Casual Leave', start: getMonthYear(3, 25), end: getMonthYear(3, 26), days: 2, status: 'APPROVED', reason: 'Family function' },
      { email: 'neha@ems.com', ltName: 'Earned Leave', start: getMonthYear(3, 28), end: getMonthYear(3, 30), days: 3, status: 'APPROVED', reason: 'Short trip with friends' },
    );

    // ── Month -2 (2 months ago) ──
    leaveRequests.push(
      { email: 'employee@ems.com', ltName: 'Sick Leave', start: getMonthYear(2, 3), end: getMonthYear(2, 4), days: 2, status: 'APPROVED', reason: 'Fever and cold' },
      { email: 'faisal@ems.com', ltName: 'Casual Leave', start: getMonthYear(2, 10), end: getMonthYear(2, 10), days: 1, status: 'APPROVED', reason: 'Personal errands' },
      { email: 'priya@ems.com', ltName: 'Earned Leave', start: getMonthYear(2, 15), end: getMonthYear(2, 19), days: 5, status: 'APPROVED', reason: 'Festival celebrations with family' },
      { email: 'rahul@ems.com', ltName: 'Sick Leave', start: getMonthYear(2, 7), end: getMonthYear(2, 7), days: 0.5, halfDay: true, halfDayType: 'FIRST_HALF', status: 'APPROVED', reason: 'Morning physiotherapy session' },
      { email: 'rahul@ems.com', ltName: 'Casual Leave', start: getMonthYear(2, 11), end: getMonthYear(2, 11), days: 1, status: 'APPROVED', reason: 'Bank work' },
      { email: 'ananya@ems.com', ltName: 'Casual Leave', start: getMonthYear(2, 20), end: getMonthYear(2, 21), days: 2, status: 'APPROVED', reason: 'Friend wedding' },
      { email: 'vikram@ems.com', ltName: 'Sick Leave', start: getMonthYear(2, 14), end: getMonthYear(2, 14), days: 1, status: 'APPROVED', reason: 'Stomach upset' },
      { email: 'deepak@ems.com', ltName: 'Casual Leave', start: getMonthYear(2, 17), end: getMonthYear(2, 17), days: 0.5, halfDay: true, halfDayType: 'SECOND_HALF', status: 'APPROVED', reason: 'Afternoon college viva' },
      { email: 'deepak@ems.com', ltName: 'Sick Leave', start: getMonthYear(2, 22), end: getMonthYear(2, 22), days: 1, status: 'APPROVED', reason: 'Feeling unwell' },
      { email: 'priyanshu@ems.com', ltName: 'Casual Leave', start: getMonthYear(2, 18), end: getMonthYear(2, 18), days: 1, status: 'APPROVED', reason: 'Personal work' },
      { email: 'neha@ems.com', ltName: 'Sick Leave', start: getMonthYear(2, 25), end: getMonthYear(2, 26), days: 2, status: 'APPROVED', reason: 'Cold and cough' },
    );

    // ── Month -1 (last month) ──
    leaveRequests.push(
      { email: 'employee@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 8), end: getMonthYear(1, 9), days: 2, status: 'APPROVED', reason: 'Personal family function' },
      { email: 'employee@ems.com', ltName: 'Sick Leave', start: getMonthYear(1, 3), end: getMonthYear(1, 4), days: 2, status: 'APPROVED', reason: 'Fever and cold, doctor consultation needed' },
      { email: 'faisal@ems.com', ltName: 'Earned Leave', start: getMonthYear(1, 12), end: getMonthYear(1, 16), days: 5, status: 'APPROVED', reason: 'Trip to hometown' },
      { email: 'priya@ems.com', ltName: 'Sick Leave', start: getMonthYear(1, 6), end: getMonthYear(1, 6), days: 0.5, halfDay: true, halfDayType: 'FIRST_HALF', status: 'APPROVED', reason: 'Morning blood test and health checkup' },
      { email: 'priya@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 7), end: getMonthYear(1, 7), days: 1, status: 'APPROVED', reason: 'Doctor appointment' },
      { email: 'rahul@ems.com', ltName: 'Sick Leave', start: getMonthYear(1, 10), end: getMonthYear(1, 10), days: 1, status: 'APPROVED', reason: 'Dental appointment' },
      { email: 'ananya@ems.com', ltName: 'Earned Leave', start: getMonthYear(1, 20), end: getMonthYear(1, 24), days: 5, status: 'APPROVED', reason: 'Family vacation' },
      { email: 'vikram@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 15), end: getMonthYear(1, 15), days: 1, status: 'APPROVED', reason: 'College exam' },
      { email: 'deepak@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 18), end: getMonthYear(1, 18), days: 0.5, halfDay: true, halfDayType: 'SECOND_HALF', status: 'APPROVED', reason: 'Afternoon lab viva voce' },
      { email: 'deepak@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 19), end: getMonthYear(1, 19), days: 1, status: 'APPROVED', reason: 'Lab submission' },
      { email: 'priyanshu@ems.com', ltName: 'Sick Leave', start: getMonthYear(1, 5), end: getMonthYear(1, 5), days: 1, status: 'APPROVED', reason: 'Headache' },
      { email: 'neha@ems.com', ltName: 'Casual Leave', start: getMonthYear(1, 22), end: getMonthYear(1, 22), days: 1, status: 'APPROVED', reason: 'Home maintenance work' },
    );

    // ── Current Month ──
    const cm = currentMonth;
    leaveRequests.push(
      { email: 'employee@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 8), end: date(YEAR, cm + 1, 9), days: 2, status: 'APPROVED', reason: 'Personal family function' },
      { email: 'employee@ems.com', ltName: 'Sick Leave', start: date(YEAR, cm + 1, 3), end: date(YEAR, cm + 1, 4), days: 2, status: 'APPROVED', reason: 'Fever and cold, doctor consultation needed' },
      { email: 'faisal@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 15), end: date(YEAR, cm + 1, 15), days: 1, status: 'PENDING_MANAGER_APPROVAL', reason: 'Personal work at home, need to attend to some urgent matters' },
      { email: 'priya@ems.com', ltName: 'Earned Leave', start: date(YEAR, cm + 1, 22), end: date(YEAR, cm + 1, 26), days: 5, status: 'PENDING_HR_APPROVAL', reason: 'Family vacation planned for a long time, flights already booked' },
      { email: 'rahul@ems.com', ltName: 'Sick Leave', start: date(YEAR, cm + 1, 10), end: date(YEAR, cm + 1, 10), days: 0.5, halfDay: true, halfDayType: 'FIRST_HALF', status: 'APPROVED', reason: 'Morning visit to dentist for filling' },
      { email: 'rahul@ems.com', ltName: 'Sick Leave', start: date(YEAR, cm + 1, 11), end: date(YEAR, cm + 1, 11), days: 1, status: 'APPROVED', reason: 'Dental appointment and dental procedure' },
      { email: 'ananya@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 18), end: date(YEAR, cm + 1, 18), days: 1, status: 'REJECTED_BY_MANAGER', reason: 'Friend wedding ceremony, need to attend' },
      { email: 'deepak@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 20), end: date(YEAR, cm + 1, 21), days: 2, status: 'PENDING_MANAGER_APPROVAL', reason: 'College formalities to complete for degree certificate' },
      { email: 'vikram@ems.com', ltName: 'Sick Leave', start: date(YEAR, cm + 1, 12), end: date(YEAR, cm + 1, 12), days: 0.5, halfDay: true, halfDayType: 'SECOND_HALF', status: 'PENDING_MANAGER_APPROVAL', reason: 'Afternoon pharmacy visit and rest' },
      { email: 'priyanshu@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 25), end: date(YEAR, cm + 1, 25), days: 1, status: 'PENDING_HR_APPROVAL', reason: 'Personal errands to run' },
      { email: 'neha@ems.com', ltName: 'Earned Leave', start: date(YEAR, cm + 1, 28), end: date(YEAR, cm + 1, 30), days: 3, status: 'PENDING_MANAGER_APPROVAL', reason: 'Family function in hometown' },
      { email: 'faisal@ems.com', ltName: 'Sick Leave', start: date(YEAR, cm + 1, 7), end: date(YEAR, cm + 1, 7), days: 0.5, halfDay: true, halfDayType: 'FIRST_HALF', status: 'APPROVED', reason: 'Morning blood test at diagnostic center' },
      { email: 'priya@ems.com', ltName: 'Casual Leave', start: date(YEAR, cm + 1, 14), end: date(YEAR, cm + 1, 14), days: 0.5, halfDay: true, halfDayType: 'SECOND_HALF', status: 'APPROVED', reason: 'Afternoon bank work for loan processing' },
    );

    for (const lr of leaveRequests) {
      const lrId = oid();
      const empUserId = emailToUserId[lr.email];
      const ltId = leaveTypeIds[lr.ltName];
      let statusFields = {};

      if (lr.status === 'APPROVED') {
        statusFields = {
          approvedByManager: engManagerEmpId,
          managerActionAt: new Date(lr.start.getTime() - 86400000 * 3),
          managerComment: 'Approved. Enjoy!',
          approvedByHR: hrManagerEmpId,
          hrActionAt: new Date(lr.start.getTime() - 86400000 * 2),
          hrComment: 'HR approved.',
        };
      } else if (lr.status === 'PENDING_HR_APPROVAL') {
        statusFields = {
          approvedByManager: engManagerEmpId,
          managerActionAt: new Date(lr.start.getTime() - 86400000 * 5),
          managerComment: 'Manager approved, forwarded to HR.',
        };
      } else if (lr.status === 'REJECTED_BY_MANAGER') {
        statusFields = {
          approvedByManager: engManagerEmpId,
          managerActionAt: new Date(lr.start.getTime() - 86400000 * 3),
          managerComment: 'Sorry, this is a busy period. Please reschedule.',
        };
      }

      await LeaveRequest.create({
        _id: lrId,
        employeeId: empUserId,
        leaveTypeId: ltId,
        startDate: lr.start,
        endDate: lr.end,
        totalDays: lr.days,
        halfDay: lr.halfDay || false,
        halfDayType: lr.halfDayType || null,
        reason: lr.reason,
        isEmergency: false,
        status: lr.status,
        createdBy: empUserId,
        createdAt: new Date(lr.start.getTime() - 86400000 * 7),
        updatedAt: new Date(),
        ...statusFields,
      });
    }
    console.log(`  ✓ ${leaveRequests.length} leave requests created.\n`);

    // ── 8. Create Payroll (previous 3 months + current) ─────────────
    console.log('Creating payroll records for 4 months...');
    let payrollCount = 0;

    // Generate for: currentMonth-3, currentMonth-2, currentMonth-1, currentMonth
    const payrollMonths = [];
    for (let i = 3; i >= 0; i--) {
      let m = currentMonth - i;
      let y = YEAR;
      if (m < 0) { m += 12; y--; }
      payrollMonths.push({ month: m + 1, year: y });
    }

    for (const empId of empIds) {
      const emp = await Employee.findById(empId).lean();
      if (!emp?.salaryStructure) continue;

      for (const m of payrollMonths) {
        const sal = emp.salaryStructure;
        const payStart = date(m.year, m.month, 1);
        const payEnd = new Date(m.year, m.month, 0);
        const daysInPayMonth = payEnd.getDate();
        const workDays = Math.floor(daysInPayMonth * 0.73); // ~22 per 30 days
        const presentDays = workDays - Math.floor(Math.random() * 3);
        const absentDays = workDays - presentDays;
        const leaveDays = Math.floor(Math.random() * 3);
        const overtime = Math.floor(Math.random() * 12);

        const overtimePay = overtime * (sal.basic / workDays / 8) * 2;
        const bonus = m.month === 3 ? Math.round(sal.basic * 0.1) : 0; // March bonus
        const gross = sal.grossSalary + overtimePay + bonus;
        const net = gross - sal.pf - sal.esi - sal.tds;

        // Status: current month = draft, previous months = paid
        const isCurrentMonth = m.month === currentMonth + 1 && m.year === YEAR;
        const status = isCurrentMonth ? 'draft' : 'paid';

        await Payroll.create({
          employeeId: empId,
          month: m.month,
          year: m.year,
          payPeriodStart: payStart,
          payPeriodEnd: payEnd,
          basic: sal.basic,
          hra: sal.hra,
          conveyanceAllowance: sal.conveyanceAllowance,
          medicalAllowance: sal.medicalAllowance,
          specialAllowance: sal.specialAllowance,
          overtimePay: Math.round(overtimePay),
          bonus,
          grossEarnings: Math.round(gross),
          pf: sal.pf,
          esi: sal.esi,
          tds: sal.tds,
          loanDeduction: 0,
          otherDeductions: 0,
          totalDeductions: sal.pf + sal.esi + sal.tds,
          netSalary: Math.round(net),
          workingDays: workDays,
          presentDays,
          absentDays,
          leaveDays,
          overtimeHours: overtime,
          status,
          paymentDate: isCurrentMonth ? null : new Date(m.year, m.month, 1),
          paymentMethod: isCurrentMonth ? null : 'bank_transfer',
          transactionId: isCurrentMonth ? null : `TXN${m.year}${String(m.month).padStart(2, '0')}${emp.employeeId.replace('EMS-', '')}`,
          processedBy: userIds[0],
          createdAt: payStart,
          updatedAt: new Date(),
        });
        payrollCount++;
      }
    }
    console.log(`  ✓ ${payrollCount} payroll records created (4 months).\n`);

    // ── 9. Fix attendance for approved leaves ───────────────
    console.log('Fixing attendance for approved leaves...');
    const approvedLeaves = await LeaveRequest.find({ status: { $in: ['APPROVED', 'APPROVED_WITH_MODIFICATION'] } }).lean();
    const empDocs = await Employee.find({}).select('_id userId').lean();
    const uidToEid = {};
    for (const e of empDocs) uidToEid[e.userId.toString()] = e._id.toString();
    let attFixCount = 0;
    for (const leave of approvedLeaves) {
      const empObjId = uidToEid[leave.employeeId.toString()];
      if (!empObjId) continue;
      const cur = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      while (cur <= end) {
        if (cur.getDay() !== 0 && cur.getDay() !== 6) {
          const ds = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate());
          const de = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), 23, 59, 59);
          const attStatus = leave.halfDay ? 'half_day' : 'on_leave';
          const now = new Date();
          const r = await Attendance.updateOne(
            { employeeId: new ObjectId(empObjId), date: { $gte: ds, $lte: de } },
            { $set: { status: attStatus, checkIn: null, checkOut: null, workingHours: 0, overtimeHours: 0, createdAt: now, updatedAt: now } },
            { upsert: true }
          );
          if (r.modifiedCount > 0 || r.upsertedCount > 0) attFixCount++;
        }
        cur.setDate(cur.getDate() + 1);
      }
    }
    console.log(`  ✓ ${attFixCount} attendance records updated to on_leave/half_day.\n`);

    // ── Summary ───────────────────────────────────────────────
    console.log('═══════════════════════════════════════════');
    console.log('  DATABASE SEED COMPLETE');
    console.log('═══════════════════════════════════════════');
    console.log(`  Users:           ${PEOPLE.length}`);
    console.log(`  Employees:       ${PEOPLE.length}`);
    console.log(`  Leave Types:     ${LEAVE_TYPES_DATA.length}`);
    console.log(`  Leave Balances:  ${lbCount}`);
    console.log(`  Attendance:      ${attCount} (4 months)`);
    console.log(`  Holidays:        ${HOLIDAYS_DATA.length}`);
    console.log(`  Leave Requests:  ${leaveRequests.length} (4 months)`);
    console.log(`  Payroll:         ${payrollCount} (4 months)`);
    console.log('═══════════════════════════════════════════');
    console.log();
    console.log('LOGIN CREDENTIALS (password = email):');
    console.log('─────────────────────────────────────────');
    for (const p of PEOPLE) {
      console.log(`  ${p.email.padEnd(25)} → "${p.email}"`);
    }
    console.log();

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Failed:', err);
    process.exit(1);
  }
})();
