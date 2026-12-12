import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { employeeService } from '../../services';

const DEFAULT_DEPARTMENTS = [
  'Engineering', 'Human Resources', 'Finance', 'Marketing',
  'Sales', 'Operations', 'Product', 'Design', 'Legal', 'Admin', 'Management',
];

export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeService.getOne(id!),
  });

  const { data: deptData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => employeeService.getDepartments(),
    staleTime: 5 * 60 * 1000,
  });

  const departments: string[] = deptData?.data?.data?.length
    ? [...new Set([...DEFAULT_DEPARTMENTS, ...deptData.data.data])].sort()
    : DEFAULT_DEPARTMENTS;

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm();

  const emp = data?.data?.data;

  // Pre-fill form once employee data loads
  useEffect(() => {
    if (!emp) return;
    reset({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      phone: emp.phone,
      dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.split('T')[0] : '',
      gender: emp.gender,
      department: emp.department,
      designation: emp.designation,
      dateOfJoining: emp.dateOfJoining ? emp.dateOfJoining.split('T')[0] : '',
      employmentType: emp.employmentType,
      workLocation: emp.workLocation,
      'salaryStructure.basic': emp.salaryStructure?.basic,
      'salaryStructure.hra': emp.salaryStructure?.hra,
      'salaryStructure.specialAllowance': emp.salaryStructure?.specialAllowance,
      'salaryStructure.ctc': emp.salaryStructure?.ctc,
      'salaryStructure.pf': emp.salaryStructure?.pf || 0,
      'salaryStructure.pfEnabled': emp.salaryStructure?.pfEnabled !== false,
      'salaryStructure.esi': emp.salaryStructure?.esi || 0,
      'salaryStructure.esiEnabled': emp.salaryStructure?.esiEnabled !== false,
      'salaryStructure.tds': emp.salaryStructure?.tds || 0,
      'salaryStructure.tdsEnabled': emp.salaryStructure?.tdsEnabled !== false,
      'address.street': emp.address?.street,
      'address.city': emp.address?.city,
      'address.state': emp.address?.state,
      'address.country': emp.address?.country,
      'address.pincode': emp.address?.pincode,
      'emergencyContact.name': emp.emergencyContact?.name,
      'emergencyContact.relationship': emp.emergencyContact?.relationship,
      'emergencyContact.phone': emp.emergencyContact?.phone,
    });
  }, [emp, reset]);

  const updateMutation = useMutation({
    mutationFn: (formData: any) => employeeService.update(id!, formData),
    onSuccess: () => {
      toast.success('Employee updated successfully');
      qc.invalidateQueries({ queryKey: ['employee', id] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      navigate(`/employees/${id}`);
    },
  });

  if (isLoading) return <div className="card animate-pulse h-64" />;
  if (!emp) return <div className="card text-gray-400">Employee not found</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link to={`/employees/${id}`} className="btn-secondary p-2">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Employee</h1>
          <p className="text-sm text-gray-500">{emp.firstName} {emp.lastName} · {emp.employeeId}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-6">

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
              {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message as string}</p>}
            </div>
            <div>
              <label className="label">Email *</label>
              <input type="email" className="input" {...register('email', { required: 'Required' })} />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message as string}</p>}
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
              {errors.designation && <p className="text-red-500 text-xs mt-1">{errors.designation.message as string}</p>}
            </div>
            <div>
              <label className="label">Date of Joining *</label>
              <input type="date" className="input" {...register('dateOfJoining', { required: 'Required' })} />
              {errors.dateOfJoining && <p className="text-red-500 text-xs mt-1">{errors.dateOfJoining.message as string}</p>}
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
          </div>
        </div>

        {/* Salary */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Salary Structure</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Basic Salary (₹) *</label>
              <input type="number" className="input" {...register('salaryStructure.basic', { required: 'Required', min: 0 })} />
              {errors['salaryStructure.basic'] && <p className="text-red-500 text-xs mt-1">Required</p>}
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
            <p className="text-sm font-medium text-gray-700 mb-3">Deductions</p>
            <div className="grid grid-cols-3 gap-4">
              {/* PF */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-600">PF (₹)</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" {...register('salaryStructure.pfEnabled')} />
                    <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500" />
                  </label>
                </div>
                <input type="number" className="input text-sm" {...register('salaryStructure.pf')} disabled={!watch('salaryStructure.pfEnabled')} />
              </div>
              {/* ESI */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-600">ESI (₹)</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" {...register('salaryStructure.esiEnabled')} />
                    <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500" />
                  </label>
                </div>
                <input type="number" className="input text-sm" {...register('salaryStructure.esi')} disabled={!watch('salaryStructure.esiEnabled')} />
              </div>
              {/* TDS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-600">TDS (₹)</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" {...register('salaryStructure.tdsEnabled')} />
                    <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500" />
                  </label>
                </div>
                <input type="number" className="input text-sm" {...register('salaryStructure.tds')} disabled={!watch('salaryStructure.tdsEnabled')} />
              </div>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Address</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Street</label>
              <input className="input" {...register('address.street')} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" {...register('address.city')} />
            </div>
            <div>
              <label className="label">State</label>
              <input className="input" {...register('address.state')} />
            </div>
            <div>
              <label className="label">Country</label>
              <input className="input" {...register('address.country')} />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input className="input" {...register('address.pincode')} />
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="card space-y-4">
          <h3 className="font-semibold text-gray-900">Emergency Contact</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Name</label>
              <input className="input" {...register('emergencyContact.name')} />
            </div>
            <div>
              <label className="label">Relationship</label>
              <input className="input" {...register('emergencyContact.relationship')} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" {...register('emergencyContact.phone')} />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link to={`/employees/${id}`} className="btn-secondary flex-1 text-center">Cancel</Link>
          <button
            type="submit"
            disabled={isSubmitting || updateMutation.isPending}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {updateMutation.isPending && <Loader2 size={16} className="animate-spin" />}
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
