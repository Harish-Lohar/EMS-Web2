import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Play, CheckCircle, Banknote, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { payrollService, settingsService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const statusColors: Record<string, string> = {
  draft: 'badge-gray',
  processed: 'badge-blue',
  paid: 'badge-green',
  cancelled: 'badge-red',
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PayrollPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const limit = 15;

  // Dynamic year range: current year +/- 2
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  // Settings for working days
  const [showSettings, setShowSettings] = useState(false);
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.getAll(),
    enabled: isAdminOrHR,
  });
  const workingDays = settingsData?.data?.data?.workingDays?.days || [1, 2, 3, 4, 5, 6];
  const overtimeConfig = settingsData?.data?.data?.overtimeRate || { enabled: true, rate: 1.5 };

  const updateSettingsMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: any }) => settingsService.update(key, value),
    onSuccess: () => {
      toast.success('Settings updated');
      qc.invalidateQueries({ queryKey: ['settings'] });
      setShowSettings(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed'),
  });

  const { data: myPayslips } = useQuery({
    queryKey: ['my-payslips', year],
    queryFn: () => payrollService.getMyPayslips(year),
  });

  const { data: allPayroll } = useQuery({
    queryKey: ['payroll', month, year, statusFilter, page],
    queryFn: () => payrollService.getAll({ month, year, status: statusFilter || undefined, page, limit }),
    enabled: isAdminOrHR,
  });

  const { data: summary } = useQuery({
    queryKey: ['payroll-summary', month, year],
    queryFn: () => payrollService.getSummary(month, year),
    enabled: isAdminOrHR,
  });

  const [isGenerating, setIsGenerating] = useState(false);

  const generateMutation = useMutation({
    mutationFn: () => payrollService.generate(month, year),
    onSuccess: () => {
      toast.success('Payroll generation queued! Polling for completion...');
      setIsGenerating(true);
      pollPayroll();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Payroll generation failed');
    },
  });

  const pollPayroll = () => {
    let attempts = 0;
    const maxAttempts = 30;
    const interval = setInterval(async () => {
      attempts++;
      qc.invalidateQueries({ queryKey: ['payroll', month, year] });
      qc.invalidateQueries({ queryKey: ['payroll-summary', month, year] });
      if (attempts >= maxAttempts) {
        clearInterval(interval);
        setIsGenerating(false);
        toast.success('Payroll generation completed (refreshed)');
      }
    }, 2000);
  };

  const [markPaidTarget, setMarkPaidTarget] = useState<any>(null);

  const markPaidMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => payrollService.markPaid(id, data),
    onSuccess: () => {
      toast.success('Payment recorded');
      qc.invalidateQueries({ queryKey: ['payroll', month, year] });
      qc.invalidateQueries({ queryKey: ['payroll-summary', month, year] });
      setMarkPaidTarget(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to record payment');
    },
  });

  const downloadSlip = async (payrollId: string, employeeName: string) => {
    try {
      const res = await payrollService.downloadSlip(payrollId);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `salary-slip-${employeeName}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download salary slip');
    }
  };

  const payslips = myPayslips?.data?.data || [];
  const payrollData = allPayroll?.data?.data;
  const payrolls = payrollData?.payrolls || [];
  const pagination = payrollData?.pagination;
  const summaryData = summary?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
          <p className="text-sm text-gray-500 mt-1">Salary and payroll management</p>
        </div>
        {isAdminOrHR && (
          <button onClick={() => setShowSettings(!showSettings)} className="btn-secondary text-sm flex items-center gap-2">
            <Settings size={16} /> Payroll Settings
          </button>
        )}
      </div>

      {/* Settings Panel */}
      {showSettings && isAdminOrHR && (
        <div className="card border-2 border-primary-200">
          <h3 className="font-semibold text-gray-900 mb-3">Payroll Settings</h3>

          {/* Working Days */}
          <div className="mb-5">
            <p className="text-sm font-medium text-gray-700 mb-2">Working Days</p>
            <p className="text-xs text-gray-500 mb-2">Select which days are working days for payroll:</p>
            <div className="flex gap-2 mb-2">
              {DAY_NAMES.map((day, i) => (
                <button
                  key={i}
                  onClick={() => {
                    const newDays = workingDays.includes(i)
                      ? workingDays.filter((d: number) => d !== i)
                      : [...workingDays, i].sort();
                    updateSettingsMutation.mutate({ key: 'workingDays', value: { days: newDays, description: `Working: ${newDays.map((d: number) => DAY_NAMES[d]).join(', ')}` } });
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${
                    workingDays.includes(i)
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              Current: {workingDays.map((d: number) => DAY_NAMES[d]).join(', ')} — {workingDays.length} days/week
            </p>
          </div>

          {/* Overtime */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-sm font-medium text-gray-700">Overtime Pay</p>
                <p className="text-xs text-gray-500">Enable or disable overtime payment in payroll</p>
              </div>
              <button
                onClick={() => {
                  updateSettingsMutation.mutate({
                    key: 'overtimeRate',
                    value: { ...overtimeConfig, enabled: !overtimeConfig.enabled },
                  });
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  overtimeConfig.enabled ? 'bg-primary-500' : 'bg-gray-300'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                  overtimeConfig.enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
            {overtimeConfig.enabled && (
              <div className="flex items-center gap-3 mt-2">
                <label className="text-sm text-gray-600">Rate:</label>
                <select
                  className="input w-auto text-sm py-1"
                  value={overtimeConfig.rate}
                  onChange={(e) => {
                    updateSettingsMutation.mutate({
                      key: 'overtimeRate',
                      value: { ...overtimeConfig, rate: parseFloat(e.target.value) },
                    });
                  }}
                >
                  <option value={1}>1x (Normal)</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                  <option value={2.5}>2.5x</option>
                </select>
                <span className="text-xs text-gray-400">hourly rate multiplier</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* My payslips (Employee view) */}
      {!isAdminOrHR && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <h3 className="font-semibold text-gray-900">My Salary Slips</h3>
            <select className="input w-auto text-sm" value={year} onChange={(e) => setYear(+e.target.value)}>
              {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          {payslips.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No salary slips available</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {payslips.map((p: any) => (
                <div key={p._id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {dayjs(`${p.year}-${p.month}-01`).format('MMMM YYYY')}
                    </p>
                    <p className="text-xs text-gray-500">
                      Net: ₹{p.netSalary?.toLocaleString()} · Gross: ₹{p.grossEarnings?.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={statusColors[p.status] || 'badge-gray'}>{p.status}</span>
                    <button
                      onClick={() => downloadSlip(p._id, `${p.month}-${p.year}`)}
                      className="btn-secondary text-xs py-1 px-2"
                    >
                      <Download size={14} /> Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Admin/HR view */}
      {isAdminOrHR && (
        <>
          {/* Controls */}
          <div className="card flex flex-wrap items-center gap-4">
            <select className="input w-auto" value={month} onChange={(e) => { setMonth(+e.target.value); setPage(1); }}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{dayjs().month(i).format('MMMM')}</option>
              ))}
            </select>
            <select className="input w-auto" value={year} onChange={(e) => { setYear(+e.target.value); setPage(1); }}>
              {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <select className="input w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="processed">Processed</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending || isGenerating}
              className="btn-primary"
            >
              <Play size={16} />
              {isGenerating ? 'Generating...' : generateMutation.isPending ? 'Queued...' : `Generate ${dayjs().month(month - 1).format('MMMM')} Payroll`}
            </button>
          </div>

          {/* Summary */}
          {summaryData.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {summaryData.map((s: any) => (
                <div key={s._id} className="card text-center p-4">
                  <p className="text-xl font-bold text-gray-900">{s.count}</p>
                  <p className="text-xs text-gray-500 capitalize">{s._id}</p>
                  <p className="text-xs text-primary-600 font-medium mt-1">₹{s.totalNet?.toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}

          {/* Payroll table */}
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Department</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Working</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Present</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Holidays</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Gross</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Deductions</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Net Salary</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payrolls.map((p: any) => (
                    <tr key={p._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{p.employeeId?.firstName} {p.employeeId?.lastName}</p>
                        <p className="text-xs text-gray-500">{p.employeeId?.employeeId}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{p.employeeId?.department}</td>
                      <td className="px-4 py-3 text-gray-700">{p.workingDays}</td>
                      <td className="px-4 py-3 text-gray-700">{p.presentDays}</td>
                      <td className="px-4 py-3 text-gray-700">{p.holidayDays || 0}</td>
                      <td className="px-4 py-3 text-gray-700">₹{p.grossEarnings?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-red-600">₹{p.totalDeductions?.toLocaleString()}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">₹{p.netSalary?.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={statusColors[p.status] || 'badge-gray'}>{p.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button
                            onClick={() => downloadSlip(p._id, `${p.employeeId?.firstName}-${p.month}-${p.year}`)}
                            className="p-1.5 text-gray-400 hover:text-primary-600 rounded"
                            title="Download slip"
                          >
                            <Download size={15} />
                          </button>
                          {p.status !== 'paid' && (
                            <button
                              onClick={() => setMarkPaidTarget(p)}
                              className="p-1.5 text-gray-400 hover:text-green-600 rounded"
                              title="Mark as Paid"
                            >
                              <Banknote size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {payrolls.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-gray-400">
                        No payroll records for {dayjs().month(month - 1).format('MMMM')} {year}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, pagination.total)} of {pagination.total}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-xs py-1 px-2">
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span className="text-sm text-gray-600 py-1">{page} / {pagination.totalPages}</span>
                  <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page >= pagination.totalPages} className="btn-secondary text-xs py-1 px-2">
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Mark as Paid modal */}
      {markPaidTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">
              Record Payment — {markPaidTarget.employeeId?.firstName} {markPaidTarget.employeeId?.lastName}
            </h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              markPaidMutation.mutate({
                id: markPaidTarget._id,
                data: {
                  paymentMethod: fd.get('paymentMethod'),
                  transactionId: fd.get('transactionId') || undefined,
                  paymentDate: fd.get('paymentDate'),
                },
              });
            }} className="space-y-4">
              <div>
                <label className="label">Payment Method *</label>
                <select name="paymentMethod" className="input" required>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="label">Transaction ID</label>
                <input name="transactionId" className="input" placeholder="Optional" />
              </div>
              <div>
                <label className="label">Payment Date *</label>
                <input name="paymentDate" type="date" className="input" required defaultValue={dayjs().format('YYYY-MM-DD')} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setMarkPaidTarget(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={markPaidMutation.isPending} className="btn-primary flex-1">
                  {markPaidMutation.isPending ? 'Recording...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
