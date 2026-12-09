import axios from "axios";
import type { CreateServiceOfferDto } from "../types/artisanOffers";

class ArtisanOffersService {
  private readonly BASE_URL = "https://localhost:7136/api/ArtisanOffers";

  getAuthConfig() {
    const token = localStorage.getItem("token");

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  }

  // Get available requests
  getAvailableRequests() {
    return axios.get(
      `${this.BASE_URL}/available-requests`,
      this.getAuthConfig()
    );
  }

  // Submit offer
  async submitOffer(requestId: number, dto: CreateServiceOfferDto) {
try {
  const response = await axios.post(
    `${this.BASE_URL}/requests/${requestId}/offers`,
    dto,
    this.getAuthConfig()
  );

  return response.data;
} catch (error) {
  if (axios.isAxiosError(error)) {
    console.log("Status:", error.response?.status);
    console.log("Error Data:", error.response?.data);
    console.log("Sent Data:", dto);
    console.log(
  "Validation Errors:",
  JSON.stringify(error.response?.data?.errors, null, 2)
);
  }

  throw error;
}
  }

  // Get my offers
  getMyOffers() {
    return axios.get(
      `${this.BASE_URL}/my-offers`,
      this.getAuthConfig()
    );
  }

  // Start request
  startRequest(requestId: number) {
    return axios.post(
      `${this.BASE_URL}/requests/${requestId}/start`,
      {},
      this.getAuthConfig()
    );
  }

  // Finish request
  finishRequest(requestId: number) {
    return axios.post(
      `${this.BASE_URL}/requests/${requestId}/finish`,
      {},
      this.getAuthConfig()
    );
  }
}

export default new ArtisanOffersService();