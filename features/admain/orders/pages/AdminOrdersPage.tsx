import { useState } from "react";
import { useAdminOrders } from "../hooks/useAdminOrders";
import { useNavigate } from "react-router";

export default function AdminOrdersPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Search button
  const handleSearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  // Status filter
  const handleStatusChange = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  const { data, isLoading, isError, isFetching } = useAdminOrders({
    search,
    status,
    page,
    pageSize,
  });

  const orders = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const totalCount = data?.totalCount ?? 0;

  const getStatusName = (value: string) => {
    switch (value) {
      case "PendingOffers":
        return "في انتظار العروض";
      case "AwaitingPayment":
        return "في انتظار الدفع";
      case "Completed":
        return "مكتمل";
      case "Cancelled":
        return "ملغي";
      default:
        return value;
    }
  };

  const getStatusStyle = (value: string) => {
    switch (value) {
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

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-gray-800">
            إدارة الطلبات
          </h1>
          <p className="text-sm text-gray-500">
            متابعة وإدارة جميع طلبات الخدمات
          </p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">إجمالي الطلبات</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-800">
              {totalCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">الطلبات في الصفحة الحالية</p>
            <h2 className="mt-2 text-3xl font-bold text-blue-600">
              {orders.length}
            </h2>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold text-gray-800">
            البحث والتصفية
          </h2>

          <div className="flex flex-col gap-3 md:flex-row">
            {/* Search */}
            <div className="flex flex-1 gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearch();
                }}
                placeholder="ابحث برقم الطلب أو اسم العميل..."
                className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                onClick={handleSearch}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                بحث
              </button>
            </div>

            {/* Status */}
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">كل الحالات</option>
              <option value="PendingOffers">في انتظار العروض</option>
              <option value="AwaitingPayment">في انتظار الدفع</option>
              <option value="Completed">مكتمل</option>
              <option value="Cancelled">ملغي</option>
            </select>
          </div>
        </div>

        {/* Orders */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-800">
              قائمة الطلبات
            </h2>

            {isFetching && !isLoading && (
              <span className="text-xs text-blue-600">
                جاري تحديث البيانات...
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <p className="text-gray-500">جاري تحميل الطلبات...</p>
            </div>
          ) : isError ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <p className="font-semibold text-red-500">
                حدث خطأ أثناء تحميل الطلبات
              </p>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <p className="font-semibold text-gray-600">
                لا توجد طلبات
              </p>
              <p className="mt-2 text-sm text-gray-400">
                جرب تغيير كلمات البحث أو الفلاتر
              </p>
            </div>
          ) : (
            orders.map((order: any) => (
              <div
                key={order.orderId}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                {/* Order Header */}
                <div className="flex flex-col justify-between gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs text-gray-400">رقم الطلب</p>
                    <h3 className="mt-1 font-bold text-gray-800">
                      {order.requestNumber}
                    </h3>
                  </div>

                  <span
                    className={`w-fit rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                      order.status
                    )}`}
                  >
                    {getStatusName(order.status)}
                  </span>
                </div>

                {/* Order Details */}
                <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-400">العميل</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {order.customer?.name || "غير متوفر"}
                    </p>
                    <p className="mt-1 text-sm text-gray-500" dir="ltr">
                      {order.customer?.phoneNumber || "غير متوفر"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">التخصص</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {order.specialty?.name || "غير محدد"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">نوع الخدمة</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {order.serviceTypeName || "غير محدد"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">المحافظة</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {order.address?.governorate || "غير متوفر"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">المدينة / المنطقة</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {order.address?.city || "غير متوفر"}
                      {order.address?.district &&
                        ` - ${order.address.district}`}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">تاريخ الطلب</p>
                    <p className="mt-1 font-semibold text-gray-700">
                      {formatDate(order.createdAtUtc)}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {order.problemDescription && (
                  <div className="mb-5 rounded-xl bg-gray-50 p-4">
                    <p className="mb-2 text-xs font-semibold text-gray-500">
                      وصف المشكلة
                    </p>
                    <p className="text-sm leading-7 text-gray-700">
                      {order.problemDescription}
                    </p>
                  </div>
                )}

                {/* Footer */}
                <div className="flex justify-end border-t border-gray-100 pt-4">
                  <button
                    onClick={() =>
                      navigate(`/admin/orders/${order.orderId}`)
                    }
                    className="rounded-xl bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
                  >
                    عرض التفاصيل
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {!isLoading && !isError && orders.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row">
            {/* Page Size */}
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span>عدد الطلبات:</span>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 outline-none focus:border-blue-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            {/* Page Info */}
            <p className="text-sm text-gray-500">
              صفحة {data?.page ?? page} من {totalPages}
            </p>

            {/* Buttons */}
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((prev) => prev - 1)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                السابق
              </button>

              <button
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}