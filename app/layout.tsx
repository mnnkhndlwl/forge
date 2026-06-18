import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORGE",
  description: "Become a job-ready AI engineer. Build agents that survive prod.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
