'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Check,CheckCircle2,Lightbulb,LockKeyhole,MessageSquare,Wrench} from 'lucide-react';
import {getSupabaseBrowserClient} from '@/lib/supabase-browser';

const TYPES=[{value:'Suggestion',label:'An idea',hint:'Something we could improve',icon:Lightbulb},{value:'Bug report',label:'A problem',hint:'Something isn’t working',icon:Wrench},{value:'Other',label:'Something else',hint:'A thought or a question',icon:MessageSquare}];
export default function GuidedFeedback(){
 const [signedIn,setSignedIn]=useState(false),[ready,setReady]=useState(false);
 const [step,setStep]=useState(0),[category,setCategory]=useState(''),[title,setTitle]=useState(''),[message,setMessage]=useState('');
 const [busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
 const [reviewed,setReviewed]=useState(false);
 const submission=useRef<string|null>(null),heading=useRef<HTMLHeadingElement>(null);
 const valid=Boolean(category)&&title.trim().length>=3&&title.trim().length<=120&&message.trim().length>=10&&message.trim().length<=1800;
 useEffect(()=>{const client=getSupabaseBrowserClient();let active=true;
  void client?.auth.getUser().then(({data})=>{if(active){setSignedIn(Boolean(data.user));setReady(true);}}).catch(()=>{if(active)setReady(true);});
  const sub=client?.auth.onAuthStateChange((_e,session)=>{if(active)setSignedIn(Boolean(session?.user));}).data.subscription;
  return()=>{active=false;sub?.unsubscribe();};},[]);
 useEffect(()=>{heading.current?.focus();},[step,sent]);
 const advance=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(busy)return;setError('');
  if(step===0){if(category)setStep(1);else setError('Choose an idea, a problem, or something else before continuing.');return;}
  if(step===1){if(valid){setReviewed(false);setStep(2);}else setError(title.trim().length<3?'Add a short title with at least 3 characters before reviewing.':'Add feedback with at least 10 characters before reviewing.');return;}
  if(!valid){setError('Please go back and complete all questions before sending.');return;}
  if(!signedIn){setError('You’re not signed in, so your feedback has not been sent. Sign in and try again; your answers are still here.');return;}
  if(!reviewed){setError('Your feedback has not been sent. Confirm that you’ve reviewed it before sending.');return;}
  const client=getSupabaseBrowserClient();if(!client){setError('Sign-in is unavailable right now. Your feedback has not been sent. Please try again later.');return;}
  setBusy(true);submission.current??=crypto.randomUUID();
  try{const {data,error:authError}=await client.auth.getUser();if(authError||!data.user){setSignedIn(false);throw new Error('Your sign-in session ended. Your feedback has not been sent. Sign in again; your answers are still here.');}const {error}=await client.rpc('submit_software_feedback',{submission_id:submission.current,feedback_title:title.trim(),feedback_category:category,feedback_message:message.trim()});if(error)throw error;setSent(true);}
  catch(e){setError(e instanceof Error?e.message:typeof e==='object'&&e&&'message'in e?String(e.message):'Could not send feedback. Please try again.');}
  finally{setBusy(false);}
 };
 return <section className="ss-guided-feedback"><div className="ss-guided-window">
  <aside className="ss-guided-intro"><span className="ss-eyebrow">SPONSIERRA / FEEDBACK</span><h1>Your ideas.<br/>Our next chapter.</h1><p>A thoughtful space for the ideas that make building easier.</p><div className="ss-feedback-cloud-scene" aria-hidden="true"><div className="ss-feedback-cloud-art"><span className="ss-cloud-shadow"/><span className="ss-cloud-back"/><span className="ss-cloud-front"/><span className="ss-cloud-breeze ss-cloud-breeze-one"/><span className="ss-cloud-breeze ss-cloud-breeze-two"/></div></div></aside>
  <div className="ss-guided-content">{sent?<section className="ss-guided-thanks" role="status"><CheckCircle2 size={38}/><h2 tabIndex={-1} ref={heading}>Thanks for leaving your mark.</h2><p>Your feedback has been sent. Thanks for helping us improve.</p><button className="ss-button ss-button-outline" onClick={()=>{setSent(false);setStep(0);setCategory('');setTitle('');setMessage('');setReviewed(false);submission.current=null;}}>Share another thought</button></section>:<>
   {!ready?<p className="ss-guided-auth-note" role="status">Checking your sign-in status…</p>:!signedIn?<div className="ss-guided-auth-note" role="status"><p>You’re not signed in. You can answer the questions, but you must sign in and review your feedback before it can be sent.</p><Link href="/account" target="_blank">Sign in in another tab</Link></div>:null}
   <ol className="ss-guided-steps" aria-label="Feedback progress">{['Experience','Details','Review'].map((label,index)=><li key={label} aria-current={step===index?'step':undefined} className={step>=index?'is-current':''}><span>{step>index?<Check size={13}/>:index+1}</span>{label}</li>)}</ol>
   <form className="ss-guided-form" onSubmit={advance} noValidate>
    {step===0&&<><span className="ss-guided-count">STEP 1 OF 3</span><h2 ref={heading} tabIndex={-1}>What would you like to share?</h2><p>Start with the kind of feedback you have in mind.</p><div className="ss-guided-types" role="group" aria-label="Feedback type">{TYPES.map(type=><button key={type.value} type="button" aria-pressed={category===type.value} onClick={()=>{setCategory(type.value);submission.current=null;}}><type.icon size={20}/><span><strong>{type.label}</strong><small>{type.hint}</small></span>{category===type.value&&<Check size={17}/>}</button>)}</div></>}
    {step===1&&<><span className="ss-guided-count">STEP 2 OF 3</span><h2 ref={heading} tabIndex={-1}>Tell us a little more.</h2><p>{category==='Bug report'?'What happened, and what did you expect instead?':'What would make the biggest difference for your team?'}</p><label>A short title<input value={title} onChange={e=>{setTitle(e.target.value);submission.current=null;}} minLength={3} maxLength={120} required placeholder="What could be better?"/></label><label>Your feedback<textarea value={message} onChange={e=>{setMessage(e.target.value);submission.current=null;}} minLength={10} maxLength={1800} rows={5} required placeholder="Share your experience or explain your idea…"/></label><small className="ss-guided-limit">{message.length}/1800 · Please leave out passwords, codes, and sensitive details.</small></>}
    {step===2&&<><span className="ss-guided-count">STEP 3 OF 3</span><h2 ref={heading} tabIndex={-1}>Ready for our next chapter.</h2><p>Take a moment to check your feedback before sending.</p><dl className="ss-guided-review"><dt>Type</dt><dd>{category}</dd><dt>Title</dt><dd>{title.trim()}</dd><dt>Your feedback</dt><dd>{message.trim()}</dd></dl></>}
    {step===2&&<label className="ss-guided-confirm"><input type="checkbox" checked={reviewed} onChange={e=>{setReviewed(e.target.checked);setError('');}}/>I’ve reviewed my feedback and it’s ready to send.</label>}
    <div className="ss-guided-privacy"><LockKeyhole size={14}/><span>Privately reviewed by our team.</span></div>
    {error&&<p className="ss-guided-error" role="alert">{error}</p>}
    <div className="ss-guided-actions">{step>0&&<button type="button" className="ss-guided-back" disabled={busy} onClick={()=>{setStep(step-1);setReviewed(false);setError('');}}>Back</button>}
    {step<2?<button type="submit" className="ss-button ss-button-red" disabled={busy}>{step===0?'Continue':'Review feedback'}</button>:ready&&!signedIn?<div className="ss-guided-login"><p>Your feedback has not been sent because you’re signed out. Sign in, confirm your review, then select Send feedback.</p><Link href="/account" target="_blank" className="ss-button ss-button-red">Sign in</Link></div>:<button type="submit" className="ss-button ss-button-red" disabled={!ready||busy}>{busy?'Sending…':'Send feedback'}</button>}</div>
   </form></>}
  </div></div></section>;
}
