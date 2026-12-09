import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  startOrder,
  endOrder,
} from "../services/ArtisanOrderStateService";

export const useStartOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startOrder,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["myOffers"],
      });
    },
  });
};

export const useEndOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: endOrder,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["myOffers"],
      });
    },
  });
};