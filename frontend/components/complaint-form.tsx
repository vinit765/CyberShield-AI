"use client";

import { useRef, useState } from "react";
import { FileWarning, LoaderCircle, Upload } from "lucide-react";

import { apiPostForm } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import type { Complaint, Officer } from "@/utils/types";

type ComplaintFormProps = {
  officers: Officer[];
  onCreated: (complaint: Complaint) => void;
};

const incidentTypes = [
  "Phishing",
  "OTP Fraud",
  "Fake KYC Scam",
  "Investment Fraud",
  "Loan App Fraud",
  "UPI Scam",
  "Impersonation Fraud",
];

export function ComplaintForm({ officers, onCreated }: ComplaintFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      const complaint = await apiPostForm<Complaint>("/api/complaints", formData);
      setMessage(`Investigation ${complaint.investigation_id} registered successfully.`);
      formRef.current?.reset();
      onCreated(complaint);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Complaint submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-border/50 bg-slate-950/80 backdrop-blur-md shadow-xl">
      <CardHeader>
        <CardTitle>Complaint Submission Module</CardTitle>
        <p className="mt-2 text-sm text-muted-foreground">
          Intake for citizen complaint registration, evidence upload, and AI triage.
        </p>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit(new FormData(event.currentTarget));
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Citizen Name
              </label>
              <Input name="citizen_name" placeholder="Citizen full name" required className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
            </div>
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Fraud Amount
              </label>
              <Input name="fraud_amount" type="number" min="0" placeholder="Amount in INR" required className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Incident Type
              </label>
              <Select name="incident_type" defaultValue={incidentTypes[0]}>
                <SelectTrigger className="bg-slate-900 border-slate-800 focus:ring-primary">
                  <SelectValue placeholder="Select Incident Type" />
                </SelectTrigger>
                <SelectContent className="bg-[#020617] border border-slate-800 shadow-2xl z-[100]">
                  {incidentTypes.map((item) => (
                    <SelectItem key={item} value={item} className="focus:bg-slate-800 cursor-pointer">
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Assigned Officer
              </label>
              <Select name="assigned_officer" defaultValue={officers[0]?.name}>
                <SelectTrigger className="bg-slate-900 border-slate-800 focus:ring-primary">
                  <SelectValue placeholder="Select Assigned Officer" />
                </SelectTrigger>
                <SelectContent className="bg-[#020617] border border-slate-800 shadow-2xl z-[100]">
                  {officers.map((officer) => (
                    <SelectItem key={officer.id} value={officer.name} className="focus:bg-slate-800 cursor-pointer">
                      {officer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Suspicious URL
              </label>
              <Input name="suspicious_url" placeholder="https://suspicious-domain.example" className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
            </div>
            <div>
              <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
                District / Location
              </label>
              <Input name="location" placeholder="Ahmedabad" defaultValue="Ahmedabad" className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
              Complaint Narrative
            </label>
            <Textarea
              name="complaint_text"
              placeholder="Describe transaction flow, communication channel, timeline, and evidence."
              required
              className="bg-slate-900 border-slate-800 focus-visible:ring-primary min-h-[100px]"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">
              Screenshot / Evidence Upload
            </label>
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-4 transition-colors hover:bg-slate-900/80">
              <div className="mb-3 flex items-center gap-2 text-muted-foreground">
                <Upload className="h-4 w-4" />
                OCR scans uploaded screenshots for phishing and urgency indicators.
              </div>
              <Input name="image" type="file" accept="image/*" className="bg-slate-950 border-slate-800 cursor-pointer" />
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileWarning className="h-4 w-4 text-warning" />
              AI triage executes on the secured local analysis stack.
            </div>
            <Button type="submit" disabled={submitting} className="font-bold tracking-wide">
              {submitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
              Submit for Analysis
            </Button>
          </div>

          {message ? (
            <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success font-medium">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger font-medium">
              {error}
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}