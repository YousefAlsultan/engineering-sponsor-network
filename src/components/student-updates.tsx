'use client';
import { useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';

export default function StudentUpdates({userId,allowed}:{userId:string|null;allowed:boolean}) {
  const [posts,setPosts]=useState<{id:string;body:string;created_at:string}[]>([]);
  const [body,setBody]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let active=true;
    const client=getSupabaseBrowserClient();
    if(userId&&client)void client.from('student_posts').select('id,body,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(20).then(result=>{
      if(!active)return;
      if(result.error)setMessage('Updates could not be loaded. Refresh to try again.');
      else setPosts(result.data??[]);
    });
    return()=>{active=false;};
  },[userId]);
  const publish=async()=>{
    const client=getSupabaseBrowserClient();
    if(!client||!userId||!allowed||busy)return;
    if(!body.trim()){setMessage('Write an update before publishing.');return;}
    setBusy(true);setMessage('');
    try {
      const result=await client.from('student_posts').insert({user_id:userId,body:body.trim()}).select('id,body,created_at').single();
      if(result.error)throw result.error;
      setPosts(current=>[result.data,...current].slice(0,20));setBody('');setMessage('Your update was published.');
    } catch {setMessage('Your update was not published. Check your connection and whether your membership or trial is still active.');}
    finally {setBusy(false);}
  };
  return <div className="ss-student-updates">
    {allowed?<div className="ss-update-composer"><label htmlFor="student-update">Share an engineering update</label><textarea id="student-update" rows={4} maxLength={4000} value={body} onChange={e=>setBody(e.target.value)} placeholder="What have you been building?" disabled={busy}/><small>Published updates can be read by signed-in members.</small><button className="ss-button ss-button-red" onClick={()=>void publish()} disabled={busy}>{busy?'Publishing…':'Publish update'}</button></div>:<div className="ss-student-post-locked"><p>Upgrade your account to share updates. Verified OSU email accounts receive a free two-week Student Plus trial.</p></div>}
    {message&&<p role="status">{message}</p>}
    {posts.map(post=><article className="ss-student-update" key={post.id}><time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString()}</time><p>{post.body}</p></article>)}
  </div>;
}
