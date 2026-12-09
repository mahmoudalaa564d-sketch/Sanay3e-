import { useState } from "react";
import {
  useRequestPhoneChange,
  useVerifyPhoneChange,
} from "../hooks/useAccount";

export default function EditPhone() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);

  const requestPhone = useRequestPhoneChange();
  const verifyPhone = useVerifyPhoneChange();

  const handleRequest = async () => {
    await requestPhone.mutateAsync({ newPhoneNumber: phone });
    setSent(true);
  };

  const handleVerify = async () => {
    await verifyPhone.mutateAsync({ code });
  };

  return (
    <div className="space-y-3 rounded-xl bg-white p-5">
      <h3 className="font-bold">تغيير رقم الهاتف</h3>

      {!sent ? (
        <>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="رقم الهاتف الجديد"
            className="w-full rounded-xl border p-3"
          />

          <button
            onClick={handleRequest}
            disabled={requestPhone.isPending}
            className="rounded-xl bg-[#0966C1] px-5 py-2 text-white"
          >
            إرسال كود التحقق
          </button>
        </>
      ) : (
        <>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="كود التحقق"
            className="w-full rounded-xl border p-3"
          />

          <button
            onClick={handleVerify}
            disabled={verifyPhone.isPending}
            className="rounded-xl bg-[#0966C1] px-5 py-2 text-white"
          >
            تأكيد الرقم
          </button>
        </>
      )}
    </div>
  );
}