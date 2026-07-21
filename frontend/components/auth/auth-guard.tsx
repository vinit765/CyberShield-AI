"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth-context";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { authenticated, ready } = useAuth();

  useEffect(() => {
    if (ready && !authenticated) {
      router.replace("/login");
    }
  }, [authenticated, ready, router]);

  if (!ready || !authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="grid-panel rounded-2xl px-6 py-5 text-sm text-muted-foreground">
          Validating secure officer session...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
