import axios from "axios";

import type {
  AdminOrdersParams,
  AdminOrdersResponse,
  AdminOrder,
} from "../types/AdminOrderTypes";

const API_URL = "https://localhost:7136/api";

const getHeaders = () => {
  const token = localStorage.getItem("token");

  return {
    Authorization: `Bearer ${token}`,
  };
};

export const getAdminOrders = async (
  params: AdminOrdersParams
): Promise<AdminOrdersResponse> => {
  const { data } = await axios.get(`${API_URL}/Admin/orders`, {
    params,
    headers: getHeaders(),
  });
console.log("Admin Orders Response:", data); // Log the response data for debugging
  return data;
};

export const getAdminOrderById = async (
  orderId: number
): Promise<AdminOrder> => {
  const { data } = await axios.get(
    `${API_URL}/Admin/orders/${orderId}`,
    {
      headers: getHeaders(),
    }
  );

  return data;
};