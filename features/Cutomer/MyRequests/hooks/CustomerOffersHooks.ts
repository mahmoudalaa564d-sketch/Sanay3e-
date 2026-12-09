import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getRequestOffers,
  acceptOffer,
} from "../services/CustomerOffersService";

// Query Keys
export const customerOffersKeys = {
  all: ["customer", "offers"],
  request: (requestId: number) => [
    "customer",
    "offers",
    requestId,
  ],
};

// Get Offers
export const useGetRequestOffers = (requestId: number) => {
  return useQuery({
    queryKey: customerOffersKeys.request(requestId),

    queryFn: () => getRequestOffers(requestId),

    enabled: requestId > 0,
  });
};

// Accept Offer
export const useAcceptOffer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      offerId,
    }: {
      requestId: number;
      offerId: number;
    }) => acceptOffer(requestId, offerId),

    onSuccess: (_, variables) => {
      // Refresh offers
      queryClient.invalidateQueries({
        queryKey: customerOffersKeys.request(
          variables.requestId
        ),
      });

      // Refresh customer orders
      queryClient.invalidateQueries({
        queryKey: ["customer", "orders"],
      });
    },
  });
};