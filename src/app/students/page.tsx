import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import NotFound from "@/views/NotFound";

export default function StudentsPage() {
  return (
    <ProtectedRoute allowedRoles={["instructor"]}>
      <NotFound />
    </ProtectedRoute>
  );
}
