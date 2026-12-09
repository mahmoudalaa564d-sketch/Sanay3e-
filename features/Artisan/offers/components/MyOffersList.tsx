import type { MyOffer } from "../types/artisanOffers";

type Props = {
  offers: MyOffer[];
};

const MyOffersList = ({ offers }: Props) => {
  if (offers.length === 0) {
    return (
      <div className="rounded-xl border bg-white py-12 text-center">
        <p className="text-gray-500">
          لم تقدم أي عروض حتى الآن.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {offers.map((offer) => (
        <div
          key={offer.id}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                {offer.specialtyName}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                رقم الطلب: {offer.requestNumber}
              </p>
            </div>

            {offer.status && (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-700">
                {offer.status}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="mt-5">
            <h3 className="mb-2 font-semibold text-gray-700">
              وصف المشكلة
            </h3>

            <p className="text-sm leading-7 text-gray-600">
              {offer.problemDescription || "لا يوجد وصف"}
            </p>
          </div>

          {/* Details */}
          <div className="mt-5 flex flex-wrap gap-6 border-t pt-4 text-sm">
            <p>
              <span className="text-gray-500">
                رقم العرض:
              </span>{" "}
              <span className="font-semibold">
                {offer.id}
              </span>
            </p>

            <p>
              <span className="text-gray-500">
                رقم طلب الخدمة:
              </span>{" "}
              <span className="font-semibold">
                {offer.serviceRequestId}
              </span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MyOffersList;