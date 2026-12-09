import axios from "axios";

const API_URL = "https://localhost:7136/api/CustomerOffers";

const getAuthConfig = () => {
  const storedToken = localStorage.getItem("token");

  const token = storedToken
    ? storedToken.replace(/^"|"$/g, "")
    : "";

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Get offers for a specific request
export const getRequestOffers = async (requestId: number) => {
  const response = await axios.get(
    `${API_URL}/requests/${requestId}/offers`,
    getAuthConfig()
  );
console.log("Request Offers:", response.data);
  return response.data;
};

// Accept an offer
export const acceptOffer = async (
  requestId: number,
  offerId: number
) => {
  const response = await axios.post(
    `${API_URL}/requests/${requestId}/offers/${offerId}/accept`,
    {},
    getAuthConfig()
  );

  return response.data;
};