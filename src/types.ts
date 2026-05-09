export type Role = 'employee' | 'manager' | 'admin';
export type Status = 'active' | 'inactive' | 'on_leave';
export type AttendanceStatus = 'on_time' | 'late' | 'early_exit' | 'absent';
export type AlertType = 'unknown_face' | 'restricted_area' | 'camera_tamper';

export interface Organization {
  id: string;
  name: string;
  address?: string;
  contact?: string;
  logo?: string;
  isActive: boolean;
  createdAt: any;
}

export interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  phone?: string;
  role: Role;
  status: Status;
  shiftStart?: string;
  shiftEnd?: string;
  profileImage?: string;
  orgId: string;
}

export interface BiometricData {
  embedding: number[];
  faceDescription: string;
  imagesCount: number;
  updatedAt: any;
}

export interface AttendanceLog {
  id: string;
  employeeId: string;
  orgId: string;
  date: string;
  entryTime: any;
  exitTime?: any;
  entryCamera?: string;
  exitCamera?: string;
  confidence: number;
  status: AttendanceStatus;
  workingHours?: number;
}

export interface SecurityAlert {
  id: string;
  orgId: string;
  alertType: AlertType;
  location: string;
  snapshot: string; // base64
  isResolved: boolean;
  timestamp: any;
}
