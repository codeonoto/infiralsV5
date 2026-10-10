import { notFound } from "next/navigation";
import { NotificationAction } from "@/components/notifications/notification-action";
import { pageMetadata } from "@/lib/metadata";

export const metadata = { ...pageMetadata("Email preferences", "Manage your INFIRALS launch announcements", "/notifications/confirm"), robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function NotificationPage({ params, searchParams }: { params: Promise<{ action: string }>; searchParams: Promise<{ token?: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "unsubscribe") notFound();
  const { token } = await searchParams;
  return <main id="main" className="privacy-page"><div className="privacy-page-inner"><h1>{action === "confirm" ? "Your next chapter starts here" : "Your email, your choice"}</h1><NotificationAction action={action} token={typeof token === "string" ? token : ""} /></div></main>;
}
