import { profileRequest } from "@/lib/member-profile/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await context.params;
  return profileRequest(request, `media/${assetId}`);
}
