import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, CheckCircle, XCircle, List } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { leaveService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const leaveTypes = ['casual', 'sick', 'earned', 'maternity', 'paternity', 'unpaid', 'compensatory'];
const statusColors: Record<string, string> = {
  pending: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',
  cancelled: 'badge-gray',
};

export default function LeavePage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [showApply, setShowApply] = useState(false);
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr' || user?.role === 'manager';

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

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

  const applyMutation = useMutation({
    mutationFn: (data: any) => leaveService.apply(data),
    onSuccess: () => {
      toast.success('Leave applied successfully');
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['leave-balance'] });
      setShowApply(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to apply leave');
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
            </div>
          )}
          <button onClick={() => setShowApply(true)} className="btn-primary">
            <Plus size={16} /> Apply Leave
          </button>
        </div>
      </div>

      {/* Apply leave modal */}
      {showApply && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Apply for Leave</h3>
            <form onSubmit={handleSubmit((d) => applyMutation.mutate(d))} className="space-y-4">
              <div>
                <label className="label">Leave Type</label>
                <select className="input" {...register('leaveType', { required: true })}>
                  {leaveTypes.map((t) => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Start Date</label>
                  <input type="date" className="input" {...register('startDate', { required: true })} />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input type="date" className="input" {...register('endDate', { required: true })} />
                </div>
              </div>
              <div>
                <label className="label">Reason</label>
                <textarea className="input min-h-[80px]" {...register('reason', { required: true })} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowApply(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
                  {isSubmitting ? 'Applying...' : 'Apply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                      <p className="text-xs text-gray-500">
                        <span className="capitalize">{leave.leaveType}</span> ·{' '}
                        {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D, YYYY')} ({leave.numberOfDays} day{leave.numberOfDays !== 1 ? 's' : ''})
                      </p>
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
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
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
                          <td className="px-4 py-3 text-gray-500">{leave.employeeId?.department || '-'}</td>
                          <td className="px-4 py-3 text-gray-700 capitalize">{leave.leaveType}</td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D, YYYY')}
                          </td>
                          <td className="px-4 py-3 text-center text-gray-700">{leave.numberOfDays}</td>
                          <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{leave.reason}</td>
                          <td className="px-4 py-3">
                            <span className={statusColors[leave.status] || 'badge-gray'}>{leave.status}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-600 text-sm">
                            {leave.approvedBy
                              ? `${(leave.approvedBy as any).firstName} ${(leave.approvedBy as any).lastName}`
                              : leave.status === 'pending' ? <span className="text-yellow-500 text-xs">Pending</span> : '-'
                            }
                            {leave.approvedAt && (
                              <p className="text-xs text-gray-400">{dayjs(leave.approvedAt).format('MMM D, YYYY')}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {leave.status === 'pending' && (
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
                { label: 'Unpaid', total: '∞', used: balance.unpaidUsed },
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
                      <p className="text-xs text-gray-500">
                        {leave.leaveType} · {dayjs(leave.startDate).format('MMM D')} – {dayjs(leave.endDate).format('MMM D')} ({leave.numberOfDays} days)
                      </p>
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
                      <p className="text-sm font-medium text-gray-900 capitalize">{leave.leaveType} Leave</p>
                      <p className="text-xs text-gray-500">
                        {dayjs(leave.startDate).format('MMM D, YYYY')} – {dayjs(leave.endDate).format('MMM D, YYYY')} · {leave.numberOfDays} day(s)
                      </p>
                      <p className="text-xs text-gray-400">{leave.reason}</p>
                      {leave.approvedBy && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {leave.status === 'rejected' ? 'Rejected' : 'Approved'} by{' '}
                          <span className="font-medium text-gray-600">
                            {leave.approvedBy.firstName} {leave.approvedBy.lastName}
                          </span>
                          {leave.approvedAt && ` · ${dayjs(leave.approvedAt).format('MMM D, YYYY')}`}
                        </p>
                      )}
                    </div>
                    <span className={statusColors[leave.status] || 'badge-gray'}>
                      {leave.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

