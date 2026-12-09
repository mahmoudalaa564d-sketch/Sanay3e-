import type { MyOffer } from "../types/artisanOffers";

export const separateOrders = (offers: MyOffer[]) => {
  const pending: MyOffer[] = offers.filter(
    (offer) => offer.status === "Pending"
  );

  const accepted: MyOffer[] = offers.filter(
    (offer) => offer.status === "Accepted"
  );

  return {
    pending,
    accepted,
  };
};