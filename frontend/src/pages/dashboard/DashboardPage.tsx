import { useQuery } from '@tanstack/react-query';
import {
  Users, UserCheck, Clock, Calendar, CreditCard, TrendingUp, AlertCircle,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { dashboardService } from '../../services';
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

export default function DashboardPage() {
  const { user } = useAuthStore();
  const isAdminOrHR = user?.role === 'admin' || user?.role === 'hr';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardService.getAdmin(),
    enabled: isAdminOrHR,
  });

  const dashboard = data?.data?.data;

  if (!isAdminOrHR) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Welcome, {user?.firstName}!
        </h1>
        <div className="card">
          <p className="text-gray-500">
            Use the sidebar to navigate to Attendance, Leave, and Payroll sections.
          </p>
        </div>
      </div>
    );
  }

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
        {/* Department Distribution */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Employees by Department</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={deptData} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {deptData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Headcount Trend */}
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

      {/* Recent joiners */}
      {dashboard?.recentJoinees?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Recent Joiners</h3>
          <div className="divide-y divide-gray-50">
            {dashboard.recentJoinees.map((emp: any) => (
              <div key={emp._id} className="flex items-center gap-3 py-3">
                <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-primary-700 text-xs font-semibold">
                    {`${emp.firstName?.[0] ?? ''}${emp.lastName?.[0] ?? ''}`}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{emp.firstName} {emp.lastName}</p>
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
