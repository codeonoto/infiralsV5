import { notFound } from "next/navigation";
import { NotificationAction } from "@/components/notifications/notification-action";
import styles from "@/components/notifications/notification-action.module.css";

export const metadata = { title: "Email preferences", description: "Manage your INFIRALS launch announcements.", alternates: { canonical: null }, robots: { index: false, follow: false, noarchive: true }, openGraph: null, twitter: null, referrer: "no-referrer" as const };

export default async function NotificationPage({ params, searchParams }: { params: Promise<{ action: string }>; searchParams: Promise<{ token?: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "unsubscribe") notFound();
  const { token } = await searchParams;
  return <main id="main" className={styles.page}><div className={styles.content}>
      <p className={styles.eyebrow}>{action === "confirm" ? "LAUNCH UPDATES" : "EMAIL PREFERENCES"}</p>
      <h1 className={styles.heading}>{action === "confirm" ? <>Confirm your<br />launch updates.</> : <>Your email,<br />your choice.</>}</h1>
      <NotificationAction action={action} token={typeof token === "string" ? token : ""} />
    </div></main>;
}
