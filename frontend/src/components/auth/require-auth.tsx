"use client";

import type { PropsWithChildren } from "react";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { LoadingScreen } from "@/components/ui/loading-screen";

export function RequireAuth({ children }: PropsWithChildren) {
  const { isReady } = useAuthGuard();

  if (!isReady) {
    return <LoadingScreen label="Checking session" />;
  }

  return <>{children}</>;
}
