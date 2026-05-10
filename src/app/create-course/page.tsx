import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import CreateCourse from "@/views/CreateCourse";

export default function CreateCoursePage() {
  return (
    <ProtectedRoute allowedRoles={["instructor"]}>
      <CreateCourse />
    </ProtectedRoute>
  );
}
