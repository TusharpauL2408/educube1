"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: Array<"learner" | "instructor">;
}

export function ProtectedRoute({
  children,
  allowedRoles = [],
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/signin");
      return;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role as any)) {
      router.replace("/");
      return;
    }

    setChecked(true);
  }, [isAuthenticated, user, allowedRoles, router]);

  if (!checked) {
    return null;
  }

  return <>{children}</>;
}
