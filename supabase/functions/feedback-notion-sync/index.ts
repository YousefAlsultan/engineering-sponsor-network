import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
const expectedDigest='a98a614b9e1df89952d51bc59de0195489fa98bbeded4dbf2acccebcee9fddcc';
const sourceId='41f60d63-f628-8197-bff8-000bbff88267';
Deno.serve(async request=>{
 const supplied=request.headers.get('x-cron-secret')||'';
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(supplied)))).map(byte=>byte.toString(16).padStart(2,'0')).join('');
 if(request.method!=='POST'||digest!==expectedDigest)return Response.json({error:'Unauthorized'},{status:401});
 const token=Deno.env.get('NOTION_INTEGRATION_TOKEN');
 if(!token)return Response.json({error:'Notion connection missing'},{status:503});
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:rows,error}=await admin.from('software_feedback').select('id,title,category,message,created_at').is('notion_synced_at',null).order('created_at').limit(15);
 if(error)return Response.json({error:'Feedback queue unavailable'},{status:500});
 async function notion(path:string,body:unknown){const response=await fetch('https://api.notion.com/v1'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03','Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw new Error('Notion HTTP '+response.status);return response.json();}
 let synced=0;const errors:string[]=[];
 for(const row of rows||[]){try{
   const existing=await notion('/data_sources/'+sourceId+'/query',{page_size:1,filter:{property:'Submission ID',rich_text:{equals:row.id}}});
   if(!existing.results?.length)await notion('/pages',{parent:{type:'data_source_id',data_source_id:sourceId},properties:{Feedback:{title:[{text:{content:row.title}}]},'Submission ID':{rich_text:[{text:{content:row.id}}]},Category:{select:{name:row.category}},Message:{rich_text:[{text:{content:row.message}}]},Status:{select:{name:'New'}},Submitted:{date:{start:row.created_at}}}});
   const {error:markError}=await admin.from('software_feedback').update({notion_synced_at:new Date().toISOString()}).eq('id',row.id);
   if(markError)throw new Error('Queue acknowledgement failed');synced++;
 }catch(error){errors.push(error instanceof Error?error.message:'Sync failed');}}
 return Response.json({synced,pending:(rows?.length||0)-synced,errors},{status:errors.length?207:200});
});
