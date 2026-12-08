import {bytes,HttpError} from '../http.ts';
export type Fetcher=(url:string,init?:RequestInit)=>Promise<Response>;
export class SourceError extends Error{kind:string;retry:boolean;retryAfter:number;constructor(kind:string,message:string,retry=true,retryAfter=0){super(message);this.kind=kind;this.retry=retry;this.retryAfter=retryAfter;}}
export function retryAfter(response:Response){const value=response.headers.get('retry-after');if(!value)return 0;const seconds=Number(value),ms=Number.isFinite(seconds)?seconds*1000:Date.parse(value)-Date.now();return Number.isFinite(ms)?Math.max(0,Math.min(86400000,ms)):0;}
export function safeUrl(value:string){
 let u:URL;try{u=new URL(value);}catch{throw new SourceError('unsafe_url','Invalid source URL',false);}
 const h=u.hostname.toLowerCase();
 // DNS names only: reject all IP literals, unusual ports, userinfo and local suffixes.
 if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port||h.length>253||!h.includes('.')||h.endsWith('.')||/^[\d.]+$/.test(h)||h.includes(':')||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(h)||/(^|\.)(localhost|local|internal|test|invalid|example|onion)$/.test(h)||h==='metadata.google.internal')throw new SourceError('unsafe_url','Source must be a public HTTP(S) domain',false);
 u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(k))u.searchParams.delete(k);if(u.href.length>2000)throw new SourceError('unsafe_url','Source URL too long',false);return u;
}
export function publicAddress(ip:string){if(ip.includes(':'))return /^(2|3)[0-9a-f]{0,3}:/i.test(ip)&&!/^2001:(0:|db8:)/i.test(ip);const p=ip.split('.').map(Number);return p.length===4&&p.every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&!([0,10,127].includes(p[0])||p[0]>=224||p[0]===169&&p[1]===254||p[0]===172&&p[1]>=16&&p[1]<=31||p[0]===192&&[0,168].includes(p[1])||p[0]===100&&p[1]>=64&&p[1]<=127||p[0]===198&&[18,19,51].includes(p[1])||p[0]===203&&p[1]===0);}
async function publicDns(host:string,fetcher:Fetcher){let found=false;for(const type of ['A','AAAA']){const r=await fetcher('https://cloudflare-dns.com/dns-query?name='+encodeURIComponent(host)+'&type='+type,{headers:{accept:'application/dns-json'},signal:AbortSignal.timeout(5000)});if(!r.ok)throw new SourceError('dns','DNS validation unavailable');const d=JSON.parse(await boundedText(r,16384)) as {Status:number;Answer?:{type:number;data:string}[]};if(d.Status!==0)throw new SourceError('dns','DNS lookup failed');const addresses=(d.Answer??[]).filter(x=>x.type===1||x.type===28);found=found||addresses.length>0;if(addresses.some(x=>!publicAddress(x.data)))throw new SourceError('unsafe_url','Private destination blocked',false);}if(!found)throw new SourceError('dns','No public DNS address found');}
export async function boundedText(r:Response,max=65536){return new TextDecoder().decode(await bytes(r,max));}
function robotsAllowed(text:string,path:string){
 let agents:string[]=[],rules:{agent:string;allow:boolean;path:string}[]=[],hasRules=false;
 for(const line of text.split(/\r?\n/)){const m=line.replace(/#.*/,'').trim().match(/^(user-agent|allow|disallow)\s*:\s*(.*)$/i);if(!m)continue;const key=m[1].toLowerCase(),value=m[2].trim();if(key==='user-agent'){if(hasRules){agents=[];hasRules=false;}agents.push(value.toLowerCase());}else{hasRules=true;for(const agent of agents)if(value)rules.push({agent,allow:key==='allow',path:value});}}
 const specific=rules.some(r=>'sponsierra-sve'.includes(r.agent)&&r.agent!=='*');rules=rules.filter(r=>specific?r.agent!=='*'&&'sponsierra-sve'.includes(r.agent):r.agent==='*');
 const matches=rules.filter(r=>{const pattern=r.path.split('*').map(x=>x.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*').replace(/\\\$$/,'$');try{return new RegExp('^'+pattern).test(path);}catch{return true;}}).sort((a,b)=>b.path.length-a.path.length||Number(b.allow)-Number(a.allow));return matches[0]?.allow??true;
}
export {robotsAllowed};
async function requestPublic(url:URL,fetcher:Fetcher){await publicDns(url.hostname,fetcher);return fetcher(url.href,{redirect:'manual',headers:{'User-Agent':'SponSierra-SVE/1.1 (+https://sponsierra.com/about)','Accept':'text/html,text/plain;q=0.8'},signal:AbortSignal.timeout(8000)});}
export function compactSource(response:Response){return new HTMLRewriter().on('script,style,noscript,svg,iframe',{element(element){element.remove();}}).transform(response);}
export async function fetchSource(value:string,fetcher:Fetcher=fetch,options:{compact?:(response:Response)=>Response|Promise<Response>}={}){
 let url=safeUrl(value);
 for(let hop=0;hop<2;hop++){
  const robots=await requestPublic(new URL('/robots.txt',url),fetcher);
  if(robots.status!==404){if(!robots.ok)throw new SourceError('robots_unavailable','Robots policy inaccessible');const policy=await boundedText(robots,32768);if(!robotsAllowed(policy,url.pathname+url.search))throw new SourceError('robots_disallowed','Source access restricted by robots policy',false);}
  const r=await requestPublic(url,fetcher);
  if([301,302,303,307,308].includes(r.status)){const to=r.headers.get('location');await r.body?.cancel();if(!to)throw new SourceError('redirect','Missing redirect location',false);url=safeUrl(new URL(to,url).href);continue;}
  if(r.status===429)throw new SourceError('rate_limit','Source rate-limited the request',true,retryAfter(r));if(r.status===401||r.status===403)throw new SourceError('blocked','Source requires access or blocks automation',false);if(r.status>=500)throw new SourceError('temporary_server','Temporary source error');if(!r.ok)throw new SourceError('missing','Source returned HTTP '+r.status,false);
  if(!/^(text\/html|text\/plain)/i.test(r.headers.get('content-type')??''))throw new SourceError('unsafe_content','Only public HTML or plain text sources are accepted',false);
  if(/noarchive|nosnippet|noai/i.test(r.headers.get('x-robots-tag')??''))throw new SourceError('restricted_content','Source disallows retaining extraction content',false);
  let html:string;try{const raw=await boundedText(r,1048576),compact=options.compact??(typeof HTMLRewriter==='function'?compactSource:undefined);html=await boundedText(compact?await compact(new Response(raw,{headers:{'content-type':'text/html'}})):new Response(raw),262144);}catch(e){if(e instanceof HttpError&&e.status===413)throw new SourceError('oversized_content','Source exceeds bounded extraction limits (1 MiB raw / 256 KiB useful HTML)',false);throw e;}if(/verify you are human|access denied|enable javascript and cookies to continue|<title[^>]*>[^<]*captcha/i.test(html))throw new SourceError('blocked','Source presents an access barrier',false);
  return {url:url.href,html};
 }throw new SourceError('redirect','Too many redirects',false);
}
export function plain(value:string){return value.replace(/<(script|style|noscript|nav|footer|header)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|lt|gt|#\d+);/g,' ').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[redacted]').replace(/(?:\+?\d[\d ()-]{8,}\d)/g,'[redacted]').replace(/\s+/g,' ').trim();}
export function assertAdmin(value:boolean){if(!value)throw new HttpError(403,'Administrator access required.');}
