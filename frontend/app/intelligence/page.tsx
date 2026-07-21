"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { apiGet } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/dashboard/app-shell";
import { ChartShell } from "@/components/analytics/chart-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/state";
import { formatCurrency } from "@/utils/format";
import type { IntelligenceSummary } from "@/utils/types";

// Import the new AI Case Analyzer component
import { CaseAnalyzer } from "@/components/case-analyzer";

export default function IntelligencePage() {
  const { authenticated, ready } = useAuth();
  const [summary, setSummary] = useState<IntelligenceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadSummary() {
    setLoading(true);
    setError(null);
    try {
      const response = await apiGet<IntelligenceSummary>("/api/intelligence/summary");
      setSummary(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load the intelligence summary.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready || !authenticated) {
      return;
    }
    void loadSummary();
  }, [authenticated, ready]);

  return (
    <AppShell>
      {loading ? (
        <LoadingState message="Loading cyber intelligence summary..." />
      ) : error ? (
        <ErrorState title="Cyber Intelligence Unavailable" message={error} onRetry={() => void loadSummary()} />
      ) : !summary ? (
        <ErrorState title="No Intelligence Data" message="No intelligence summary was returned by the service." />
      ) : (
        <div className="space-y-6">
          
          {/* --- NEW AI FIELD NOTE ANALYZER SECTION --- */}
          <section>
            <CaseAnalyzer />
          </section>
          {/* ------------------------------------------ */}

          <section className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Dominant Scam Pattern</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{summary.most_common_scam}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Highest occurring category across the current complaint queue.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Top Phishing Domain</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{summary.top_phishing_domains[0]?.domain || "N/A"}</p>
                <p className="mt-2 text-sm text-muted-foreground">Most frequently observed suspicious domain in active records.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Fraud Exposure Cluster</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">
                  {formatCurrency(summary.fraud_trends.reduce((sum, item) => sum + item.amount, 0))}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Aggregate reported loss represented in current complaint intelligence.
                </p>
              </CardContent>
            </Card>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.15fr,0.85fr]">
            <ChartShell title="District Heat Profile" subtitle="Operational hotspot view using district complaint counts.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.district_heatmap}>
                    {/* Fixed XAxis to force all labels to render and reduced font size to fit */}
                    <XAxis 
                      dataKey="district" 
                      stroke="#aec0d7" 
                      tick={{ fontSize: 12 }} 
                      interval={0} 
                    />
                    <YAxis stroke="#aec0d7" allowDecimals={false} />
                    {/* Added styles to the Tooltip to make text dark and readable against the white background */}
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "8px" }}
                      itemStyle={{ color: "#f8fafc" }}
                      labelStyle={{ color: "#94a3b8", fontWeight: "bold", marginBottom: "4px" }}
                    />
                    <Bar dataKey="count" fill="#215fb3" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartShell>

            <Card>
              <CardHeader>
                <CardTitle>Top Phishing Domains</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {summary.top_phishing_domains.map((domain) => (
                  <div key={domain.domain} className="flex items-center justify-between rounded-xl border border-border bg-[#091829] px-4 py-3">
                    <span className="text-sm">{domain.domain}</span>
                    <span className="text-sm text-muted-foreground">{domain.count} hits</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
            <ChartShell title="Fraud Trend by Scam Type" subtitle="Financial exposure mapped against classified scam categories.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.fraud_trends} layout="vertical" margin={{ left: 30 }}>
                    <XAxis type="number" stroke="#aec0d7" />
                    <YAxis dataKey="name" type="category" stroke="#aec0d7" width={120} tick={{ fontSize: 12 }} />
                    {/* Applied the same dark theme Tooltip fix here for consistency */}
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "8px" }}
                      itemStyle={{ color: "#f8fafc" }}
                      labelStyle={{ color: "#94a3b8", fontWeight: "bold", marginBottom: "4px" }}
                    />
                    <Bar dataKey="amount" fill="#1d8f6f" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartShell>

            <Card>
              <CardHeader>
                <CardTitle>Repeated Scam Pattern Signals</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {summary.repeated_patterns.map((pattern) => (
                  <div key={pattern.investigation_id} className="rounded-xl border border-border bg-[#091829] p-4">
                    <p className="font-medium">{pattern.investigation_id}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{pattern.category}</p>
                    <p className="mt-3 text-sm text-muted-foreground">{pattern.reference_pattern}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Similarity score {pattern.pattern_score}
                    </p>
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