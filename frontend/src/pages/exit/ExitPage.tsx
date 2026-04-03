import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { exitService } from '../../services';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { FileText, CheckCircle, AlertTriangle } from 'lucide-react';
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
          </div>
        ))}
      </div>
    </div>
  );
}
