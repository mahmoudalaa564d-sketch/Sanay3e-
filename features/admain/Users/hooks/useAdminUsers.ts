import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { AdminUsersParams, UpdateAdminUserStatusRequest } from "../types/AdminUsersTypes";
import AdminUsersService from "../services/AdminUsersService";
const AdminUser= AdminUsersService;
// Get All Users
export const useAdminUsers = (params: AdminUsersParams) =>
  useQuery({
    queryKey: ["admin-users", params],
    queryFn: () => AdminUser.getAll(params),
  });

// Get User Details
export const useAdminUserDetails = (id: number) =>
  useQuery({
    queryKey: ["admin-user", id],
    queryFn: () => AdminUser.getById(id),
    enabled: !!id,
  });

// Update User Status
export const useUpdateAdminUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: UpdateAdminUserStatusRequest) =>
      AdminUser.updateStatus({ id, status }),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });
};