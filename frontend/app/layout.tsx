import type { ReactNode } from "react";
import type { Metadata } from "next";

import { Providers } from "@/app/providers";
import LegalCopilotWidget from "@/components/LegalCopilotWidget"; // Added import
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberShield AI Lite",
  description: "AI-powered cybercrime complaint intelligence platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
          {/* The side-drawer widget sits here globally above all pages */}
          <LegalCopilotWidget />
        </Providers>
      </body>
    </html>
  );
}