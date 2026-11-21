import "server-only";
import {createHash,randomBytes} from "node:crypto";

export const articleMcpEnabled=()=>process.env.NODE_ENV==="development"||process.env.ARTICLE_MCP_ENABLED==="true";
export const ownerMcpTokenFormat=/^iar_[A-Za-z0-9_-]{43}$/;
export const newOwnerMcpToken=()=>`iar_${randomBytes(32).toString("base64url")}`;
export const ownerMcpTokenHash=(token:string)=>createHash("sha256").update(token).digest("hex");
