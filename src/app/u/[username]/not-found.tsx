import { Poppins } from "next/font/google";
import { VisitorUnavailable } from "@/components/account/profile-design/persistent-profile-visitor";
const cardFont = Poppins({ preload: false, subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-profile-card", display: "swap" });
export default function UnavailableProfile() { return <VisitorUnavailable fontClass={cardFont.variable} />; }
