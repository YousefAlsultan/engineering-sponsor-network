import {INTERVAL,iso,type Evidence} from './model.ts';
import {assess} from './verification.ts';
import {configuration} from './store.ts';
import {completeReport,reportKey,type ResearchReport} from './research.ts';
export async function readyReports(db:D1Database){
 const {config}=await configuration(db);
 const [rows,sources,changes]=await db.batch<Record<string,unknown>>([
  db.prepare("SELECT o.id,o.program_name,c.name,c.identity_approved,s.* FROM sponsorship_opportunities o JOIN sve_companies c ON c.company_id=o.company_id JOIN sve_opportunities s ON s.opportunity_id=o.id WHERE s.publication IN('pending','published') AND NOT EXISTS(SELECT 1 FROM sve_candidates candidate WHERE candidate.opportunity_id=o.id AND candidate.duplicate_of IS NOT NULL AND candidate.status='pending') LIMIT 500".replace('c.name','(SELECT name FROM companies WHERE id=c.company_id) AS name')),
  db.prepare("SELECT * FROM sve_evidence WHERE validity IN('valid','pending') AND retrieved_at>? ORDER BY retrieved_at DESC LIMIT 3000").bind(iso(Date.now()-INTERVAL)),
  db.prepare("SELECT * FROM sve_changes WHERE status IN('pending','deferred') ORDER BY created_at DESC LIMIT 500")
 ]);
 const reports:ResearchReport[]=[];
 for(const row of rows.results){
  const evidence:Evidence[]=sources.results.filter(e=>e.opportunity_id===row.id&&config.sourceCategories.includes(e.category as Evidence['category'])).map(e=>({id:String(e.id),category:e.category as Evidence['category'],url:e.source_url as string|null,title:String(e.source_title),excerpt:String(e.excerpt),hash:String(e.content_hash),retrievedAt:String(e.retrieved_at),publishedAt:e.published_at as string|null,claims:JSON.parse(String(e.claim)),identityApproved:!!row.identity_approved,reviewed:!!e.reviewed_by,private:!!e.private}));
  const result=assess(evidence,config.threshold);if(!completeReport(result,evidence).ready)continue;
  const change=row.publication==='pending'?undefined:changes.results.find(c=>c.opportunity_id===row.id&&c.base_revision===row.revision);
  if(row.publication!=='pending'&&!change)continue;
  // Possible duplicates are research tasks, never a founder's separate identity approval.
  const changeId=change?String(change.id):null;
  reports.push({key:await reportKey(String(row.id),Number(row.revision),evidence,changeId),id:String(row.id),changeId,kind:change?'change':'new',company:String(row.name),program:String(row.program_name),availability:result.availability,confidence:result.confidence,details:result.details,current:change?JSON.parse(String(change.before_json)):null,recommendation:result.availability==='historical'?'Accept as documented sponsorship history. Applications stay disabled.':'Accept the evidence-backed listing. Application availability follows the verified program status.',sources:evidence.filter(e=>e.url&&!e.private).map(e=>({title:e.title,url:e.url!,excerpt:e.excerpt,category:e.category,retrievedAt:e.retrievedAt})),reasons:result.reasons});
 }
 return reports;
}
