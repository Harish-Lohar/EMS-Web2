import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, CheckCircle, XCircle, List, Settings, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { leaveService, leaveTypeService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const statusColors: Record<string, string> = {
  pending: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',
  cancelled: 'badge-gray',
  PENDING_MANAGER_APPROVAL: 'badge-yellow',
  PENDING_HR_APPROVAL: 'badge-yellow',
  PENDING_ADMIN_APPROVAL: 'badge-yellow',
  APPROVED: 'badge-green',
  APPROVED_WITH_MODIFICATION: 'badge-green',
  REJECTED_BY_MANAGER: 'badge-red',
  REJECTED_BY_HR: 'badge-red',
  CANCELLED: 'badge-gray',
  MODIFICATION_REQUESTED: 'badge-blue',
};

export default function LeavePage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'my' | 'all' | 'types'>('my');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  const [editingLeaveType, setEditingLeaveType] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr' || user?.role === 'manager';
  const isAdmin = user?.role === 'admin';

  const { data: myLeaves } = useQuery({
    queryKey: ['my-leaves'],
    queryFn: () => leaveService.getMy(),
  });

  const { data: balanceData } = useQuery({
    queryKey: ['leave-balance'],
    queryFn: () => leaveService.getBalance(),
  });

  const { data: pendingData } = useQuery({
    queryKey: ['pending-leaves'],
    queryFn: () => leaveService.getPending(),
    enabled: isAdminOrHR,
  });

  // Map of employeeId -> balance
  const [employeeBalances, setEmployeeBalances] = useState<Record<string, any>>({});

  useEffect(() => {
    const pendingList = pendingData?.data?.data || [];
    if (!isAdminOrHR || pendingList.length === 0) return;
    const uniqueIds = Array.from(new Set(pendingList.map((p: any) => p.employeeId?._id || p.employeeId))).filter(Boolean) as string[];
    (async () => {
      try {
        const results = await Promise.all(uniqueIds.map((eid: string) =>
          leaveService.getBalance(undefined, eid)
            .then((res: any) => ({ eid, data: res?.data?.data }))
            .catch(() => ({ eid, data: null }))
        ));
        const map: Record<string, any> = {};
        results.forEach((r: any) => { if (r && r.eid) map[r.eid] = r.data; });
        setEmployeeBalances(map);
      } catch (e) {
        // ignore
      }
    })();
  }, [pendingData, isAdminOrHR]);

  const { data: allLeavesData, isLoading: allLoading } = useQuery({
    queryKey: ['all-leaves', filterStatus, filterMonth, filterYear],
    queryFn: () => leaveService.getAll({ status: filterStatus || undefined, month: filterMonth, year: filterYear }),
    enabled: isAdminOrHR && activeTab === 'all',
  });

  const { data: leaveTypesData } = useQuery({
    queryKey: ['leave-types'],
    queryFn: () => leaveTypeService.getAll(),
    enabled: isAdmin,
  });

  const updateLeaveTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => leaveTypeService.update(id, data),
    onSuccess: () => {
      toast.success('Leave type updated');
      qc.invalidateQueries({ queryKey: ['leave-types'] });
      setShowEditModal(false);
      setEditingLeaveType(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update leave type');
    },
  });

  const createLeaveTypeMutation = useMutation({
    mutationFn: (data: any) => leaveTypeService.create(data),
    onSuccess: () => {
      toast.success('Leave type created');
      qc.invalidateQueries({ queryKey: ['leave-types'] });
      setShowCreateModal(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create leave type');
    },
  });

  const deleteLeaveTypeMutation = useMutation({
    mutationFn: (id: string) => leaveTypeService.delete(id),
    onSuccess: () => {
      toast.success('Leave type deleted');
      qc.invalidateQueries({ queryKey: ['leave-types'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete leave type');
    },
  });

  const cancelLeaveMutation = useMutation({
    mutationFn: (id: string) => leaveService.cancel(id),
    onSuccess: () => {
      toast.success('Leave cancelled');
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['all-leaves', filterStatus, filterMonth, filterYear] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to cancel leave');
    },
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action, reason }: any) => leaveService.action(id, { action, rejectionReason: reason }),
    onSuccess: () => {
      toast.success('Leave updated');
      qc.invalidateQueries({ queryKey: ['pending-leaves'] });
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['leave-balance'] });
      qc.invalidateQueries({ queryKey: ['all-leaves', filterStatus, filterMonth, filterYear] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update leave');
    },
  });

  const leaves = myLeaves?.data?.data?.leaves || [];
  const balance = balanceData?.data?.data;
  const pending = pendingData?.data?.data || [];
  const allLeaves: any[] = allLeavesData?.data?.data?.leaves || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage leave requests</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdminOrHR && (
            <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('my')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'my' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                My Leaves
              </button>
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === 'all' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <List size={14} /> All Employees
              </button>
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('types')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === 'types' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <Settings size={14} /> Leave Types
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── ALL EMPLOYEES TAB ── */}
      {isAdminOrHR && activeTab === 'all' && (
        <div className="space-y-4">
          {/* Pending approvals */}
          {pending.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4">Pending Approvals ({pending.length})</h3>
              <div className="space-y-3">
                {pending.map((leave: any) => (
                  <div key={leave._id} className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {leave.employeeId?.firstName} {leave.employeeId?.lastName}
                        <span className="ml-2 text-xs text-gray-400">{leave.employeeId?.employeeId}</span>
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-xs text-gray-500">
                          <span className="capitalize">{leave.leaveType}</span> ·{' '}
                          {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D, YYYY')} ({leave.numberOfDays} day{leave.numberOfDays !== 1 ? 's' : ''}{leave.halfDay ? `, ${leave.halfDayType === 'FIRST_HALF' ? '1st Half' : '2nd Half'}` : ''})
                        </p>
                        {leave.isPaid === false && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
                        )}
                        {leave.isPaid === true && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{leave.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => actionMutation.mutate({ id: leave._id, action: 'approve' })}
                        disabled={actionMutation.isPending}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Approve"
                      >
                        <CheckCircle size={18} />
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Rejection reason (optional):');
                          actionMutation.mutate({ id: leave._id, action: 'reject', reason });
                        }}
                        disabled={actionMutation.isPending}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title="Reject"
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All leaves with filters */}
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex flex-wrap items-center gap-3">
              <h3 className="font-semibold text-gray-900 flex-1">All Employee Leaves</h3>
              <select className="input w-auto text-sm py-1" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="PENDING_MANAGER_APPROVAL">Pending Manager</option>
                <option value="PENDING_HR_APPROVAL">Pending HR</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED_BY_MANAGER">Rejected by Manager</option>
                <option value="REJECTED_BY_HR">Rejected by HR</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <select className="input w-auto text-sm py-1" value={filterMonth} onChange={(e) => setFilterMonth(+e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{dayjs().month(i).format('MMMM')}</option>
                ))}
              </select>
              <select className="input w-auto text-sm py-1" value={filterYear} onChange={(e) => setFilterYear(+e.target.value)}>
                {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Department</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Dates</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Days</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Reason</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Approved By</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {allLoading
                    ? [...Array(5)].map((_, i) => (
                        <tr key={i}>{[...Array(9)].map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                        ))}</tr>
                      ))
                    : allLeaves.map((leave: any) => (
                        <tr key={leave._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-900">{leave.employeeId?.firstName} {leave.employeeId?.lastName}</p>
                            <p className="text-xs text-gray-400">{leave.employeeId?.employeeId}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-500">{leave.department || leave.employeeId?.department || '-'}</td>
                          <td className="px-4 py-3 text-gray-700 capitalize">{leave.leaveType}</td>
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
                          <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{leave.reason}</td>
                          <td className="px-4 py-3">
                            <span className={statusColors[leave.status] || 'badge-gray'}>
                              {leave.status?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-600 text-sm">
                            {leave.approvedBy
                              ? `${(leave.approvedBy as any).firstName} ${(leave.approvedBy as any).lastName}`
                              : leave.status?.startsWith('PENDING') ? <span className="text-yellow-500 text-xs">Pending</span> : '-'
                            }
                            {leave.approvedAt && (
                              <p className="text-xs text-gray-400">{dayjs(leave.approvedAt).format('MMM D, YYYY')}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {leave.status?.startsWith('PENDING') && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => actionMutation.mutate({ id: leave._id, action: 'approve' })}
                                  className="p-1 text-green-600 hover:bg-green-50 rounded"
                                  title="Approve"
                                >
                                  <CheckCircle size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    const reason = prompt('Rejection reason (optional):');
                                    actionMutation.mutate({ id: leave._id, action: 'reject', reason });
                                  }}
                                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                                  title="Reject"
                                >
                                  <XCircle size={16} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                  {!allLoading && allLeaves.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-gray-400">No leave records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── MY LEAVES TAB ── */}
      {activeTab === 'my' && (
        <>
          {/* Leave balance */}
          {balance && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Casual', total: balance.casualTotal, used: balance.casualUsed },
                { label: 'Sick', total: balance.sickTotal, used: balance.sickUsed },
                { label: 'Earned', total: balance.earnedTotal, used: balance.earnedUsed },
                { label: 'Unpaid', total: balance.unpaidTotal || 0, used: balance.unpaidUsed },
              ].map(({ label, total, used }) => (
                <div key={label} className="card text-center p-4">
                  <p className="text-lg font-bold text-primary-600">{typeof total === 'number' ? total - used : '∞'}</p>
                  <p className="text-xs text-gray-500">{label} available</p>
                  <p className="text-xs text-gray-400">{used} used of {total}</p>
                </div>
              ))}
            </div>
          )}

          {/* Pending approvals for non-all-tab managers */}
          {isAdminOrHR && pending.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Pending Approvals ({pending.length})</h3>
                <button onClick={() => setActiveTab('all')} className="text-xs text-primary-600 hover:underline">
                  View all employee leaves →
                </button>
              </div>
              <div className="space-y-3">
                {pending.map((leave: any) => (
                  <div key={leave._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {leave.employeeId?.firstName} {leave.employeeId?.lastName}
                        <span className="ml-2 text-xs text-gray-400">{leave.employeeId?.employeeId}</span>
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-xs text-gray-500">
                          {leave.leaveType} · {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D')} ({leave.numberOfDays} day{leave.numberOfDays !== 1 ? 's' : ''}{leave.halfDay ? `, ${leave.halfDayType === 'FIRST_HALF' ? '1st Half' : '2nd Half'}` : ''})
                        </p>
                        {leave.isPaid === false && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
                        )}
                        {leave.isPaid === true && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{leave.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => actionMutation.mutate({ id: leave._id, action: 'approve' })}
                        disabled={actionMutation.isPending}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Approve"
                      >
                        <CheckCircle size={18} />
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Rejection reason (optional):');
                          actionMutation.mutate({ id: leave._id, action: 'reject', reason });
                        }}
                        disabled={actionMutation.isPending}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title="Reject"
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My leave history */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">My Leave History</h3>
            <div className="divide-y divide-gray-50">
              {leaves.length === 0 ? (
                <p className="text-center py-8 text-gray-400">No leave requests found</p>
              ) : (
                leaves.map((leave: any) => (
                  <div key={leave._id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-gray-900 capitalize">{leave.leaveType} Leave</p>
                        {leave.isPaid === false && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
                        )}
                        {leave.isPaid === true && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        {dayjs(leave.startDate).format('MMM D, YYYY')} – {dayjs(leave.endDate).format('MMM D, YYYY')} · {leave.numberOfDays} day{leave.numberOfDays !== 1 ? 's' : ''}{leave.halfDay ? ` (${leave.halfDayType === 'FIRST_HALF' ? '1st Half' : '2nd Half'})` : ''}
                      </p>
                      <p className="text-xs text-gray-400">{leave.reason}</p>
                      {leave.approvedBy && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {leave.status?.includes('REJECTED') ? 'Rejected' : 'Approved'} by{' '}
                          <span className="font-medium text-gray-600">
                            {leave.approvedBy.firstName} {leave.approvedBy.lastName}
                          </span>
                          {leave.approvedAt && ` · ${dayjs(leave.approvedAt).format('MMM D, YYYY')}`}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={statusColors[leave.status] || 'badge-gray'}>
                        {leave.status?.replace(/_/g, ' ')}
                      </span>
                      {['PENDING_MANAGER_APPROVAL', 'PENDING_HR_APPROVAL', 'PENDING_ADMIN_APPROVAL'].includes(leave.status) && (
                        <button
                          onClick={() => {
                            if (confirm('Cancel this leave request?')) cancelLeaveMutation.mutate(leave._id);
                          }}
                          disabled={cancelLeaveMutation.isPending}
                          className="text-xs text-red-500 hover:text-red-700 font-medium"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
      {/* ── LEAVE TYPES TAB (Admin only) ── */}
      {isAdmin && activeTab === 'types' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowCreateModal(true)} className="btn-primary gap-2">
              <Plus size={16} /> Create Leave Type
            </button>
          </div>
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Days/Year</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Carry Forward</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Paid</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Half Day</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Notice (Days)</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(leaveTypesData?.data?.data || []).map((lt: any) => (
                    <tr key={lt._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: lt.colorCode }} />
                          <span className="font-medium text-gray-900">{lt.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-semibold">{lt.maxDaysPerYear}</td>
                      <td className="px-4 py-3 text-gray-700">{lt.carryForward ? `Yes (max ${lt.carryForwardLimit})` : 'No'}</td>
                      <td className="px-4 py-3 text-gray-700">{lt.isPaid ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-3 text-gray-700">{lt.allowHalfDay ? 'Yes' : 'No'}</td>
                      <td className="px-4 py-3 text-gray-700">{lt.minNoticeDays || 0}</td>
                      <td className="px-4 py-3">
                        <span className={lt.isActive ? 'badge-green' : 'badge-gray'}>{lt.isActive ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => { setEditingLeaveType(lt); setShowEditModal(true); }}
                            className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete "${lt.name}" leave type? This cannot be undone.`)) {
                                deleteLeaveTypeMutation.mutate(lt._id);
                              }
                            }}
                            className="text-red-500 hover:text-red-700"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT LEAVE TYPE MODAL ── */}
      {showEditModal && editingLeaveType && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Edit Leave Type: {editingLeaveType.name}</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              updateLeaveTypeMutation.mutate({
                id: editingLeaveType._id,
                data: {
                  name: editingLeaveType.name,
                  description: fd.get('description') || '',
                  maxDaysPerYear: Number(fd.get('maxDaysPerYear')),
                  carryForward: fd.get('carryForward') === 'on',
                  carryForwardLimit: Number(fd.get('carryForwardLimit') || 0),
                  isPaid: fd.get('isPaid') === 'on',
                  allowHalfDay: fd.get('allowHalfDay') === 'on',
                  minNoticeDays: Number(fd.get('minNoticeDays') || 0),
                  colorCode: fd.get('colorCode') || '#4CAF50',
                },
              });
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Days per Year</label>
                  <input name="maxDaysPerYear" type="number" min="0" max="365" defaultValue={editingLeaveType.maxDaysPerYear} className="input" required />
                </div>
                <div>
                  <label className="label">Color</label>
                  <input name="colorCode" type="color" defaultValue={editingLeaveType.colorCode || '#4CAF50'} className="input h-[38px] p-1" />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <input name="description" defaultValue={editingLeaveType.description || ''} className="input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="carryForward" defaultChecked={editingLeaveType.carryForward} className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Allow Carry Forward</span>
                </label>
                <div>
                  <label className="label">Carry Forward Limit</label>
                  <input name="carryForwardLimit" type="number" min="0" defaultValue={editingLeaveType.carryForwardLimit || 0} className="input" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isPaid" defaultChecked={editingLeaveType.isPaid} className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Paid Leave</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="allowHalfDay" defaultChecked={editingLeaveType.allowHalfDay} className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Allow Half Day</span>
                </label>
                <div>
                  <label className="label">Min Notice (Days)</label>
                  <input name="minNoticeDays" type="number" min="0" defaultValue={editingLeaveType.minNoticeDays || 0} className="input" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowEditModal(false); setEditingLeaveType(null); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={updateLeaveTypeMutation.isPending} className="btn-primary flex-1">
                  {updateLeaveTypeMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── CREATE LEAVE TYPE MODAL ── */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Create Leave Type</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              createLeaveTypeMutation.mutate({
                name: fd.get('name'),
                description: fd.get('description') || '',
                maxDaysPerYear: Number(fd.get('maxDaysPerYear')),
                carryForward: fd.get('carryForward') === 'on',
                carryForwardLimit: Number(fd.get('carryForwardLimit') || 0),
                isPaid: fd.get('isPaid') === 'on',
                allowHalfDay: fd.get('allowHalfDay') === 'on',
                minNoticeDays: Number(fd.get('minNoticeDays') || 0),
                colorCode: fd.get('colorCode') || '#4CAF50',
              });
            }} className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input name="name" className="input" required placeholder="e.g. Sick Leave" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Days per Year *</label>
                  <input name="maxDaysPerYear" type="number" min="0" max="365" className="input" required />
                </div>
                <div>
                  <label className="label">Color</label>
                  <input name="colorCode" type="color" defaultValue="#4CAF50" className="input h-[38px] p-1" />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <input name="description" className="input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="carryForward" className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Allow Carry Forward</span>
                </label>
                <div>
                  <label className="label">Carry Forward Limit</label>
                  <input name="carryForwardLimit" type="number" min="0" defaultValue={0} className="input" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isPaid" defaultChecked className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Paid Leave</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="allowHalfDay" className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700">Allow Half Day</span>
                </label>
                <div>
                  <label className="label">Min Notice (Days)</label>
                  <input name="minNoticeDays" type="number" min="0" defaultValue={0} className="input" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={createLeaveTypeMutation.isPending} className="btn-primary flex-1">
                  {createLeaveTypeMutation.isPending ? 'Creating...' : 'Create Leave Type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

