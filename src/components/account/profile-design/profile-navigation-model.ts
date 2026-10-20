import { Bell, Coins, CreditCard, GearSix, Gift, House, SquaresFour, Trophy, UserCircle, Users } from "@phosphor-icons/react";

// Shared order and divider boundaries for desktop and mobile navigation.
export const profileNavigationGroups = [
  { label: "Dashboard", items: [
    { id: "overview", label: "Overview", mobileLabel: "Home", Icon: House },
    { id: "progress", label: "Progress", mobileLabel: "Progress", Icon: Trophy },
    { id: "public-profile", label: "Public profile", mobileLabel: "Profile", Icon: UserCircle },
    { id: "favourites", label: "My Games", mobileLabel: "Games", Icon: SquaresFour },
  ] },
  { label: "Community and profile", items: [
    { id: "socials", label: "Socials", mobileLabel: "Socials", Icon: Users },
  ] },
  { label: "Account settings", items: [
    { id: "account", label: "Account", mobileLabel: "Account", Icon: GearSix },
    { id: "notifications", label: "Notifications", mobileLabel: "Notifications", Icon: Bell },
  ] },
  { label: "Coins and rewards", items: [
    { id: "billing", label: "Billing", mobileLabel: "Billing", Icon: CreditCard },
    { id: "coins", label: "Top up", mobileLabel: "Top up", Icon: Coins },
    { id: "redeem", label: "Redeem", mobileLabel: "Redeem", Icon: Gift },
  ] },
];
