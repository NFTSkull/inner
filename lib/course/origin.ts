/** CSRF protection for same-origin forms, including privacy-filtered Origin: null. */
export function isCourseSameOrigin(request:Request):boolean {
 const site=request.headers.get("sec-fetch-site");
 const origin=request.headers.get("origin");
 // A sibling subdomain is not an allowed origin.
 if(site==="cross-site"||site==="same-site")return false;
 // no-referrer may suppress Origin on navigational POSTs. Only trust the
 // browser's protected Fetch Metadata header in that case.
 if(!origin||origin==="null")return site==="same-origin";
 try{
  const target=new URL(request.url);
  if(origin===target.origin)return true;
  // Reverse proxies may expose an internal URL to the route handler.
  // Host is the requested public hostname; do not allow arbitrary origins.
  const host=request.headers.get("host");
  if(host&&origin==="https://"+host)return true;
  return false;
 }catch{return false;}
}
