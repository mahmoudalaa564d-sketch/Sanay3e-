export interface AdminOrdersParams {
  status?: string;
  search?: string;
  specialtyId?: number;
  fromUtc?: string;
  toUtc?: string;
  page?: number;
  pageSize?: number;
}
export interface AdminOrder {
  orderId: number;
  requestNumber: string;
  status: string;
  createdAtUtc: string;
  updatedAtUtc: string;

  customer: {
    userId: number;
    name: string;
    phoneNumber: string;
  } | null;

  specialty: {
    id: number;
    name: string;
  } | null;

  address: {
    governorate: string;
    city: string;
    district: string;
    street: string;
  } | null;

  serviceTypeName: string;
  problemDescription: string;
  attachmentCount: number;

  acceptedArtisan: unknown | null;
  payment: unknown | null;
}

export interface AdminOrdersResponse {
  items: AdminOrder[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}