import type { ReactNode } from "react";
import { CreatorsMotionProvider } from "@/components/creators/creators-ui-motion";

export default function CreatorsLayout({ children }: { children: ReactNode }) {
  return <CreatorsMotionProvider>{children}</CreatorsMotionProvider>;
}
