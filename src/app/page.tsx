import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "@/views/Dashboard";

export default function HomePage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
