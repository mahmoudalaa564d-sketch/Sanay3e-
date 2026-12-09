import axios from "axios";

const API_URL = "https://localhost:7136/api/ArtisanOffers/requests";
const getConfig = () => {
  const token = localStorage.getItem("token") || "";

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Start Order
export const startOrder = async (orderId: number) => {
  const response = await axios.post(
    `${API_URL}/${orderId}/start`,
    {},
    getConfig()
  );

  return response.data;
};

// End Order
export const endOrder = async (orderId: number) => {
  const response = await axios.post(
    `${API_URL}/${orderId}/finish`,
    {},
    getConfig()
  );

  return response.data;
};