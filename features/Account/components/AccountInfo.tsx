import { useAccount } from "../hooks/useAccount";

export default function AccountInfo() {
  const { data, isLoading, isError } = useAccount();

  if (isLoading) return <p>جاري تحميل البيانات...</p>;
  if (isError) return <p>حدث خطأ أثناء تحميل البيانات</p>;

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="mb-5 text-xl font-bold">بيانات الحساب</h2>

      <div className="space-y-4">
        <div>
          <p className="text-sm text-gray-500">الاسم</p>
          <p className="font-semibold">{data?.fullName}</p>
        </div>

        <div>
          <p className="text-sm text-gray-500">رقم الهاتف</p>
          <p className="font-semibold">{data?.phoneNumber}</p>
        </div>

        <div>
          <p className="text-sm text-gray-500">نوع الحساب</p>
          <p className="font-semibold">{data?.role}</p>
        </div>
      </div>
    </div>
  );
}