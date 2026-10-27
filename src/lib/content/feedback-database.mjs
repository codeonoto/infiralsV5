// Production fixtures stay blocked unless the root-owned Oracle configuration
// explicitly selects the private, dedicated feedback database connection.
export function feedbackDatabaseURL(value,env=process.env) {
 if(!value||env.NODE_ENV!=='production')return value;
 try {
  const url=new URL(value);
  if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return value;
  const oracle=env.CONTENT_FEEDBACK_DATABASE_BACKEND==='oracle'
   && ['postgres:','postgresql:'].includes(url.protocol)
   && url.hostname==='127.0.0.1'&&url.port==='55432'
   && decodeURIComponent(url.username)==='content_feedback_app'
   && Boolean(url.password)&&url.pathname==='/postgres';
  return oracle?value:undefined;
 }catch{return undefined;}
}
