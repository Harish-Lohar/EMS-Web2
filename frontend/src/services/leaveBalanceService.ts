import api from './api';

export const leaveBalanceService = {
  async getMy(year?: number) {
    const res = await api.get('/leave-balance/my', { params: year ? { year } : undefined });
    return res.data;
  },

  // Alias used by existing components
  async getMyBalance(year?: number) {
    return this.getMy(year);
  },

  async getByEmployee(employeeId: string, year?: number) {
    const res = await api.get(`/leave-balance/employee/${employeeId}`, {
      params: year ? { year } : undefined,
    });
    return res.data;
  },

  // Alias used by existing components
  async getEmployeeBalance(employeeId: string, year?: number) {
    return this.getByEmployee(employeeId, year);
  },

  async initializeBalances(employeeId: string) {
    const res = await api.post(`/leave-balance/initialize/${employeeId}`);
    return res.data;
  },
};
