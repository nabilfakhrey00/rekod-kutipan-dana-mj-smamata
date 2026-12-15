export type UserRole = 'ADMIN' | 'AJK';

export interface UserProfile {
  uid: string;
  name: string;
  username?: string;
  phone?: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: number;
  createdBy?: string;
  updatedAt?: number;
  updatedBy?: string;
}

export interface CreateAjkInput {
  name: string;
  username: string;
  phone: string;
  password: string;
}
