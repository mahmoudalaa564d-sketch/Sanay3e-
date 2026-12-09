import { useState } from "react";
import { useAccount, useUpdateAccount } from "../hooks/useAccount";

export default function EditName() {
  const { data } = useAccount();
  const updateAccount = useUpdateAccount();

  const [fullName, setFullName] = useState("");

  if (!data) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(fullName===data.fullName){
        console.log("No changes made to the name.");
    }
        await updateAccount.mutateAsync({ fullName });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl bg-white p-5">
      <h3 className="font-bold">تعديل الاسم</h3>

      <input
        value={fullName || data.fullName}
        onChange={(e) => setFullName(e.target.value)}
        className="w-full rounded-xl border p-3"
      />

      <button
        disabled={updateAccount.isPending}
        className="rounded-xl bg-[#0966C1] px-5 py-2 text-white"
      >
        حفظ الاسم
      </button>
      <p className="text-sm text-gray-500">
        {updateAccount.data?.message}
      </p>
    </form>
  );
}