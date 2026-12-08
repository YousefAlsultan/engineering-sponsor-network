import {hash,iso,normalized,type Assessment,type Details,type Evidence} from './model.ts';
import {plain,safeUrl} from './sources.ts';
import {fetchSource,type Fetcher} from './sources.ts';
import {addLead} from './discovery.ts';

// Identity is inferred only from the fetched company's own page, never search snippets.
export function resolveIdentity(html:string,url:string,expected:string){
 const host=safeUrl(url).hostname.replace(/^www\./,''),text=plain(html);
 const meta=html.match(/<meta[^>]*(?:property|name)=["']og:site_name["'][^>]*content=["']([^"']+)["']/i)?.[1];
 const known=!expected.includes('.')&&normalized(expected).length>2&&normalized(text).includes(normalized(expected));
 const name=known?expected:meta?plain(meta).trim():null;
 if(!name||name.length>100||!normalized(name)||!normalized(host).includes(normalized(name))&&!known)return null;
 return {name,domain:host};
}
export function completeReport(result:Assessment,evidence:Evidence[]){
 const d=result.details,missing=[...result.mandatory];
 if(result.verification!=='verified')missing.push('Verification safeguards have not passed');
 if(!d.eligibility)missing.push('Documented eligibility');
 if(!d.benefits||!d.types.length)missing.push('Documented sponsorship benefits and categories');
 if(result.availability==='unknown')missing.push('Documented availability');
 if(result.availability==='open'&&(!d.applicationUrl&&!d.applicationMethod||!d.instructions))missing.push('Official application instructions');
 if(!evidence.some(e=>e.url&&!e.private))missing.push('Public official supporting source');
 return {ready:missing.length===0,missing:[...new Set(missing)]};
}
export type ResearchReport={revision?:number;key:string;id:string;changeId:string|null;kind:'new'|'change';company:string;program:string;availability:string;confidence:number;details:Details;current:unknown;recommendation:string;sources:{title:string;url:string;excerpt:string;category:string;retrievedAt:string}[];reasons:string[]};
export async function reportKey(id:string,revision:number,evidence:Evidence[],changeId:string|null){return hash(JSON.stringify([id,revision,changeId,evidence.map(e=>[e.id,e.hash,e.retrievedAt]).sort()]));}
export async function queueResearch(db:D1Database,runId:string,id:string,now=Date.now()){
 await db.prepare("INSERT OR IGNORE INTO sve_jobs(id,run_id,kind,target,priority,available_at) VALUES(?,?,'verify',?,4,?)").bind(runId+':verify:'+id,runId,id,iso(now)).run();
}
export async function researchSource(db:D1Database,id:string,runId:string,fetcher:Fetcher=fetch){
 const lead=await db.prepare("SELECT * FROM sve_source_leads WHERE id=? AND status='pending'").bind(id).first<{source_url:string;source_title:string}>();if(!lead)return {resolved:false};
 const u=safeUrl(lead.source_url);if(!u.hostname.endsWith('.edu'))return {resolved:false};
 const source=await fetchSource(u.href,fetcher);
 // University sponsor sections supply leads only. Each company's page must then establish its own identity and claims.
 const section=source.html.match(/(?:<h[1-6][^>]*>[^<]*(?:sponsors|industry partners)[^<]*<\/h[1-6]>)([\s\S]{0,20000})/i)?.[1];if(!section)return {resolved:false};
 let added=0;for(const m of section.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  if(added>=3)break;let target:URL;try{target=safeUrl(new URL(m[1],source.url).href);}catch{continue;}
  const host=target.hostname.replace(/^www\./,'');if(host===u.hostname||host.endsWith('.edu')||/facebook|linkedin|instagram|youtube|twitter/.test(host))continue;
  const name=plain(m[2]).trim();if(name.length<2||name.length>100)continue;
  const result=await addLead(db,{name,program:'Student engineering sponsorship',website:target.origin,url:target.href,summary:'Company linked from an official university sponsorship section. Current program and eligibility remain unverified.'});
  const opportunityId=result.id??result.duplicate;if(opportunityId)await queueResearch(db,runId,opportunityId);added++;
 }
 if(added)await db.prepare("UPDATE sve_source_leads SET status='converted',reviewed_by='engine',reviewed_at=? WHERE id=?").bind(iso(),id).run();return {resolved:added>0,added};
}
