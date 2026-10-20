import { Poppins } from "next/font/google";

export const cardFont = Poppins({ preload: false, subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-profile-card", display: "swap" });
