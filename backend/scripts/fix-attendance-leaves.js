const mongoose = require('mongoose');

async function fixAttendanceLeaves() {
  await mongoose.connect('mongodb://localhost:27017/ems_db');
  console.log('Connected to ems_db\n');

  const LeaveRequest = mongoose.model('_LR', new mongoose.Schema({}, { strict: false }), 'leave_requests');
  const Attendance = mongoose.model('_Att', new mongoose.Schema({}, { strict: false }), 'attendance');
  const Employee = mongoose.model('_Emp', new mongoose.Schema({}, { strict: false }), 'employees');

  const approvedLeaves = await LeaveRequest.find({
    status: { $in: ['APPROVED', 'APPROVED_WITH_MODIFICATION'] },
  }).lean();

  console.log(`Found ${approvedLeaves.length} approved leaves`);

  const emps = await Employee.find({}).select('_id userId').lean();
  const userIdToEmpId = {};
  for (const e of emps) {
    userIdToEmpId[e.userId.toString()] = e._id.toString();
  }

  let updated = 0;
  for (const leave of approvedLeaves) {
    const empObjId = userIdToEmpId[leave.employeeId.toString()];
    if (!empObjId) continue;

    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const cur = new Date(start);
    while (cur <= end) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) {
        const ds = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate());
        const de = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), 23, 59, 59);
        const r = await Attendance.updateOne(
          { employeeId: new mongoose.Types.ObjectId(empObjId), date: { $gte: ds, $lte: de } },
          { $set: { status: 'on_leave', checkIn: null, checkOut: null, workingHours: 0, overtimeHours: 0 } }
        );
        if (r.modifiedCount > 0) updated++;
      }
      cur.setDate(cur.getDate() + 1);
    }
  }

  console.log(`Updated ${updated} attendance records to on_leave status`);

  const onLeaveCount = await Attendance.countDocuments({ status: 'on_leave' });
  console.log(`Total on_leave records: ${onLeaveCount}`);

  await mongoose.disconnect();
  console.log('Done.');
}

fixAttendanceLeaves().catch(console.error);
