import { articleFeedbackRequest } from "@/lib/content/feedback-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ articleId: string }> };
export async function GET(request: Request, { params }: Context) {
  return articleFeedbackRequest(request, (await params).articleId);
}
export async function PUT(request: Request, { params }: Context) {
  return articleFeedbackRequest(request, (await params).articleId);
}
