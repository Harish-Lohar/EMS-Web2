import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Play, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { payrollService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const statusColors: Record<string, string> = {
  draft: 'badge-gray',
  processed: 'badge-blue',
  paid: 'badge-green',
  cancelled: 'badge-red',
};

export default function PayrollPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const { data: myPayslips } = useQuery({
    queryKey: ['my-payslips'],
    queryFn: () => payrollService.getMyPayslips(),
  });

  const { data: allPayroll } = useQuery({
    queryKey: ['payroll', month, year],
    queryFn: () => payrollService.getAll({ month, year }),
    enabled: isAdminOrHR,
  });

  const { data: summary } = useQuery({
    queryKey: ['payroll-summary', month, year],
    queryFn: () => payrollService.getSummary(month, year),
    enabled: isAdminOrHR,
  });

  const generateMutation = useMutation({
    mutationFn: () => payrollService.generate(month, year),
    onSuccess: () => {
      toast.success('Payroll generation queued!');
      qc.invalidateQueries({ queryKey: ['payroll', month, year] });
      qc.invalidateQueries({ queryKey: ['payroll-summary', month, year] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Payroll generation failed');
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
  const payrolls = allPayroll?.data?.data?.payrolls || [];
  const summaryData = summary?.data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
        <p className="text-sm text-gray-500 mt-1">Salary and payroll management</p>
      </div>

      {/* My payslips (Employee view) */}
      {!isAdminOrHR && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">My Salary Slips</h3>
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
            <select className="input w-auto" value={month} onChange={(e) => setMonth(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{dayjs().month(i).format('MMMM')}</option>
              ))}
            </select>
            <select className="input w-auto" value={year} onChange={(e) => setYear(+e.target.value)}>
              {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="btn-primary"
            >
              <Play size={16} />
              {generateMutation.isPending ? 'Generating...' : `Generate ${dayjs().month(month - 1).format('MMMM')} Payroll`}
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
                      <td className="px-4 py-3 text-gray-700">₹{p.grossEarnings?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-red-600">₹{p.totalDeductions?.toLocaleString()}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">₹{p.netSalary?.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={statusColors[p.status] || 'badge-gray'}>{p.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => downloadSlip(p._id, `${p.employeeId?.firstName}-${p.month}-${p.year}`)}
                          className="p-1.5 text-gray-400 hover:text-primary-600 rounded"
                          title="Download slip"
                        >
                          <Download size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {payrolls.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-400">
                        No payroll records for {dayjs().month(month - 1).format('MMMM')} {year}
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
