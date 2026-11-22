import { NextRequest, NextResponse } from "next/server";
import { claimKaiResult, checkKaiTestResult, kaiPreviewAvailable, kaiReceiptLifetime, kaiTestSecret, readKaiReceipt, sealKaiReceipt } from "@/lib/accounts/kai-preview";
import { readRequestText } from "@/lib/security/request-body.mjs";

const receiptCookie = "infirals_kai_preview_receipt";
const resultPath = "/auth/guardian/kai-preview/result";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (!kaiPreviewAvailable(host)) return reply({ error: "Kai sandbox is unavailable." }, 404);
  if (request.headers.get("origin") !== `${request.nextUrl.protocol}//${host}`) return reply({ error: "Open the sandbox on this site." }, 403);
  const secret = kaiTestSecret();
  if (!secret) return reply({ error: "Add the server test key to check provider results." }, 503);

  let input;
  try { input = JSON.parse(await readRequestText(request, 8192)); }
  catch { return reply({ error: "The test request could not be read." }, 400); }

  try {
    if (input?.action === "status") {
      const receipt = readKaiReceipt(request.cookies.get(receiptCookie)?.value, secret);
      if (!receipt || receipt.kind !== "challenge" || input.challengeId !== receipt.id) {
        return reply({ error: "This request has no active approval." }, 404);
      }
      const status = await checkKaiTestResult(secret, receipt);
      return status === "unavailable" ? reply({ error: "Kai could not return the test status. Try again." }, 502) : reply({ status });
    }
    if (input?.action !== "claim" || typeof input.token !== "string" || input.token.length < 8 || input.token.length > 4096) {
      return reply({ error: "A Kai test token is required." }, 400);
    }
    const receipt = await claimKaiResult(secret, input.token);
    if (!receipt) return reply({ error: "Kai could not confirm the test result. Start a new test." }, 502);
    const response = reply({ status: receipt.kind === "challenge" ? "pending" : "session" });
    response.cookies.set(receiptCookie, sealKaiReceipt(receipt, secret), {
      sameSite: "strict", httpOnly: true, path: resultPath, maxAge: kaiReceiptLifetime,
    });
    return response;
  } catch { return reply({ error: "Kai is temporarily unavailable. Try again." }, 502); }
}
