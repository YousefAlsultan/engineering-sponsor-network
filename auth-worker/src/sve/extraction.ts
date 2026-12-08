import {reserveCredit,settleCredits} from './discovery.ts';
import {boundedText,safeUrl,SourceError,plain,type Fetcher} from './sources.ts';
import {iso,type SveEnv} from './model.ts';
export async function extractKnown(env:SveEnv,job:string,urls:string[],fetcher:Fetcher=fetch){
 if(!env.SVE_DB||!env.TAVILY_API_KEY)throw new SourceError('search_unconfigured','Extraction is not configured',false);
 const db=env.SVE_DB,unique=[...new Set(urls.map(u=>safeUrl(u).href))].slice(0,5);if(!unique.length)return [];
 // Caller must first establish compliant direct access; never invoke for robots/access barriers.
 if(!await reserveCredit(db,job,'verification',Date.now(),1,'extract'))throw new SourceError('budget','Extraction free allowance exhausted',false);
 const response=await fetcher('https://api.tavily.com/extract',{method:'POST',headers:{Authorization:'Bearer '+env.TAVILY_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({urls:unique,extract_depth:'basic',format:'text',include_images:false,include_usage:true,timeout:10}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new SourceError(response.status===401?'search_auth':response.status===429?'search_rate_limit':'extract_failure','Source extraction request failed',true);
 const data=JSON.parse(await boundedText(response,262144));if(!Array.isArray(data.results)||data.results.length>unique.length||data.results.some((r:Record<string,unknown>)=>typeof r.url!=='string'||typeof r.raw_content!=='string'||!unique.includes(String(r.url))))throw new SourceError('invalid_provider','Invalid extraction response',false);
 const cost=data.usage?.credits;if(typeof cost!=='number')throw new SourceError('invalid_provider','Extraction cost is missing; conservative reservation retained',false);
 await settleCredits(db,job,'extract',cost);
 const results=data.results.map((r:{url:string;raw_content:string})=>({url:r.url,text:plain(r.raw_content).slice(0,24000)})).filter((r:{text:string})=>r.text&&!/verify you are human|access denied|captcha|enable javascript and cookies to continue/i.test(r.text));
 await db.batch(results.map((r:{url:string;text:string})=>db.prepare('INSERT INTO sve_extraction_cache(source_url,content,retrieved_at,expires_at) VALUES(?,?,?,?) ON CONFLICT(source_url) DO UPDATE SET content=excluded.content,retrieved_at=excluded.retrieved_at,expires_at=excluded.expires_at').bind(r.url,r.text,iso(),iso(Date.now()+86400000))));return results as {url:string;text:string}[];
}
export async function extractionFallback(env:SveEnv,job:string,url:string,fetcher:Fetcher=fetch){const cached=await env.SVE_DB!.prepare('SELECT content FROM sve_extraction_cache WHERE source_url=? AND expires_at>?').bind(url,iso()).first<{content:string}>();if(cached)return cached.content;const out=await extractKnown(env,job,[url],fetcher);if(!out.length)throw new SourceError('extract_failure','No usable compliant extraction',false);return out[0].text;}
