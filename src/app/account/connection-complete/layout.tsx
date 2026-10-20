import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connection complete",
  description: "Return to your INFIRALS profile to review and save your connection.",
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

export default function ConnectionCompleteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
