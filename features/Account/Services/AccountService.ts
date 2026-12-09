import axios from "axios";
import type {
  UpdateAccountRequest,
  RequestPhoneChange,
  VerifyPhoneChange,
} from "../types/AccountTypes";

const BASE_URL = "https://localhost:7136/api";

const getConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

// Get Account
export const getAccount = async () => {
  const { data } = await axios.get(`${BASE_URL}/Account/me`, getConfig());
  return data;
};

// Update Account
export const updateAccount = async (body: UpdateAccountRequest) => {
  const { data } = await axios.put(
    `${BASE_URL}/Account/me`,
    body,
    getConfig(),
  );
  console.log("Update Account Response:", data); // Log the 
  return data;
};

// Request Phone Change
export const requestPhoneChange = async (body: RequestPhoneChange) => {
  const { data } = await axios.post(
    `${BASE_URL}/Account/me/phone-change/request`,
    body,
    getConfig(),
  );
  return data;
};

// Verify Phone Change
export const verifyPhoneChange = async (body: VerifyPhoneChange) => {
  const { data } = await axios.post(
    `${BASE_URL}/Account/me/phone-change/verify`,
    body,
    getConfig(),
  );
  return data;
};