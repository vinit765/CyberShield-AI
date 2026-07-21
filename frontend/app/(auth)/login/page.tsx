"use client";

import Link from "next/link";
import { Shield, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const { login, authenticated, ready } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && authenticated) {
      router.replace("/dashboard");
    }
  }, [authenticated, ready, router]);

  async function handleSubmit(formData: FormData) {
    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-5xl overflow-hidden">
        <div className="grid lg:grid-cols-[1.15fr,0.85fr]">
          <section className="border-b border-border p-8 lg:border-b-0 lg:border-r">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-xl bg-accent/20 p-3 text-accent-foreground">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-3xl font-semibold">CyberShield AI Lite</h1>
                <p className="text-sm text-muted-foreground">
                  Gujarat Police cybercrime complaint intelligence and investigation support console.
                </p>
              </div>
            </div>
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                Secure access for cybercrime officers handling complaint triage, fraud analytics, OCR evidence review, and investigation prioritization.
              </p>
              <div className="rounded-2xl border border-border bg-[#091829] p-5">
                <p className="mb-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">Access Policy</p>
                <p>Only authorized officer accounts may access operational records, evidence summaries, and intelligence dashboards.</p>
              </div>
              <div className="rounded-2xl border border-border bg-[#091829] p-5">
                <p className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  <UserCheck className="h-4 w-4" />
                  Security Notice
                </p>
                <p>Session validation is enforced by the CyberShield AI authentication service and protected API access controls.</p>
              </div>
            </div>
          </section>

          <CardContent className="p-8">
            <p className="mb-6 text-xs uppercase tracking-[0.18em] text-muted-foreground">Officer Sign In</p>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSubmit(new FormData(event.currentTarget));
              }}
            >
              <div>
                <label className="mb-2 block text-sm text-muted-foreground">Email</label>
                <Input name="email" type="email" placeholder="officer@agency.gov.in" required />
              </div>
              <div>
                <label className="mb-2 block text-sm text-muted-foreground">Password</label>
                <Input name="password" type="password" placeholder="Enter secure password" required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing In..." : "Access Officer Console"}
              </Button>
              {error ? <p className="text-sm text-danger">{error}</p> : null}
            </form>
            <p className="mt-6 text-sm text-muted-foreground">
              Need an account? <Link href="/signup" className="text-accent-foreground">Create officer profile</Link>
            </p>
          </CardContent>
        </div>
      </Card>
    </main>
  );
}
