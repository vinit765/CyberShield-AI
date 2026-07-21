"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BadgeIndianRupee,
  Files,
  LayoutDashboard,
  Shield,
  Target,
} from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Operations Dashboard", icon: LayoutDashboard },
  { href: "/complaints", label: "Complaint Intake", icon: Files },
  { href: "/investigation", label: "Investigation Queue", icon: Target },
  { href: "/intelligence", label: "Cyber Intelligence", icon: AlertTriangle },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="grid-panel hidden min-h-screen w-[280px] flex-col rounded-none border-r lg:flex">
      <div className="border-b border-border px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent/25 p-2 text-accent-foreground">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-semibold">CyberShield AI</p>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Gujarat Cyber Crime Cell
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-5">
        <div className="space-y-2">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-surface hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-border px-6 py-5">
        <div className="rounded-2xl border border-border bg-[#091829] p-4">
          <div className="mb-2 flex items-center gap-2 text-warning">
            <BadgeIndianRupee className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">Mission Focus</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Prioritize critical fraud exposure, preserve digital evidence, and identify repeat phishing infrastructure.
          </p>
        </div>
      </div>
    </aside>
  );
}
