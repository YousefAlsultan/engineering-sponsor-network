import {INTERVAL,iso,hash,type Evidence} from './model.ts';
import {queueReportNotification,reportContentKey} from './outbox.ts';
import {assess} from './verification.ts';
import {configuration} from './store.ts';
import {completeReport,reportKey,type ResearchReport} from './research.ts';
export async function currentReports(db:D1Database,opportunityId?:string){
 const {config}=await configuration(db);
 const [rows,sources,changes]=await db.batch<Record<string,unknown>>([
  db.prepare("SELECT o.id,o.program_name,c.name,c.identity_approved,s.* FROM sponsorship_opportunities o JOIN sve_companies c ON c.company_id=o.company_id JOIN sve_opportunities s ON s.opportunity_id=o.id WHERE s.publication IN('pending','published') AND NOT EXISTS(SELECT 1 FROM sve_candidates candidate WHERE candidate.opportunity_id=o.id AND candidate.duplicate_of IS NOT NULL AND candidate.status='pending') AND (? IS NULL OR o.id=?) LIMIT 500".replace('c.name','(SELECT name FROM companies WHERE id=c.company_id) AS name')).bind(opportunityId??null,opportunityId??null),
  db.prepare("SELECT * FROM sve_evidence WHERE validity IN('valid','pending') AND retrieved_at>? AND (? IS NULL OR opportunity_id=?) ORDER BY retrieved_at DESC LIMIT 3000").bind(iso(Date.now()-INTERVAL),opportunityId??null,opportunityId??null),
  db.prepare("SELECT * FROM sve_changes WHERE status IN('pending','deferred') AND (? IS NULL OR opportunity_id=?) ORDER BY created_at DESC LIMIT 500").bind(opportunityId??null,opportunityId??null)
 ]);
 const reports:ResearchReport[]=[];
 for(const row of rows.results){
  const evidence:Evidence[]=sources.results.filter(e=>e.opportunity_id===row.id&&config.sourceCategories.includes(e.category as Evidence['category'])).map(e=>({id:String(e.id),category:e.category as Evidence['category'],url:e.source_url as string|null,title:String(e.source_title),excerpt:String(e.excerpt),hash:String(e.content_hash),retrievedAt:String(e.retrieved_at),publishedAt:e.published_at as string|null,claims:JSON.parse(String(e.claim)),identityApproved:!!row.identity_approved,reviewed:!!e.reviewed_by,private:!!e.private}));
  const result=assess(evidence,config.threshold);if(!completeReport(result,evidence).ready)continue;
  const change=row.publication==='pending'?undefined:changes.results.find(c=>c.opportunity_id===row.id&&c.base_revision===row.revision);
  if(row.publication!=='pending'&&!change)continue;
  // Possible duplicates are research tasks, never a founder's separate identity approval.
  const changeId=change?String(change.id):null;
  reports.push({revision:Number(row.revision),key:await reportKey(String(row.id),Number(row.revision),evidence,changeId),id:String(row.id),changeId,kind:change?'change':'new',company:String(row.name),program:String(row.program_name),availability:result.availability,confidence:result.confidence,details:result.details,current:change?JSON.parse(String(change.before_json)):null,recommendation:result.availability==='historical'?'Accept as documented sponsorship history. Applications stay disabled.':'Accept the evidence-backed listing. Application availability follows the verified program status.',sources:evidence.filter(e=>e.url&&!e.private).map(e=>({title:e.title,url:e.url!,excerpt:e.excerpt,category:e.category,retrievedAt:e.retrievedAt})),reasons:result.reasons});
 }
 return reports;
}

export async function captureReports(db:D1Database,opportunityId?:string,now=Date.now()){
 const reports=await currentReports(db,opportunityId);
 for(const report of reports){
  const id=await hash(report.id+'|'+(report.changeId??'new')),content=await reportContentKey(report),stamp=iso(now);
  await db.prepare("INSERT INTO sve_completed_reports(id,opportunity_id,change_id,report_json,content_key,ready_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET report_json=excluded.report_json,content_key=excluded.content_key,updated_at=excluded.updated_at WHERE status='ready' AND report_json<>excluded.report_json").bind(id,report.id,report.changeId,JSON.stringify(report),content,stamp,stamp).run();
  const active=await db.prepare("SELECT id FROM sve_completed_reports WHERE id=? AND status='ready'").bind(id).first();
  if(active)await queueReportNotification(db,id,report,content,now);
 }
 if(opportunityId)await db.prepare('DELETE FROM sve_report_capture_queue WHERE opportunity_id=?').bind(opportunityId).run();
 return reports;
}

export async function readyReports(db:D1Database){
 const config=await db.prepare('SELECT backfill_completed FROM sve_delivery_config WHERE id=1').first<{backfill_completed:number}>();if(!config?.backfill_completed){await captureReports(db);await db.prepare('UPDATE sve_delivery_config SET backfill_completed=1 WHERE id=1').run();}
 await reconcileDecisions(db);
 const saved=await db.prepare("SELECT r.id,r.report_json,r.ready_at,r.updated_at,o.revision,o.last_checked FROM sve_completed_reports r JOIN sve_opportunities o ON o.opportunity_id=r.opportunity_id WHERE r.status='ready' ORDER BY r.ready_at,r.id LIMIT 500").all<{id:string;report_json:string;ready_at:string;updated_at:string;revision:number;last_checked:string|null}>();
 return saved.results.map(row=>{const report=JSON.parse(row.report_json) as ResearchReport;return {...report,deliveryId:row.id,readyAt:row.ready_at,approvalReady:row.revision===report.revision&&(!row.last_checked||row.last_checked<=row.updated_at)&&report.sources.some(s=>Date.parse(s.retrievedAt)>Date.now()-INTERVAL)};});
}

export async function reconcileDecisions(db:D1Database){
 // Reconcile decisions made through either the unified or advanced workflow.
 await db.prepare("UPDATE sve_completed_reports SET status=CASE WHEN change_id IS NULL THEN CASE WHEN (SELECT publication FROM sve_opportunities WHERE opportunity_id=sve_completed_reports.opportunity_id)='published' THEN 'accepted' ELSE 'rejected' END ELSE CASE WHEN (SELECT status FROM sve_changes WHERE id=change_id)='approved' THEN 'accepted' ELSE 'rejected' END END,decided_at=? WHERE status='ready' AND ((change_id IS NULL AND (SELECT publication FROM sve_opportunities WHERE opportunity_id=sve_completed_reports.opportunity_id) IN('published','rejected','merged')) OR (change_id IS NOT NULL AND (SELECT status FROM sve_changes WHERE id=change_id) IN('approved','rejected')))").bind(iso()).run();
}
