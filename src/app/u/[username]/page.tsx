import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Poppins } from "next/font/google";
import { profileRequest } from "@/lib/member-profile/server";
import { PersistentProfileVisitor, VisitorUnavailable } from "@/components/account/profile-design/persistent-profile-visitor";

const cardFont = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-profile-card", display: "swap" });
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Member profile", description: "INFIRALS member profile", robots: { index: false, follow: false, noarchive: true }, openGraph: null, twitter: null, alternates: { canonical: null } };
export default async function VisitorPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username)) notFound();
  const request = new Request("http://localhost/api/member-profile", { headers: await headers() });
  const result = await profileRequest(request, `public/${username}`);
  if ([400, 404].includes(result.status)) notFound();
  if (!result.ok) return <VisitorUnavailable fontClass={cardFont.variable} service />;
  const value = await result.json();
  const relationship = await profileRequest(request, `public/${username}/relationship`);
  if (relationship.status === 404) notFound();
  return <PersistentProfileVisitor key={value.username} value={value} relationship={relationship.ok ? await relationship.json() : null} fontClass={cardFont.variable} />;
}
