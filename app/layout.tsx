import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "HOLDFAST",
  description: "Submit your claim. We hold it to the truth. AI-powered insurance claims verification on GenLayer.",
  openGraph: {
    title: "HOLDFAST — On-Chain Claims Verification",
    description: "Submit your insurance claim through a structured 4-stage process. AI reads everything. The chain remembers.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
