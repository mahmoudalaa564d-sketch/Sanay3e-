import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import artisanOffersService from "../services/artisanOffersService";
import type { CreateServiceOfferDto, MyOffer } from "../types/artisanOffers";

const queryKeys = {
  availableRequests: ["artisan", "available-requests"],
  myOffers: ["artisan", "my-offers"],
};

// Get available requests
export const useAvailableRequests = () => {
  return useQuery({
    queryKey: queryKeys.availableRequests,
    queryFn: async () => {
      const response =
        await artisanOffersService.getAvailableRequests();

      console.log("Available Requests Response:", response);

      return response.data.requests;
    },
  });
};

// Get artisan's offers
export const useMyOffers = () => {
  return useQuery<MyOffer[]>({
    queryKey: queryKeys.myOffers,
    queryFn: async () => {
      const response = await artisanOffersService.getMyOffers();

      console.log("My Offers Response:", response);

      return response.data;
    },
  });
};

// Artisan offer actions
export const useArtisanOfferActions = () => {
  const queryClient = useQueryClient();

  // Submit offer
  const submitOffer = useMutation({
    mutationFn: ({
      requestId,
      dto,
    }: {
      requestId: number;
      dto: CreateServiceOfferDto;
    }) => artisanOffersService.submitOffer(requestId, dto),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.availableRequests,
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.myOffers,
      });
    },
  });

  // Start request
  const startRequest = useMutation({
    mutationFn: (requestId: number) =>
      artisanOffersService.startRequest(requestId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.myOffers,
      });
    },
  });

  // Finish request
  const finishRequest = useMutation({
    mutationFn: (requestId: number) =>
      artisanOffersService.finishRequest(requestId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.myOffers,
      });
    },
  });

  return {
    submitOffer,
    startRequest,
    finishRequest,
  };
};