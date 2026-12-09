export interface CreateServiceOfferDto {
  price: number;
  message: string | null;
  estimatedArrivalMinutes: number|string | null;
}

export interface MyOffer {
  id: number;
  serviceRequestId: number;
  requestNumber: string;
  specialtyName: string;
  problemDescription: string;
  status?: string;
}

export interface MyOffersResponse {
  data: MyOffer[];
}