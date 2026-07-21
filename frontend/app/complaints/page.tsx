"use client";

import { useEffect, useState } from "react";

import { apiGet } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ComplaintForm } from "@/components/complaint-form";
import { AppShell } from "@/components/dashboard/app-shell";
import { ComplaintTable } from "@/components/investigation/complaint-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/state";
import type { Complaint, Officer } from "@/utils/types";

export default function ComplaintsPage() {
  const { authenticated, ready } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadPage() {
    setLoading(true);
    setError(null);
    try {
      const [complaintResponse, officerResponse] = await Promise.all([
        apiGet<Complaint[]>("/api/complaints"),
        apiGet<Officer[]>("/api/officers"),
      ]);
      setComplaints(complaintResponse);
      setOfficers(officerResponse);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load complaint operations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready || !authenticated) {
      return;
    }
    void loadPage();
  }, [authenticated, ready]);

  return (
    <AppShell>
      <div className="space-y-6">
        {loading ? (
          <LoadingState message="Loading complaint operations..." />
        ) : error ? (
          <ErrorState title="Complaint Operations Unavailable" message={error} onRetry={() => void loadPage()} />
        ) : officers.length ? (
          <ComplaintForm
            officers={officers}
            onCreated={(complaint) => setComplaints((current) => [complaint, ...current])}
          />
        ) : (
          <ErrorState title="Officer Roster Unavailable" message="No active officer accounts are available for assignment." />
        )}

        <Card>
          <CardHeader>
            <CardTitle>Registered Complaints</CardTitle>
          </CardHeader>
          <CardContent>
            {complaints.length ? (
              <ComplaintTable complaints={complaints} />
            ) : (
              <div className="text-sm text-muted-foreground">No complaints have been registered yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
