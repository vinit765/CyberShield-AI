"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const router = useRouter();
  const { authenticated, ready } = useAuth();

  useEffect(() => {
    if (!ready) {
      return;
    }
    router.replace(authenticated ? "/dashboard" : "/login");
  }, [authenticated, ready, router]);

  return null;
}
