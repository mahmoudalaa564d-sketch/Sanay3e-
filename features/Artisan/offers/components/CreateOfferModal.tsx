import { useState } from "react";
import { useArtisanOfferActions } from "../hooks/useArtisanOffers";
import type { CreateServiceOfferDto } from "../types/artisanOffers";

type Props = {
  requestId: number;
  onClose: () => void;
};

const CreateOfferModal = ({ requestId, onClose }: Props) => {
  const { submitOffer } = useArtisanOfferActions();

  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [estimatedArrivalMinutes, setEstimatedArrivalMinutes] =
    useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const dto: CreateServiceOfferDto = {
      price: Number(price),
      message: message || null,
      estimatedArrivalMinutes: estimatedArrivalMinutes
        ? Number(estimatedArrivalMinutes)
        : null,
    };

    submitOffer.mutate(
      {
        requestId,
        dto,
      },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6">

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">إضافة عرض جديد</h2>

          <button
            onClick={onClose}
            className="text-gray-500 hover:text-red-500"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Price */}
          <div>
            <label className="mb-2 block font-medium">
              سعر الخدمة (جنيه)
            </label>

            <input
              type="number"
              min="1"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="مثلاً 500"
              className="w-full rounded-lg border p-3 outline-none focus:border-blue-600"
            />
          </div>

          {/* Arrival Time */}
          <div>
            <label className="mb-2 block font-medium">
              الوقت المتوقع للوصول (بالدقائق)
            </label>

            <input
              type="number"
              min="1"
              max="10080"
              value={estimatedArrivalMinutes}
              onChange={(e) =>
                setEstimatedArrivalMinutes(e.target.value)
              }
              placeholder="مثلاً 30"
              className="w-full rounded-lg border p-3 outline-none focus:border-blue-600"
            />
          </div>

          {/* Message */}
          <div>
            <label className="mb-2 block font-medium">
              رسالة العرض
            </label>

            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب تفاصيل العرض..."
              className="w-full resize-none rounded-lg border p-3 outline-none focus:border-blue-600"
            />
          </div>

          {submitOffer.isError && (
            <p className="text-sm text-red-500">
              حدث خطأ أثناء إرسال العرض.
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={submitOffer.isPending}
              className="flex-1 rounded-lg bg-blue-600 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitOffer.isPending
                ? "جاري إرسال العرض..."
                : "إرسال العرض"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-5 py-3"
            >
              إلغاء
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default CreateOfferModal;