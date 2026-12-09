import {
  Clock,
  ClipboardList,
  RefreshCw,
  BriefcaseBusiness,
} from "lucide-react";

import { useMyOffers } from "../hooks/useArtisanOffers";
import { separateOrders } from "../Business/order";

const PendingOffersPage = () => {
  const { data, isLoading, isError, refetch, isFetching } = useMyOffers();

  const offers = data ?? [];
  const { pending } = separateOrders(offers);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-orange-100 border-t-orange-500 rounded-full animate-spin" />
        <p className="text-gray-500">جاري تحميل الطلبات المنتظرة...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
        <p className="text-red-500 mb-4">
          حدث خطأ أثناء تحميل الطلبات
        </p>

        <button
          onClick={() => refetch()}
          className="bg-[#0966C1] text-white px-5 py-2 rounded-xl"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-7" dir="rtl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <span>الرئيسية</span>
            <span>/</span>
            <span>عروضي</span>
            <span>/</span>
            <span className="text-orange-500">الطلبات المنتظرة</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            الطلبات المنتظرة
          </h1>

          <p className="text-gray-500 mt-2">
            تابع العروض التي قدمتها وتنتظر موافقة العملاء عليها.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-600 hover:text-[#0966C1] transition disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={isFetching ? "animate-spin" : ""}
          />
          تحديث
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-2">
                إجمالي العروض المنتظرة
              </p>

              <h2 className="text-3xl font-bold text-gray-900">
                {pending.length}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                عرض في انتظار رد العميل
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center">
              <Clock className="text-orange-500" size={25} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-l from-orange-500 to-amber-400 rounded-2xl p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-orange-100 mb-2">
                فرص قيد الانتظار
              </p>

              <h2 className="text-3xl font-bold">
                {pending.length}
              </h2>

              <p className="text-xs text-orange-100 mt-2">
                عروض تنتظر قرار العملاء
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <BriefcaseBusiness size={25} />
            </div>
          </div>
        </div>

      </div>

      {/* Pending Offers */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

        <div className="p-5 md:p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              قائمة العروض المنتظرة
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              العروض التي لم يصدر العميل قراراً بشأنها.
            </p>
          </div>

          <span className="bg-orange-50 text-orange-600 px-4 py-2 rounded-lg text-sm font-semibold">
            {pending.length} عرض
          </span>
        </div>

        <div className="p-4 md:p-6">
          {pending.length === 0 ? (
            <div className="py-16 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                <ClipboardList className="text-gray-400" size={30} />
              </div>

              <h3 className="font-bold text-gray-800 mb-2">
                لا توجد عروض منتظرة
              </h3>

              <p className="text-sm text-gray-500">
                ستظهر هنا العروض التي قدمتها بمجرد إرسالها.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {pending.map((offer) => (
                <div
                  key={offer.id}
                  className="border border-gray-100 rounded-xl p-5 hover:border-orange-200 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">
                        {offer.specialtyName}
                      </h3>

                      <p className="text-sm text-gray-400 mt-1">
                        رقم الطلب: {offer.requestNumber}
                      </p>
                    </div>

                    <span className="flex items-center gap-1.5 bg-orange-50 text-orange-600 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap">
                      <Clock size={14} />
                      قيد الانتظار
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-600 leading-7">
                      {offer.problemDescription}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default PendingOffersPage;