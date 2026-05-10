import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import InstructorDashboard from "@/views/InstructorDashboard";

export default function InstructorDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["instructor"]}>
      <InstructorDashboard />
    </ProtectedRoute>
  );
}
