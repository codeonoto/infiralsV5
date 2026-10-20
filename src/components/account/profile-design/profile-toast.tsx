"use client";

import { notify, type NotificationAction } from "@/components/ui/site-toaster";
import type { ReactNode } from "react";

const options = { id: "profile-feedback", closeButtonAriaLabel: "Dismiss profile notification" };
export const profileToast = {
  success: (message: string) => notify.success(message, options),
  info: (message: ReactNode) => notify.info(message, options),
  error: (message: string, actions?: NotificationAction[]) => notify.error(message, { ...options, actions }),
  warning: (message: string) => notify.warning(message, options),
};
