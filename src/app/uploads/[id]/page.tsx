import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import CourseView from "@/views/CourseView";

export default function UploadViewPage() {
  return (
    <ProtectedRoute>
      <CourseView />
    </ProtectedRoute>
  );
}
