import { useState } from "react";
import AccountInfo from "../components/AccountInfo";
import EditAccount from "../components/EditAccount";

export default function AccountPage() {
  const [isEditing, setIsEditing] = useState(false);

  const role = localStorage.getItem("role");
  const isCustomer = role === "Customer";

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">حسابي</h1>

        {isCustomer && (
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="rounded-xl bg-[#0966C1] px-5 py-3 font-bold text-white"
          >
            {isEditing ? "رجوع" : "تعديل البيانات"}
          </button>
        )}
      </div>

      {isEditing && isCustomer ? <EditAccount /> : <AccountInfo />}
    </div>
  );
}