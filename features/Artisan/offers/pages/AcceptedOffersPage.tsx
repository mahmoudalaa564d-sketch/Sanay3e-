import { useState } from "react";

import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  BriefcaseBusiness,
  Eye,
  X,
  Play,
  Check,
  Loader2,
} from "lucide-react";

import { useMyOffers } from "../hooks/useArtisanOffers";
import {
  useStartOrder,
  useEndOrder,
} from "../hooks/useArtisanOrderState";

import { separateOrders } from "../Business/order";

const AcceptedOffersPage = () => {
  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useMyOffers();

  const startOrderMutation = useStartOrder();
  const endOrderMutation = useEndOrder();

  const [selectedOffer, setSelectedOffer] = useState<any>(null);

  const offers = data ?? [];
  const { accepted } = separateOrders(offers);

  const isMutating =
    startOrderMutation.isPending || endOrderMutation.isPending;

  // Start Order
  const handleStartOrder = () => {
    if (!selectedOffer) return;

    startOrderMutation.mutate(selectedOffer.serviceRequestId, {
      onSuccess: () => {
        setSelectedOffer((prev: any) => ({
          ...prev,
          orderStatus: "InProgress",
        }));
        refetch();
      },
    });
  };

  // End Order
  const handleEndOrder = () => {
    if (!selectedOffer) return;

    endOrderMutation.mutate(selectedOffer.serviceRequestId, {
      onSuccess: () => {
        setSelectedOffer((prev: any) => ({
          ...prev,
          orderStatus: "Completed",
        }));
        refetch();
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-blue-100 border-t-[#0966C1] rounded-full animate-spin" />
        <p className="text-gray-500">
          جاري تحميل الطلبات المقبولة...
        </p>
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
            <span className="text-[#0966C1]">عروضي</span>
            <span>/</span>
            <span className="text-[#0966C1]">الطلبات المقبولة</span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            الطلبات المقبولة
          </h1>

          <p className="text-gray-500 mt-2">
            تابع الطلبات التي وافق العملاء على عروضك فيها.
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
                إجمالي الطلبات المقبولة
              </p>

              <h2 className="text-3xl font-bold text-gray-900">
                {accepted.length}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                طلب وافق العميل على عرضك فيه
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
              <CheckCircle2 className="text-green-600" size={25} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-l from-[#0966C1] to-blue-500 rounded-2xl p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-100 mb-2">
                فرص العمل المقبولة
              </p>

              <h2 className="text-3xl font-bold">
                {accepted.length}
              </h2>

              <p className="text-xs text-blue-100 mt-2">
                طلباتك التي تم قبولها
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <BriefcaseBusiness size={25} />
            </div>
          </div>
        </div>

      </div>

      {/* Accepted Offers */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

        <div className="p-5 md:p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              قائمة الطلبات المقبولة
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              الطلبات التي تم قبول عروضك فيها.
            </p>
          </div>

          <span className="bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm font-semibold">
            {accepted.length} طلب
          </span>
        </div>

        <div className="p-4 md:p-6">
          {accepted.length === 0 ? (
            <div className="py-16 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                <ClipboardList className="text-gray-400" size={30} />
              </div>

              <h3 className="font-bold text-gray-800 mb-2">
                لا توجد طلبات مقبولة حتى الآن
              </h3>

              <p className="text-sm text-gray-500">
                ستظهر هنا الطلبات بمجرد موافقة العملاء على عروضك.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {accepted.map((offer) => (
                <div
                  key={offer.id}
                  className="border border-gray-100 rounded-xl p-5 hover:border-blue-200 hover:shadow-md transition"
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

                    <span className="flex items-center gap-1.5 bg-green-50 text-green-700 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap">
                      <CheckCircle2 size={14} />
                      مقبول
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-gray-600 leading-7 line-clamp-2">
                      {offer.problemDescription}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedOffer(offer)}
                    className="w-full flex items-center justify-center gap-2 bg-[#0966C1] text-white py-2.5 rounded-xl hover:bg-blue-700 transition"
                  >
                    <Eye size={17} />
                    تفاصيل الطلب
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Details Modal */}
      {selectedOffer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedOffer(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  تفاصيل الطلب
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  رقم الطلب: {selectedOffer.requestNumber}
                </p>
              </div>

              <button
                onClick={() => setSelectedOffer(null)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">

              <div>
                <p className="text-sm text-gray-500 mb-1">
                  التخصص
                </p>

                <p className="font-semibold text-gray-900">
                  {selectedOffer.specialtyName}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-1">
                  وصف المشكلة
                </p>

                <p className="text-gray-700 leading-7 bg-gray-50 rounded-xl p-4">
                  {selectedOffer.problemDescription}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-1">
                  حالة التنفيذ
                </p>

                <span className="inline-flex px-3 py-2 rounded-lg text-sm font-semibold bg-blue-50 text-blue-700">
                  {selectedOffer.orderStatus === "InProgress"
                    ? "جاري التنفيذ"
                    : selectedOffer.orderStatus === "Completed"
                      ? "مكتمل"
                      : "لم يبدأ التنفيذ"}
                </span>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t">

              {selectedOffer.requestStatus==="InProgress"? (
                <button
                  onClick={handleEndOrder}
                  disabled={isMutating}
                  className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  {endOrderMutation.isPending ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Check size={18} />
                  )}

                  إنهاء الطلب
                </button>
              ) : selectedOffer.orderStatus === "Completed" ? (
                <div className="bg-green-50 text-green-700 rounded-xl p-3 text-center font-semibold">
                  تم الانتهاء من هذا الطلب
                </div>
              ) : (
                <button
                  onClick={handleStartOrder}
                  disabled={isMutating}
                  className="w-full flex items-center justify-center gap-2 bg-[#0966C1] text-white py-3 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {startOrderMutation.isPending ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Play size={18} />
                  )}

                  بدء التنفيذ
                </button>
              )}

              {(startOrderMutation.isError || endOrderMutation.isError) && (
                <p className="text-red-500 text-sm text-center mt-3">
                  حدث خطأ أثناء تحديث حالة الطلب.
                </p>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AcceptedOffersPage;