"use client";

import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth/auth-guard";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      {/* 1. Lock the outer container to exactly the screen height and hide the body scrollbar */}
      <div className="flex h-screen w-full overflow-hidden">
        
        {/* Sidebar stays frozen on the left */}
        <Sidebar />
        
        {/* 2. Wrap the right side in a column layout */}
        <div className="flex flex-1 flex-col overflow-hidden">
          
          {/* Topbar stays frozen at the top */}
          <Topbar />
          
          {/* 3. Let ONLY this specific content area scroll independently */}
          <main className="flex-1 overflow-y-auto px-4 py-4 md:px-8 md:py-6">
            {children}
          </main>
          
        </div>
      </div>
    </AuthGuard>
  );
}