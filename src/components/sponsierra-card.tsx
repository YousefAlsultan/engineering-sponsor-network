'use client';
import Link from 'next/link';
import { ArrowUpRight, Check, Globe2, Heart } from 'lucide-react';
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
  const geos=asList(f['Geographic Eligibility']).filter(g=>g && g.toLowerCase()!=='unknown');
  const recordNumber=Number(record.id.split('-').pop());
  const palette=Number.isFinite(recordNumber)?recordNumber%6:0;
  return <article className={`ss-sponsor-card ss-palette-${palette} ${view==='list'?'ss-sponsor-list':''}`}>
    <div className="ss-card-main">
      <div className="ss-card-logo">{sponsorInitials(record)}</div>
      <div className="ss-card-identity"><div className="ss-card-company">{company}</div><div className="ss-card-program">{asText(f['Sponsorship Program Name'])}</div></div>
      {match&&<div className="ss-match-pill"><strong>{match.score}%</strong><span>match</span></div>}
      {onSave&&<button className={`ss-bookmark ${saved?'is-saved':''}`} onClick={()=>onSave(record.id)} aria-label={saved?`Unlike ${company}`:`Like ${company}`} title={saved?'Unlike sponsor':'Save to favorites'} aria-pressed={saved}><Heart size={19} fill={saved?'currentColor':'none'}/></button>}
    </div>
    <p className="ss-card-copy">{asText(f['Public Summary'])||asText(f['What They Provide'])}</p>
    <div className="ss-card-tags">{types.slice(0,3).map(t=><span key={t}>{t}</span>)}{types.length>3&&<span>+{types.length-3}</span>}</div>
    {match&&<div className="ss-match-reasons">{match.reasons.slice(0,2).map(t=><span key={t}><Check size={12}/>{t}</span>)}</div>}
    <div className="ss-card-bottom">
      <div className="ss-card-meta"><span className={`ss-card-status ${archived?'is-archived':'is-current'}`}>{archived?'Archived':status==='Seasonal'?'Upcoming':status||'Ongoing'}</span>{geos.length>0&&<span className="ss-card-region"><Globe2 size={13}/>{geos.slice(0,2).join(', ')}</span>}</div>
      <Link href={sponsorUrl(record)} className="ss-card-arrow" aria-label={`View ${company} sponsorship`}><span>Explore program</span><ArrowUpRight size={18}/></Link>
    </div>
  </article>;
}
