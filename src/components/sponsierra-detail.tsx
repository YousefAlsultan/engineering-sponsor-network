'use client';
import {useSveSponsors,useSveStatus,VerificationLabel,PublicSources} from './sve-public';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, CalendarDays, CheckCircle2, Clipboard, ExternalLink, Globe2, Layers3, ShieldCheck } from 'lucide-react';
import type { SponsorRecord } from '@/lib/sponsor-model';
import { asList, asText, isArchived, officialUrl, sponsorInitials } from '@/lib/sponsor-view';

export default function SponsorDetail({record:initialRecord}:{record:SponsorRecord}) {
  const status=useSveStatus(),live=useSveSponsors([]),found=live.find(r=>r.id===initialRecord.id),record=found??{id:initialRecord.id,fields:{}};
  const f=record.fields;
  const company=asText(f['Company Name']);
  const support=[...new Set([...asList(f['Sponsorship Type']),...asList(f['Sponsorship Categories'])])];
  const teams=asList(f['Engineering Team Types']);
  const archived=isArchived(record);
  const official=officialUrl(record);
  const overview=[asText(f['Public Summary']),asText(f['What They Provide']),asText(f['Full Description']),asText(f['Company Description'])].filter((text,index,all)=>text&&all.findIndex(v=>v.trim().toLowerCase()===text.trim().toLowerCase())===index);
  let website='';try{const u=new URL(asText(f['Company Website']));if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)website=u.href;}catch{}
  const [draft,setDraft]=useState(false);
  const [name,setName]=useState('');
  const [university,setUniversity]=useState('');
  const [project,setProject]=useState('');
  const [request,setRequest]=useState('');
  const [copied,setCopied]=useState(false);
  const proposal=`SPONSIERRA SPONSORSHIP PROPOSAL DRAFT\nSponsor: ${company}\nUniversity: ${university}\nTeam: ${name}\nProject: ${project}\nRequested support: ${request}\n\nDraft only — not submitted. Review official sponsor requirements before applying.\nOfficial source: ${official}`;
  if(!found)return <section className="ss-intelligence"><h1>{status==='loading'?'Loading sponsorship…':status==='error'?'Directory temporarily unavailable':'Program unavailable'}</h1><p>{status==='loading'?'Fetching current program information.':status==='error'?'Please reload to try again.':'This sponsorship is unpublished, archived, or no longer available.'}</p><Link href="/sponsors">Return to directory</Link></section>;
  return <div className="ss-detail">
    <Link href="/sponsors" className="ss-back-link"><ArrowLeft size={16}/> All sponsors</Link>
    <div className="ss-detail-header"><div className="ss-detail-logo">{asText(f['Company Logo / Thumbnail URL'])?<img src={asText(f['Company Logo / Thumbnail URL'])} alt={company+' logo'} style={{maxWidth:'100%',maxHeight:'100%',objectFit:'contain'}}/>:sponsorInitials(record)}</div><div className="ss-detail-title"><span className="ss-eyebrow">SPONSORSHIP PROGRAM</span><h1>{company}</h1><p>{asText(f['Sponsorship Program Name'])}</p></div><div className="ss-detail-source"><ShieldCheck size={20}/><span><VerificationLabel record={record}/></span></div></div>
    <nav className="ss-detail-jump" aria-label="Program sections"><a href="#program-overview">Overview</a><a href="#program-support">Resources</a><a href="#program-eligibility">Eligibility</a><a href="#program-application">Application</a></nav>
    <div className="ss-detail-layout"><div className="ss-detail-story">
      <section id="program-overview" className="ss-detail-section"><span className="ss-eyebrow">OVERVIEW</span><h3>What they provide</h3>{overview.map((text,index)=><p key={text} className={index===0?'ss-detail-lead':undefined}>{text}</p>)}</section>
      <section id="program-support" className="ss-detail-section"><span className="ss-eyebrow">SUPPORT</span><h3>Listed resources</h3><div className="ss-detail-resource-grid">{support.map(v=><div key={v}><Layers3 size={21}/><strong>{v}</strong><span>Check current program terms</span></div>)}</div>{f['Estimated Sponsorship Value']&&<p className="ss-detail-note"><strong>Published support value:</strong> {asText(f['Estimated Sponsorship Value'])}</p>}</section>
      <section id="program-eligibility" className="ss-detail-section"><span className="ss-eyebrow">ELIGIBILITY</span><h3>Who can apply</h3><div className="ss-detail-chips">{teams.map(t=><span key={t}>{t}</span>)}</div><p>{asText(f['Eligibility / Requirements'])||'Specific requirements may vary. Read the official program page before submitting an application.'}</p>{asText(f['Geographic Availability'])&&<p><strong>Geographic eligibility:</strong> {asText(f['Geographic Availability'])}</p>}</section>
      <section id="program-application" className="ss-detail-section"><span className="ss-eyebrow">APPLICATION</span><h3>Requirements and expectations</h3><p>{asText(f['Application Instructions'])||asText(f['Restrictions'])||asText(f['What the Sponsor May Expect'])||'Check the official program for current application requirements.'}</p>{asText(f['Application Method'])&&<p><strong>Application method:</strong> {asText(f['Application Method'])}</p>}{asList(f['Required Documents']).length>0&&<><h4>Required documents</h4><ul>{asList(f['Required Documents']).map(item=><li key={item}>{item}</li>)}</ul></>}{asText(f['Restrictions'])&&<p><strong>Restrictions:</strong> {asText(f['Restrictions'])}</p>}<div className="ss-detail-caveat"><ShieldCheck size={19}/><span>Verification status reflects the evidence shown below. An independent listing does not imply a partnership with SponSierra.</span></div></section>
      {draft&&<section className="ss-detail-section ss-proposal" id="proposal"><span className="ss-eyebrow">PROPOSAL WORKBENCH</span><h3>Prepare your request.</h3><p>Draft an introduction to {company}. Nothing is sent or saved to a server.</p><div className="ss-proposal-fields"><label>University<input value={university} onChange={e=>setUniversity(e.target.value)} placeholder="Your university" /></label><label>Engineering team<input value={name} onChange={e=>setName(e.target.value)} placeholder="Team name" /></label><label>Project<textarea value={project} onChange={e=>setProject(e.target.value)} placeholder="Describe your mission and project..." rows={3}/></label><label>Support needed<textarea value={request} onChange={e=>setRequest(e.target.value)} placeholder="What resources would help you?" rows={3}/></label></div><button className="ss-button ss-button-red" onClick={async()=>{try{await navigator.clipboard.writeText(proposal);setCopied(true)}catch{setCopied(false)}}}><Clipboard size={16}/>{copied?'Copied draft':'Copy proposal draft'}</button><p className="ss-proposal-disclaimer">Draft only. Copying this does not apply to or contact {company}. Use the official company application process.</p></section>}
    </div>
    <aside className="ss-detail-aside"><div className="ss-detail-apply"><span className="ss-eyebrow">APPLICATION SNAPSHOT</span><h3>{archived?'This round has closed.':'Ready to explore?'}</h3><p>{archived?'Keep this listing for reference and check the official source for future rounds.':'Check the official program for the current application instructions and terms.'}</p><div className="ss-detail-stat"><CalendarDays size={18}/><span>Application status</span><strong>{archived?'Closed / archived':asText(f['Application Status'])||'Check source'}</strong></div>{f.Deadline&&<div className="ss-detail-stat"><CalendarDays size={18}/><span>Recorded deadline</span><strong>{asText(f.Deadline)}</strong></div>}
      <PublicSources record={record}/>{website&&<a className="ss-text-link" href={website} target="_blank" rel="noopener noreferrer">Company website <ExternalLink size={15}/></a>}{!official&&<p className="ss-sve-disabled">Applications are paused until current eligibility and an authorized application method are verified.</p>}{official&&<a className="ss-button ss-button-red" href={official} target="_blank" rel="noopener noreferrer">View official program <ExternalLink size={16}/></a>}<button className="ss-button ss-button-outline" onClick={()=>setDraft(v=>!v)}>{draft?'Close proposal builder':'Prepare a proposal draft'} <ArrowUpRight size={16}/></button><small><CheckCircle2 size={14}/> Drafts are for preparation only. Apply through the official program.</small>
    </div></aside>
    </div>
  </div>;
}
