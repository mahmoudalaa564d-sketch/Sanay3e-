import { useState } from "react";
import { useAvailableRequests } from "../hooks/useArtisanOffers";
import AvailableRequestsTable from "../components/AvailableRequestsTable";
import CreateOfferModal from "../components/CreateOfferModal";

const AvailableRequestsPage = () => {
  const { data, isLoading, isError } = useAvailableRequests();

  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(
    null,
  );

  if (isLoading) {
    return <p className="text-center py-10">جاري تحميل الطلبات...</p>;
  }

  if (isError) {
    return (
      <p className="text-center text-red-500">
        حدث خطأ أثناء تحميل الطلبات
      </p>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">الطلبات المتاحة</h1>

      <AvailableRequestsTable
        requests={data ?? []}
        onAddOffer={setSelectedRequestId}
      />

      {selectedRequestId !== null && (
        <CreateOfferModal
          requestId={selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
        />
      )}
    </div>
  );
};

export default AvailableRequestsPage;