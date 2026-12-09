import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAccount,
  updateAccount,
  requestPhoneChange,
  verifyPhoneChange,
} from "../Services/AccountService";

// Get Account
export const useAccount = () =>
  useQuery({
    queryKey: ["account"],
    queryFn: getAccount,
  });

// Update Account
export const useUpdateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });
};

// Request Phone Change
export const useRequestPhoneChange = () =>
  useMutation({
    mutationFn: requestPhoneChange,
  });

// Verify Phone Change
export const useVerifyPhoneChange = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: verifyPhoneChange,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });
};