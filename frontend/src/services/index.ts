import api from './api';

export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload { firstName: string; lastName: string; email: string; password: string; }

export const authService = {
  login: (data: LoginPayload) => api.post('/auth/login', data),
  register: (data: RegisterPayload) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  refreshToken: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.patch('/auth/change-password', data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: { token: string; newPassword: string }) =>
    api.post('/auth/reset-password', data),
  googleLoginUrl: () => `${import.meta.env.VITE_API_URL || '/api/v1'}/auth/google`,
};

export const employeeService = {
  getAll: (params?: Record<string, any>) => api.get('/employees', { params }),
  getOne: (id: string) => api.get(`/employees/${id}`),
  getMe: () => api.get('/employees/me'),
  create: (data: any) => api.post('/employees', data),
  update: (id: string, data: any) => api.put(`/employees/${id}`, data),
  updateSalary: (id: string, data: any) => api.patch(`/employees/${id}/salary`, data),
  delete: (id: string) => api.delete(`/employees/${id}`),
  getDepartments: () => api.get('/employees/departments'),
  getStats: () => api.get('/employees/stats'),
};

export const attendanceService = {
  checkIn: (location?: string) => api.post('/attendance/check-in', { location }),
  checkOut: (location?: string) => api.post('/attendance/check-out', { location }),
  getMy: (month: number, year: number) => api.get('/attendance/my', { params: { month, year } }),
  getTeam: (date: string, department?: string) =>
    api.get('/attendance/team', { params: { date, department } }),
  manualEntry: (data: any) => api.post('/attendance/manual', data),
  getReport: (month: number, year: number) =>
    api.get('/attendance/report', { params: { month, year } }),
  getEmployeeAttendance: (employeeId: string, month: number, year: number) =>
    api.get(`/attendance/employee/${employeeId}`, { params: { month, year } }),
};

export const leaveService = {
  apply: (data: any) => api.post('/leave/apply', data),
  getMy: (page?: number) => api.get('/leave/my', { params: { page } }),
  getBalance: (year?: number, employeeId?: string) => api.get('/leave/balance', { params: { year, employeeId } }),
  getPending: () => api.get('/leave/pending'),
  getAll: (params?: any) => api.get('/leave/all', { params }),
  action: (id: string, data: { action: 'approve' | 'reject'; rejectionReason?: string }) =>
    api.patch(`/leave/${id}/action`, data),
  cancel: (id: string) => api.patch(`/leave/${id}/cancel`),
  getEmployeeLeaves: (employeeId: string, params?: any) =>
    api.get('/leave/all', { params: { ...params, employeeId } }),
};

export const payrollService = {
  generate: (month: number, year: number) => api.post('/payroll/generate', { month, year }),
  getAll: (params?: any) => api.get('/payroll', { params }),
  getSummary: (month: number, year: number) =>
    api.get('/payroll/summary', { params: { month, year } }),
  getMyPayslips: (year?: number) => api.get('/payroll/my-payslips', { params: { year } }),
  downloadSlip: (id: string) => api.get(`/payroll/${id}/slip`, { responseType: 'blob' }),
  markPaid: (id: string, data: any) => api.patch(`/payroll/${id}/mark-paid`, data),
};

export const documentService = {
  upload: (formData: FormData) =>
    api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getByEmployee: (employeeId: string, type?: string) =>
    api.get(`/documents/employee/${employeeId}`, { params: { type } }),
  getMy: (type?: string) => api.get('/documents/my', { params: { type } }),
  download: (id: string) => api.get(`/documents/${id}/download`),
  verify: (id: string) => api.post(`/documents/${id}/verify`),
  delete: (id: string) => api.delete(`/documents/${id}`),
};

export const exitService = {
  initiate: (data: any) => api.post('/exit/initiate', data),
  approve: (id: string) => api.patch(`/exit/${id}/approve`),
  updateClearance: (id: string, field: string, value: boolean) =>
    api.patch(`/exit/${id}/clearance`, { field, value }),
  settlement: (id: string, data: any) => api.patch(`/exit/${id}/settlement`, data),
  complete: (id: string) => api.patch(`/exit/${id}/complete`),
  getExperienceLetter: (id: string) =>
    api.get(`/exit/${id}/experience-letter`, { responseType: 'blob' }),
  getAll: (params?: any) => api.get('/exit', { params }),
  getOne: (id: string) => api.get(`/exit/${id}`),
};

export const dashboardService = {
  getAdmin: () => api.get('/dashboard'),
  getAttendanceReport: (month: number, year: number) =>
    api.get('/dashboard/attendance-report', { params: { month, year } }),
  getLeaveReport: (year: number) => api.get('/dashboard/leave-report', { params: { year } }),
  getHeadcountTrend: () => api.get('/dashboard/headcount-trend'),
};

export const holidayService = {
  getAll: (year?: number) => api.get('/holidays', { params: { year } }),
  create: (data: any) => api.post('/holidays', data),
  update: (id: string, data: any) => api.put(`/holidays/${id}`, data),
  delete: (id: string) => api.delete(`/holidays/${id}`),
};

export const leaveTypeService = {
  getAll: () => api.get('/leave-types'),
  getOne: (id: string) => api.get(`/leave-types/${id}`),
  create: (data: any) => api.post('/leave-types', data),
  update: (id: string, data: any) => api.put(`/leave-types/${id}`, data),
  delete: (id: string) => api.delete(`/leave-types/${id}`),
};

export const notificationService = {
  getAll: (page?: number, limit?: number) => api.get('/notifications', { params: { page, limit } }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const settingsService = {
  getAll: () => api.get('/settings'),
  update: (key: string, value: Record<string, any>) => api.put('/settings', { key, value }),
};
