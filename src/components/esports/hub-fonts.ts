import { Anton, Barlow_Condensed, Inter, Poppins } from "next/font/google";

// Inter supports dense UI labels; Anton carries the owner's sports-poster headings.
export const esportsDefault = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-esports-default",
  display: "swap",
  preload: true,
});

export const esportsDefaultDisplay = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-esports-default-display",
  display: "swap",
  preload: true,
});

export const esportsUi = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-esports-ui",
  display: "swap",
});

export const esportsPoster = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-esports-poster",
  display: "swap",
});

export const esportsPosterUi = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-esports-poster-ui",
  display: "swap",
});
