import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Copy, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { employeeService } from '../../services';
import { useAuthStore } from '../../store/authStore';

const DEFAULT_DEPARTMENTS = [
  'Engineering', 'Human Resources', 'Finance', 'Marketing',
  'Sales', 'Operations', 'Product', 'Design', 'Legal', 'Admin', 'Management',
];

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);

  const { data: deptData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => employeeService.getDepartments(),
    staleTime: 5 * 60 * 1000,
  });

  const departments: string[] = deptData?.data?.data?.length
    ? [...new Set([...DEFAULT_DEPARTMENTS, ...deptData.data.data])].sort()
    : DEFAULT_DEPARTMENTS;

  // Role options differ by the creator's role
  // Admin creates: HR, Manager | HR creates: Employee, Trainee, Intern
  const roleOptions =
    user?.role === 'admin'
      ? [
          { value: 'hr', label: 'HR' },
          { value: 'manager', label: 'Manager' },
        ]
      : [
          { value: 'employee', label: 'Employee' },
          { value: 'trainee', label: 'Trainee' },
          { value: 'intern', label: 'Intern' },
        ];

  const createMutation = useMutation({
    mutationFn: (data: any) => employeeService.create(data),
    onSuccess: (res: any) => {
      const payload = res?.data?.data ?? res?.data ?? res;
      const emp = payload?.data ?? payload;
      const tempPassword = payload?.tempPassword ?? null;
      const password = tempPassword ?? null;

      if (password) {
        // Auto-generated temp password — show credentials modal
        setCredentials({ email: emp?.email ?? '', password });
      } else {
        toast.success('Employee created successfully');
        navigate('/employees');
      }
    },
  });

  return (
    <div className="max-w-3xl space-y-6">

      {/* Credentials Modal */}
      {credentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle size={20} className="text-green-600" />
              </div>
              <div>
                <h2 className="font-bold text-gray-900 text-lg">Account Created!</h2>
                <p className="text-sm text-gray-500">Share these credentials with the new user.</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-200">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Email</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm text-gray-800">{credentials.email}</span>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(credentials.email); toast.success('Copied!'); }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Temporary Password</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm text-gray-800 break-all">{credentials.password}</span>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(credentials.password); toast.success('Copied!'); }}
                    className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            </div>

            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              ⚠️ This password will not be shown again. The user should change it after first login.
            </p>

            <button
              type="button"
              onClick={() => { setCredentials(null); navigate('/employees'); }}
              className="btn-primary w-full"
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Link to="/employees" className="btn-secondary p-2"><ArrowLeft size={18} /></Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Employee</h1>
          <p className="text-sm text-gray-500">Create a new employee profile</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-6">
        {/* Personal */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Personal Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">First Name *</label>
              <input className="input" {...register('firstName', { required: 'Required' })} />
              {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message as string}</p>}
            </div>
            <div>
              <label className="label">Last Name *</label>
              <input className="input" {...register('lastName', { required: 'Required' })} />
            </div>
            <div>
              <label className="label">Email *</label>
              <input type="email" className="input" {...register('email', { required: 'Required' })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" {...register('phone')} />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input type="date" className="input" {...register('dateOfBirth')} />
            </div>
            <div>
              <label className="label">Gender</label>
              <select className="input" {...register('gender')}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Job */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Job Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Department *</label>
              <select className="input" {...register('department', { required: 'Required' })}>
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              {errors.department && <p className="text-red-500 text-xs mt-1">{errors.department.message as string}</p>}
            </div>
            <div>
              <label className="label">Designation *</label>
              <input className="input" {...register('designation', { required: 'Required' })} />
            </div>
            <div>
              <label className="label">Date of Joining *</label>
              <input type="date" className="input" {...register('dateOfJoining', { required: 'Required' })} />
            </div>
            <div>
              <label className="label">Employment Type</label>
              <select className="input" {...register('employmentType')}>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </div>
            <div>
              <label className="label">Work Location</label>
              <input className="input" {...register('workLocation')} />
            </div>
            <div>
              <label className="label">System Role</label>
              <select className="input" {...register('role')}>
                {roleOptions.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
              <p className="text-gray-400 text-xs mt-1">
                {user?.role === 'admin'
                  ? 'Admin can create HR or Manager accounts.'
                  : 'HR can create Employee, Trainee, or Intern accounts.'}
              </p>
            </div>
            <div className="col-span-2">
              <label className="label">Initial Password <span className="text-gray-400 font-normal">(optional — auto-generated if blank)</span></label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Min. 8 characters"
                  {...register('initialPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-gray-400 text-xs mt-1">If left blank, a secure temporary password is generated and shown after creation.</p>
            </div>
          </div>
        </div>

        {/* Salary */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Salary Structure</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Basic Salary (₹) *</label>
              <input type="number" className="input" {...register('salaryStructure.basic', { required: 'Required', min: 0 })} />
            </div>
            <div>
              <label className="label">HRA (₹) <span className="text-gray-400 text-xs">optional, auto 40% of basic</span></label>
              <input type="number" className="input" {...register('salaryStructure.hra')} />
            </div>
            <div>
              <label className="label">Special Allowance (₹)</label>
              <input type="number" className="input" {...register('salaryStructure.specialAllowance')} />
            </div>
            <div>
              <label className="label">CTC Annual (₹)</label>
              <input type="number" className="input" {...register('salaryStructure.ctc')} />
            </div>
          </div>

          {/* Deductions */}
          <div className="border-t border-gray-100 pt-4">
            <p className="text-sm font-medium text-gray-700 mb-3">Deductions (optional)</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-600">PF (₹)</label>
                <input type="number" className="input text-sm" {...register('salaryStructure.pf')} defaultValue={0} />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-600">ESI (₹)</label>
                <input type="number" className="input text-sm" {...register('salaryStructure.esi')} defaultValue={0} />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-600">TDS (₹)</label>
                <input type="number" className="input text-sm" {...register('salaryStructure.tds')} defaultValue={0} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link to="/employees" className="btn-secondary flex-1 text-center">Cancel</Link>
          <button
            type="submit"
            disabled={isSubmitting || createMutation.isPending}
            className="btn-primary flex-1"
          >
            {createMutation.isPending ? 'Creating...' : 'Create Employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
