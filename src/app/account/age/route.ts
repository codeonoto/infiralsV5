import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { guardianRegistrationConfigured, registrationOriginAllowed } from "@/lib/accounts/guardian-registration";
import { validBirthdate } from "@/lib/accounts/profile";
import { readRequestText } from "@/lib/security/request-body.mjs";
import { createClient } from "@/lib/supabase/server";

function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!accountsEnabled() || !guardianRegistrationConfigured()) return reply({ error: "Age confirmation is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open this page on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 512)); }
  catch { return reply({ error: "Enter a valid date of birth." }, 400); }
  if (typeof input?.dob !== "string" || !validBirthdate(input.dob)) return reply({ error: "Enter a valid date of birth." }, 400);

  const client = await createClient();
  const { data: { user }, error: sessionError } = await client.auth.getUser();
  if (sessionError || !user) return reply({ error: "Sign in to confirm your age." }, 401);
  const { data, error } = await client.rpc("guardian_confirm_existing_age", { dob: input.dob });
  if (error) return reply({ error: "We couldn’t save your age. Try again." }, 503);
  if (data === "guardian_required" || data === "confirmed") return reply({ status: data }, 200);
  return reply({ error: "We couldn’t update this account. Check your guardian approval or contact support." }, 409);
}
