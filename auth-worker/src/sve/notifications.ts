import {iso,nextDue,hash,type SveEnv} from './model.ts';
import {readyReports} from './reviews.ts';
import {alert} from './store.ts';
export async function notifyReports(env:SveEnv,now=Date.now()){
 if(!env.SVE_DB||!env.REPORT_EMAIL||!env.REPORT_RECIPIENT)return;
 const db=env.SVE_DB,settings=await db.prepare('SELECT * FROM sve_report_email_schedule WHERE id=1').first<{next_due:string;enabled:number}>();
 if(!settings?.enabled||Date.parse(settings.next_due)>now)return;
 const reports=await readyReports(db),sent=await db.prepare("SELECT report_keys FROM sve_report_email_deliveries WHERE status='sent' ORDER BY slot DESC LIMIT 100").all<{report_keys:string}>();
 const seen=new Set(sent.results.flatMap(r=>JSON.parse(r.report_keys) as string[]));const keyed=await Promise.all(reports.map(async r=>({key:await hash(JSON.stringify([r.id,r.kind,r.changeId,r.details,r.availability]))})));const fresh=keyed.filter(r=>!seen.has(r.key));
 // One claimant per 14-day slot. Advance before sending; an ambiguous transport
 // outcome must not cause repeated emails from every five-minute scheduler tick.
 const claimed=await db.prepare("INSERT OR IGNORE INTO sve_report_email_deliveries(slot,status,report_keys,report_count,created_at) VALUES(?,?,?,?,?) RETURNING slot").bind(settings.next_due,fresh.length?'sending':'empty',JSON.stringify(fresh.map(r=>r.key)),fresh.length,iso(now)).first();
 await db.prepare('UPDATE sve_report_email_schedule SET next_due=? WHERE id=1 AND next_due=?').bind(nextDue(settings.next_due,now),settings.next_due).run();
 if(!claimed||!fresh.length)return;
 try{
  const count=fresh.length,url='https://sponsierra.com/admin/sponsor-intelligence';
  const result=await env.REPORT_EMAIL.send({from:{email:'no-reply@sponsierra.com',name:'SponSierra'},to:env.REPORT_RECIPIENT,subject:`SponSierra: ${count} new research report${count===1?'':'s'} to review`,text:`You have ${count} new completed sponsorship research report${count===1?'':'s'} ready for your decision.\n\nSign in to review the evidence and Accept or Reject each report:\n${url}\n\nIncomplete research remains internal. This is your every-two-weeks report notification.`,html:`<h1>Your sponsorship research is ready</h1><p>${count} new completed report${count===1?' is':'s are'} waiting for your decision.</p><p><a href="${url}">Review reports in Sponsor Intelligence</a></p><p>Sign in to review the evidence and Accept or Reject. Incomplete research remains internal.</p><p>Your report notification is sent every two weeks when new reports are ready.</p>`});
  await db.prepare("UPDATE sve_report_email_deliveries SET status='sent',sent_at=?,message_id=? WHERE slot=?").bind(iso(now),result?.messageId??null,settings.next_due).run();
 }catch{
  await db.prepare("UPDATE sve_report_email_deliveries SET status='failed' WHERE slot=?").bind(settings.next_due).run();
  await alert(db,'report_email_failed','The report email could not be confirmed. Reports remain available in Sponsor Intelligence.','warning');
 }
}
