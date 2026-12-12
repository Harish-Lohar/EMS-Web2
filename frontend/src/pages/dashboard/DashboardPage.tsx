import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import {
  Users, UserCheck, Clock, Calendar, CreditCard, AlertCircle, PieChart as PieIcon,
  LogIn, LogOut, Plus, ChevronRight, Bell, Gift, Loader2, CheckCircle,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { dashboardService, attendanceService, leaveService, holidayService, notificationService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function KpiCard({ title, value, subtitle, icon: Icon, color }: any) {
  return (
    <div className="card flex items-start gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending_manager_approval: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  approved_with_modification: 'bg-green-100 text-green-800',
  rejected_by_manager: 'bg-red-100 text-red-800',
  rejected_by_hr: 'bg-red-100 text-red-800',
  rejected_by_admin: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-600',
  pending_hr_approval: 'bg-blue-100 text-blue-800',
  pending_admin_approval: 'bg-purple-100 text-purple-800',
  modification_requested: 'bg-orange-100 text-orange-800',
};

function LeaveProgress({ leave, userRole }: { leave: any; userRole?: string }) {
  const status = leave.status;

  // Define steps based on role
  let steps: { label: string; done: boolean; active: boolean }[] = [];

  if (userRole === 'employee' || userRole === 'trainee' || userRole === 'intern') {
    steps = [
      { label: 'Applied', done: true, active: false },
      { label: 'Manager', done: ['PENDING_HR_APPROVAL', 'APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: status === 'PENDING_MANAGER_APPROVAL' },
      { label: 'HR', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: status === 'PENDING_HR_APPROVAL' },
      { label: 'Approved', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: false },
    ];
  } else if (userRole === 'manager') {
    steps = [
      { label: 'Applied', done: true, active: false },
      { label: 'HR', done: ['PENDING_ADMIN_APPROVAL', 'APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: status === 'PENDING_HR_APPROVAL' },
      { label: 'Admin', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: status === 'PENDING_ADMIN_APPROVAL' },
      { label: 'Approved', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: false },
    ];
  } else if (userRole === 'hr') {
    steps = [
      { label: 'Applied', done: true, active: false },
      { label: 'Admin', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: status === 'PENDING_ADMIN_APPROVAL' },
      { label: 'Approved', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: false },
    ];
  } else {
    steps = [
      { label: 'Applied', done: true, active: false },
      { label: 'Approved', done: ['APPROVED', 'APPROVED_WITH_MODIFICATION'].includes(status), active: false },
    ];
  }

  const isRejected = status?.includes('REJECTED');
  const isCancelled = status === 'CANCELLED';

  const getStepColor = (step: { done: boolean; active: boolean }) => {
    if (isRejected) return 'bg-red-500';
    if (isCancelled) return 'bg-gray-400';
    if (step.done) return 'bg-green-500';
    if (step.active) return 'bg-yellow-500';
    return 'bg-gray-300';
  };

  const getLineColor = (step: { done: boolean }, nextStep: { done: boolean; active: boolean } | undefined) => {
    if (isRejected || isCancelled) return 'bg-gray-300';
    if (step.done && (nextStep?.done || nextStep?.active)) return 'bg-green-500';
    if (step.done && !nextStep?.done && !nextStep?.active) return 'bg-gray-300';
    return 'bg-gray-300';
  };

  return (
    <div className="p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-900">{leave.leaveType?.name || leave.leaveType}</p>
          {leave.isPaid === false && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
          )}
          {leave.isPaid === true && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
          )}
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600'}`}>
          {isRejected ? 'Rejected' : isCancelled ? 'Cancelled' : status?.replace(/_/g, ' ')}
        </span>
      </div>
      <p className="text-xs text-gray-500">
        {new Date(leave.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
        {' - '}
        {new Date(leave.endDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
        {' · '} {leave.numberOfDays}d
      </p>

      {/* Progress Steps */}
      <div className="flex items-center mt-3">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${getStepColor(step)}`}>
                {step.done && !step.active && (
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {step.active && (
                  <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                )}
                {!step.done && !step.active && (
                  <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>
              <span className={`text-[10px] mt-1 ${step.done || step.active ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 ${getLineColor(step, steps[i + 1])}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function EmployeeDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const [showApply, setShowApply] = useState(false);

  const { register, handleSubmit, reset, watch, formState: { isSubmitting } } = useForm();

  const { data: attData } = useQuery({
    queryKey: ['attendance', 'my', currentMonth, currentYear],
    queryFn: () => attendanceService.getMy(currentMonth, currentYear),
  });

  const { data: leaveBalData } = useQuery({
    queryKey: ['leave-balance', 'my'],
    queryFn: () => leaveService.getBalance(),
  });

  const { data: leaveData } = useQuery({
    queryKey: ['leave', 'my'],
    queryFn: () => leaveService.getMy(),
  });

  const { data: holidayData } = useQuery({
    queryKey: ['holidays', currentYear],
    queryFn: () => holidayService.getAll(currentYear),
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications', { limit: 5 }],
    queryFn: () => notificationService.getAll(1, 5),
  });

  const records = attData?.data?.data?.records || [];
  const todayRecord = records.find((r: any) =>
    dayjs(r.date).format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD'),
  );
  const hasCheckedIn = !!todayRecord?.checkIn;
  const hasCheckedOut = !!todayRecord?.checkOut;

  const checkInMutation = useMutation({
    mutationFn: () => attendanceService.checkIn('Office'),
    onSuccess: (res) => {
      toast.success(res?.data?.message || 'Checked in successfully!');
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Check-in failed'),
  });

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceService.checkOut('Office'),
    onSuccess: (res) => {
      toast.success(res?.data?.message || 'Checked out successfully!');
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Check-out failed'),
  });

  const applyMutation = useMutation({
    mutationFn: (data: any) => leaveService.apply(data),
    onSuccess: () => {
      toast.success('Leave applied successfully');
      queryClient.invalidateQueries({ queryKey: ['leave'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
      setShowApply(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to apply leave');
    },
  });

  const summary = attData?.data?.data?.summary || {};
  const leaveBalances = leaveBalData?.data?.data || [];
  const recentLeaves = (leaveData?.data?.data?.leaves || []).slice(0, 5);
  const pendingLeaves = (leaveData?.data?.data?.leaves || []).filter((l: any) =>
    ['PENDING_MANAGER_APPROVAL', 'PENDING_HR_APPROVAL', 'PENDING_ADMIN_APPROVAL', 'MODIFICATION_REQUESTED'].includes(l.status)
  );
  const holidays = (holidayData?.data?.data || []).filter((h: any) => {
    const hDate = new Date(h.date);
    return hDate >= now && hDate.getMonth() === now.getMonth();
  }).slice(0, 5);
  const notifications = (notifData?.data?.data?.notifications || []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.firstName}!</h1>
        <p className="text-gray-500 text-sm mt-1">Here's your overview for {now.toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => checkInMutation.mutate()}
          disabled={hasCheckedIn || checkInMutation.isPending}
          className={`card flex items-center gap-3 transition-colors ${hasCheckedIn ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-300 cursor-pointer'} disabled:opacity-50`}
        >
          {checkInMutation.isPending ? (
            <Loader2 size={20} className="animate-spin text-primary-600" />
          ) : hasCheckedIn ? (
            <CheckCircle size={20} className="text-green-500" />
          ) : (
            <LogIn size={20} className="text-green-600" />
          )}
          <div className="text-left">
            <p className="text-sm font-medium text-gray-900">{hasCheckedIn ? 'Checked In' : 'Check In'}</p>
            <p className="text-xs text-gray-500">
              {hasCheckedIn
                ? todayRecord?.checkIn ? `at ${dayjs(todayRecord.checkIn).format('HH:mm')}` : 'Done'
                : 'Mark your attendance'}
            </p>
          </div>
        </button>
        <button
          onClick={() => checkOutMutation.mutate()}
          disabled={!hasCheckedIn || hasCheckedOut || checkOutMutation.isPending}
          className={`card flex items-center gap-3 transition-colors ${(!hasCheckedIn || hasCheckedOut) ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-300 cursor-pointer'} disabled:opacity-50`}
        >
          {checkOutMutation.isPending ? (
            <Loader2 size={20} className="animate-spin text-primary-600" />
          ) : hasCheckedOut ? (
            <CheckCircle size={20} className="text-green-500" />
          ) : (
            <LogOut size={20} className="text-red-600" />
          )}
          <div className="text-left">
            <p className="text-sm font-medium text-gray-900">{hasCheckedOut ? 'Checked Out' : 'Check Out'}</p>
            <p className="text-xs text-gray-500">
              {hasCheckedOut
                ? todayRecord?.checkOut ? `at ${dayjs(todayRecord.checkOut).format('HH:mm')}` : 'Done'
                : hasCheckedIn
                  ? 'End your work day'
                  : 'Check in first'}
            </p>
          </div>
        </button>
        <button
          onClick={() => setShowApply(true)}
          className="card flex items-center gap-3 hover:border-primary-300 transition-colors cursor-pointer"
        >
          <Plus size={20} className="text-primary-600" />
          <div className="text-left">
            <p className="text-sm font-medium text-gray-900">Apply Leave</p>
            <p className="text-xs text-gray-500">Request time off</p>
          </div>
        </button>
      </div>

      {/* Attendance Summary */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-gray-500" />
          <h3 className="font-semibold text-gray-900">This Month's Attendance</h3>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
          {[
            { label: 'Present', value: summary.present || 0, color: 'text-green-600' },
            { label: 'Absent', value: summary.absent || 0, color: 'text-red-600' },
            { label: 'Half Day', value: summary.halfDay || 0, color: 'text-yellow-600' },
            { label: 'On Leave', value: summary.onLeave || 0, color: 'text-blue-600' },
            { label: 'WFH', value: summary.wfh || 0, color: 'text-purple-600' },
            { label: 'Total Hours', value: summary.totalHours || '0', color: 'text-gray-700' },
          ].map((item) => (
            <div key={item.label} className="text-center bg-gray-50 rounded-lg p-3">
              <p className={`text-xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-xs text-gray-500 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Leave Tracker */}
      {pendingLeaves.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-gray-500" />
            <h3 className="font-semibold text-gray-900">Leave Tracker</h3>
            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">{pendingLeaves.length} pending</span>
          </div>
          <div className="space-y-4">
            {pendingLeaves.map((leave: any) => (
              <LeaveProgress key={leave._id} leave={leave} userRole={user?.role} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leave Balance */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-gray-500" />
              <h3 className="font-semibold text-gray-900">Leave Balance</h3>
            </div>
            <button onClick={() => navigate('/leave')} className="text-primary-600 text-xs flex items-center gap-1 hover:underline">
              View All <ChevronRight size={12} />
            </button>
          </div>
          {leaveBalances ? (
            <div className="space-y-3">
              {[
                { name: 'Casual Leave', total: leaveBalances.casualTotal || 0, used: leaveBalances.casualUsed || 0 },
                { name: 'Sick Leave', total: leaveBalances.sickTotal || 0, used: leaveBalances.sickUsed || 0 },
                { name: 'Earned Leave', total: leaveBalances.earnedTotal || 0, used: leaveBalances.earnedUsed || 0 },
                { name: 'Comp Off', total: leaveBalances.compOffTotal || 0, used: leaveBalances.compOffUsed || 0 },
              ].filter(b => b.total > 0).map((b) => {
                const remaining = b.total - b.used;
                const pct = b.total > 0 ? (b.used / b.total) * 100 : 0;
                return (
                  <div key={b.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{b.name}</span>
                      <span className="text-gray-500">{remaining} / {b.total} days</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No leave balance data available</p>
          )}
        </div>

        {/* Recent Leave Requests */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-gray-500" />
              <h3 className="font-semibold text-gray-900">Recent Leave Requests</h3>
            </div>
            <button onClick={() => navigate('/leave')} className="text-primary-600 text-xs flex items-center gap-1 hover:underline">
              View All <ChevronRight size={12} />
            </button>
          </div>
          {recentLeaves.length > 0 ? (
            <div className="space-y-3">
              {recentLeaves.map((leave: any) => (
                <div key={leave._id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-gray-900">{leave.leaveType?.name || leave.leaveType}</p>
                        {leave.isPaid === false && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-semibold uppercase">LOP</span>
                        )}
                        {leave.isPaid === true && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 font-semibold uppercase">Paid</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        {new Date(leave.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        {' - '}
                        {new Date(leave.endDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        {' · '} {leave.numberOfDays}d
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[leave.status] || 'bg-gray-100 text-gray-600'}`}>
                    {leave.status?.replace(/_/g, ' ') || 'Unknown'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No leave requests yet</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Holidays */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Gift size={18} className="text-gray-500" />
              <h3 className="font-semibold text-gray-900">Upcoming Holidays</h3>
            </div>
            <button onClick={() => navigate('/holidays')} className="text-primary-600 text-xs flex items-center gap-1 hover:underline">
              View All <ChevronRight size={12} />
            </button>
          </div>
          {holidays.length > 0 ? (
            <div className="space-y-3">
              {holidays.map((h: any) => (
                <div key={h._id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-red-50 rounded-lg flex flex-col items-center justify-center">
                    <span className="text-xs text-red-500 font-medium">{new Date(h.date).toLocaleDateString('en-IN', { month: 'short' })}</span>
                    <span className="text-sm font-bold text-red-600">{new Date(h.date).getDate()}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{h.name}</p>
                    {h.description && <p className="text-xs text-gray-500">{h.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No upcoming holidays this month</p>
          )}
        </div>

        {/* Recent Notifications */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-gray-500" />
              <h3 className="font-semibold text-gray-900">Recent Notifications</h3>
            </div>
            <button onClick={() => navigate('/notifications')} className="text-primary-600 text-xs flex items-center gap-1 hover:underline">
              View All <ChevronRight size={12} />
            </button>
          </div>
          {notifications.length > 0 ? (
            <div className="space-y-3">
              {notifications.slice(0, 5).map((notif: any) => (
                <div key={notif._id} className={`p-2 rounded-lg ${notif.isRead ? 'bg-gray-50' : 'bg-blue-50'}`}>
                  <p className="text-sm font-medium text-gray-900">{notif.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(notif.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No new notifications</p>
          )}
        </div>
      </div>

      {/* Apply Leave Modal */}
      {showApply && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Apply for Leave</h3>
            <form onSubmit={handleSubmit((d) => {
              const start = dayjs(d.startDate);
              const end = dayjs(d.endDate);
              const dow = (date: dayjs.Dayjs) => date.day();
              if (dow(start) === 0 || dow(start) === 6) {
                toast.error('Start date cannot be a weekend');
                return;
              }
              if (dow(end) === 0 || dow(end) === 6) {
                toast.error('End date cannot be a weekend');
                return;
              }
              applyMutation.mutate(d);
            })} className="space-y-4">
              <div>
                <label className="label">Leave Type</label>
                <select className="input" {...register('leaveType', { required: true })}>
                  <option value="casual">Casual</option>
                  <option value="sick">Sick</option>
                  <option value="earned">Earned</option>
                  <option value="maternity">Maternity</option>
                  <option value="paternity">Paternity</option>
                  <option value="compensatory">Compensatory</option>
                  <option value="bereavement">Bereavement</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    className="input"
                    min={dayjs().format('YYYY-MM-DD')}
                    {...register('startDate', { required: true })}
                  />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input
                    type="date"
                    className="input"
                    min={watch('startDate') || dayjs().format('YYYY-MM-DD')}
                    {...register('endDate', { required: true })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Reason</label>
                <textarea className="input min-h-[80px]" {...register('reason', { required: true })} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowApply(false); reset(); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
                  {isSubmitting ? 'Applying...' : 'Apply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminDashboard() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardService.getAdmin(),
  });

  const { data: leaveReportData } = useQuery({
    queryKey: ['dashboard-leave-report'],
    queryFn: () => dashboardService.getLeaveReport(new Date().getFullYear()),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card animate-pulse h-24 bg-gray-100" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="card flex items-center gap-3 text-red-600">
        <AlertCircle size={20} />
        <p>Failed to load dashboard. Please refresh.</p>
      </div>
    );
  }

  const dashboard = data?.data?.data;
  const kpis = dashboard?.kpis || {};
  const deptData = (dashboard?.departmentStats || []).map((d: any) => ({
    name: d._id,
    value: d.count,
  }));

  const headcountData = (dashboard?.monthlyHeadcount || []).map((d: any) => ({
    name: `${d._id?.month}/${d._id?.year}`,
    count: d.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of your organization</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Employees" value={kpis.totalEmployees || 0} icon={Users} color="bg-primary-600" subtitle={`${kpis.activeEmployees} active`} />
        <KpiCard title="Today Present" value={kpis.todayPresent || 0} icon={UserCheck} color="bg-green-500" subtitle={`${kpis.attendanceRate} attendance rate`} />
        <KpiCard title="Pending Leaves" value={kpis.pendingLeaves || 0} icon={Calendar} color="bg-yellow-500" subtitle="Awaiting approval" />
        <KpiCard title="Monthly Payroll" value={`₹${((kpis.monthlyPayroll || 0) / 100000).toFixed(1)}L`} icon={CreditCard} color="bg-purple-500" subtitle={`${kpis.processedPayrolls} employees processed`} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Employees by Department</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={deptData} cx="50%" cy="50%" outerRadius={100} innerRadius={40} dataKey="value" nameKey="name" paddingAngle={2}>
                {deptData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number, name: string) => [`${value} employees`, name]} />
              <Legend layout="horizontal" verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Monthly Joining Trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={headcountData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Leave Report */}
      {leaveReportData?.data?.data && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon size={18} className="text-gray-500" />
            <h3 className="font-semibold text-gray-900">Leave Summary — {new Date().getFullYear()}</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(Array.isArray(leaveReportData.data.data) ? leaveReportData.data.data : []).map((item: any, idx: number) => {
              const leaveType = typeof item._id === 'object' && item._id !== null ? (item._id.leaveType || item._id.name || 'Unknown') : (item._id || item.name || 'Unknown');
              const status = typeof item._id === 'object' && item._id !== null ? (item._id.status || '') : '';
              return (
                <div key={`${leaveType}-${status}-${idx}`} className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-gray-900">{item.totalDays || item.count || 0}</p>
                  <p className="text-xs text-gray-500 capitalize">{leaveType}</p>
                  {status && <p className="text-xs text-gray-400 mt-0.5">{status.replace(/_/g, ' ').toLowerCase()}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent joiners */}
      {dashboard?.recentJoinees?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Recent Joiners</h3>
          <div className="divide-y divide-gray-50">
            {dashboard.recentJoinees.map((emp: any) => (
              <div key={emp._id} className="flex items-center gap-3 py-3 cursor-pointer hover:bg-gray-50 rounded-lg px-2 -mx-2 transition-colors" onClick={() => navigate(`/employees/${emp._id}`)}>
                <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-primary-700 text-xs font-semibold">
                    {`${emp.firstName?.[0] ?? ''}${emp.lastName?.[0] ?? ''}`}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 hover:text-primary-600">{emp.firstName} {emp.lastName}</p>
                  <p className="text-xs text-gray-500">{emp.designation} · {emp.department}</p>
                </div>
                <span className="text-xs text-gray-400">{emp.employeeId}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';

  return isAdminOrHR ? <AdminDashboard /> : <EmployeeDashboard />;
}
