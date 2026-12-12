import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Edit3 } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { attendanceService, employeeService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const statusColors: Record<string, string> = {
  present: 'badge-green',
  absent: 'badge-red',
  half_day: 'badge-yellow',
  on_leave: 'badge-blue',
  wfh: 'badge-blue',
  holiday: 'badge-gray',
  weekend: 'badge-gray',
};

export default function AttendancePage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [activeTab, setActiveTab] = useState<'my' | 'team' | 'manual'>('my');
  const isManager = user?.role === 'admin' || user?.role === 'hr' || user?.role === 'manager';
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';

  const { data, isLoading } = useQuery({
    queryKey: ['attendance', month, year],
    queryFn: () => attendanceService.getMy(month, year),
  });

  const { data: reportData, isLoading: reportLoading } = useQuery({
    queryKey: ['attendance-report', month, year],
    queryFn: () => attendanceService.getReport(month, year),
    enabled: isManager && activeTab === 'team',
  });

  const { data: empListData } = useQuery({
    queryKey: ['employee-list-all'],
    queryFn: () => employeeService.getAll({ limit: 200 }),
    enabled: isAdminOrHR && activeTab === 'manual',
  });

  const manualEntryMutation = useMutation({
    mutationFn: (data: any) => attendanceService.manualEntry(data),
    onSuccess: () => {
      toast.success('Attendance entry recorded');
      qc.invalidateQueries({ queryKey: ['attendance-report', month, year] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to record entry');
    },
  });

  const records = data?.data?.data?.records || [];
  const summary = data?.data?.data?.summary || {};
  const reportRows: any[] = reportData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
          <p className="text-sm text-gray-500 mt-1">Track daily attendance</p>
        </div>
        {isManager && (
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('my')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'my' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              My Attendance
            </button>
              <button
                onClick={() => setActiveTab('team')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === 'team' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Users size={14} /> Team Report
              </button>
              {isAdminOrHR && (
                <button
                  onClick={() => setActiveTab('manual')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === 'manual' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <Edit3 size={14} /> Manual Entry
                </button>
              )}
          </div>
        )}
      </div>

      {/* Month / Year selector — shared */}
      <div className="flex items-center gap-3">
        <select className="input w-auto" value={month} onChange={(e) => setMonth(+e.target.value)}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>{dayjs().month(i).format('MMMM')}</option>
          ))}
        </select>
        <select className="input w-auto" value={year} onChange={(e) => setYear(+e.target.value)}>
          {[2022, 2023, 2024, 2025, 2026].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* ── TEAM REPORT TAB ── */}
      {isManager && activeTab === 'team' && (
        <div className="card p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
            <h3 className="font-semibold text-gray-900">
              Monthly Report — {dayjs().month(month - 1).format('MMMM')} {year}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Department</th>
                  <th className="text-center px-3 py-3 font-medium text-green-700">Present</th>
                  <th className="text-center px-3 py-3 font-medium text-red-600">Absent</th>
                  <th className="text-center px-3 py-3 font-medium text-yellow-600">Half Day</th>
                  <th className="text-center px-3 py-3 font-medium text-blue-600">On Leave</th>
                  <th className="text-center px-3 py-3 font-medium text-gray-600">Total Hrs</th>
                  <th className="text-center px-3 py-3 font-medium text-gray-600">OT Hrs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {reportLoading
                  ? [...Array(5)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(8)].map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-gray-100 rounded animate-pulse" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : reportRows.map((row: any, idx: number) => (
                      <tr key={row._id || idx} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">{row.name}</p>
                          <p className="text-xs text-gray-400">{row.employeeId}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{row.department || '-'}</td>
                        <td className="px-3 py-3 text-center text-green-700 font-semibold">{row.present ?? 0}</td>
                        <td className="px-3 py-3 text-center text-red-600 font-semibold">{row.absent ?? 0}</td>
                        <td className="px-3 py-3 text-center text-yellow-600 font-semibold">{row.halfDay ?? 0}</td>
                        <td className="px-3 py-3 text-center text-blue-600 font-semibold">{row.onLeave ?? 0}</td>
                        <td className="px-3 py-3 text-center text-gray-700">{row.totalHours?.toFixed(1) ?? 0}</td>
                        <td className="px-3 py-3 text-center text-gray-500">{row.overtimeHours?.toFixed(1) ?? 0}</td>
                      </tr>
                    ))}
                {!reportLoading && reportRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-gray-400">
                      No attendance records for this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MANUAL ENTRY TAB ── */}
      {isAdminOrHR && activeTab === 'manual' && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Manual Attendance Entry</h3>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.target as HTMLFormElement);
            manualEntryMutation.mutate({
              employeeId: fd.get('employeeId'),
              date: fd.get('date'),
              status: fd.get('status'),
              checkIn: fd.get('checkIn') || undefined,
              checkOut: fd.get('checkOut') || undefined,
              remarks: fd.get('remarks') || undefined,
            });
            (e.target as HTMLFormElement).reset();
          }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="label">Employee *</label>
                <select name="employeeId" className="input" required>
                  <option value="">Select employee</option>
                  {(empListData?.data?.data?.employees || empListData?.data?.data || []).map((emp: any) => (
                    <option key={emp._id} value={emp.userId || emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Date *</label>
                <input name="date" type="date" className="input" required defaultValue={dayjs().format('YYYY-MM-DD')} />
              </div>
              <div>
                <label className="label">Status *</label>
                <select name="status" className="input" required>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="half_day">Half Day</option>
                  <option value="on_leave">On Leave</option>
                  <option value="wfh">Work From Home</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="label">Check In (optional)</label>
                <input name="checkIn" type="time" className="input" />
              </div>
              <div>
                <label className="label">Check Out (optional)</label>
                <input name="checkOut" type="time" className="input" />
              </div>
              <div>
                <label className="label">Remarks (optional)</label>
                <input name="remarks" className="input" placeholder="Any notes" />
              </div>
            </div>
            <button type="submit" disabled={manualEntryMutation.isPending} className="btn-primary">
              {manualEntryMutation.isPending ? 'Saving...' : 'Save Entry'}
            </button>
          </form>
        </div>
      )}

      {/* ── MY ATTENDANCE TAB ── */}
      {activeTab === 'my' && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { label: 'Present', value: summary.present || 0, color: 'text-green-600' },
              { label: 'Absent', value: summary.absent || 0, color: 'text-red-600' },
              { label: 'Half Day', value: summary.halfDay || 0, color: 'text-yellow-600' },
              { label: 'On Leave', value: summary.onLeave || 0, color: 'text-blue-600' },
              { label: 'WFH', value: summary.wfh || 0, color: 'text-purple-600' },
              { label: 'Total Hours', value: `${summary.totalHours || 0}h`, color: 'text-gray-700' },
            ].map(({ label, value, color }) => (
              <div key={label} className="card text-center p-4">
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Records table */}
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Check In</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Check Out</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Hours</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">OT Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {isLoading
                    ? [...Array(5)].map((_, i) => (
                        <tr key={i}>
                          {[...Array(6)].map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <div className="h-4 bg-gray-100 rounded animate-pulse" />
                            </td>
                          ))}
                        </tr>
                      ))
                    : records.map((r: any) => (
                        <tr key={r._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-700">
                            {dayjs(r.date).format('ddd, MMM D')}
                          </td>
                          <td className="px-4 py-3">
                            <span className={statusColors[r.status] || 'badge-gray'}>
                              {r.status?.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {r.checkIn ? dayjs(r.checkIn).format('HH:mm') : '-'}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {r.checkOut ? dayjs(r.checkOut).format('HH:mm') : '-'}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{r.workingHours || '-'}</td>
                          <td className="px-4 py-3 text-gray-600">{r.overtimeHours || '-'}</td>
                        </tr>
                      ))}
                  {!isLoading && records.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-400">
                        No attendance records for this period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
