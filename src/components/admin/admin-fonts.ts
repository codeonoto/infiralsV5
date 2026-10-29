import {JetBrains_Mono,Plus_Jakarta_Sans} from "next/font/google";

// Scoped to the dashboard; the separate Studio keeps its own typography.
export const adminSans=Plus_Jakarta_Sans({subsets:["latin"],weight:["400","500","600","700","800"],variable:"--font-admin-sans",display:"swap"});
export const adminMono=JetBrains_Mono({subsets:["latin"],weight:["400","500","600"],variable:"--font-admin-mono",display:"swap"});
