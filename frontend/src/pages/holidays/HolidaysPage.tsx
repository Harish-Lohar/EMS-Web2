import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { holidayService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const typeColors: Record<string, string> = {
  national: 'badge-blue',
  regional: 'badge-yellow',
  optional: 'badge-gray',
};

export default function HolidaysPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';
  const isAdmin = user?.role === 'admin';

  const [year, setYear] = useState(new Date().getFullYear());
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: holidaysData, isLoading } = useQuery({
    queryKey: ['holidays', year],
    queryFn: () => holidayService.getAll(year),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => holidayService.create(data),
    onSuccess: () => {
      toast.success('Holiday created');
      qc.invalidateQueries({ queryKey: ['holidays', year] });
      setShowCreate(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create holiday');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => holidayService.update(id, data),
    onSuccess: () => {
      toast.success('Holiday updated');
      qc.invalidateQueries({ queryKey: ['holidays', year] });
      setEditing(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update holiday');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => holidayService.delete(id),
    onSuccess: () => {
      toast.success('Holiday deleted');
      qc.invalidateQueries({ queryKey: ['holidays', year] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to delete holiday');
    },
  });

  const holidays = holidaysData?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Holidays</h1>
          <p className="text-sm text-gray-500 mt-1">Manage company holidays</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="input w-auto" value={year} onChange={(e) => setYear(+e.target.value)}>
            {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {isAdminOrHR && (
            <button onClick={() => setShowCreate(true)} className="btn-primary gap-2">
              <Plus size={16} /> Add Holiday
            </button>
          )}
        </div>
      </div>

      {/* Holiday list */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : holidays.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Calendar size={40} className="mx-auto mb-3 opacity-40" />
            <p>No holidays found for {year}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Day</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                  {isAdminOrHR && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {holidays.map((h: any) => (
                  <tr key={h._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{h.name}</td>
                    <td className="px-4 py-3 text-gray-700">{dayjs(h.date).format('MMM D, YYYY')}</td>
                    <td className="px-4 py-3 text-gray-500">{dayjs(h.date).format('dddd')}</td>
                    <td className="px-4 py-3">
                      <span className={typeColors[h.type] || 'badge-gray'}>{h.type}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{h.description || '-'}</td>
                    {isAdminOrHR && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditing(h)}
                            className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                          >
                            Edit
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => {
                                if (confirm(`Delete "${h.name}"?`)) deleteMutation.mutate(h._id);
                              }}
                              className="text-red-500 hover:text-red-700"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Holiday Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Add Holiday</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              createMutation.mutate({
                name: fd.get('name'),
                date: fd.get('date'),
                type: fd.get('type'),
                description: fd.get('description') || '',
              });
            }} className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input name="name" className="input" required placeholder="e.g. Republic Day" />
              </div>
              <div>
                <label className="label">Date *</label>
                <input name="date" type="date" className="input" required />
              </div>
              <div>
                <label className="label">Type</label>
                <select name="type" className="input" defaultValue="national">
                  <option value="national">National</option>
                  <option value="regional">Regional</option>
                  <option value="optional">Optional</option>
                </select>
              </div>
              <div>
                <label className="label">Description</label>
                <input name="description" className="input" placeholder="Optional" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1">
                  {createMutation.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Holiday Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Edit Holiday</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target as HTMLFormElement);
              updateMutation.mutate({
                id: editing._id,
                data: {
                  name: fd.get('name'),
                  date: fd.get('date'),
                  type: fd.get('type'),
                  description: fd.get('description') || '',
                },
              });
            }} className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input name="name" className="input" required defaultValue={editing.name} />
              </div>
              <div>
                <label className="label">Date *</label>
                <input name="date" type="date" className="input" required defaultValue={dayjs(editing.date).format('YYYY-MM-DD')} />
              </div>
              <div>
                <label className="label">Type</label>
                <select name="type" className="input" defaultValue={editing.type}>
                  <option value="national">National</option>
                  <option value="regional">Regional</option>
                  <option value="optional">Optional</option>
                </select>
              </div>
              <div>
                <label className="label">Description</label>
                <input name="description" className="input" defaultValue={editing.description || ''} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={updateMutation.isPending} className="btn-primary flex-1">
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
