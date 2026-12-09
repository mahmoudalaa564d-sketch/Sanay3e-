import { useMyOffers } from "../hooks/useArtisanOffers";

import MyOffersList from "../components/MyOffersList";

const MyOffersPage = () => {
  const {
    data: offers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMyOffers();

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-gray-500">
          جاري تحميل العروض...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[400px] flex-col items-center justify-center gap-4"
      >
        <p className="text-red-600">
          {error instanceof Error
            ? error.message
            : "حدث خطأ أثناء تحميل العروض"}
        </p>

        <button
          onClick={() => refetch()}
          className="rounded-lg bg-[#0966C1] px-5 py-2 text-white"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-gray-50 px-4 py-8 md:px-8"
    >
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">
            عروضي
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            تابع عروض الأسعار التي قدمتها للعملاء.
          </p>
        </div>

        {/* Statistics */}
        <div className="mb-6 rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">
            إجمالي العروض
          </p>

          <p className="mt-2 text-2xl font-bold text-[#0966C1]">
            {offers.length}
          </p>
        </div>

        {/* Offers */}
        <MyOffersList offers={offers} />

      </div>
    </div>
  );
};

export default MyOffersPage;