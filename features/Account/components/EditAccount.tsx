import EditName from "./EditName";
import EditPhone from "./EditPhone";

export default function EditAccount() {
  return (
    <div className="space-y-5">
      <EditName />
      <EditPhone />
    </div>
  );
}