import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Upload from "@/views/Upload";

export default function UploadPage() {
  return (
    <ProtectedRoute allowedRoles={["instructor"]}>
      <Upload />
    </ProtectedRoute>
  );
}
