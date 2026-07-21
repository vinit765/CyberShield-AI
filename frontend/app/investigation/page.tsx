"use client";

// NEW: Import jsPDF
import { jsPDF } from "jspdf";
import Link from "next/link";
// NEW: Added X icon for the modal close button
import { Download, FileText, Image as ImageIcon, X } from "lucide-react"; 
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { apiGet, apiUrl, fileUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { AppShell } from "@/components/dashboard/app-shell";
import { ComplaintTable } from "@/components/investigation/complaint-table";
import { InvestigationTimeline } from "@/components/investigation/timeline";
import { RiskBadge } from "@/components/risk-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/state";
import { formatCurrency, formatDate, formatPercent } from "@/utils/format";
import type { Complaint } from "@/utils/types";
import { StatusMenu } from "@/components/investigation/status-menu";

export default function InvestigationPage() {
  const { authenticated, ready } = useAuth();
  const searchParams = useSearchParams();
  const caseId = searchParams.get("case");
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [detail, setDetail] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // --- NEW: State for the Image Lightbox ---
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  async function loadInvestigation(selectedCaseId?: string | null) {
    setLoading(true);
    setError(null);
    try {
      const list = await apiGet<Complaint[]>("/api/complaints");
      setComplaints(list);

      const resolvedCaseId = selectedCaseId ?? String(list[0]?.id ?? "");
      if (resolvedCaseId) {
        const response = await apiGet<Complaint>(`/api/complaints/${resolvedCaseId}`);
        setDetail(response);
      } else {
        setDetail(null);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load the investigation queue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready || !authenticated) {
      return;
    }
    void loadInvestigation(caseId);
  }, [authenticated, caseId, ready]);

  const selected = useMemo(() => detail, [detail]);

  // --- PDF Export Function ---
  const handleExportPDF = () => {
    if (!selected) return;

    const doc = new jsPDF();
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxLineWidth = pageWidth - margin * 2;
    let yPos = 20;

    // 1. Header Title
    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text("CYBER CRIME INVESTIGATION REPORT", pageWidth / 2, yPos, { align: "center" });
    yPos += 15;

    // 2. Case Demographics & Metadata
    doc.setFontSize(12);
    doc.setFont("times", "bold");
    doc.text(`Case ID: ${selected.investigation_id}`, margin, yPos);
    yPos += 7;
    
    doc.setFont("times", "normal");
    doc.text(`Complainant Name: ${selected.citizen_name}`, margin, yPos);
    yPos += 7;
    doc.text(`Jurisdiction/Location: ${selected.location}`, margin, yPos);
    yPos += 7;
    doc.text(`Date Logged: ${formatDate(selected.created_at)}`, margin, yPos);
    yPos += 7;
    doc.text(`Current Status: ${selected.status.toUpperCase()}`, margin, yPos);
    yPos += 10;

    // 3. Risk & Financial Metrics
    doc.setFont("times", "bold");
    doc.text("Risk & Financial Assessment:", margin, yPos);
    yPos += 7;
    
    doc.setFont("times", "normal");
    const safeCurrency = formatCurrency(selected.fraud_amount).replace("₹", "Rs. ");
    doc.text(`Reported Financial Loss: ${safeCurrency}`, margin, yPos);
    yPos += 7;
    doc.text(`System Threat Score: ${selected.threat_score}/100 (Level: ${selected.risk_level})`, margin, yPos);
    yPos += 7;
    doc.text(`Phishing Probability: ${formatPercent(selected.phishing_probability)}`, margin, yPos);
    yPos += 10;

    // 4. Officer Summary (With text wrapping)
    doc.setFont("times", "bold");
    doc.text("Officer Summary:", margin, yPos);
    yPos += 7;
    
    doc.setFont("times", "normal");
    const summaryLines = doc.splitTextToSize(selected.summary || "No summary provided.", maxLineWidth);
    summaryLines.forEach((line: string) => {
      if (yPos > 280) { doc.addPage(); yPos = 20; }
      doc.text(line, margin, yPos);
      yPos += 7;
    });
    yPos += 5;

    // 5. AI Intelligence Insights (With text wrapping)
    if (yPos > 240) { doc.addPage(); yPos = 20; } 
    doc.setFont("times", "bold");
    doc.text("AI Intelligence & Evidence Insights:", margin, yPos);
    yPos += 7;
    
    doc.setFont("times", "normal");
    doc.text(`Scam Category: ${selected.scam_category}`, margin, yPos);
    yPos += 7;
    doc.text(`Assigned IO: ${selected.assigned_officer}`, margin, yPos);
    yPos += 7;
    
    // Wrap Indicator Keywords
    const indicators = selected.suspicious_keywords_json?.join(", ") || "None detected";
    const indicatorLines = doc.splitTextToSize(`Suspicious Indicators: ${indicators}`, maxLineWidth);
    indicatorLines.forEach((line: string) => {
        if (yPos > 280) { doc.addPage(); yPos = 20; }
        doc.text(line, margin, yPos);
        yPos += 7;
    });

    // Wrap URL Heuristics
    const heuristics = selected.ai_insights_json?.phishing.indicators.join(", ") || "No indicators";
    const heuristicLines = doc.splitTextToSize(`URL Heuristics: ${heuristics}`, maxLineWidth);
    heuristicLines.forEach((line: string) => {
        if (yPos > 280) { doc.addPage(); yPos = 20; }
        doc.text(line, margin, yPos);
        yPos += 7;
    });

    // Trigger Download
    doc.save(`CyberShield_Report_${selected.investigation_id}.pdf`);
  };

  return (
    <>
      <AppShell>
        {loading ? (
          <LoadingState message="Loading investigation queue..." />
        ) : error ? (
          <ErrorState title="Investigation Queue Unavailable" message={error} onRetry={() => void loadInvestigation(caseId)} />
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Investigation Queue</CardTitle>
              </CardHeader>
              <CardContent>
                {complaints.length ? (
                  <ComplaintTable complaints={complaints} />
                ) : (
                  <div className="text-sm text-muted-foreground">No investigations are currently available.</div>
                )}
              </CardContent>
            </Card>

            {selected ? (
              <div className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
                <Card>
                  <CardHeader>
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <CardTitle>{selected.investigation_id}</CardTitle>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {selected.citizen_name} | {selected.location} | {formatDate(selected.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusMenu 
                          complaintId={selected.id} 
                          initialStatus={selected.status} 
                        />
                        <RiskBadge level={selected.risk_level} />
                        
                        <button
                          onClick={handleExportPDF}
                          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
                        >
                          <Download className="h-4 w-4" />
                          Export Report
                        </button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="rounded-xl border border-border bg-[#091829] p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Reported Loss</p>
                        <p className="mt-2 text-xl font-semibold">{formatCurrency(selected.fraud_amount)}</p>
                      </div>
                      <div className="rounded-xl border border-border bg-[#091829] p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Phishing Probability</p>
                        <p className="mt-2 text-xl font-semibold">{formatPercent(selected.phishing_probability)}</p>
                      </div>
                      <div className="rounded-xl border border-border bg-[#091829] p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Threat Score</p>
                        <p className="mt-2 text-xl font-semibold">{selected.threat_score}/100</p>
                      </div>
                    </div>

                    <div>
                      <p className="mb-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">Officer Summary</p>
                      <div className="rounded-xl border border-border bg-[#091829] p-4 text-sm text-muted-foreground">
                        {selected.summary}
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-border bg-[#091829] p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <FileText className="h-4 w-4 text-accent-foreground" />
                          <p className="text-sm font-semibold">AI Insights</p>
                        </div>
                        <div className="space-y-3 text-sm text-muted-foreground">
                          <p>Category: {selected.scam_category}</p>
                          <p>Assigned Officer: {selected.assigned_officer}</p>
                          <p>Indicators: {selected.suspicious_keywords_json?.join(", ") || "None detected"}</p>
                          <p>
                            URL Heuristics: {selected.ai_insights_json?.phishing.indicators.join(", ") || "No indicators"}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-border bg-[#091829] p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <ImageIcon className="h-4 w-4 text-accent-foreground" />
                          <p className="text-sm font-semibold">Evidence Preview</p>
                        </div>
                        {selected.image_path ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={fileUrl(selected.image_path)}
                            alt="Evidence screenshot"
                            // CHANGED: Added cursor-pointer, hover opacity, and onClick handler
                            className="max-h-64 w-full cursor-pointer rounded-xl object-cover transition-opacity hover:opacity-80"
                            onClick={() => setPreviewImage(fileUrl(selected.image_path as string))}
                          />
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No screenshot was attached. OCR result: {selected.ocr_text || "No text extracted."}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Investigation Timeline</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <InvestigationTimeline
                      events={
                        selected.timeline ??
                        selected.ai_insights_json?.timeline ??
                        [{ time: selected.created_at, event: "Complaint logged into CyberShield AI" }]
                      }
                    />
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>
        )}
      </AppShell>

      {/* --- NEW: Fullscreen Image Modal --- */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-h-full max-w-5xl">
            <button 
              className="absolute -right-4 -top-4 rounded-full bg-slate-800 p-2 text-white hover:bg-slate-700 transition-colors"
              onClick={() => setPreviewImage(null)}
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={previewImage} 
              alt="Fullscreen Evidence" 
              className="max-h-[90vh] w-auto rounded-lg object-contain shadow-2xl" 
            />
          </div>
        </div>
      )}
    </>
  );
}