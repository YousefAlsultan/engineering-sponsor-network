'use client';
import Link from 'next/link';
import { ArrowUpRight, Bookmark, Check, Globe2, ShieldCheck } from 'lucide-react';
import type { SponsorRecord } from '@/lib/sponsor-model';
import { asList, asText, isArchived, sponsorInitials, sponsorUrl } from '@/lib/sponsor-view';

export default function SponsorCard({record, view='grid', saved=false, onSave, match}:{
  record:SponsorRecord; view?:'grid'|'list'; saved?:boolean; onSave?:(id:string)=>void; match?:{score:number;reasons:string[]};
}) {
  const f=record.fields;
  const company=asText(f['Company Name']);
  const status=asText(f['Application Status']);
  const archived=isArchived(record);
  const types=asList(f['Sponsorship Type']);
  const geos=asList(f['Geographic Eligibility']);
  return <article className={`ss-sponsor-card ${view==='list'?'ss-sponsor-list':''}`}>
    <div className="ss-card-main">
      <div className="ss-card-logo">{sponsorInitials(record)}</div>
      <div className="ss-card-identity"><div className="ss-card-company">{company}</div><div className="ss-card-program">{asText(f['Sponsorship Program Name'])}</div></div>
      {match&&<div className="ss-match-pill"><strong>{match.score}%</strong><span>match</span></div>}
      {onSave&&<button className={`ss-bookmark ${saved?'is-saved':''}`} onClick={()=>onSave(record.id)} aria-label={saved?`Remove ${company} from saved`:`Save ${company}`} aria-pressed={saved}><Bookmark size={17} fill={saved?'currentColor':'none'}/></button>}
    </div>
    <p className="ss-card-copy">{asText(f['Public Summary'])||asText(f['What They Provide'])}</p>
    <div className="ss-card-tags">{types.slice(0,3).map(t=><span key={t}>{t}</span>)}{types.length>3&&<span>+{types.length-3}</span>}</div>
    {match&&<div className="ss-match-reasons">{match.reasons.slice(0,2).map(t=><span key={t}><Check size={12}/>{t}</span>)}</div>}
    <div className="ss-card-bottom">
      <div className="ss-card-trust"><span><ShieldCheck size={13}/> Source checked</span><span className={archived?'is-archived':'is-current'}>{archived?'Archived':status==='Seasonal'?'Upcoming':status||'Ongoing'}</span></div>
      <div className="ss-card-actions"><span className="ss-card-region"><Globe2 size={13}/>{geos.slice(0,2).join(', ')||'Check eligibility'}</span><Link href={sponsorUrl(record)} className="ss-card-arrow" aria-label={`View ${company} sponsorship`}><ArrowUpRight size={21}/></Link></div>
    </div>
  </article>;
}
