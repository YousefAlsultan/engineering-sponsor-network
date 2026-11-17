'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Building2, CheckCircle2, ChevronDown, Compass, Cpu, Factory, Filter, Grid2X2, List, Rocket, Search, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import type { SponsorRecord } from '@/lib/sponsor-model';
import { asList, asText, isArchived } from '@/lib/sponsor-view';
import SponsorCard from './sponsierra-card';

const CATEGORIES = [
  {title:'Manufacturing',desc:'Turn concepts into real hardware.',icon:Factory,value:'Manufacturing'},
  {title:'Software & CAD',desc:'Professional tools for your team.',icon:Cpu,value:'Software'},
  {title:'Components',desc:'Build with industry-grade parts.',icon:Rocket,value:'Components'},
  {title:'All opportunities',desc:'Explore the entire sponsor network.',icon:Compass,value:'All'},
];
const TEAMS=['All engineering teams','Formula SAE','Baja SAE','Rocketry','Robotics','CubeSat / Satellite','UAV / Drone','Solar Car'];
const TYPES=['All support types','Cash Sponsorship','Complimentary Products','Components','Manufacturing','Electronics','Software','Technical Services','Materials','Discount'];

export default function Marketplace({records,compact=false}:{records:SponsorRecord[];compact?:boolean}) {
  const [query,setQuery]=useState('');
  const [team,setTeam]=useState('All engineering teams');
  const [support,setSupport]=useState('All support types');
  const [view,setView]=useState<'grid'|'list'>('grid');
  const [archived,setArchived]=useState(false);
  const [saved,setSaved]=useState<string[]>([]);
  useEffect(()=>{try{setSaved(JSON.parse(window.localStorage.getItem('sponsierra-saved')||'[]'))}catch{}},[]);
  const toggleSave=(id:string)=>setSaved(old=>{const next=old.includes(id)?old.filter(v=>v!==id):[...old,id];window.localStorage.setItem('sponsierra-saved',JSON.stringify(next));return next});
  const filtered=useMemo(()=>records.filter(r=>{
    const f=r.fields; const hay=[asText(f['Company Name']),asText(f['Sponsorship Program Name']),asText(f['Public Summary']),asText(f['What They Provide'])].join(' ').toLowerCase();
    return (!query||hay.includes(query.trim().toLowerCase()))
      && (team==='All engineering teams'||asList(f['Engineering Team Types']).some(t=>t===team||t==='All Engineering Teams'))
      && (support==='All support types'||asList(f['Sponsorship Type']).includes(support))
      && (archived||!isArchived(r));
  }),[records,query,team,support,archived]);
  const current=records.filter(r=>!isArchived(r)).length;
  return <div className="ss-marketplace">
    {!compact&&<section className="ss-hero">
      <div className="ss-hero-grid"/>
      <div className="ss-hero-image"/>
      <div className="ss-hero-content">
        <h1>Big ideas need<br/><em>the right backing.</em></h1>
        <p>Find the sponsorship behind your next breakthrough. Explore companies offering the tools, parts, and support to turn your team's boldest ideas into reality.</p>
        <div className="ss-hero-buttons"><Link href="#opportunities" className="ss-button ss-button-white"><Compass size={17}/> Explore opportunities <ArrowRight size={17}/></Link><Link href="/match" className="ss-button ss-button-glass"><Sparkles size={17}/> Find my sponsor fit <ArrowRight size={17}/></Link></div>
        <div className="ss-hero-foot">
          <div className="ss-hero-metric"><span className="ss-metric-icon"><Building2 size={21}/></span><span><strong>{records.length}</strong><small>Opportunities to explore</small></span></div>
          <div className="ss-hero-metric"><span className="ss-metric-icon"><CheckCircle2 size={21}/></span><span><strong>{current}</strong><small>Current or upcoming</small></span></div>
          <div className="ss-hero-metric"><span className="ss-metric-icon"><Sparkles size={21}/></span><span><strong>6 questions</strong><small>Find your sponsor fit</small></span></div>
        </div>
      </div>
    </section>}
    <div className="ss-marketplace-inner">
      {!compact&&<section className="ss-category-section">
        <div className="ss-section-head" data-ss-reveal><div><span className="ss-eyebrow">EXPLORE BY RESOURCE</span><h2>Everything your team needs to go further.</h2></div><Link href="/match" className="ss-text-link">Find your ideal support <ArrowUpRight size={16}/></Link></div>
        <div className="ss-category-grid">{CATEGORIES.map((cat,index)=><button data-ss-reveal key={cat.title} onClick={()=>{setSupport(cat.value==='All'?'All support types':cat.value);document.getElementById('opportunities')?.scrollIntoView({behavior:'smooth'})}} className={`ss-category-tile ss-category-${index}`}><span className="ss-category-icon"><cat.icon size={24}/></span><strong>{cat.title}</strong><small>{cat.desc}</small><ArrowUpRight className="ss-category-arrow" size={20}/></button>)}</div>
      </section>}
      <section className="ss-directory" id="opportunities">
        <div className="ss-section-head" data-ss-reveal><div><span className="ss-eyebrow">YOUR OPPORTUNITIES</span><h2>{compact?'Sponsor directory':'Find your next breakthrough.'}</h2><p>Search public sponsorship programs. Confirm current eligibility on each company's official site.</p></div><Link href="/match" className="ss-matching-banner"><span className="ss-matching-icon"><Sparkles size={23}/></span><span><strong>Find your sponsor fit</strong><small>Let Smart Match guide you</small></span><ArrowRight className="ss-matching-arrow" size={17}/></Link></div>
        <div className="ss-search-panel" data-ss-reveal><div className="ss-search-field"><Search size={20}/><input aria-label="Search sponsorships" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search sponsors, tools, companies, or support..." />{query&&<button onClick={()=>setQuery('')} aria-label="Clear search"><X size={17}/></button>}</div>
          <div className="ss-filter-row"><span className="ss-filter-caption"><Filter size={15}/> REFINE</span><label className="ss-select"><Users size={16}/><select value={team} onChange={e=>setTeam(e.target.value)} aria-label="Team type">{TEAMS.map(t=><option key={t}>{t}</option>)}</select><ChevronDown size={14}/></label><label className="ss-select"><Filter size={16}/><select value={support} onChange={e=>setSupport(e.target.value)} aria-label="Sponsorship type">{TYPES.map(t=><option key={t}>{t}</option>)}</select><ChevronDown size={14}/></label><label className="ss-archived-toggle"><input type="checkbox" checked={archived} onChange={e=>setArchived(e.target.checked)}/><span>Show archived too</span></label></div>
        </div>
        <div className="ss-results-bar"><div><strong>{filtered.length} opportunities</strong><span> · curated for engineering teams</span></div><div className="ss-view-toggle" role="group" aria-label="Card view"><button className={view==='grid'?'is-selected':''} onClick={()=>setView('grid')} aria-label="Grid view" aria-pressed={view==='grid'}><Grid2X2 size={17}/></button><button className={view==='list'?'is-selected':''} onClick={()=>setView('list')} aria-label="List view" aria-pressed={view==='list'}><List size={17}/></button></div></div>
        {filtered.length?<div className={`ss-sponsor-grid ${view==='list'?'ss-sponsor-grid-list':''}`}>{filtered.map(r=><SponsorCard key={r.id} record={r} view={view} saved={saved.includes(r.id)} onSave={toggleSave}/>)}</div>:<div className="ss-empty-state"><Search size={33}/><h3>No matches for those filters</h3><p>Try a different team type, resource, or keyword.</p><button onClick={()=>{setQuery('');setTeam('All engineering teams');setSupport('All support types');setArchived(false)}}>Reset filters</button></div>}
      </section>
      <section className="ss-bottom-cta" data-ss-reveal><div><span className="ss-eyebrow ss-eyebrow-light">YOUR NEXT MISSION</span><h2>Great engineering deserves great support.</h2><p>Tell us about your project and discover potential sponsor fits.</p></div><Link href="/match" className="ss-button ss-button-white">Start Smart Match <ArrowRight size={18}/></Link></section>
      <section className="ss-trust-line"><span><ShieldCheck size={17}/> Sponsor information is sourced from publicly available programs.</span><span><CheckCircle2 size={17}/> A source check does not mean a company partnership or guarantee funding.</span></section>
    </div>
  </div>;
}
