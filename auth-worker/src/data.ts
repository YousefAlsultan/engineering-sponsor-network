import {body,bytes,HttpError,json,text} from './http.ts';
export type Account={id:string;email:string;name:string;emailVerified:boolean};
type StorageEnv=Pick<Cloudflare.Env,'DB'|'MEDIA'>&{SVE_DB?:D1Database};
const fields=['display_name','headline','university','organization','major','graduation_year','location','bio','skills','featured_project','portfolio_url','contact_email','avatar_url','banner_url'] as const;
export function defaultProfile(user:Account){return Object.fromEntries([...fields.map(field=>[field,field==='display_name'?user.name:'']),['user_id',user.id]]);}
export async function profile(env:StorageEnv,user:Account){
  const now=new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO profiles(user_id,payload,updated_at) VALUES(?,?,?) ON CONFLICT DO NOTHING').bind(user.id,JSON.stringify(defaultProfile(user)),now),
    env.DB.prepare("INSERT INTO memberships(user_id,tier,created_at) VALUES(?,'free',?) ON CONFLICT DO NOTHING").bind(user.id,now)
  ]);
  const row=await env.DB.prepare('SELECT payload FROM profiles WHERE user_id=?').bind(user.id).first<{payload:string}>();
  return JSON.parse(row!.payload) as Record<string,string>;
}
function mediaKey(value:string,user:Account){
  const prefix=`/api/media/${user.id}/`;
  if(!value.startsWith(prefix))throw new HttpError(400,'Only your own uploaded profile pictures can be used.');
  const file=value.slice(prefix.length);
  if(!/^(avatar|banner)-[a-f0-9-]{36}\.jpg$/.test(file))throw new HttpError(400,'Invalid media key.');
  return `${user.id}/${file}`;
}
export async function handleMedia(request:Request,env:StorageEnv,user:Account){
  const path=new URL(request.url).pathname;
  if(request.method==='DELETE'&&path==='/api/media'){
    const input=await body(request);if(!Array.isArray(input.keys)||input.keys.length>30)throw new HttpError(400,'Invalid cleanup request.');
    const current=await profile(env,user),active=new Set([current.avatar_url,current.banner_url]);
    for(const item of input.keys){const key=text(item,200,1);mediaKey('/api/media/'+key,user);if(active.has('/api/media/'+key))throw new HttpError(409,'That picture is still in use.');}
    for(const key of input.keys as string[]){await env.MEDIA.delete(key);await env.DB.prepare('DELETE FROM media_objects WHERE object_key=? AND user_id=?').bind(key,user.id).run();}
    return json({data:input.keys});
  }
  const key=mediaKey(path,user);
  if(request.method==='PUT'){
    const data=await bytes(request,6*1024*1024);
    if(data[0]!==255||data[1]!==216||data[2]!==255)throw new HttpError(400,'Upload a valid JPEG picture.');
    const now=Date.now();
    const inserted=await env.DB.prepare("INSERT INTO media_objects(object_key,user_id,created_at,status) VALUES(?,?,?,'staged') ON CONFLICT DO NOTHING RETURNING object_key").bind(key,user.id,now).first();
    if(!inserted)throw new HttpError(409,'Choose a new file name for this upload.');
    await env.MEDIA.put(key,data,{httpMetadata:{contentType:'image/jpeg',cacheControl:'private, no-store'}});
    return json({data:{path:key}});
  }
  if(request.method==='GET'){
    const p=await profile(env,user);if(![p.avatar_url,p.banner_url].includes(path))throw new HttpError(404,'Picture not found.');
    const object=await env.MEDIA.get(key);if(!object)throw new HttpError(404,'Picture not found.');
    return new Response(object.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  throw new HttpError(405,'Method not allowed.');
}
export async function handleData(request:Request,env:StorageEnv,user:Account){
  const url=new URL(request.url),table=url.pathname.split('/').pop();
  const input=request.method==='GET'?{}:await body(request);
  const payload=(input.values??{}) as Record<string,unknown>,filters=(input.filters??{}) as Record<string,unknown>;
  const now=new Date().toISOString();
  if(table==='student_profiles'){
    const current=await profile(env,user);
    if(request.method==='GET')return json({data:[current]});
    if(request.method!=='PATCH')throw new HttpError(405,'Method not allowed.');
    const next={...current};for(const field of fields)if(field in payload)next[field]=text(payload[field],['bio','featured_project'].includes(field)?600:field.endsWith('_url')?500:280);
    for(const field of ['avatar_url','banner_url'])if(next[field]){
      const key=mediaKey(next[field],user);
      const exists=await env.DB.prepare('SELECT object_key FROM media_objects WHERE object_key=? AND user_id=?').bind(key,user.id).first();
      if(!exists||!await env.MEDIA.head(key))throw new HttpError(400,'Upload the picture before saving it.');
    }
    if((filters.avatar_url!==undefined&&filters.avatar_url!==current.avatar_url)||(filters.banner_url!==undefined&&filters.banner_url!==current.banner_url))throw new HttpError(409,'Your photos changed in another tab. Refresh and try again.');
    const result=await env.DB.prepare('UPDATE profiles SET payload=?,updated_at=? WHERE user_id=? AND payload=? RETURNING user_id').bind(JSON.stringify(next),now,user.id,JSON.stringify(current)).first();
    if(!result)throw new HttpError(409,'Your profile changed. Refresh before saving.');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM affiliations WHERE user_id=?').bind(user.id),
      ...(['university','organization'] as const).filter(kind=>next[kind]).map(kind=>env.DB.prepare('INSERT INTO affiliations(user_id,kind,name,verified) VALUES(?,?,?,0)').bind(user.id,kind,next[kind]))
    ]);
    // Delete removed objects now; staged uploads are swept by the scheduled worker.
    const kept=new Set([next.avatar_url,next.banner_url]);
    for(const old of [current.avatar_url,current.banner_url])if(old&&!kept.has(old)){
      const key=mediaKey(old,user);try{await env.MEDIA.delete(key);await env.DB.prepare('DELETE FROM media_objects WHERE object_key=? AND user_id=?').bind(key,user.id).run();}catch{/* Client cleanup and scheduled sweep retry. */}
    }
    return json({data:[{user_id:user.id}]});
  }
  if(table==='student_memberships'&&request.method==='GET'){
    await profile(env,user);
    return json({data:[{user_id:user.id,tier:'free',osu_email_verified:user.emailVerified&&/@(?:buckeyemail\.)?osu\.edu$/i.test(user.email),osu_trial_expires_at:null,billing_status:'free',paid_until:null}]});
  }
  if(table==='saved_sponsors'){
    if(request.method==='GET'){const rows=await env.DB.prepare('SELECT sponsor_id,created_at FROM saved_sponsors WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all();return json({data:rows.results});}
    const id=text(request.method==='DELETE'?filters.sponsor_id:payload.sponsor_id,40,1);
    const published=env.SVE_DB&&/^sve-[a-f0-9]{24}$/.test(id)?await env.SVE_DB.prepare("SELECT opportunity_id FROM sve_opportunities WHERE opportunity_id=? AND publication='published'").bind(id).first():null;
    if(!/^sponsor-([1-9]|1[0-9]|2[0-7])$/.test(id)&&!published)throw new HttpError(400,'Unknown sponsor.');
    if(request.method==='DELETE')await env.DB.prepare('DELETE FROM saved_sponsors WHERE user_id=? AND sponsor_id=?').bind(user.id,id).run();
    else if(request.method==='POST')await env.DB.prepare('INSERT INTO saved_sponsors(user_id,sponsor_id,created_at) VALUES(?,?,?) ON CONFLICT DO NOTHING').bind(user.id,id,now).run();
    else throw new HttpError(405,'Method not allowed.');
    return json({data:[{sponsor_id:id}]});
  }
  if(table==='student_posts'){
    if(request.method==='GET'){const rows=await env.DB.prepare('SELECT id,body,created_at FROM student_posts WHERE user_id=? ORDER BY created_at DESC LIMIT 20').bind(user.id).all();return json({data:rows.results});}
    if(request.method==='POST'){const id=crypto.randomUUID(),message=text(payload.body,4000,1).trim();await env.DB.prepare('INSERT INTO student_posts(id,user_id,body,created_at) VALUES(?,?,?,?)').bind(id,user.id,message,now).run();return json({data:[{id,body:message,created_at:now}]});}
  }
  throw new HttpError(404,'Resource not found.');
}
export async function handleRpc(request:Request,env:StorageEnv,user:Account){
  if(request.method!=='POST')throw new HttpError(405,'Method not allowed.');
  const input=await body(request),route=new URL(request.url).pathname.split('/').pop(),now=new Date().toISOString();
  if(route==='submit_software_feedback'){
    const id=text(input.submission_id,36,36);if(!/^[a-f0-9-]{36}$/.test(id))throw new HttpError(400,'Invalid submission.');
    const category=text(input.feedback_category,40,1);if(!['Suggestion','Bug report','Other'].includes(category))throw new HttpError(400,'Invalid category.');
    const title=text(input.feedback_title,120,3),message=text(input.feedback_message,1800,10);
    await env.DB.prepare('INSERT INTO software_feedback(id,user_id,title,category,message,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(id,user.id,title,category,message,now).run();
    return json({data:{id}});
  }
  if(route==='record_student_activity'){
    const action=text(input.action,30,1);if(!['signed_in','profile_updated'].includes(action))throw new HttpError(400,'Invalid activity.');
    await env.DB.prepare('INSERT INTO student_activity(id,user_id,event_type,occurred_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),user.id,action,now).run();return json({data:{ok:true}});
  }
  throw new HttpError(404,'Resource not found.');
}
