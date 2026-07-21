"use client";

import { LogOut, ShieldCheck, User, ShieldAlert, Activity, Settings, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { apiGet } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function Topbar() {
  const router = useRouter();
  const { officer, logout } = useAuth();
  
  // Live metrics state
  const [metrics, setMetrics] = useState({ activeCases: 0, riskAlerts: 0 });
  const [loading, setLoading] = useState(true);

  // Fetch metrics automatically when officer session exists
  useEffect(() => {
    async function loadMetrics() {
      if (!officer) return;
      try {
        const data = await apiGet<{ active_cases: number; risk_alerts: number }>("/api/officers/me/metrics");
        setMetrics({ activeCases: data.active_cases, riskAlerts: data.risk_alerts });
      } catch (error) {
        console.error("Failed to fetch officer metrics", error);
      } finally {
        setLoading(false);
      }
    }
    void loadMetrics();
  }, [officer]);

  const initials = officer?.name
    ? officer.name.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2)
    : "OP";

  return (
    <div className="grid-panel mb-6 flex flex-col gap-4 rounded-2xl p-5 md:flex-row md:items-center md:justify-between border border-border/50 bg-card/80 backdrop-blur-md">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-primary font-bold">Cyber Intelligence Command</p>
        <h1 className="text-2xl font-semibold tracking-tight">Console</h1>
      </div>

      <div className="flex items-center gap-4">
        <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 px-3 py-1 hidden lg:flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span className="text-[10px] uppercase font-bold tracking-wider">Secure</span>
        </Badge>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" className="relative h-12 w-12 rounded-full border border-border/50 hover:bg-accent">
              <Avatar className="h-full w-full">
                <AvatarFallback className="bg-primary/20 text-primary font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:max-w-[400px] bg-slate-950 border-l border-border/50 p-0 flex flex-col shadow-2xl">
            {/* Identity Header */}
            <div className="p-6 border-b border-border/50 bg-slate-900/50">
              <SheetHeader className="text-left">
                <div className="flex items-center gap-4 mb-4">
                  <Avatar className="h-14 w-14 border border-primary/30">
                    <AvatarFallback className="bg-primary text-primary-foreground font-bold">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="overflow-hidden">
                    <SheetTitle className="text-lg font-bold truncate">{officer?.name}</SheetTitle>
                    <p className="text-xs text-muted-foreground truncate">{officer?.email}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                   <div className="flex gap-2">
                    <Badge variant="secondary" className="text-[9px] uppercase font-bold tracking-tighter">
                      {officer?.role}
                    </Badge>
                   </div>
                   <div className="text-[10px] text-primary font-mono bg-primary/5 p-2 rounded border border-primary/10 leading-relaxed">
                     UNIT: {officer?.unit}
                   </div>
                </div>
              </SheetHeader>
            </div>

            {/* Content Area */}
            <div className="flex-grow p-6 space-y-8 overflow-y-auto">
              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Activity className="h-3 w-3" />
                  Live Operational Metrics
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-900 p-4 rounded-xl border border-border/50">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Active Cases</p>
                    <p className="text-xl font-bold flex items-center gap-2">
                      {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : String(metrics.activeCases).padStart(2, '0')}
                    </p>
                  </div>
                  <div className="bg-slate-900 p-4 rounded-xl border border-border/50">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Risk Alerts</p>
                    <p className="text-xl font-bold text-red-500 flex items-center gap-2">
                      {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : String(metrics.riskAlerts).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Settings className="h-3 w-3" />
                  Security Status
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-border/50">
                    <div className="flex items-center gap-3">
                      <ShieldAlert className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs font-medium">Auto-Triage</span>
                    </div>
                    <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-border/50">
                    <div className="flex items-center gap-3">
                      <User className="h-4 w-4 text-blue-500" />
                      <span className="text-xs font-medium">AES-256 Encryption</span>
                    </div>
                    <span className="text-[9px] font-bold text-emerald-500 uppercase">Active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Logout */}
            <div className="p-6 border-t border-border/50">
              <Button 
                variant="destructive" 
                className="w-full font-bold uppercase tracking-widest text-[10px] h-12"
                onClick={async () => {
                  await logout();
                  router.replace("/login");
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Terminate Session
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}