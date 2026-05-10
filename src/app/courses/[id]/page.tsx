import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import CourseView from "@/views/CourseView";

export default function CourseViewPage() {
  return (
    <ProtectedRoute>
      <CourseView />
    </ProtectedRoute>
  );
}
