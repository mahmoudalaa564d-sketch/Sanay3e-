import { useParams, useNavigate } from "react-router";
import {
  useAdminUserDetails,
  useUpdateAdminUserStatus,
} from "../hooks/useAdminUsers";

export default function AdminUserDetailsPage() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const id = Number(userId);

  const { data: user, isLoading, isError } = useAdminUserDetails(id);
  const updateStatus = useUpdateAdminUserStatus();

const handleStatusChange = async () => {
  try {
    await updateStatus.mutateAsync({
      id,
      status: user.accountStatus === "Active" ? "Suspended" : "Active",
    });

    window.location.reload();
  } catch (error) {
    console.error("Update failed:", error);
  }
};

  if (isLoading)
    return (
      <div className="p-10 text-center text-gray-500">
        جاري تحميل بيانات المستخدم...
      </div>
    );

  if (isError || !user)
    return (
      <div className="p-10 text-center text-red-600">
        لم يتم العثور على المستخدم
      </div>
    );

  const getStatusStyle = () => {
    switch (user.accountStatus) {
      case "Active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";

      case "Suspended":
        return "bg-red-50 text-red-700 border-red-200";

      case "PendingVerification":
        return "bg-amber-50 text-amber-700 border-amber-200";

      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getStatusName = () => {
    switch (user.accountStatus) {
      case "Active":
        return "نشط";

      case "Suspended":
        return "موقوف";

      case "PendingVerification":
        return "انتظار التحقق";

      default:
        return user.accountStatus;
    }
  };

  const getRoleName = () => {
    return user.role === "Customer" ? "عميل" : "مقدم خدمة";
  };

  return (
    <div dir="rtl" className="min-h-screen space-y-7 bg-gray-50 p-5 md:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            تفاصيل المستخدم
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            عرض وإدارة بيانات المستخدم رقم #{user.userId}
          </p>
        </div>

        <button
          onClick={() => navigate(-1)}
          className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
        >
          ← العودة للمستخدمين
        </button>
      </div>

      {/* User Profile */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-700">
            {user.fullName?.charAt(0) || "؟"}
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-800">
              {user.fullName}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {getRoleName()} • رقم المستخدم #{user.userId}
            </p>
          </div>

          <span
            className={`w-fit rounded-full border px-4 py-2 text-sm font-semibold ${getStatusStyle()}`}
          >
            {getStatusName()}
          </span>

        </div>
      </div>

      {/* Personal Information */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-8 w-1 rounded-full bg-blue-600"></div>

          <h2 className="text-lg font-bold text-gray-800">
            المعلومات الشخصية
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          <div>
            <p className="mb-2 text-sm text-gray-400">الاسم بالكامل</p>
            <p className="font-semibold text-gray-800">
              {user.fullName || "—"}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">رقم الهاتف</p>
            <p dir="ltr" className="w-fit font-semibold text-gray-800">
              {user.phoneNumber || "—"}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">البريد الإلكتروني</p>
            <p className="font-semibold text-gray-800">
              {user.email || "غير متوفر"}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">نوع المستخدم</p>
            <p className="font-semibold text-gray-800">
              {getRoleName()}
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">تاريخ إنشاء الحساب</p>
            <p className="font-semibold text-gray-800">
              {user.createdAtUtc
                ? new Date(user.createdAtUtc).toLocaleDateString("ar-EG")
                : "—"}
            </p>
          </div>

        </div>
      </div>

      {/* Account Information */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-8 w-1 rounded-full bg-blue-600"></div>

          <h2 className="text-lg font-bold text-gray-800">
            معلومات الحساب والتحقق
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          <div>
            <p className="mb-2 text-sm text-gray-400">حالة الحساب</p>

            <span
              className={`inline-block rounded-full border px-3 py-1.5 text-sm font-semibold ${getStatusStyle()}`}
            >
              {getStatusName()}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">
              التحقق من البريد الإلكتروني
            </p>

            <span
              className={`font-semibold ${
                user.isEmailVerified
                  ? "text-emerald-600"
                  : "text-red-500"
              }`}
            >
              {user.isEmailVerified ? "تم التحقق ✓" : "لم يتم التحقق"}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-400">
              التحقق من رقم الهاتف
            </p>

            <span
              className={`font-semibold ${
                user.isPhoneVerified
                  ? "text-emerald-600"
                  : "text-red-500"
              }`}
            >
              {user.isPhoneVerified ? "تم التحقق ✓" : "لم يتم التحقق"}
            </span>
          </div>

          {user.role === "Artisan" && (
            <div>
              <p className="mb-2 text-sm text-gray-400">
                حالة اعتماد مقدم الخدمة
              </p>

              <p className="font-semibold text-gray-800">
                {user.artisanApprovalStatus || "—"}
              </p>
            </div>
          )}

        </div>
      </div>

      {/* Account Actions */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-800">
            إدارة الحساب
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            يمكنك التحكم في حالة حساب المستخدم
          </p>
        </div>

        {user.accountStatus === "PendingVerification" ? (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            لا يمكن تفعيل أو إيقاف الحساب أثناء انتظار التحقق.
          </div>
        ) : (
          <button
            onClick={handleStatusChange}
            disabled={updateStatus.isPending}
            className={`rounded-xl px-6 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              user.accountStatus === "Active"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {updateStatus.isPending
              ? "جاري تحديث الحساب..."
              : user.accountStatus === "Active"
                ? "إيقاف الحساب"
                : "تفعيل الحساب"}
          </button>
        )}
      </div>

    </div>
  );
}