import "server-only";
import { contentRecords } from "@/content/editorial/records";
import { createPublicRegistry } from "./policy";

export const publicContent = createPublicRegistry(contentRecords);
