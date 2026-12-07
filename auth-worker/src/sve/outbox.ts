import {hash,iso} from './model.ts';
import type {ResearchReport} from './research.ts';
export const EMAIL_WINDOW=5*60000;
export const reportContentKey=(r:ResearchReport)=>hash(JSON.stringify([r.id,r.kind,r.changeId,r.company,r.program,r.details,r.availability]));
export async function queueReportNotification(db:D1Database,reportId:string,report:ResearchReport,contentKey:string,now:number){
 if(await db.prepare('SELECT content_key FROM sve_notification_items WHERE content_key=?').bind(contentKey).first())return;
 let due=iso(now+EMAIL_WINDOW),id='reports:'+crypto.randomUUID();
 const oldKey=await hash(JSON.stringify([report.id,report.kind,report.changeId,report.details,report.availability]));
 const previous=await db.prepare("SELECT slot,sent_at FROM sve_report_email_deliveries WHERE status='sent' AND EXISTS(SELECT 1 FROM json_each(report_keys) WHERE value=?) LIMIT 1").bind(oldKey).first<{slot:string;sent_at:string|null}>();
 if(previous){id='legacy:'+previous.slot;due=previous.slot;}
 else {const window=await db.prepare('INSERT INTO sve_notification_window(id,batch_id,due_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET batch_id=CASE WHEN due_at<=? THEN excluded.batch_id ELSE batch_id END,due_at=CASE WHEN due_at<=? THEN excluded.due_at ELSE due_at END RETURNING batch_id,due_at').bind(id,due,iso(now),iso(now)).first<{batch_id:string;due_at:string}>();id=window!.batch_id;due=window!.due_at;}
 await db.batch([
  db.prepare("INSERT OR IGNORE INTO sve_notification_batches(id,kind,status,due_at,created_at,sent_at) VALUES(?,'reports',?,?,?,?)").bind(id,previous?'sent':'pending',due,iso(now),previous?.sent_at??null),
  db.prepare("INSERT OR IGNORE INTO sve_notification_items(content_key,report_id,batch_id,report_json) VALUES(?,?,?,?)").bind(contentKey,reportId,id,JSON.stringify(report))
 ]);
}
