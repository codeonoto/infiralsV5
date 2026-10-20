// Retire the trial endpoint without breaking generated route types or old tabs.
export function GET() {
  return Response.json({error:"PROVIDER_REMOVED"},{status:410,headers:{"Cache-Control":"no-store"}});
}
