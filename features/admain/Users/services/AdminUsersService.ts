import axios from "axios";
import type{ AdminUsersParams, UpdateAdminUserStatusRequest } from "../types/AdminUsersTypes";

class AdminUsersService {
  private baseUrl = "https://localhost:7136/api/Admin/users";

  private getToken() {
    return localStorage.getItem("token");
  }

  private getHeaders() {
    return {
      Authorization: `Bearer ${this.getToken()}`,
    };
  }

  // Get All Users
  async getAll(params: AdminUsersParams) {
    const { data } = await axios.get(this.baseUrl, {
      params,
      headers: this.getHeaders(),
    });
    return data;
  }

  // Get User By ID
  async getById(id: number) {
    const { data } = await axios.get(`${this.baseUrl}/${id}`, {
      headers: this.getHeaders(),
    });
    return data;
  }

  // Update Status
  async updateStatus({ id, status }: UpdateAdminUserStatusRequest) {
    const { data } = await axios.put(
      `${this.baseUrl}/${id}/status`,
      { status },
      { headers: this.getHeaders() }
    );
    console.log("Update Status Response:", data); // Log the response
    return data;
  }
}

export default new AdminUsersService();