"use client";

import { useState } from "react";
import { apiPostJson } from "@/lib/api";
import { jsPDF } from "jspdf"; // The new PDF library
import { Download } from "lucide-react"; // For the download icon

export function CaseAnalyzer() {
    const [notes, setNotes] = useState("");
    const [result, setResult] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleAnalyze = async () => {
        if (!notes.trim()) return;
        setIsLoading(true);
        setError("");
        setResult(null);

        try {
            const data = await apiPostJson("/api/intelligence/analyze-notes", { notes });
            if (data.error) {
                setError(data.error);
            } else {
                setResult(data);
            }
        } catch (err) {
            console.error(err);
            setError("Failed to connect to the Intelligence Engine.");
        } finally {
            setIsLoading(false);
        }
    };

    // --- NEW: PDF Generation Function ---
    const handleExportPDF = () => {
        if (!result) return;

        // Create a new A4 sized PDF
        const doc = new jsPDF();
        
        // Document Settings
        const margin = 20;
        const pageWidth = doc.internal.pageSize.getWidth();
        const maxLineWidth = pageWidth - margin * 2;
        let yPos = 20;

        // 1. Official Header
        doc.setFont("times", "bold");
        doc.setFontSize(16);
        doc.text("CYBER CRIME FIRST INFORMATION REPORT (DRAFT)", pageWidth / 2, yPos, { align: "center" });
        yPos += 15;

        // 2. Metadata / Charges
        doc.setFontSize(12);
        doc.setFont("times", "bold");
        doc.text("Suggested Penal Sections:", margin, yPos);
        yPos += 8;
        
        doc.setFont("times", "normal");
        result.suggested_charges.forEach((charge: string) => {
            const splitCharge = doc.splitTextToSize(`• ${charge}`, maxLineWidth);
            doc.text(splitCharge, margin, yPos);
            yPos += (splitCharge.length * 6);
        });
        yPos += 10;

        // 3. The Narrative Section
        doc.setFont("times", "bold");
        doc.text("Formal Narrative:", margin, yPos);
        yPos += 8;

        // Split the long FIR text into lines that fit the A4 page margins
        doc.setFont("times", "normal");
        const splitNarrative = doc.splitTextToSize(result.formal_fir_draft, maxLineWidth);
        
        // Check if text exceeds page height, add new page if needed
        splitNarrative.forEach((line: string) => {
            if (yPos > 280) {
                doc.addPage();
                yPos = 20;
            }
            doc.text(line, margin, yPos);
            yPos += 7;
        });

        // 4. Save the file
        doc.save("FIR_Draft_CyberShield.pdf");
    };
    // ------------------------------------

    return (
        <div className="bg-[#091829] border border-border rounded-xl p-6 shadow-xl mb-8">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span>📝</span> AI Field Note Analyzer
            </h2>
            <p className="text-muted-foreground text-sm mb-4">
                Paste raw constable notes, unstructured victim statements, or intercepted messages for automated structuring and FIR drafting.
            </p>
            
            <textarea
                className="w-full h-32 bg-background text-foreground border border-border rounded-lg p-4 mb-4 focus:outline-none focus:ring-1 focus:ring-accent placeholder-muted-foreground"
                placeholder="e.g., victim called saying rahul scammed 50k using sbi link from 9876543210..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
            />
            
            <button
                onClick={handleAnalyze}
                disabled={isLoading || !notes.trim()}
                className="bg-[#215fb3] hover:bg-[#1a4b8c] text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
                {isLoading ? <span className="animate-pulse">Processing NLP...</span> : "Analyze & Draft FIR"}
            </button>

            {error && (
                <div className="mt-4 p-3 bg-red-900/20 border border-red-500/50 text-red-400 rounded-lg text-sm">
                    {error}
                </div>
            )}

            {result && (
                <div className="mt-8 space-y-6 animate-in fade-in duration-500">
                    
                    {result.missing_critical_data && result.missing_critical_data.length > 0 && (
                        <div className="bg-red-950/30 border border-red-500/50 p-4 rounded-lg">
                            <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2">
                                <span>⚠️</span> Missing Critical Information
                            </h3>
                            <ul className="list-disc list-inside text-sm text-red-200 space-y-1">
                                {result.missing_critical_data.map((item: string, i: number) => (
                                    <li key={i}>{item}</li>
                                ))}
                            </ul>
                            <p className="text-xs text-red-400/80 mt-3">
                                * Officer Action Required: Contact victim to acquire these details before filing FIR.
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-background p-5 rounded-lg border border-border">
                            <h3 className="text-[#1d8f6f] font-bold mb-3">🎯 Extracted Intelligence</h3>
                            <pre className="text-muted-foreground text-xs overflow-x-auto whitespace-pre-wrap">
                                {JSON.stringify(result.extracted_entities, null, 2)}
                            </pre>
                        </div>
                        
                        <div className="bg-background p-5 rounded-lg border border-border">
                            <h3 className="text-[#d89b27] font-bold mb-3">⚖️ Suggested Charges</h3>
                            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
                                {result.suggested_charges.map((charge: string, i: number) => (
                                    <li key={i}>{charge}</li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="bg-background p-5 rounded-lg border border-border relative">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-[#215fb3] font-bold">📄 Formal FIR Draft</h3>
                            
                            {/* NEW: Export to PDF Button */}
                            <button 
                                onClick={handleExportPDF}
                                className="flex items-center gap-2 text-sm bg-accent/20 hover:bg-accent/40 text-accent-foreground px-3 py-1.5 rounded-md transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                Export Official PDF
                            </button>
                        </div>
                        
                        <p className="text-muted-foreground text-sm whitespace-pre-wrap leading-relaxed">
                            {result.formal_fir_draft}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}