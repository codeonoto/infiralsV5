import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([...nextVitals, ...nextTs, globalIgnores([".next/**", ".next-profile-p4/**", ".next-profile-p5/**", ".next-profile-p6/**", ".next-profile-p7/**", ".local/**", "output/**", "outputs/**", "video/**", "next-env.d.ts"])]);
