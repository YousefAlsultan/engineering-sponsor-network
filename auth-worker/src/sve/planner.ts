import {hash,iso,type Assessment,type Evidence} from './model.ts';
import {completeReport} from './research.ts';
import {safeUrl,SourceError} from './sources.ts';
import {reserveCredit,type SearchProvider} from './discovery.ts';
type Result={url:string;title:string;content:string};
export function researchQuery(company:string,program:string,domain:string,result?:Assessment,evidence:Evidence[]=[],round=0){
 const missing=result?completeReport(result,evidence).missing.join(' ').toLowerCase():'';
 const focus=/u\.s\.|geograph|united states/i.test(missing)?'sponsorship eligibility United States university engineering teams':/benefit|categor/i.test(missing)?'student team sponsorship benefits grants software manufacturing support':/application|instruction/i.test(missing)?'official sponsorship application requirements how to apply':['engineering student team sponsorship eligibility','student sponsorship program benefits application','university engineering sponsorship United States'][round%3];
 return `${company.slice(0,100)} ${program.slice(0,80)} ${focus} (site:${domain.slice(0,80)} OR site:edu)`;
}
export function officialAlternatives(results:Result[],domain:string,original:string){
 const seen=new Set<string>();return results.filter(r=>{try{const u=safeUrl(r.url),host=u.hostname.replace(/^www\./,'');if(u.href===safeUrl(original).href||seen.has(u.href)||!(host===domain||host.endsWith('.'+domain)||host.endsWith('.edu')))return false;seen.add(u.href);return true;}catch{return false;}}).sort((a,b)=>score(b)-score(a)).slice(0,5);
 function score(r:Result){const u=safeUrl(r.url);return (u.hostname.endsWith('.edu')?0:5)+(/sponsor|student|grant|eligib|appl/i.test(u.pathname)?3:0)+(/sponsor|engineering team/i.test(r.title)?2:0);}
}
export async function cachedSearch(db:D1Database,job:string,query:string,kind:'verification'|'discovery',provider:SearchProvider){
 const key=await hash(query.toLowerCase().replace(/\s+/g,' ').trim()),now=Date.now();
 const cached=await db.prepare('SELECT results_json FROM sve_search_cache WHERE query_key=? AND expires_at>?').bind(key,iso(now)).first<{results_json:string}>();
 if(cached)return JSON.parse(cached.results_json) as Result[];
 if(!await reserveCredit(db,job,kind))throw new SourceError('budget','Search allowance is exhausted or reserved',false);
 const results=(await provider.search(query)).slice(0,5).map(r=>({url:safeUrl(r.url).href,title:r.title.slice(0,200),content:r.content.slice(0,800)}));
 await db.prepare('INSERT INTO sve_search_cache(query_key,query,results_json,expires_at) VALUES(?,?,?,?) ON CONFLICT(query_key) DO UPDATE SET results_json=excluded.results_json,expires_at=excluded.expires_at').bind(key,query,JSON.stringify(results),iso(now+6*3600000)).run();
 await db.prepare("UPDATE sve_search_requests SET status='completed' WHERE job_id=? AND status='reserved'").bind(job).run();return results;
}
export async function sourceCooldown(db:D1Database,url:string){
 const row=await db.prepare('SELECT kind,retry,blocked_until FROM sve_source_failures WHERE source_url=? AND blocked_until>?').bind(safeUrl(url).href,iso()).first<{kind:string;retry:number;blocked_until:string}>();
 if(row)throw new SourceError(row.kind,'A recent source failure is cached; try another permitted official source.',!!row.retry,Date.parse(row.blocked_until)-Date.now());
}
export async function rememberSourceFailure(db:D1Database,url:string,error:unknown){
 if(!(error instanceof SourceError)||!['blocked','robots_disallowed','robots_unavailable','oversized_content','unsafe_content','rate_limit','temporary_server','timeout'].includes(error.kind))return;
 const delay=['blocked','robots_disallowed','unsafe_content'].includes(error.kind)?6*3600000:['robots_unavailable','oversized_content'].includes(error.kind)?3600000:300000;
 await db.prepare('INSERT INTO sve_source_failures(source_url,kind,retry,blocked_until) VALUES(?,?,?,?) ON CONFLICT(source_url) DO UPDATE SET kind=excluded.kind,retry=excluded.retry,blocked_until=excluded.blocked_until').bind(safeUrl(url).href,error.kind,error.retry?1:0,iso(Date.now()+Math.max(delay,error.retryAfter))).run();
}
