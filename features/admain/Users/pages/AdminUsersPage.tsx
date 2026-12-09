import { useState } from "react";
import { useNavigate } from "react-router";
import {
  useAdminUsers,
  useUpdateAdminUserStatus,
} from "../hooks/useAdminUsers";

export default function AdminUsersPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isError, isFetching } = useAdminUsers({
    search,
    role,
    status,
    page,
    pageSize,
  });

  const updateStatus = useUpdateAdminUserStatus();
  const users = data?.items ?? [];

  const handleStatusChange = (id: number, newStatus: string) => {
    updateStatus.mutate({ id, status: newStatus });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Suspended":
        return "bg-red-50 text-red-700 border-red-200";
      case "PendingVerification":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-gray-50 text-gray-600 border-gray-200";
    }
  };

  const getStatusName = (status: string) => {
    switch (status) {
      case "Active":
        return "نشط";
      case "Suspended":
        return "موقوف";
      case "PendingVerification":
        return "انتظار التحقق";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 text-center text-gray-500">
        جاري تحميل المستخدمين...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-10 text-center text-red-600">
        حدث خطأ أثناء تحميل المستخدمين
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen space-y-7 bg-gray-50 p-5 md:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            إدارة المستخدمين
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            متابعة وإدارة حسابات العملاء ومقدمي الخدمات
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          إجمالي المستخدمين: {data?.totalCount ?? 0}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">المستخدمون النشطون</p>
          <h2 className="mt-2 text-3xl font-bold text-emerald-600">
            {users.filter((u: any) => u.accountStatus === "Active").length}
          </h2>
        </div>

        <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">المستخدمون الموقوفون</p>
          <h2 className="mt-2 text-3xl font-bold text-red-600">
            {users.filter((u: any) => u.accountStatus === "Suspended").length}
          </h2>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">في انتظار التحقق</p>
          <h2 className="mt-2 text-3xl font-bold text-amber-600">
            {users.filter(
              (u: any) => u.accountStatus === "PendingVerification"
            ).length}
          </h2>
        </div>

      </div>

      {/* Filters */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-bold text-gray-800">
          البحث والتصفية
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

          {/* Search */}
          <div>
            <label className="mb-2 block text-sm text-gray-600">
              البحث عن مستخدم
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="الاسم أو رقم الهاتف..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setSearch(searchInput);
                    setPage(1);
                  }
                }}
                className="w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
              />

              <button
                onClick={() => {
                  setSearch(searchInput);
                  setPage(1);
                }}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                بحث
              </button>
            </div>
          </div>

          {/* Role Filter */}
          <div>
            <label className="mb-2 block text-sm text-gray-600">
              نوع المستخدم
            </label>

            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">كل المستخدمين</option>
              <option value="Customer">العملاء</option>
              <option value="Artisan">مقدمو الخدمات</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="mb-2 block text-sm text-gray-600">
              حالة الحساب
            </label>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">كل الحالات</option>
              <option value="Active">نشط</option>
              <option value="Suspended">موقوف</option>
              <option value="PendingVerification">انتظار التحقق</option>
            </select>
          </div>

        </div>
      </div>

      {/* Users List */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">
            قائمة المستخدمين
          </h2>

          <span className="text-sm text-gray-500">
            {users.length} مستخدم في الصفحة
          </span>
        </div>

        {users.length === 0 ? (
          <div className="rounded-2xl border bg-white p-12 text-center shadow-sm">
            <p className="font-medium text-gray-700">
              لا يوجد مستخدمون
            </p>
            <p className="mt-1 text-sm text-gray-400">
              جرب تغيير كلمات البحث أو الفلاتر
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            {users.map((user: any) => (
              <div
                key={user.userId}
                className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
              >

                {/* User Header */}
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-700">
                    {user.fullName?.charAt(0) || "؟"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-bold text-gray-800">
                      {user.fullName}
                    </h3>
                    <p className="text-xs text-gray-400">
                      رقم المستخدم: #{user.userId}
                    </p>
                  </div>

                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {user.role === "Customer" ? "عميل" : "مقدم خدمة"}
                  </span>
                </div>

                {/* User Information */}
                <div className="space-y-3 rounded-xl bg-gray-50 p-4 text-sm">

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500">رقم الهاتف</span>
                    <span dir="ltr" className="font-medium text-gray-700">
                      {user.phoneNumber || "—"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500">
                      البريد الإلكتروني
                    </span>
                    <span className="max-w-[60%] truncate font-medium text-gray-700">
                      {user.email || "غير متوفر"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500">حالة الحساب</span>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                        user.accountStatus
                      )}`}
                    >
                      {getStatusName(user.accountStatus)}
                    </span>
                  </div>

                  {user.role === "Artisan" && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-gray-500">
                        حالة التوثيق
                      </span>
                      <span className="font-medium text-gray-700">
                        {user.artisanApprovalStatus || "—"}
                      </span>
                    </div>
                  )}

                </div>

                {/* Actions */}
                <div className="mt-5 flex gap-2">

                  <button
                    onClick={() =>
                      navigate(`/admin/users/${user.userId}`)
                    }
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    عرض التفاصيل
                  </button>

                  {user.accountStatus !== "PendingVerification" && (
                    <button
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        handleStatusChange(
                          user.userId,
                          user.accountStatus === "Active"
                            ? "Suspended"
                            : "Active"
                        )
                      }
                      className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
                        user.accountStatus === "Active"
                          ? "border-red-200 text-red-600 hover:bg-red-50"
                          : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                      }`}
                    >
                      {updateStatus.isPending
                        ? "جاري التحديث..."
                        : user.accountStatus === "Active"
                          ? "إيقاف"
                          : "تفعيل"}
                    </button>
                  )}

                </div>

              </div>
            ))}

          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-xl border bg-white p-4 sm:flex-row">

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>عدد المستخدمين في الصفحة:</span>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 outline-none focus:border-blue-500"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex items-center gap-4 text-sm">

          <button
            disabled={page === 1 || isFetching}
            onClick={() => setPage((prev) => prev - 1)}
            className="rounded-lg border px-4 py-2 font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            السابق
          </button>

          <span className="text-gray-600">
            الصفحة{" "}
            <span className="font-bold text-blue-600">
              {data?.page ?? page}
            </span>
            {" "}من{" "}
            <span className="font-bold text-gray-800">
              {data?.totalPages ?? 1}
            </span>
          </span>

          <button
            disabled={page >= (data?.totalPages ?? 1) || isFetching}
            onClick={() => setPage((prev) => prev + 1)}
            className="rounded-lg border px-4 py-2 font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            التالي
          </button>

        </div>
      </div>

    </div>
  );
}