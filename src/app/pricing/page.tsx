import Link from 'next/link';
import { ArrowRight, Check, GraduationCap, Rocket, Sparkles } from 'lucide-react';

const FEATURES=[
  {name:'Student Basic',price:'$0',cadence:'/ month',sub:'For student builders',icon:GraduationCap,points:['Create an account and personal bio','Browse sponsorship opportunities','Use Smart Match','Read team updates'],tag:'FREE PLAN',kind:'student'},
  {name:'Student Plus',price:'TBD',cadence:'/ month',sub:'For active engineering builders',icon:Rocket,points:['Everything in Basic','Publish engineering updates and photos','Build a public team portfolio','Interact with organization posts'],tag:'MONTHLY SUBSCRIPTION · PLANNED',kind:'sponsor'},
  {name:'Sponsor programs',price:'Later',cadence:'',sub:'For company partners',icon:Sparkles,points:['Organization discovery','Company tools under development','Company registration coming later'],tag:'FUTURE PHASE',kind:'growth'},
];

export default function PricingPage(){return <div className="ss-pricing-page">
  <div className="ss-pricing-heading" data-ss-reveal><span className="ss-eyebrow">YOUR NEXT LEVEL</span><h1>Upgrade your profile. <span>Expand your possibilities.</span></h1><p>Start with a free account and grow at your own pace.</p><div className="ss-pricing-notice">Verified OSU email accounts receive a free 14-day Student Plus trial. No payment details required.</div></div>
  <div className="ss-pricing-grid">{FEATURES.map((p,i)=><article key={p.name} className={`ss-pricing-card ss-pricing-${p.kind}`} data-ss-reveal><div className="ss-pricing-icon"><p.icon size={24}/></div><span className="ss-pricing-tag">{p.tag}</span><h2>{p.name}</h2><p>{p.sub}</p><div className="ss-pricing-amount"><strong>{p.price}</strong><span>{p.cadence}</span></div><ul>{p.points.map(point=><li key={point}><Check size={16}/>{point}</li>)}</ul>{i===0?<Link href="/profile" className="ss-button ss-button-red">Open my profile <ArrowRight size={16}/></Link>:<button className="ss-button ss-button-outline" disabled>Coming soon</button>}</article>)}</div>
  <p className="ss-pricing-foot">No payments are being accepted. Paid checkout is not available yet. Your trial will not automatically charge you.</p>
</div>}
