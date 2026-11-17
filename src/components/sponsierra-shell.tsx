'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Compass, ExternalLink, GraduationCap, LayoutGrid, Menu, Orbit, Rocket, Search, ShieldCheck, Sparkles, X } from 'lucide-react';

const NAV = [
  {href:'/', title:'Discover', icon:Compass},
  {href:'/sponsors', title:'Sponsor directory', icon:LayoutGrid},
  {href:'/match', title:'Smart Match', icon:Sparkles},
  {href:'/profile', title:'University profile', icon:GraduationCap},
];

function Brand({small=false}: {small?:boolean}) {
  return <span className="ss-brand"><span className="ss-brand-symbol"><Orbit size={small?18:21} strokeWidth={2.2}/></span>{!small&&<span>Spon<span className="ss-brand-accent">Sierra</span><small>ENGINEERING YOUR NEXT BREAKTHROUGH</small></span>}</span>;
}

function RoverIntro() {
  const [visible,setVisible]=useState(false);
  const [done,setDone]=useState(false);
  useEffect(()=>{
    if (window.localStorage.getItem('sponsierra-never-intro')==='yes') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setVisible(true);
    const timer=window.setTimeout(()=>setVisible(false),5800);
    return ()=>window.clearTimeout(timer);
  },[]);
  useEffect(()=>{
    if (!visible) return;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=previous};
  },[visible]);
  if (!visible || done) return null;
  return <div className="ss-intro" role="dialog" aria-label="SponSierra rover landing introduction" aria-modal="true">
    <div className="ss-intro-art"/>
    <div className="ss-intro-gradient"/>
    <div className="ss-intro-top"><Brand/><span className="ss-intro-kicker"><span className="ss-live-dot"/> SYSTEM INITIALIZING</span></div>
    <div className="ss-intro-content"><div className="ss-eyebrow ss-eyebrow-light">MISSION 001 · TOUCHDOWN</div><h1>Every great mission<br/>needs support<span>.</span></h1><p>Welcome to SponSierra. Your next breakthrough starts here.</p>
      <div className="ss-intro-progress"><span/></div><small>PREPARING YOUR MISSION CONTROL</small>
    </div>
    <div className="ss-intro-actions"><button onClick={()=>{setVisible(false);setDone(true)}}>Skip intro <ArrowRight size={16}/></button><button onClick={()=>{window.localStorage.setItem('sponsierra-never-intro','yes');setVisible(false);setDone(true)}}>Never show again <X size={15}/></button></div>
  </div>;
}

export default function SponSierraShell({children}:{children:React.ReactNode}) {
  const path=usePathname();
  const [collapsed,setCollapsed]=useState(false);
  const [mobile,setMobile]=useState(false);
  return <div className={`ss-shell ${collapsed?'ss-collapsed':''}`}>
    <RoverIntro/>
    <div className={`ss-mobile-shade ${mobile?'is-open':''}`} onClick={()=>setMobile(false)}/>
    <aside className={`ss-sidebar ${mobile?'ss-mobile-open':''}`}>
      <div className="ss-sidebar-head"><Link href="/" aria-label="SponSierra home" onClick={()=>setMobile(false)}><Brand small={collapsed}/></Link><button className="ss-sidebar-toggle" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand navigation':'Collapse navigation'}>{collapsed?<ChevronRight size={17}/>:<ChevronLeft size={17}/>}</button></div>
      <div className="ss-nav-label">WORKSPACE</div>
      <nav className="ss-nav">{NAV.map(item=><Link key={item.href} href={item.href} onClick={()=>setMobile(false)} title={item.title} className={`ss-nav-item ${path===item.href?'is-active':''}`}><item.icon size={19}/><span>{item.title}</span>{item.href==='/match'&&<i className="ss-nav-new">NEW</i>}</Link>)}</nav>
      <div className="ss-sidebar-bottom">
        <div className="ss-help-panel"><span><Rocket size={20}/></span><strong>Find your next mission.</strong><p>Discover real engineering support.</p><Link href="/match">Start matching <ArrowRight size={14}/></Link></div>
        <div className="ss-nav-label">RESOURCES</div>
        <a className="ss-nav-item" href="https://www.sae.org/" target="_blank" rel="noopener noreferrer"><BookOpen size={19}/><span>Engineering resources</span><ExternalLink size={12}/></a>
        <div className="ss-sidebar-foot"><span className="ss-live-dot"/> Directory preview · 2026</div>
      </div>
    </aside>
    <div className="ss-app">
      <header className="ss-topbar"><button className="ss-mobile-menu" aria-label="Open navigation" onClick={()=>setMobile(true)}><Menu size={21}/></button><div className="ss-top-location"><span className="ss-top-desktop">PLATFORM / </span>{path==='/match'?'SMART MATCH':path==='/profile'?'UNIVERSITY PROFILE':path.startsWith('/sponsors/')?'SPONSOR INTELLIGENCE':'DISCOVER'}</div><div className="ss-top-actions"><span className="ss-source-status"><ShieldCheck size={14}/> Source-backed opportunities</span><Link href="/match" className="ss-top-cta">Find my match <ArrowRight size={15}/></Link></div></header>
      <main className="ss-content">{children}</main>
      <footer className="ss-footer"><span>© 2026 SponSierra. Built for ambitious engineering teams.</span><span>Independent directory · Not affiliated with The Ohio State University</span></footer>
    </div>
  </div>;
}
