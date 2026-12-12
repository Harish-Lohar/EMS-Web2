import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { employeeService, attendanceService, leaveService, documentService } from '../../services';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Building, Calendar, CreditCard, Pencil, Clock, FileText, Download, Trash2, CheckCircle } from 'lucide-react';
import dayjs from 'dayjs';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const statusColors: Record<string, string> = {
  present: 'badge-green', absent: 'badge-red', half_day: 'badge-yellow',
  on_leave: 'badge-blue', wfh: 'badge-blue', holiday: 'badge-gray', weekend: 'badge-gray',
};
const leaveStatusColors: Record<string, string> = {
  pending: 'badge-yellow', approved: 'badge-green', rejected: 'badge-red', cancelled: 'badge-gray',
};

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const canEdit = user?.role === 'admin' || user?.role === 'hr';
  const canViewReports = user?.role === 'admin' || user?.role === 'hr' || user?.role === 'manager';

  const [activeTab, setActiveTab] = useState<'info' | 'attendance' | 'leaves' | 'documents'>('info');
  const [attMonth, setAttMonth] = useState(new Date().getMonth() + 1);
  const [attYear, setAttYear] = useState(new Date().getFullYear());
  const [leaveYear, setLeaveYear] = useState(new Date().getFullYear());

  const { data, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeService.getOne(id!),
  });

  const emp = data?.data?.data;

  // Employee's MongoDB _id is used as employeeId in the attendance collection
  const { data: attData, isLoading: attLoading } = useQuery({
    queryKey: ['employee-attendance', id, attMonth, attYear],
    queryFn: () => attendanceService.getEmployeeAttendance(id!, attMonth, attYear),
    enabled: canViewReports && activeTab === 'attendance' && !!id,
  });

  const { data: leaveData, isLoading: leaveLoading } = useQuery({
    queryKey: ['employee-leaves', id, leaveYear],
    queryFn: () => leaveService.getEmployeeLeaves(id!, { year: leaveYear }),
    enabled: canViewReports && activeTab === 'leaves' && !!id,
  });

  const qc = useQueryClient();

  const { data: empDocsData, isLoading: docsLoading } = useQuery({
    queryKey: ['employee-docs', id],
    queryFn: () => documentService.getByEmployee(id!),
    enabled: canEdit && activeTab === 'documents' && !!id,
  });

  const verifyMutation = useMutation({
    mutationFn: (docId: string) => documentService.verify(docId),
    onSuccess: () => {
      toast.success('Document verified');
      qc.invalidateQueries({ queryKey: ['employee-docs', id] });
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) => documentService.delete(docId),
    onSuccess: () => {
      toast.success('Document deleted');
      qc.invalidateQueries({ queryKey: ['employee-docs', id] });
    },
  });

  const handleDocDownload = async (doc: any) => {
    try {
      const res = await documentService.download(doc._id);
      const { url } = res.data.data;
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to download document');
    }
  };

  if (isLoading) return <div className="card animate-pulse h-64" />;
  if (!emp) return <div className="card text-gray-400">Employee not found</div>;

  const attRecords = attData?.data?.data?.records || [];
  const attSummary = attData?.data?.data?.summary || {};
  const leaveRecords: any[] = leaveData?.data?.data?.leaves || [];

  const tabs = [
    { key: 'info', label: 'Details' },
    ...(canViewReports ? [
      { key: 'attendance', label: 'Attendance' },
      { key: 'leaves', label: 'Leaves' },
    ] : []),
    ...(canEdit ? [
      { key: 'documents', label: 'Documents' },
    ] : []),
  ] as { key: typeof activeTab; label: string }[];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/employees" className="btn-secondary p-2"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{emp.firstName} {emp.lastName}</h1>
            <p className="text-sm text-gray-500">{emp.designation} · {emp.department}</p>
          </div>
        </div>
        {canEdit && (
          <Link to={`/employees/${id}/edit`} className="btn-secondary flex items-center gap-2">
            <Pencil size={15} /> Edit
          </Link>
        )}
      </div>

      {/* Tabs */}
      {canViewReports && (
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === t.key ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* ── DETAILS TAB ── */}
      {activeTab === 'info' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Personal info */}
            <div className="card md:col-span-2 space-y-4">
              <h3 className="font-semibold text-gray-900">Personal Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[
                  { label: 'Employee ID', value: emp.employeeId },
                  { label: 'Email', value: emp.email },
                  { label: 'Phone', value: emp.phone },
                  { label: 'Department', value: emp.department },
                  { label: 'Date of Joining', value: emp.dateOfJoining ? dayjs(emp.dateOfJoining).format('MMM D, YYYY') : '-' },
                  { label: 'Employment Type', value: emp.employmentType?.replace('_', ' ') },
                  { label: 'Work Location', value: emp.workLocation },
                  { label: 'Status', value: emp.status },
                  { label: 'Gender', value: emp.gender },
                  { label: 'Date of Birth', value: emp.dateOfBirth ? dayjs(emp.dateOfBirth).format('MMM D, YYYY') : '-' },
                  { label: 'Added By', value: emp.addedBy ? `${emp.addedBy.firstName} ${emp.addedBy.lastName}` : '-' },
                  { label: 'Added On', value: emp.createdAt ? dayjs(emp.createdAt).format('MMM D, YYYY h:mm A') : '-' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="font-medium text-gray-900 capitalize mt-0.5">{value || '-'}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Salary */}
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard size={16} /> Salary
              </h3>
              <div className="space-y-2 text-sm">
                {emp.salaryStructure && [
                  { label: 'Basic', value: emp.salaryStructure.basic },
                  { label: 'HRA', value: emp.salaryStructure.hra },
                  { label: 'Gross', value: emp.salaryStructure.grossSalary },
                  { label: 'PF', value: emp.salaryStructure.pfEnabled === false ? 0 : emp.salaryStructure.pf, suffix: emp.salaryStructure.pfEnabled === false ? ' (Off)' : '' },
                  { label: 'ESI', value: emp.salaryStructure.esiEnabled === false ? 0 : emp.salaryStructure.esi, suffix: emp.salaryStructure.esiEnabled === false ? ' (Off)' : '' },
                  { label: 'TDS', value: emp.salaryStructure.tdsEnabled === false ? 0 : emp.salaryStructure.tds, suffix: emp.salaryStructure.tdsEnabled === false ? ' (Off)' : '' },
                  { label: 'Net Salary', value: emp.salaryStructure.netSalary, bold: true },
                  { label: 'CTC (Annual)', value: emp.salaryStructure.ctc },
                ].map(({ label, value, bold, suffix }) => (
                  <div key={label} className={`flex justify-between ${bold ? 'border-t pt-2 font-semibold' : ''}`}>
                    <span className="text-gray-500">{label}{suffix || ''}</span>
                    <span className="text-gray-900">₹{(value || 0).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {(emp.address || emp.emergencyContact) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {emp.address && (
                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <MapPin size={16} /> Address
                  </h3>
                  <p className="text-sm text-gray-600">
                    {[emp.address.street, emp.address.city, emp.address.state, emp.address.country, emp.address.pincode].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}
              {emp.emergencyContact && (
                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3">Emergency Contact</h3>
                  <p className="text-sm text-gray-600">{emp.emergencyContact.name} ({emp.emergencyContact.relationship})</p>
                  <p className="text-sm text-gray-600">{emp.emergencyContact.phone}</p>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── ATTENDANCE TAB ── */}
      {activeTab === 'attendance' && canViewReports && (
        <div className="space-y-4">
          {/* Month/year picker */}
          <div className="flex items-center gap-3">
            <select className="input w-auto" value={attMonth} onChange={(e) => setAttMonth(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{dayjs().month(i).format('MMMM')}</option>
              ))}
            </select>
            <select className="input w-auto" value={attYear} onChange={(e) => setAttYear(+e.target.value)}>
              {[2022, 2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          {/* Summary */}
          {!attLoading && (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { label: 'Present', value: attSummary.present || 0, color: 'text-green-600' },
                { label: 'Absent', value: attSummary.absent || 0, color: 'text-red-600' },
                { label: 'Half Day', value: attSummary.halfDay || 0, color: 'text-yellow-600' },
                { label: 'On Leave', value: attSummary.onLeave || 0, color: 'text-blue-600' },
                { label: 'Total Hrs', value: `${attSummary.totalHours || 0}h`, color: 'text-gray-700' },
                { label: 'OT Hrs', value: `${attSummary.overtimeHours || 0}h`, color: 'text-purple-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="card text-center p-3">
                  <p className={`text-xl font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-gray-500 mt-1">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Records */}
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
                    <th className="text-left px-4 py-3 font-medium text-gray-600">OT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {attLoading
                    ? [...Array(5)].map((_, i) => (
                        <tr key={i}>{[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                        ))}</tr>
                      ))
                    : attRecords.map((r: any) => (
                        <tr key={r._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-700">{dayjs(r.date).format('ddd, MMM D')}</td>
                          <td className="px-4 py-3">
                            <span className={statusColors[r.status] || 'badge-gray'}>{r.status?.replace('_', ' ')}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{r.checkIn ? dayjs(r.checkIn).format('HH:mm') : '-'}</td>
                          <td className="px-4 py-3 text-gray-600">{r.checkOut ? dayjs(r.checkOut).format('HH:mm') : '-'}</td>
                          <td className="px-4 py-3 text-gray-600">{r.workingHours || '-'}</td>
                          <td className="px-4 py-3 text-gray-600">{r.overtimeHours || '-'}</td>
                        </tr>
                      ))}
                  {!attLoading && attRecords.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-400">No attendance records for this period</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── LEAVES TAB ── */}
      {activeTab === 'leaves' && canViewReports && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm text-gray-600">Year:</label>
            <select className="input w-auto" value={leaveYear} onChange={(e) => setLeaveYear(+e.target.value)}>
              {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Dates</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Days</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Reason</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Approved By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {leaveLoading
                    ? [...Array(4)].map((_, i) => (
                        <tr key={i}>{[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                        ))}</tr>
                      ))
                    : leaveRecords.map((leave: any) => (
                        <tr key={leave._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-700 capitalize">
                            <div className="flex items-center gap-1.5">
                              {leave.leaveType}
                              {leave.isPaid === false && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
                              )}
                              {leave.isPaid === true && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D, YYYY')}
                          </td>
                          <td className="px-4 py-3 text-center text-gray-700">
                            {leave.halfDay ? (
                              <span className="inline-flex items-center gap-1">
                                <span className="text-yellow-600 font-semibold">{leave.numberOfDays}</span>
                                <span className="text-xs text-yellow-500">({leave.halfDayType === 'FIRST_HALF' ? '1st Half' : '2nd Half'})</span>
                              </span>
                            ) : leave.numberOfDays}
                          </td>
                          <td className="px-4 py-3 text-gray-500 max-w-[220px] truncate">{leave.reason}</td>
                          <td className="px-4 py-3">
                            <span className={leaveStatusColors[leave.status] || 'badge-gray'}>{leave.status}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-600 text-sm">
                            {leave.approvedBy
                              ? `${leave.approvedBy.firstName} ${leave.approvedBy.lastName}`
                              : leave.status === 'pending' ? <span className="text-yellow-500 text-xs">Pending</span> : '-'
                            }
                            {leave.approvedAt && (
                              <p className="text-xs text-gray-400">{dayjs(leave.approvedAt).format('MMM D, YYYY')}</p>
                            )}
                          </td>
                        </tr>
                      ))}
                  {!leaveLoading && leaveRecords.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-400">No leave records for {leaveYear}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── DOCUMENTS TAB ── */}
      {activeTab === 'documents' && canEdit && (
        <div className="space-y-4">
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
              <h3 className="font-semibold text-gray-900">Employee Documents</h3>
            </div>
            {docsLoading ? (
              <div className="p-8 text-center text-gray-400">Loading...</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {(empDocsData?.data?.data || []).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <FileText size={40} className="mx-auto mb-3 opacity-40" />
                    <p>No documents uploaded</p>
                  </div>
                ) : (
                  (empDocsData?.data?.data || []).map((doc: any) => (
                    <div key={doc._id} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
                      <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                        <FileText size={20} className="text-blue-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                        <p className="text-xs text-gray-500">
                          {doc.type?.replace(/_/g, ' ')} ·{' '}
                          {doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : ''} ·{' '}
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.isVerified && (
                          <span className="badge-green gap-1">
                            <CheckCircle size={12} /> Verified
                          </span>
                        )}
                        {!doc.isVerified && (
                          <button
                            onClick={() => verifyMutation.mutate(doc._id)}
                            disabled={verifyMutation.isPending}
                            className="text-xs text-green-600 hover:text-green-800 font-medium"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          onClick={() => handleDocDownload(doc)}
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded"
                          title="Download"
                        >
                          <Download size={15} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this document?')) deleteDocMutation.mutate(doc._id);
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

