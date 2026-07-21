"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function SignupPage() {
  const router = useRouter();
  const { signup, authenticated, ready } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // State for toggling password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (ready && authenticated) {
      router.replace("/dashboard");
    }
  }, [authenticated, ready, router]);

  async function handleSubmit(formData: FormData) {
    const name = String(formData.get("name") || "");
    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const role = String(formData.get("role") || "Cyber Investigating Officer (IO)");
    
    setLoading(true);
    setError(null);

    // Double-check password validation
    if (password !== confirmPassword) {
      setError("Security check failed: Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      await signup(name, email, password, role);
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create officer profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-xl border-border/50 bg-slate-950/80 backdrop-blur-md shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">Create Officer Access</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Register a secure officer account for complaint operations, evidence review, and intelligence monitoring.
          </p>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit(new FormData(event.currentTarget));
            }}
          >
            <div>
              <label className="mb-2 block text-xs uppercase tracking-wider font-bold text-muted-foreground">Officer Name</label>
              <Input name="name" placeholder="Rank and Full Name" required minLength={2} maxLength={100} className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-xs uppercase tracking-wider font-bold text-muted-foreground">Official Email</label>
                <Input name="email" type="email" placeholder="officer@cyber.gov.in" required className="bg-slate-900 border-slate-800 focus-visible:ring-primary" />
              </div>
              
              <div>
                <label className="mb-2 block text-xs uppercase tracking-wider font-bold text-muted-foreground">Functional Role</label>
                <Select name="role" defaultValue="Cyber Investigating Officer (IO)" required>
                  <SelectTrigger className="bg-slate-900 border-slate-800 focus:ring-primary">
                    <SelectValue placeholder="Select Designation" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border border-slate-800 shadow-xl">
                    <SelectItem value="First Responder (Cyber Desk)" className="focus:bg-slate-800 cursor-pointer">First Responder (Cyber Desk)</SelectItem>
                    <SelectItem value="Cyber Investigating Officer (IO)" className="focus:bg-slate-800 cursor-pointer">Cyber Investigating Officer (IO)</SelectItem>
                    <SelectItem value="Digital Forensics Expert" className="focus:bg-slate-800 cursor-pointer">Digital Forensics Expert</SelectItem>
                    <SelectItem value="OSINT Analyst" className="focus:bg-slate-800 cursor-pointer">OSINT Analyst</SelectItem>
                    <SelectItem value="Financial Fraud Analyst" className="focus:bg-slate-800 cursor-pointer">Financial Fraud Analyst</SelectItem>
                    <SelectItem value="Chief Investigating Officer" className="focus:bg-slate-800 cursor-pointer">Chief Investigating Officer</SelectItem>
                    <SelectItem value="State Nodal Officer" className="focus:bg-slate-800 cursor-pointer">State Nodal Officer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-xs uppercase tracking-wider font-bold text-muted-foreground">Clearance Password</label>
                <div className="relative">
                  <Input 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="Min. 8 characters" 
                    required 
                    minLength={8} 
                    className="bg-slate-900 border-slate-800 focus-visible:ring-primary pr-10" 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs uppercase tracking-wider font-bold text-muted-foreground">Confirm Password</label>
                <div className="relative">
                  <Input 
                    name="confirmPassword" 
                    type={showConfirmPassword ? "text" : "password"} 
                    placeholder="Verify password" 
                    required 
                    minLength={8} 
                    className="bg-slate-900 border-slate-800 focus-visible:ring-primary pr-10" 
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full h-11 font-bold tracking-wide" disabled={loading}>
              {loading ? "PROVISIONING..." : "AUTHORIZE NEW OFFICER"}
            </Button>
            
            {error ? <p className="text-sm text-red-500 font-medium mt-2">{error}</p> : null}
          </form>
          
          <div className="mt-6 border-t border-border/50 pt-5 text-center">
            <p className="text-sm text-muted-foreground">
              Existing active personnel? <Link href="/login" className="text-primary font-bold hover:underline">Return to Secure Login</Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}