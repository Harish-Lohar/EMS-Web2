import api from './api';
import { LeaveRequest, LeaveStatus } from '../types/leave.types';

export const leaveService = {
  async applyLeave(data: {
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    halfDay?: boolean;
    halfDayType?: string;
    reason: string;
    isEmergency?: boolean;
    attachment?: string;
  }) {
    const res = await api.post('/leaves/apply', data);
    return res.data;
  },

  async getLeaves(params?: {
    status?: LeaveStatus;
    employeeId?: string;
    startDate?: string;
    endDate?: string;
    leaveTypeId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get('/leaves', { params });
    return res.data;
  },

  async getLeaveById(id: string) {
    const res = await api.get(`/leaves/${id}`);
    return res.data;
  },

  async updateLeave(id: string, data: Partial<any>) {
    const res = await api.patch(`/leaves/update/${id}`, data);
    return res.data;
  },

  async managerApprove(id: string, comment?: string) {
    const res = await api.post(`/leaves/manager-approve/${id}`, { comment });
    return res.data;
  },

  async managerReject(id: string, comment?: string) {
    const res = await api.post(`/leaves/manager-reject/${id}`, { comment });
    return res.data;
  },

  async managerRequestModification(id: string, comment: string) {
    const res = await api.post(`/leaves/manager-request-modification/${id}`, { comment });
    return res.data;
  },

  async hrApprove(id: string, comment?: string) {
    const res = await api.post(`/leaves/hr-approve/${id}`, { comment });
    return res.data;
  },

  async hrReject(id: string, comment?: string) {
    const res = await api.post(`/leaves/hr-reject/${id}`, { comment });
    return res.data;
  },

  async hrConvertToUnpaid(id: string, comment: string) {
    const res = await api.post(`/leaves/hr-convert-unpaid/${id}`, { comment });
    return res.data;
  },

  async hrModifyLeaveType(id: string, newLeaveTypeId: string, comment?: string) {
    const res = await api.post(`/leaves/hr-modify-type/${id}`, { newLeaveTypeId, comment });
    return res.data;
  },

  async cancelLeave(id: string, reason?: string) {
    const res = await api.post(`/leaves/cancel/${id}`, { reason });
    return res.data;
  },

  async adminOverride(id: string, status: string, comment: string) {
    const res = await api.post(`/leaves/admin-override/${id}`, { status, comment });
    return res.data;
  },

  async adminApprove(id: string, comment?: string) {
    const res = await api.post(`/leaves/admin-approve/${id}`, { comment });
    return res.data;
  },

  async adminReject(id: string, comment: string) {
    const res = await api.post(`/leaves/admin-reject/${id}`, { comment });
    return res.data;
  },

  async getStats() {
    const res = await api.get('/leaves/stats');
    return res.data;
  },
};
