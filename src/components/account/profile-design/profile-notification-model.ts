export type NotificationCategory = "requests" | "mentions" | "system";
export const notificationFilterLabels=["View all","Requests","Mentions","System"] as const;
export type NotificationItem = { requestUsername?: string; id: string; title: string; at: string | null; section: string; category?: NotificationCategory };

export function notificationCategory(item: NotificationItem): NotificationCategory {
  return item.category ?? (item.id.startsWith("request:") ? "requests" : item.id.startsWith("mention:") ? "mentions" : "system");
}

export function notificationBadgeTone(items: NotificationItem[]) {
  const categories = new Set(items.map(notificationCategory));
  return categories.size === 1 ? notificationCategory(items[0]) : "mixed";
}

export function notificationDisplay(items: NotificationItem[], readIds: string[]) {
  const read = new Set(readIds);
  const unread = items.filter(item => !read.has(item.id));
  const timestamp = (item: NotificationItem) => Date.parse(item.at || "") || 0;
  const recentRead = items.filter(item => read.has(item.id)).sort((a, b) => timestamp(b) - timestamp(a)).slice(0, 3);
  return { unread, displayed: [...unread, ...recentRead] };
}

