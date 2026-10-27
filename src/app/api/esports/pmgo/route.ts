import { getOfficialPmgoFeed } from "@/lib/esports/pubgm-official";

export async function GET(request:Request) {
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
  if(process.env.NODE_ENV!=="development"||!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(request.headers.get("host")??""))return new Response(null,{status:404,headers});
  const result=await getOfficialPmgoFeed();
  return Response.json(result,{status:result.state==="unavailable"?503:200,headers});
}
