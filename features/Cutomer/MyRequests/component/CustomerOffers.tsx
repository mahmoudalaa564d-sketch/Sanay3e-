import {
  useGetRequestOffers,
  useAcceptOffer,
} from "../hooks/CustomerOffersHooks";

import {
  User,
  Wallet,
  Clock,
  CheckCircle,
} from "lucide-react";

type Props = {
  requestId: number;
};

const CustomerOffers = ({ requestId }: Props) => {
  const {
    data,
    isLoading,
    error,
  } = useGetRequestOffers(requestId);

  const {
    mutate: acceptOffer,
    isPending,
    variables,
  } = useAcceptOffer();

  // Handle different possible response wrappers
  const offers = Array.isArray(data)
    ? data
    : Array.isArray(data?.offers)
      ? data.offers
      : [];

  if (isLoading) {
    return (
      <p className="py-8 text-center text-gray-500">
        جاري تحميل العروض...
      </p>
    );
  }

  if (error) {
    return (
      <p className="py-8 text-center text-red-500">
        حدث خطأ أثناء تحميل العروض.
      </p>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <User className="mx-auto mb-3 text-gray-400" size={35} />

        <p className="font-semibold text-gray-700">
          لا توجد عروض حتى الآن
        </p>

        <p className="mt-2 text-sm text-gray-500">
          عندما يقدم الصنايعية عروضهم ستظهر هنا.
        </p>
      </div>
    );
  }

return (
  <div dir="rtl" className="space-y-4">

    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold text-gray-800">
        العروض المقدمة ({offers.length})
      </h2>
    </div>

    {offers.map((offer: any) => {
      const isAccepting =
        isPending && variables?.offerId === offer.id;

      const artisan = offer.artisan;

      const arrivalMinutes = offer.estimatedArrivalMinutes;

      const arrivalText =
        arrivalMinutes < 60
          ? `${arrivalMinutes} دقيقة`
          : arrivalMinutes % 60 === 0
            ? `${arrivalMinutes / 60} ساعة`
            : `${Math.floor(arrivalMinutes / 60)} ساعة و ${arrivalMinutes % 60} دقيقة`;

      const createdAt = offer.createdAtUtc
        ? new Date(offer.createdAtUtc).toLocaleString("ar-EG")
        : "غير محدد";

      const statusText =
        offer.status === "Pending"
          ? "قيد الانتظار"
          : offer.status === "Accepted"
            ? "مقبول"
            : offer.status === "Rejected"
              ? "مرفوض"
              : offer.status;

      return (
        <div
          key={offer.id}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >

          {/* Artisan Information */}
          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#0966C1]">
              <User size={23} />
            </div>

            <div>
              <h3 className="font-bold text-gray-800">
                {artisan?.fullName || "غير محدد"}
              </h3>

              <p className="text-sm text-gray-500">
                {artisan?.profession || "غير محدد"}
              </p>
            </div>

          </div>

          {/* Artisan Details */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">

            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                سنوات الخبرة
              </p>
              <p className="mt-1 font-bold text-gray-800">
                {artisan?.experienceYears ?? "غير محدد"} سنة
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                منطقة الخدمة
              </p>
              <p className="mt-1 font-bold text-gray-800">
                {artisan?.serviceArea || "غير محددة"}
              </p>
            </div>

          </div>

          {/* Offer Information */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
              <Wallet className="text-[#0966C1]" size={22} />

              <div>
                <p className="text-xs text-gray-500">
                  السعر
                </p>

                <p className="font-bold text-gray-800">
                  {offer.price} جنيه
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
              <Clock className="text-[#0966C1]" size={22} />

              <div>
                <p className="text-xs text-gray-500">
                  وقت الوصول المتوقع
                </p>

                <p className="font-bold text-gray-800">
                  {arrivalMinutes != null
                    ? arrivalText
                    : "غير محدد"}
                </p>
              </div>
            </div>

          </div>

          {/* Message */}
          {offer.message && (
            <div className="mt-4 rounded-lg bg-gray-50 p-3">
              <p className="mb-2 text-sm font-semibold text-gray-600">
                رسالة الصنايعي
              </p>

              <p className="text-sm leading-7 text-gray-700">
                {offer.message}
              </p>
            </div>
          )}

          {/* Offer Status */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

            <div>
              <p className="text-xs text-gray-500">
                تاريخ تقديم العرض
              </p>

              <p className="mt-1 text-sm text-gray-700">
                {createdAt}
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-[#0966C1]">
              {statusText}
            </span>

          </div>

          {/* Accept Button */}
          {offer.status === "Pending" && (
            <div className="mt-5 flex justify-end">

              <button
                onClick={() => {
                  if (
                    window.confirm(
                      "هل أنت متأكد من قبول هذا العرض؟"
                    )
                  ) {
                    acceptOffer({
                      requestId,
                      offerId: offer.id,
                    });
                  }
                }}
                disabled={isPending}
                className="flex items-center gap-2 rounded-lg bg-[#0966C1] px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle size={18} />

                {isAccepting
                  ? "جاري قبول العرض..."
                  : "قبول العرض"}
              </button>

            </div>
          )}

        </div>
      );
    })}

  </div>
);
};

export default CustomerOffers;