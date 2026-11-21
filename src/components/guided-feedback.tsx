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
 const submission=useRef<string|null>(null),heading=useRef<HTMLHeadingElement>(null);
 const valid=Boolean(category)&&title.trim().length>=3&&title.trim().length<=120&&message.trim().length>=10&&message.trim().length<=1800;
 useEffect(()=>{const client=getSupabaseBrowserClient();let active=true;
  void client?.auth.getUser().then(({data})=>{if(active){setSignedIn(Boolean(data.user));setReady(true);}}).catch(()=>{if(active)setReady(true);});
  const sub=client?.auth.onAuthStateChange((_e,session)=>{if(active)setSignedIn(Boolean(session?.user));}).data.subscription;
  return()=>{active=false;sub?.unsubscribe();};},[]);
 useEffect(()=>{heading.current?.focus();},[step,sent]);
 const advance=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(busy)return;setError('');
  if(step===0){if(category)setStep(1);return;}
  if(step===1){if(valid)setStep(2);else setError('Please add a title of at least 3 characters and feedback of at least 10 characters.');return;}
  if(!valid||!signedIn){setError('Complete the questions and sign in before sending.');return;}
  const client=getSupabaseBrowserClient();if(!client)return;
  setBusy(true);submission.current??=crypto.randomUUID();
  try{const {error}=await client.rpc('submit_software_feedback',{submission_id:submission.current,feedback_title:title.trim(),feedback_category:category,feedback_message:message.trim()});if(error)throw error;setSent(true);}
  catch(e){setError(e instanceof Error?e.message:typeof e==='object'&&e&&'message'in e?String(e.message):'Could not send feedback. Please try again.');}
  finally{setBusy(false);}
 };
 return <section className="ss-guided-feedback"><div className="ss-guided-window">
  <aside className="ss-guided-intro"><span className="ss-eyebrow">SPONSIERRA / FEEDBACK</span><h1>Your ideas.<br/>Our next chapter.</h1><p>A thoughtful space for the ideas that make building easier.</p><div className="ss-guided-orbit" aria-hidden="true"/><small>Built with student teams.</small></aside>
  <div className="ss-guided-content">{sent?<section className="ss-guided-thanks" role="status"><CheckCircle2 size={38}/><h2 tabIndex={-1} ref={heading}>Thanks for leaving your mark.</h2><p>Your feedback is saved securely and queued for our private Notion tracker.</p><button className="ss-button ss-button-outline" onClick={()=>{setSent(false);setStep(0);setCategory('');setTitle('');setMessage('');submission.current=null;}}>Share another thought</button></section>:<>
   <ol className="ss-guided-steps" aria-label="Feedback progress">{['Experience','Details','Review'].map((label,index)=><li key={label} aria-current={step===index?'step':undefined} className={step>=index?'is-current':''}><span>{step>index?<Check size={13}/>:index+1}</span>{label}</li>)}</ol>
   <form className="ss-guided-form" onSubmit={advance}>
    {step===0&&<><span className="ss-guided-count">STEP 1 OF 3</span><h2 ref={heading} tabIndex={-1}>What would you like to share?</h2><p>Start with the kind of feedback you have in mind.</p><div className="ss-guided-types" role="group" aria-label="Feedback type">{TYPES.map(type=><button key={type.value} type="button" aria-pressed={category===type.value} onClick={()=>{setCategory(type.value);submission.current=null;}}><type.icon size={20}/><span><strong>{type.label}</strong><small>{type.hint}</small></span>{category===type.value&&<Check size={17}/>}</button>)}</div></>}
    {step===1&&<><span className="ss-guided-count">STEP 2 OF 3</span><h2 ref={heading} tabIndex={-1}>Tell us a little more.</h2><p>{category==='Bug report'?'What happened, and what did you expect instead?':'What would make the biggest difference for your team?'}</p><label>A short title<input value={title} onChange={e=>{setTitle(e.target.value);submission.current=null;}} minLength={3} maxLength={120} required placeholder="What could be better?"/></label><label>Your feedback<textarea value={message} onChange={e=>{setMessage(e.target.value);submission.current=null;}} minLength={10} maxLength={1800} rows={5} required placeholder="Share your experience or explain your idea…"/></label><small className="ss-guided-limit">{message.length}/1800 · Please leave out passwords, codes, and sensitive details.</small></>}
    {step===2&&<><span className="ss-guided-count">STEP 3 OF 3</span><h2 ref={heading} tabIndex={-1}>Ready for our next chapter.</h2><p>Take a moment to check your feedback before sending.</p><dl className="ss-guided-review"><dt>Type</dt><dd>{category}</dd><dt>Title</dt><dd>{title.trim()}</dd><dt>Your feedback</dt><dd>{message.trim()}</dd></dl></>}
    <div className="ss-guided-privacy"><LockKeyhole size={14}/><span>Privately reviewed by our team and saved to Notion.</span></div>
    {error&&<p className="ss-guided-error" role="alert">{error}</p>}
    <div className="ss-guided-actions">{step>0&&<button type="button" className="ss-guided-back" disabled={busy} onClick={()=>{setStep(step-1);setError('');}}>Back</button>}
    {step<2?<button type="submit" className="ss-button ss-button-red" disabled={step===0?!category:!valid}>{step===0?'Continue':'Review feedback'}</button>:ready&&!signedIn?<div className="ss-guided-login"><p>Sign in to send. Your answers stay here while you sign in in another tab.</p><Link href="/account" target="_blank" className="ss-button ss-button-red">Sign in</Link></div>:<button type="submit" className="ss-button ss-button-red" disabled={!ready||!valid||busy}>{busy?'Sending…':'Send feedback'}</button>}</div>
   </form></>}
  </div></div></section>;
}
