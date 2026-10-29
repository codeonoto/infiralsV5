import {publicWorkspace,workspaceCards,workspaceBlogs} from "@/lib/content/published-workspace";
export const dynamic="force-dynamic";
export async function GET(){
  const saved=await publicWorkspace();
  return Response.json([
    {title:"News",href:"/news",articles:workspaceCards(saved,"news").slice(0,3).map(a=>({title:a.title,href:a.path}))},
    {title:"Blogs",href:"/blog",articles:workspaceBlogs(saved).slice(0,3).map(a=>({title:a.title,href:`/blog/${a.slug}`}))},
    {title:"Guides",href:"/guides",articles:workspaceCards(saved,"guide").slice(0,3).map(a=>({title:a.title,href:a.path}))},
  ],{headers:{"Cache-Control":"no-store"}});
}
