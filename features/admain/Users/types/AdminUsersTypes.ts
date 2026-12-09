export interface AdminUsersParams {
  role?: string;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface UpdateAdminUserStatusRequest {
   id: number;
  status: string;
}