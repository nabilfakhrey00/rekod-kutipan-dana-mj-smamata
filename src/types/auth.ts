export type UserRole = 'ADMIN' | 'AJK';

export interface UserProfile {
  uid: string;
  name: string;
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
  email: string;
  password: string;
}
