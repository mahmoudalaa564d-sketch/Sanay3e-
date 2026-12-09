import { useParams, useNavigate } from "react-router";
import { useAdminOrderDetails } from "../hooks/useAdminOrders";

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-xl bg-gray-50 p-4">
      <p className="mb-2 text-sm text-gray-500">{label}</p>
      <p className="wrap-break-word font-semibold text-gray-800">
        {value || "غير متوفر"}
      </p>
    </div>
  );
}

export default function AdminOrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const {
    data: order,
    isLoading,
    isError,
  } = useAdminOrderDetails(Number(orderId));

  const getStatusName = (status: string) => {
    switch (status) {
      case "PendingOffers":
        return "في انتظار العروض";
      case "AwaitingPayment":
        return "في انتظار الدفع";
      case "Completed":
        return "مكتمل";
      case "Cancelled":
        return "ملغي";
      default:
        return status;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "PendingOffers":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "AwaitingPayment":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Cancelled":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return "غير متوفر";

    return new Date(date).toLocaleString("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">جاري تحميل تفاصيل الطلب...</p>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 p-6"
      >
        <p className="font-semibold text-red-600">
          لم يتم العثور على الطلب
        </p>

        <button
          onClick={() => navigate("/admin/orders")}
          className="rounded-xl bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
        >
          العودة للطلبات
        </button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              onClick={() => navigate("/admin/orders")}
              className="mb-4 flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-800"
            >
              <span>→</span>
              العودة إلى الطلبات
            </button>

            <h1 className="text-2xl font-bold text-gray-800">
              تفاصيل الطلب #{order.orderId}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              رقم الطلب: {order.requestNumber}
            </p>
          </div>

          <span
            className={`w-fit rounded-full border px-4 py-2 text-sm font-semibold ${getStatusStyle(
              order.status
            )}`}
          >
            {getStatusName(order.status)}
          </span>
        </div>

        {/* Order Information */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-600">
              📋
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                معلومات الطلب
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                البيانات الأساسية للخدمة
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem
              label="نوع الخدمة"
              value={order.serviceTypeName}
            />

            <InfoItem
              label="التخصص"
              value={order.specialty?.name}
            />

            <InfoItem
              label="عدد المرفقات"
              value={order.attachmentCount}
            />
          </div>
        </section>

        {/* Customer Information */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 border-b border-gray-100 pb-4">
            <h2 className="font-bold text-gray-800">
              بيانات العميل
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              معلومات صاحب الطلب
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoItem
              label="اسم العميل"
              value={order.customer?.name}
            />

            <InfoItem
              label="رقم الهاتف"
              value={order.customer?.phoneNumber}
            />
          </div>
        </section>

        {/* Address */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
              📍
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                عنوان الخدمة
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                موقع تنفيذ الخدمة
              </p>
            </div>
          </div>

          {order.address ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InfoItem
                label="المحافظة"
                value={order.address.governorate}
              />

              <InfoItem
                label="المدينة"
                value={order.address.city}
              />

              <InfoItem
                label="المنطقة"
                value={order.address.district}
              />

              <InfoItem
                label="الشارع"
                value={order.address.street}
              />
            </div>
          ) : (
            <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
              لا يوجد عنوان متاح
            </p>
          )}
        </section>

        {/* Problem Description */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg">
              📝
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                وصف المشكلة
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                تفاصيل المشكلة المطلوبة
              </p>
            </div>
          </div>

          <p className="rounded-xl bg-gray-50 p-5 text-sm leading-8 text-gray-700">
            {order.problemDescription || "لا يوجد وصف للمشكلة"}
          </p>
        </section>

        {/* Timeline */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg">
              🕒
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                سجل الطلب
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                تاريخ إنشاء وتحديث الطلب
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoItem
              label="تاريخ الإنشاء"
              value={formatDate(order.createdAtUtc)}
            />

            <InfoItem
              label="آخر تحديث"
              value={formatDate(order.updatedAtUtc)}
            />
          </div>
        </section>

        {/* Footer */}
        <div className="flex justify-end">
          <button
            onClick={() => navigate("/admin/orders")}
            className="rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            العودة إلى قائمة الطلبات
          </button>
        </div>
      </div>
    </div>
  );
}