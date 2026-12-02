import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Study with Love",
  description: "A cute study and examination companion.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f58bb8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
