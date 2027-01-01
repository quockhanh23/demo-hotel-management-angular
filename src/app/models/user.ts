export const ROLE_USER = 'ROLE_USER';
export const ROLE_ADMIN = 'ROLE_ADMIN';
export const USER_STATUSES = ['ACTIVE', 'BANED', 'INACTIVE'];
export const USER_STATUS_LABEL: Record<string, string | undefined> = {
  ACTIVE: 'Hoạt động',
  BANED: 'Bị khóa',
  INACTIVE: 'Vô hiệu hóa'
};

export interface LoginResponse {
  token: string;
  expiresIn: number;
  userId: number;
  username: string;
  role: string;
}

export interface UserInfo {
  id: number;
  username: string;
  dateOfBirth: string | null;
  phone: string;
  status: string;
  role: string;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  pinNumber: string;
  dateOfBirth: string | null;
}

export interface ResetPasswordRequest {
  username: string;
  pinNumber: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}
