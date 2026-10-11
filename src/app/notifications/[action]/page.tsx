import { notFound } from "next/navigation";
import { NotificationAction } from "@/components/notifications/notification-action";
import { pageMetadata } from "@/lib/metadata";
import styles from "@/components/notifications/notification-action.module.css";

export const metadata = { ...pageMetadata("Email preferences", "Manage your INFIRALS launch announcements", "/notifications/confirm"), robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function NotificationPage({ params, searchParams }: { params: Promise<{ action: string }>; searchParams: Promise<{ token?: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "unsubscribe") notFound();
  const { token } = await searchParams;
  if (action === "unsubscribe") {
    return <main id="main" className={styles.page}><div className={styles.content}>
      <p className={styles.eyebrow}>EMAIL PREFERENCES</p>
      <h1 className={styles.heading}>Your email,<br />your choice.</h1>
      <NotificationAction action={action} token={typeof token === "string" ? token : ""} />
    </div></main>;
  }
  return <main id="main" className="privacy-page"><div className="privacy-page-inner"><h1>{action === "confirm" ? "Your next chapter starts here" : "Your email, your choice"}</h1><NotificationAction action={action} token={typeof token === "string" ? token : ""} /></div></main>;
}
