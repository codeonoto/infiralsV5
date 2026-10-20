// Preview navigation only. These are not enabled account services.
export const profileSettingsSections = [
  { id: "account", label: "Account" },
  { id: "notifications", label: "Notifications" },
  { id: "billing", label: "Billing" },
] as const;

export type ProfileSettingsId = typeof profileSettingsSections[number]["id"];
export function isProfileSettingsId(id: string): id is ProfileSettingsId {
  return profileSettingsSections.some(section => section.id === id);
}
