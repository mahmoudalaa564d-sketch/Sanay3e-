import { getAdminOrderById, getAdminOrders } from "../services/AdminOrdersService";
import type { AdminOrdersParams } from "../types/AdminOrderTypes";
import { useQuery } from "@tanstack/react-query";
export const useAdminOrders = (params: AdminOrdersParams) => {
  return useQuery({
    queryKey: ["admin-orders", params],
    queryFn: () => getAdminOrders(params),
  });
};
export const useAdminOrderDetails = (orderId: number) => {
  return useQuery({
    queryKey: ["admin-order", orderId],
    queryFn: () => getAdminOrderById(orderId),
    enabled: !!orderId,
  });
};