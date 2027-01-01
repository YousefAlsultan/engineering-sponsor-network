'use client';
import Link from 'next/link';
import {availabilityLabel} from '@/lib/directory-fields';
import type {CSSProperties} from 'react';
import { useSavedSponsors } from './saved-sponsors-provider';
import {VerificationLabel} from './sve-public';
import { ArrowUpRight, BadgePercent, Banknote, Check, CircuitBoard, Code2, Cpu, Factory, Gift, Globe2, Heart, Layers3, Package, Wrench, type LucideIcon } from 'lucide-react';
import type { SponsorRecord } from '@/lib/sponsor-model';
import { asList, asText, isArchived, sponsorInitials, sponsorUrl } from '@/lib/sponsor-view';

function serviceIcon(type:string):LucideIcon {
  const key=type.toLowerCase();
  if(key.includes('cash')||key.includes('fund'))return Banknote;
  if(key.includes('discount'))return BadgePercent;
  if(key.includes('software')||key.includes('cad'))return Code2;
  if(key.includes('manufactur')||key.includes('fabricat'))return Factory;
  if(key.includes('electronic'))return CircuitBoard;
  if(key.includes('component'))return Cpu;
  if(key.includes('technical')||key.includes('service'))return Wrench;
  if(key.includes('material'))return Layers3;
  if(key.includes('product'))return Package;
  return Gift;
}

export default function SponsorCard({record, view='grid', match}:{
  record:SponsorRecord; view?:'grid'|'list'; match?:{score:number;reasons:string[]};
}) {
  const accountSaves=useSavedSponsors();
  const saved=accountSaves.saved.includes(record.id);
  const onSave=accountSaves.toggleSave;
  const saving=accountSaves.pending.includes(record.id);
  const f=record.fields;
  const company=asText(f['Company Name']);
  const status=asText(f['Application Status']);
  const archived=isArchived(record);
  const types=[...new Set([...asList(f['Sponsorship Type']),...asList(f['Sponsorship Categories'])])];
  const recordNumber=Number(record.id.split('-').pop());
  const configured=Number(f['SVE Card Palette']);const palette=f['SVE Card Palette']!==null&&f['SVE Card Palette']!==undefined&&Number.isInteger(configured)&&configured>=0&&configured<=5?configured:Number.isFinite(recordNumber)?recordNumber%6:0;
  const accents:Record<string,string>={scarlet:'#bc123d',gray:'#64748b',blue:'#2563a6',green:'#167d66',amber:'#ad6515',purple:'#7752a9'};
  return <article style={{borderTopColor:accents[asText(f['SVE Accent'])]??undefined} as CSSProperties} className={`ss-sponsor-card ss-palette-${palette} ${view==='list'?'ss-sponsor-list':''} ${match?'ss-has-match':''}`}>
    {match&&<div className="ss-match-strip"><span>Compatibility</span><div className="ss-match-pill"><strong>{match.score}%</strong><span>match</span></div></div>}
    <div className="ss-card-main">
      <div className="ss-card-logo">{asText(f['Company Logo / Thumbnail URL'])?<img src={asText(f['Company Logo / Thumbnail URL'])} alt={company+' logo'} style={{width:'100%',height:'100%',objectFit:'contain',objectPosition:asText(f['SVE Logo Position'])||'center'}}/>:sponsorInitials(record)}</div>
      <div className="ss-card-identity"><h3 className="ss-card-company">{company}</h3><div className="ss-card-program">{asText(f['Sponsorship Program Name'])}</div></div>
      {onSave&&<button className={`ss-bookmark ${saved?'is-saved':''}`} type="button" disabled={!accountSaves.ready||saving} aria-busy={saving} onClick={()=>onSave(record.id)} aria-label={saved?`Remove ${company} from saved sponsors`:`Save ${company}`} title={saving?'Saving…':saved?'Remove saved sponsor':'Save sponsor'} aria-pressed={saved}><Heart size={19} fill={saved?'currentColor':'none'}/></button>}
    </div>
    <p className="ss-card-copy">{asText(f['Public Summary'])||asText(f['What They Provide'])}</p><div className="ss-card-facts"><p><strong>Benefit</strong><span>{asText(f['Estimated Sponsorship Value'])||asText(f['What They Provide'])||'Not yet confirmed'}</span></p><p><strong>Eligibility</strong><span>{asText(f['Eligibility / Requirements'])||'Not yet confirmed'}</span></p>{asList(f['Engineering Team Types']).length>0&&<p><strong>Disciplines</strong><span>{asList(f['Engineering Team Types']).slice(0,2).join(' · ')}</span></p>}{f.Deadline&&<p><strong>Deadline</strong><span>{asText(f.Deadline)}</span></p>}</div>
    <VerificationLabel record={record} compact/>
    <div className="ss-card-type-chips" aria-label="Sponsorship types">{types.slice(0,5).map(t=>{const Icon=serviceIcon(t);return <span className="ss-service-icon" tabIndex={0} key={t} data-tooltip={t} title={t} aria-label={t}>{t}</span>})}{types.length>5&&<span className="ss-service-extra" tabIndex={0} title={types.slice(5).join(', ')} aria-label={`Other support: ${types.slice(5).join(', ')}`}>+{types.length-5}</span>}</div>
    {match&&<div className="ss-match-reasons">{match.reasons.slice(0,2).map(t=><span key={t}><Check size={12}/>{t}</span>)}</div>}
    <div className="ss-card-bottom">
      <div className="ss-card-meta"><span className={`ss-card-status ${archived?'is-archived':'is-current'}`}>{availabilityLabel(status||'unknown')}</span></div>
      <Link href={sponsorUrl(record)} className="ss-card-arrow" aria-label={`View ${company} sponsorship`}><span>View details</span><ArrowUpRight size={18}/></Link>
    </div>
  </article>;
}
