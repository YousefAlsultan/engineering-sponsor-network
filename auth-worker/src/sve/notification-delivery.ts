import {iso,nextDue,type SveEnv} from './model.ts';
import {captureReports,reconcileDecisions} from './reviews.ts';
import {alert} from './store.ts';
import type {ResearchReport} from './research.ts';
const dashboard='https://sponsierra.com/admin/sponsor-intelligence';
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
type Batch={id:string;kind:'reports'|'summary';attempts:number;lease_token:string;summary_json:string|null};

async function recoverReports(db:D1Database,now:number){
 const config=await db.prepare('SELECT backfill_completed FROM sve_delivery_config WHERE id=1').first<{backfill_completed:number}>();
 if(!config?.backfill_completed){await captureReports(db,undefined,now);await db.prepare('UPDATE sve_delivery_config SET backfill_completed=1 WHERE id=1').run();}
 const pending=await db.prepare('SELECT opportunity_id,attempts FROM sve_report_capture_queue WHERE available_at<=? ORDER BY available_at LIMIT 1').bind(iso(now)).first<{opportunity_id:string;attempts:number}>();
 if(pending)try{await captureReports(db,pending.opportunity_id,now);}catch{await db.prepare('UPDATE sve_report_capture_queue SET attempts=attempts+1,available_at=? WHERE opportunity_id=?').bind(iso(now+Math.min(3600000,60000*2**Math.min(pending.attempts,6))),pending.opportunity_id).run();await alert(db,'report_capture:'+pending.opportunity_id,'A report is queued for automatic delivery recovery.','warning');}
}
async function queueSummary(db:D1Database,now:number){
 const settings=await db.prepare('SELECT * FROM sve_report_email_schedule WHERE id=1').first<{next_due:string;enabled:number}>();if(!settings?.enabled||Date.parse(settings.next_due)>now)return;
 const [listings,reports,jobs,usage]=await db.batch<Record<string,unknown>>([
  db.prepare("SELECT count(*) total,sum(verification='verified') verified FROM sve_opportunities WHERE publication='published'"),
  db.prepare("SELECT count(*) ready FROM sve_completed_reports WHERE status='ready'"),
  db.prepare("SELECT status,count(*) count FROM sve_jobs WHERE run_id=(SELECT id FROM sve_runs ORDER BY started_at DESC LIMIT 1) GROUP BY status"),
  db.prepare('SELECT total FROM sve_usage WHERE month=?').bind(iso(now).slice(0,7))
 ]);
 const summary={published:listings.results[0]?.total??0,verified:listings.results[0]?.verified??0,ready:reports.results[0]?.ready??0,jobs:jobs.results,credits:usage.results[0]?.total??0};
 await db.batch([
  db.prepare("INSERT OR IGNORE INTO sve_notification_batches(id,kind,due_at,created_at,summary_json) VALUES(?,'summary',?,?,?)").bind('summary:'+settings.next_due,settings.next_due,iso(now),JSON.stringify(summary)),
  db.prepare('UPDATE sve_report_email_schedule SET next_due=? WHERE id=1 AND next_due=?').bind(nextDue(settings.next_due,now),settings.next_due)
 ]);
}
async function deliverReports(env:SveEnv,now:number){
 if(!env.SVE_DB)return;
 const db=env.SVE_DB;await recoverReports(db,now);await reconcileDecisions(db);
 if(!env.REPORT_EMAIL||!env.REPORT_RECIPIENT)return;
 await queueSummary(db,now);
 // A terminated sender may already have handed the message to the provider.
 const expired=await db.prepare("UPDATE sve_notification_batches SET status='uncertain',error_code='interrupted_send' WHERE status='leased' AND lease_until<? RETURNING id").bind(iso(now)).all();
 if(expired.results.length)await alert(db,'notification_uncertain','Email delivery needs provider reconciliation after an interrupted send. Completed reports are safe in the dashboard.','warning');
 const token=crypto.randomUUID();
 const batch=await db.prepare("UPDATE sve_notification_batches SET status='leased',attempts=attempts+1,lease_token=?,lease_until=? WHERE id=(SELECT id FROM sve_notification_batches WHERE status IN('pending','retry') AND due_at<=? AND (kind='reports' AND coalesce((SELECT reports_enabled FROM sve_notification_preferences WHERE id=1),1)=1 OR kind='summary' AND coalesce((SELECT summary_enabled FROM sve_notification_preferences WHERE id=1),1)=1) ORDER BY due_at,id LIMIT 1) AND status IN('pending','retry') RETURNING *").bind(token,iso(now+300000),iso(now)).first<Batch>();
 if(!batch)return;
 try{
  let subject:string,text:string,html:string;
  if(batch.kind==='reports'){
   const rows=await db.prepare("SELECT i.report_json FROM sve_notification_items i JOIN sve_completed_reports r ON r.id=i.report_id JOIN sve_opportunities o ON o.opportunity_id=r.opportunity_id WHERE i.batch_id=? AND r.status='ready' AND r.content_key=i.content_key AND o.revision=json_extract(r.report_json,'$.revision') AND (o.last_checked IS NULL OR o.last_checked<=r.updated_at) AND EXISTS(SELECT 1 FROM json_each(r.report_json,'$.sources') WHERE json_extract(value,'$.retrievedAt')>?) ORDER BY r.ready_at LIMIT 500").bind(batch.id,iso(now-14*86400000)).all<{report_json:string}>();
   const reports=rows.results.map(row=>JSON.parse(row.report_json) as ResearchReport);
   if(!reports.length){const retained=await db.prepare("SELECT count(*) n FROM sve_notification_items i JOIN sve_completed_reports r ON r.id=i.report_id WHERE i.batch_id=? AND r.status='ready' AND r.content_key=i.content_key").bind(batch.id).first<{n:number}>();await db.prepare('UPDATE sve_notification_batches SET status=?,due_at=?,attempts=attempts-1,lease_until=NULL WHERE id=? AND lease_token=?').bind(retained?.n?'retry':'cancelled',iso(now+300000),batch.id,token).run();return;}
   const entries=reports.map(r=>({company:r.company.slice(0,160),types:r.details.types.join(', ').slice(0,300),summary:(r.details.description??r.details.benefits??r.program).slice(0,500)}));
   subject=`SponSierra: ${entries.length} completed research report${entries.length===1?'':'s'} ready for review`;
   text=entries.map(r=>`${r.company}\nSponsorship type: ${r.types}\n${r.summary}\n`).join('\n')+`\nReview evidence and Accept or Reject:\n${dashboard}\n\nNew listings remain private until you accept. These reports were grouped into one five-minute notification window.`;
   html='<h1>New sponsorship research is ready</h1>'+entries.map(r=>`<h2>${escape(r.company)}</h2><p><strong>Sponsorship type:</strong> ${escape(r.types)}</p><p>${escape(r.summary)}</p>`).join('')+`<p><a href="${dashboard}">Review reports in Sponsor Intelligence</a></p><p>Sign in to Accept or Reject. New listings remain private until accepted.</p>`;
  }else{
   const summary=JSON.parse(batch.summary_json??'{}');
   subject='SponSierra: biweekly operational summary';
   text=`Published listings: ${summary.published}\nVerified listings: ${summary.verified}\nReports awaiting review: ${summary.ready}\nMonthly search credits reserved: ${summary.credits} / 1000\n\nCycle job status: ${JSON.stringify(summary.jobs)}\n\n${dashboard}`;
   html=`<h1>Biweekly operational summary</h1><p>Published listings: ${Number(summary.published)}</p><p>Verified listings: ${Number(summary.verified)}</p><p>Reports awaiting review: ${Number(summary.ready)}</p><p>Monthly search credits reserved: ${Number(summary.credits)} / 1000</p><p><a href="${dashboard}">Open Sponsor Intelligence</a></p>`;
  }
  const result=await env.REPORT_EMAIL.send({from:{email:'no-reply@sponsierra.com',name:'SponSierra'},to:env.REPORT_RECIPIENT,subject,text,html});
  await db.prepare("UPDATE sve_notification_batches SET status='sent',sent_at=?,message_id=?,lease_until=NULL WHERE id=? AND lease_token=? AND status='leased'").bind(iso(now),result?.messageId??null,batch.id,token).run();
 }catch(error){
  const code=error instanceof Error&&'code' in error?String(error.code):'unknown_outcome';
  const retry=['E_RATE_LIMIT_EXCEEDED','E_DAILY_LIMIT_EXCEEDED','E_EMAIL_SENDING_NOT_READY'].includes(code)&&batch.attempts<5;
  const knownRejection=/^E_(?:VALIDATION|FIELD|TOO_MANY|SENDER|RECIPIENT|ACCOUNT|CONTENT|RATE_LIMIT|DAILY_LIMIT|EMAIL_SENDING)/.test(code);
  const status=retry?'retry':knownRejection?'failed':'uncertain';
  await db.prepare('UPDATE sve_notification_batches SET status=?,error_code=?,due_at=?,lease_until=NULL WHERE id=? AND lease_token=?').bind(status,code.slice(0,100),iso(now+Math.min(3600000,60000*2**batch.attempts)),batch.id,token).run();
  await alert(db,'notification:'+batch.id,retry?'A report email was temporarily rejected and will retry automatically.':'A report email could not be confirmed. Completed reports remain in the dashboard.','warning');
 }
}

export async function notifyReports(env:SveEnv,now=Date.now()){
 if(!env.SVE_DB)return;
 await env.SVE_DB.prepare('INSERT INTO sve_delivery_health(id,last_started) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_started=excluded.last_started').bind(iso(now)).run();
 await deliverReports(env,now);
 await env.SVE_DB.prepare('UPDATE sve_delivery_health SET last_completed=? WHERE id=1').bind(iso(now)).run();
}
