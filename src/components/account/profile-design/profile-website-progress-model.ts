export const websiteTasks = [
  { id: "profile", title: "Complete your profile", detail: "Add a photo, bio and your public details.", xp: 50 },
  { id: "guidelines", title: "Read community guidelines", detail: "Get familiar with the website community rules.", xp: 100 },
  { id: "community", title: "Join a community activity", detail: "Take part in a future INFIRALS website activity.", xp: 150 },
];
export const websiteLevels = [
  { level: 1, threshold: 0, perk: "Your member profile", detail: "Start your community journey." },
  { level: 2, threshold: 100, perk: "Member badge", detail: "A proposed badge for your profile." },
  { level: 3, threshold: 250, perk: "Profile accents", detail: "Proposed extra profile customisation." },
  { level: 4, threshold: 500, perk: "Community challenges", detail: "Proposed access to level challenges." },
];

export function getWebsiteProgress(completed: string[]) {
  const tasks = websiteTasks.filter(task => completed.includes(task.id));
  const xp = tasks.reduce((sum, task) => sum + task.xp, 0);
  const current = websiteLevels.filter(level => xp >= level.threshold).at(-1)!;
  const next = websiteLevels.find(level => level.threshold > xp);
  const fill = next ? (xp - current.threshold) / (next.threshold - current.threshold) * 100 : 100;
  const unlocked = [tasks.length >= 1, current.level >= 2, tasks.length === websiteTasks.length].filter(Boolean).length;
  return { xp, current, next, fill, unlocked, achievementTotal: 3 };
}
