import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { exitService } from '../../services';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { FileText, CheckCircle, AlertTriangle, ClipboardList, IndianRupee } from 'lucide-react';
import dayjs from 'dayjs';

const statusColors: Record<string, string> = {
  initiated: 'badge-yellow',
  notice_period: 'badge-blue',
  clearance_pending: 'badge-yellow',
  settlement_pending: 'badge-yellow',
  completed: 'badge-green',
  withdrawn: 'badge-gray',
};

export default function ExitPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';
  const [showInitiate, setShowInitiate] = useState(false);

  const { data } = useQuery({
    queryKey: ['exits'],
    queryFn: () => exitService.getAll(),
    enabled: isAdminOrHR,
  });

  const initiateM = useMutation({
    mutationFn: (d: any) => exitService.initiate(d),
    onSuccess: () => { toast.success('Exit initiated'); qc.invalidateQueries({ queryKey: ['exits'] }); setShowInitiate(false); },
    onError: (err: any) => { toast.error(err?.response?.data?.message || 'Failed to initiate exit'); },
  });

  const approveM = useMutation({
    mutationFn: (id: string) => exitService.approve(id),
    onSuccess: () => { toast.success('Exit approved'); qc.invalidateQueries({ queryKey: ['exits'] }); },
  });

  const completeM = useMutation({
    mutationFn: (id: string) => exitService.complete(id),
    onSuccess: () => { toast.success('Exit completed'); qc.invalidateQueries({ queryKey: ['exits'] }); },
  });

  const clearanceM = useMutation({
    mutationFn: ({ id, field, value }: { id: string; field: string; value: boolean }) =>
      exitService.updateClearance(id, field, value),
    onSuccess: () => { toast.success('Clearance updated'); qc.invalidateQueries({ queryKey: ['exits'] }); },
  });

  const settlementM = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => exitService.settlement(id, data),
    onSuccess: () => { toast.success('Settlement recorded'); qc.invalidateQueries({ queryKey: ['exits'] }); },
  });

  const [showSettlement, setShowSettlement] = useState<any>(null);

  const clearanceFields = [
    { key: 'assets_returned', label: 'Assets Returned (laptop, ID card, etc.)' },
    { key: 'knowledge_transfer', label: 'Knowledge Transfer Completed' },
    { key: 'no_pending_dues', label: 'No Pending Dues' },
    { key: 'exitInterview', label: 'Exit Interview Done' },
    { key: 'email_access_revoked', label: 'Email & System Access Revoked' },
    { key: 'relieving_letter_issued', label: 'Relieving Letter Issued' },
  ];

  const downloadLetter = async (id: string) => {
    try {
      const res = await exitService.getExperienceLetter(id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `experience-letter-${id}.pdf`;
      a.click();
    } catch { toast.error('Failed to generate letter'); }
  };

  const exits = data?.data?.data?.exits || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exit Management</h1>
          <p className="text-sm text-gray-500">Manage employee exits and resignations</p>
        </div>
        {isAdminOrHR && (
          <button onClick={() => setShowInitiate(true)} className="btn-primary">+ Initiate Exit</button>
        )}
      </div>

      {showInitiate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold mb-4">Initiate Exit</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              initiateM.mutate(Object.fromEntries(fd));
            }} className="space-y-3">
              <div><label className="label">Employee ID</label><input name="employeeId" className="input" required /></div>
              <div><label className="label">Exit Type</label>
                <select name="exitType" className="input">
                  {['resignation', 'termination', 'retirement', 'end_of_contract'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div><label className="label">Resignation Date</label><input name="resignationDate" type="date" className="input" required /></div>
              <div><label className="label">Notice Period (days)</label><input name="noticePeriodDays" type="number" className="input" defaultValue={30} /></div>
              <div><label className="label">Reason</label><textarea name="reason" className="input" /></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowInitiate(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Initiate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {exits.length === 0 && <div className="card text-center text-gray-400 py-12">No exit requests found</div>}
        {exits.map((exit: any) => (
          <div key={exit._id} className="card">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <p className="font-semibold text-gray-900">{exit.employeeId?.firstName} {exit.employeeId?.lastName}</p>
                  <span className={statusColors[exit.status] || 'badge-gray'}>{exit.status?.replace(/_/g, ' ')}</span>
                </div>
                <p className="text-sm text-gray-500">{exit.employeeId?.designation} · {exit.employeeId?.department}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Resignation: {dayjs(exit.resignationDate).format('MMM D, YYYY')} ·
                  Last Day: {dayjs(exit.lastWorkingDate).format('MMM D, YYYY')} ·
                  Notice: {exit.noticePeriodDays} days
                </p>
                <p className="text-xs text-gray-500 mt-1 capitalize">{exit.exitType?.replace(/_/g, ' ')} · {exit.reason}</p>
              </div>
              <div className="flex gap-2">
                {exit.status === 'initiated' && (
                  <button onClick={() => approveM.mutate(exit._id)} className="btn-secondary text-xs">Approve</button>
                )}
                {exit.status === 'clearance_pending' && (
                  <button onClick={() => completeM.mutate(exit._id)} className="btn-primary text-xs">Complete Exit</button>
                )}
                {exit.status === 'completed' && (
                  <button onClick={() => downloadLetter(exit._id)} className="btn-secondary text-xs gap-1">
                    <FileText size={14} /> Experience Letter
                  </button>
                )}
              </div>
            </div>

            {/* Clearance Checklist */}
            {(exit.status === 'clearance_pending' || exit.status === 'settlement_pending' || exit.status === 'completed') && exit.clearance && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <ClipboardList size={16} className="text-gray-500" />
                  <h4 className="text-sm font-semibold text-gray-700">Clearance Checklist</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {clearanceFields.map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!exit.clearance[key]}
                        onChange={(e) => clearanceM.mutate({ id: exit._id, field: key, value: e.target.checked })}
                        disabled={exit.status === 'completed'}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                      <span className={`text-sm ${exit.clearance[key] ? 'text-green-700 line-through' : 'text-gray-700'}`}>
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Settlement Section */}
            {(exit.status === 'settlement_pending' || exit.status === 'completed') && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <IndianRupee size={16} className="text-gray-500" />
                    <h4 className="text-sm font-semibold text-gray-700">Final Settlement</h4>
                  </div>
                  {exit.status === 'settlement_pending' && !exit.settlement?.processedAt && (
                    <button onClick={() => setShowSettlement(exit)} className="text-xs text-primary-600 hover:underline font-medium">
                      Record Settlement
                    </button>
                  )}
                </div>
                {exit.settlement?.processedAt ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Pending Salary</p>
                      <p className="font-medium text-gray-900">₹{(exit.settlement.pendingSalary || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Leave Encashment</p>
                      <p className="font-medium text-green-600">₹{(exit.settlement.leaveEncashment || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Gratuity</p>
                      <p className="font-medium text-green-600">₹{(exit.settlement.gratuity || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Deductions</p>
                      <p className="font-medium text-red-600">₹{(exit.settlement.deductions || 0).toLocaleString()}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">Settlement not yet processed</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Settlement Modal */}
      {showSettlement && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">
              Final Settlement — {showSettlement.employeeId?.firstName} {showSettlement.employeeId?.lastName}
            </h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              settlementM.mutate({
                id: showSettlement._id,
                data: {
                  pendingSalary: Number(fd.get('pendingSalary') || 0),
                  leaveEncashment: Number(fd.get('leaveEncashment') || 0),
                  gratuity: Number(fd.get('gratuity') || 0),
                  deductions: Number(fd.get('deductions') || 0),
                },
              });
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Pending Salary (₹)</label>
                  <input name="pendingSalary" type="number" min="0" defaultValue={0} className="input" />
                </div>
                <div>
                  <label className="label">Leave Encashment (₹)</label>
                  <input name="leaveEncashment" type="number" min="0" defaultValue={0} className="input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Gratuity (₹)</label>
                  <input name="gratuity" type="number" min="0" defaultValue={0} className="input" />
                </div>
                <div>
                  <label className="label">Deductions (₹)</label>
                  <input name="deductions" type="number" min="0" defaultValue={0} className="input" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowSettlement(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={settlementM.isPending} className="btn-primary flex-1">
                  {settlementM.isPending ? 'Saving...' : 'Save Settlement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
