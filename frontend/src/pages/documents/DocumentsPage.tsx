import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, Download, Trash2, CheckCircle, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { documentService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const docTypes = [
  'aadhar', 'pan', 'passport', 'offer_letter', 'appointment_letter',
  'salary_slip', 'experience_letter', 'relieving_letter', 'education_certificate', 'other',
];

export default function DocumentsPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ type: 'other', name: '', description: '' });
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';

  const { data } = useQuery({
    queryKey: ['my-docs'],
    queryFn: () => documentService.getMy(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentService.delete(id),
    onSuccess: () => {
      toast.success('Document deleted');
      qc.invalidateQueries({ queryKey: ['my-docs'] });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => documentService.verify(id),
    onSuccess: () => {
      toast.success('Document verified');
      qc.invalidateQueries({ queryKey: ['my-docs'] });
    },
  });

  const handleUpload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return toast.error('Please select a file');
    if (!form.name) return toast.error('Please enter document name');

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', form.type);
      formData.append('name', form.name);
      formData.append('employeeId', user?._id || '');
      formData.append('description', form.description);

      await documentService.upload(formData);
      toast.success('Document uploaded successfully');
      qc.invalidateQueries({ queryKey: ['my-docs'] });
      setForm({ type: 'other', name: '', description: '' });
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      // error handled by interceptor
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: any) => {
    try {
      const res = await documentService.download(doc._id);
      const { url } = res.data.data;
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to get download link');
    }
  };

  const docs = data?.data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your documents securely</p>
      </div>

      {/* Upload section */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Upload Document</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label">Document Name</label>
            <input
              className="input"
              placeholder="e.g. Aadhar Card"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Document Type</label>
            <select
              className="input"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {docTypes.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">File (PDF/JPG/PNG, max 10MB)</label>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="input text-sm file:mr-2 file:py-1 file:px-3 file:border-0 file:bg-primary-50 file:text-primary-700 file:rounded"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="btn-primary w-full"
            >
              <Upload size={16} />
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      </div>

      {/* Documents list */}
      <div className="card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">My Documents</h3>
        </div>
        {docs.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FileText size={40} className="mx-auto mb-3 opacity-40" />
            <p>No documents uploaded yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {docs.map((doc: any) => (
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
                  {!doc.isVerified && isAdminOrHR && (
                    <button
                      onClick={() => verifyMutation.mutate(doc._id)}
                      disabled={verifyMutation.isPending}
                      className="text-xs text-green-600 hover:text-green-800 font-medium"
                      title="Verify document"
                    >
                      Verify
                    </button>
                  )}
                  <button
                    onClick={() => handleDownload(doc)}
                    className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded"
                    title="Download"
                  >
                    <Download size={15} />
                  </button>
                  {isAdminOrHR && (
                    <button
                      onClick={() => {
                        if (confirm('Delete this document?')) deleteMutation.mutate(doc._id);
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
