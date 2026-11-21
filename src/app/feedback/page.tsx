'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {MessageSquare,CheckCircle2} from 'lucide-react';
import {getSupabaseBrowserClient} from '@/lib/supabase-browser';

export default function FeedbackPage(){
  const [signedIn,setSignedIn]=useState(false),[ready,setReady]=useState(false);
  const [title,setTitle]=useState(''),[category,setCategory]=useState('Suggestion'),[message,setMessage]=useState('');
  const [busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
  const submission=useRef<string|null>(null);
  useEffect(()=>{const client=getSupabaseBrowserClient();let active=true;
    void client?.auth.getUser().then(({data})=>{if(active){setSignedIn(Boolean(data.user));setReady(true);}});
    const sub=client?.auth.onAuthStateChange((_e,session)=>{if(active)setSignedIn(Boolean(session?.user));}).data.subscription;
    return()=>{active=false;sub?.unsubscribe();};},[]);
  const send=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(busy)return;
    const client=getSupabaseBrowserClient();if(!client)return;
    setBusy(true);setError('');submission.current??=crypto.randomUUID();
    try{const {error}=await client.rpc('submit_software_feedback',{submission_id:submission.current,feedback_title:title.trim(),feedback_category:category,feedback_message:message.trim()});
      if(error)throw error;setSent(true);
    }catch(e){setError(e instanceof Error?e.message:typeof e==='object'&&e&&'message'in e?String(e.message):'Could not send feedback. Please try again.');}
    finally{setBusy(false);}};
  return <section className="ss-feedback-page"><span className="ss-eyebrow"><MessageSquare size={18}/> HELP SHAPE WHAT’S NEXT</span><h1>Better together.</h1><p>Found something confusing? Have an idea that would help your team? We’re listening.</p>
    {sent?<div className="ss-feedback-success" role="status"><CheckCircle2 size={32}/><h2>Thanks for helping us improve.</h2><p>Your feedback is saved securely and queued for our private Notion feedback tracker.</p><button className="ss-button ss-button-outline" onClick={()=>{setSent(false);setTitle('');setMessage('');submission.current=null;}}>Send another idea</button></div>
    :<form className="ss-feedback-form" onSubmit={send}>
      <label>What would you like to share?<select value={category} onChange={e=>setCategory(e.target.value)}><option>Suggestion</option><option>Bug report</option><option>Other</option></select></label>
      <label>A short title<input value={title} onChange={e=>setTitle(e.target.value)} minLength={3} maxLength={120} required placeholder="What could be better?"/></label>
      <label>Your feedback<textarea value={message} onChange={e=>setMessage(e.target.value)} minLength={10} maxLength={1800} rows={7} required placeholder="Tell us what happened, what you expected, or how your idea would help."/></label>
      <small>{message.length}/1800 · Please don’t include passwords, sign-in codes, or sensitive personal details. Feedback is reviewed privately and copied to Notion.</small>
      {ready&&!signedIn?<div className="ss-feedback-signin"><p>Sign in to send feedback. Your draft stays here while you sign in in another tab.</p><Link href="/account" target="_blank" className="ss-button ss-button-red">Sign in</Link></div>:<button className="ss-button ss-button-red" disabled={!ready||busy} type="submit">{busy?'Sending…':'Send feedback'}</button>}
      {error&&<p role="alert">{error}</p>}
    </form>}
  </section>;
}
