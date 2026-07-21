"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { apiGet } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/dashboard/app-shell";
import { ChartShell } from "@/components/analytics/chart-shell";
import { RiskBadge } from "@/components/risk-badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/state";
import { formatCurrency } from "@/utils/format";
import type { AlertItem, DashboardOverview } from "@/utils/types";

const categoryColors = ["#215fb3", "#1d8f6f", "#d89b27", "#b54141", "#6b8fc4", "#8aa8cf"];

// Reusable tooltip style object for consistency across all charts
const tooltipStyles = {
  contentStyle: { backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "8px" },
  itemStyle: { color: "#f8fafc" },
  labelStyle: { color: "#94a3b8", fontWeight: "bold", marginBottom: "4px" }
};

export default function DashboardPage() {
  const { authenticated, ready } = useAuth();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const [overviewResponse, alertsResponse] = await Promise.all([
        apiGet<DashboardOverview>("/api/dashboard/overview"),
        apiGet<AlertItem[]>("/api/dashboard/recent-alerts"),
      ]);
      setOverview(overviewResponse);
      setAlerts(alertsResponse);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load the operations dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready || !authenticated) {
      return;
    }
    void loadDashboard();
  }, [authenticated, ready]);

  return (
    <AppShell>
      {loading ? (
        <LoadingState message="Loading operational dashboard..." />
      ) : error ? (
        <ErrorState title="Dashboard Unavailable" message={error} onRetry={() => void loadDashboard()} />
      ) : !overview ? (
        <ErrorState title="No Dashboard Data" message="No operational metrics were returned by the service." />
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {overview.metrics.map((metric) => (
              <StatCard key={metric.label} label={metric.label} value={metric.value} delta={metric.delta} />
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
            <ChartShell title="Complaint Trend" subtitle="Daily complaint volume across the current investigation queue.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overview.complaint_trend}>
                    <defs>
                      <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#215fb3" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#215fb3" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    {/* Applied tick fontSize to prevent text crowding */}
                    <XAxis dataKey="date" stroke="#aec0d7" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#aec0d7" allowDecimals={false} tick={{ fontSize: 12 }} />
                    {/* Applied global tooltip styles */}
                    <Tooltip {...tooltipStyles} />
                    <Area type="monotone" dataKey="count" stroke="#4f86d6" fill="url(#trendFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartShell>

            <ChartShell title="Scam Category Mix" subtitle="Classification output across registered complaints.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={overview.category_breakdown} dataKey="value" nameKey="name" innerRadius={65} outerRadius={95}>
                      {overview.category_breakdown.map((entry, index) => (
                        <Cell key={entry.name} fill={categoryColors[index % categoryColors.length]} />
                      ))}
                    </Pie>
                    {/* Applied global tooltip styles */}
                    <Tooltip {...tooltipStyles} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartShell>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
            <ChartShell title="Risk Distribution" subtitle="Priority segmentation for response and escalation planning.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.risk_distribution}>
                    {/* Forced all labels to render with interval={0} and reduced font size */}
                    <XAxis dataKey="name" stroke="#aec0d7" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis stroke="#aec0d7" allowDecimals={false} tick={{ fontSize: 12 }} />
                    {/* Applied global tooltip styles */}
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.05)" }} {...tooltipStyles} />
                    <Bar dataKey="value" fill="#b54141" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartShell>

            <Card>
              <CardHeader>
                <CardTitle>Recent Alerts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {alerts.map((alert) => (
                  <div key={alert.id} className="rounded-xl border border-border bg-[#091829] p-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <p className="font-medium">{alert.title}</p>
                      <RiskBadge level={alert.severity} />
                    </div>
                    <p className="text-sm text-muted-foreground">{alert.message}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      Ref: {alert.related_investigation_id}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          <section>
            <Card>
              <CardHeader>
                <CardTitle>High Priority Queue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {overview.high_priority_cases.map((caseItem) => (
                  <div key={caseItem.id} className="rounded-xl border border-border bg-[#091829] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <p className="font-semibold">{caseItem.investigation_id}</p>
                        <p className="text-sm text-muted-foreground">{caseItem.summary}</p>
                      </div>
                      <div className="space-y-2 text-sm">
                        <p>{caseItem.scam_category}</p>
                        <p>{formatCurrency(caseItem.fraud_amount)}</p>
                        <RiskBadge level={caseItem.risk_level} />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        </div>
      )}
    </AppShell>
  );
}