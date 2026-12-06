const upstreamOrigin='https://sponsierra-app.sponsierra-platform.workers.dev';
export default {async fetch(request){
  const original=new URL(request.url),target=new URL(original.pathname+original.search,upstreamOrigin);
  const headers=new Headers(request.headers);
  for(const key of [...headers.keys()])if(key.startsWith('oai-')||key==='authorization'||key==='host')headers.delete(key);
  const cookies=(headers.get('cookie')||'').split(';').map(value=>value.trim()).filter(value=>/^(?:__Secure-)?better-auth\./.test(value));
  if(cookies.length)headers.set('cookie',cookies.join('; '));else headers.delete('cookie');
  headers.set('x-sponsierra-origin',original.origin);
  try {
    const response=await fetch(new Request(target,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'manual'}));
    const output=new Headers(response.headers),location=output.get('location');
    if(location?.startsWith(upstreamOrigin+'/'))output.set('location',original.origin+location.slice(upstreamOrigin.length));
    return new Response(response.body,{status:response.status,headers:output});
  }catch{return Response.json({error:{message:'The Cloudflare application is temporarily unavailable.'}},{status:503,headers:{'Cache-Control':'no-store'}});}
}};
