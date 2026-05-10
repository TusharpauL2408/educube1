import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Courses from "@/views/Courses";

export default function CoursesPage() {
  return (
    <ProtectedRoute>
      <Courses />
    </ProtectedRoute>
  );
}
