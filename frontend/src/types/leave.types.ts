export enum LeaveStatus {
  DRAFT = 'DRAFT',
  PENDING_MANAGER_APPROVAL = 'PENDING_MANAGER_APPROVAL',
  MODIFICATION_REQUESTED = 'MODIFICATION_REQUESTED',
  REJECTED_BY_MANAGER = 'REJECTED_BY_MANAGER',
  PENDING_HR_APPROVAL = 'PENDING_HR_APPROVAL',
  REJECTED_BY_HR = 'REJECTED_BY_HR',
  PENDING_ADMIN_APPROVAL = 'PENDING_ADMIN_APPROVAL',
  REJECTED_BY_ADMIN = 'REJECTED_BY_ADMIN',
  APPROVED = 'APPROVED',
  APPROVED_WITH_MODIFICATION = 'APPROVED_WITH_MODIFICATION',
  UNPAID_LEAVE = 'UNPAID_LEAVE',
  CANCELLED = 'CANCELLED',
}

export interface LeaveRequest {
  _id?: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: Date | string;
  endDate: Date | string;
  totalDays: number;
  halfDay?: boolean;
  halfDayType?: string;
  reason: string;
  isEmergency?: boolean;
  attachment?: string;
  status: LeaveStatus;
  managerComment?: string;
  hrComment?: string;
  approvedByManager?: string;
  approvedByHR?: string;
  managerActionAt?: Date;
  hrActionAt?: Date;
  isCancellationRequested?: boolean;
  cancellationReason?: string;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LeaveBalance {
  _id?: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  totalDays: number;
  remainingDays: number;
  usedDays: number;
  pendingDays: number;
  carryForwardDays: number;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LeaveType {
  _id?: string;
  name: string;
  description?: string;
  isActive: boolean;
  isPaid: boolean;
  maxDaysPerYear: number;
  minNoticeDays: number;
  carryForward: boolean;
  carryForwardLimit: number;
  colorCode?: string;
  applicableRoles?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Holiday {
  _id?: string;
  name: string;
  date: Date | string;
  year: number;
  createdAt?: Date;
  updatedAt?: Date;
}
