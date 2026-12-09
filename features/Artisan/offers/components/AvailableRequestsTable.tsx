import { useState } from "react";

type Props = {
  requests: any[];
  onAddOffer: (requestId: number) => void;
};

const AvailableRequestsTable = ({ requests, onAddOffer }: Props) => {
  const [expandedRequestId, setExpandedRequestId] = useState<number | null>(
    null
  );

  const toggleDetails = (id: number) => {
    setExpandedRequestId((prev) => (prev === id ? null : id));
  };

  if (requests.length === 0) {
    return (
      <p className="text-center py-10 text-gray-500">
        لا توجد طلبات متاحة حاليًا.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {requests.map((request) => {
        const isExpanded = expandedRequestId === request.id;

        return (
          <div
            key={request.id}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
          >
            {/* Basic Information */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm text-gray-500">
                  رقم الطلب: {request.requestNumber}
                </p>

                <h3 className="text-lg font-bold text-gray-800">
                  {request.specialtyName} - {request.serviceTypeName}
                </h3>

                <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                  <span>📍 {request.governorate}</span>
                  <span>{request.city}</span>
                </div>
              </div>

              <button
                onClick={() => toggleDetails(request.id)}
                className="border border-blue-600 text-blue-600 px-5 py-2 rounded-lg hover:bg-blue-50 transition"
              >
                {isExpanded ? "إخفاء التفاصيل ▲" : "عرض التفاصيل ▼"}
              </button>
            </div>

            {/* Additional Details */}
            {isExpanded && (
              <div className="mt-5 pt-5 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      وصف المشكلة
                    </p>
                    <p className="text-gray-800">
                      {request.problemDescription || "لا يوجد وصف"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      ملاحظات إضافية
                    </p>
                    <p className="text-gray-800">
                      {request.additionalNotes || "لا توجد ملاحظات"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      المنطقة
                    </p>
                    <p className="text-gray-800">
                      {request.district || "غير محدد"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      موعد التنفيذ
                    </p>
                    <p className="text-gray-800">
                      {request.isAsSoonAsPossible
                        ? "في أقرب وقت ممكن"
                        : request.scheduledAtUtc
                          ? new Date(request.scheduledAtUtc).toLocaleString("ar-EG")
                          : "غير محدد"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      المرفقات
                    </p>
                    <p className="text-gray-800">
                      {request.hasAttachments ? "متوفرة" : "لا توجد"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      تاريخ إنشاء الطلب
                    </p>
                    <p className="text-gray-800">
                      {new Date(request.createdAtUtc).toLocaleString("ar-EG")}
                    </p>
                  </div>
                </div>

                {/* Add Offer */}
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => onAddOffer(request.id)}
                    className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition"
                  >
                    إضافة عرض
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default AvailableRequestsTable;