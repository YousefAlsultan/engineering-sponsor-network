import {iso} from './model.ts';
import {alert} from './store.ts';

// First cover every published listing, then revisit incomplete evidence at most
// twice. Completed reports wait for the founder; they are never auto-accepted.
export async function priorityPass(db:D1Database,now=Date.now()){
 const pass=await db.prepare("SELECT * FROM sve_priority_pass WHERE id=1 AND status='running'").first<{started_at:string;deadline:string;targets:string}>();
 if(!pass)return null;
 const rows=await db.prepare(`SELECT o.opportunity_id id,o.verification,o.last_checked,
 (SELECT count(*) FROM sve_jobs j JOIN sve_runs r ON r.id=j.run_id WHERE j.target=o.opportunity_id AND j.kind='verify' AND r.started_at>=? AND j.status IN('done','failed','deferred')) attempts,
 EXISTS(SELECT 1 FROM sve_completed_reports c WHERE c.opportunity_id=o.opportunity_id AND c.status='ready') ready
 FROM sve_opportunities o WHERE o.publication='published' AND o.opportunity_id IN(SELECT value FROM json_each(?))`).bind(pass.started_at,pass.targets).all<{id:string;verification:string;last_checked:string|null;attempts:number;ready:number}>();
 const pending=rows.results.filter(r=>!r.last_checked||r.last_checked<pass.started_at||r.verification!=='verified'&&!r.ready&&r.attempts<3);
 if(Date.parse(pass.deadline)<=now||!pending.length){
  const summary={total:JSON.parse(pass.targets).length,checked:rows.results.filter(r=>r.last_checked&&r.last_checked>=pass.started_at).length,verified:rows.results.filter(r=>r.verification==='verified').length,readyForReview:rows.results.filter(r=>r.ready).length,unresolved:rows.results.filter(r=>r.verification!=='verified'&&!r.ready).map(r=>r.id)};
  const status=Date.parse(pass.deadline)<=now?'deadline':'completed';
  await db.prepare("UPDATE sve_priority_pass SET status=?,completed_at=?,summary=? WHERE id=1 AND status='running'").bind(status,iso(now),JSON.stringify(summary)).run();
  await alert(db,'published-verification-pass',`Published-directory verification pass ${status}. ${summary.checked}/${summary.total} checked; ${summary.verified} verified; ${summary.readyForReview} reports await a decision. Unresolved listings remain application-disabled.`,summary.unresolved.length?'warning':'info');
  return null;
 }
 return {ids:pending.sort((a,b)=>a.attempts-b.attempts||(a.last_checked??'').localeCompare(b.last_checked??'')).map(r=>r.id),deadline:pass.deadline};
}
