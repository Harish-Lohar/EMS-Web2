import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services';

const pwSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
type PwForm = z.infer<typeof pwSchema>;

export default function ProfilePage() {
  const { user, setAuth, accessToken, refreshToken } = useAuthStore();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { data } = useQuery({
    queryKey: ['profile'],
    queryFn: () => authService.getProfile(),
  });

  const profile = data?.data?.data || user;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PwForm>({
    resolver: zodResolver(pwSchema),
  });

  const changePwMutation = useMutation({
    mutationFn: (d: PwForm) => authService.changePassword({ currentPassword: d.currentPassword, newPassword: d.newPassword }),
    onSuccess: () => {
      toast.success('Password changed successfully!');
      reset();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to change password');
    },
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
      </div>
      <div className="card">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
            {profile?.avatar ? (
              <img src={profile.avatar} alt="avatar" className="w-16 h-16 rounded-full object-cover" />
            ) : (
              <span className="text-primary-700 font-bold text-2xl">
                {profile?.firstName?.[0]}{profile?.lastName?.[0]}
              </span>
            )}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{profile?.firstName} {profile?.lastName}</h2>
            <p className="text-gray-500">{profile?.email}</p>
            <span className="badge-blue mt-1 capitalize">{profile?.role}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            { label: 'Employee ID', value: profile?.employeeId?.employeeId || profile?.employeeId },
            { label: 'Department', value: profile?.employeeId?.department },
            { label: 'Designation', value: profile?.employeeId?.designation },
            { label: 'Email', value: profile?.email },
            { label: 'Role', value: profile?.role },
            { label: 'Status', value: profile?.isActive ? 'Active' : 'Inactive' },
            { label: 'Email Verified', value: profile?.isEmailVerified ? 'Yes' : 'No' },
            { label: 'Last Login', value: profile?.lastLogin ? new Date(profile.lastLogin).toLocaleString() : 'N/A' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-gray-500 text-xs">{label}</p>
              <p className="font-medium text-gray-900 mt-0.5 capitalize">{value || '-'}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-5 flex items-center gap-2">
          <Lock size={16} className="text-primary-600" /> Change Password
        </h3>
        <form onSubmit={handleSubmit((d) => changePwMutation.mutate(d))} className="space-y-4 max-w-md">
          <div>
            <label className="label">Current password</label>
            <div className="relative">
              <input type={showCurrent ? 'text' : 'password'}
                className={`input pr-10 ${errors.currentPassword ? 'border-red-500' : ''}`}
                placeholder="••••••••" {...register('currentPassword')} />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.currentPassword && <p className="text-red-500 text-xs mt-1">{errors.currentPassword.message}</p>}
          </div>

          <div>
            <label className="label">New password</label>
            <div className="relative">
              <input type={showNew ? 'text' : 'password'}
                className={`input pr-10 ${errors.newPassword ? 'border-red-500' : ''}`}
                placeholder="Min. 8 characters" {...register('newPassword')} />
              <button type="button" onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.newPassword && <p className="text-red-500 text-xs mt-1">{errors.newPassword.message}</p>}
          </div>

          <div>
            <label className="label">Confirm new password</label>
            <div className="relative">
              <input type={showConfirm ? 'text' : 'password'}
                className={`input pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                placeholder="••••••••" {...register('confirmPassword')} />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <button type="submit" disabled={changePwMutation.isPending}
            className="btn-primary flex items-center gap-2 px-6 py-2">
            {changePwMutation.isPending && <Loader2 size={15} className="animate-spin" />}
            {changePwMutation.isPending ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
