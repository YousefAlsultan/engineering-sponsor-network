'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, BookOpen, Building2, Camera, Check, Compass, GraduationCap, Image as ImageIcon, MapPin, Pencil, Rocket, ShieldCheck, Sparkles, Users } from 'lucide-react';

type Profile={university:string;team:string;discipline:string;about:string;location:string;website:string};
const DEFAULT:Profile={university:'Your university',team:'Your engineering team',discipline:'Rocketry · Robotics · Formula SAE',about:'Tell the story of your engineering team: the challenges you tackle, the things you build, and the impact you hope to create.',location:'United States',website:''};
export default function UniversityProfile() {
  const [profile,setProfile]=useState<Profile>(DEFAULT);
  const [editing,setEditing]=useState(false);
  const [saved,setSaved]=useState(false);
  useEffect(()=>{try{const raw=window.localStorage.getItem('sponsierra-profile-demo');if(raw)setProfile({...DEFAULT,...JSON.parse(raw)})}catch{}},[]);
  const update=(key:keyof Profile,value:string)=>{setProfile(v=>({...v,[key]:value}));setSaved(false)};
  const persist=()=>{window.localStorage.setItem('sponsierra-profile-demo',JSON.stringify(profile));setEditing(false);setSaved(true)};
  return <div className="ss-profile-page">
    <div className="ss-profile-heading"><div><span className="ss-eyebrow">YOUR UNIVERSITY IDENTITY</span><h1>Every team has a story.<br/><span>Make yours stand out.</span></h1><p>A beautiful engineering portfolio that helps sponsors understand your mission.</p></div><div className="ss-preview-badge"><ShieldCheck size={17}/> Local preview · No account created</div></div>
    <div className="ss-profile-cover"><div className="ss-profile-orbits"/><span>SPONSIERRA / UNIVERSITY PROFILE</span><span className="ss-profile-cover-symbol"><Rocket size={56}/></span></div>
    <div className="ss-profile-card"><div className="ss-profile-avatar"><GraduationCap size={42}/></div><button className="ss-profile-edit" onClick={()=>setEditing(v=>!v)}><Pencil size={15}/>{editing?'Cancel edit':'Edit profile'}</button><div className="ss-eyebrow">UNIVERSITY ENGINEERING ORGANIZATION</div><h2>{profile.team}</h2><p>{profile.university}</p><div className="ss-profile-meta"><span><MapPin size={15}/>{profile.location}</span><span><Compass size={15}/>{profile.discipline}</span></div></div>
    {editing&&<div className="ss-profile-editor"><span className="ss-eyebrow">EDIT PROFILE PREVIEW</span><h3>Tell us about your team.</h3><div className="ss-proposal-fields">{(['university','team','discipline','location','website','about'] as const).map(key=><label key={key}>{key==='about'?'Team story':key.charAt(0).toUpperCase()+key.slice(1)}{key==='about'?<textarea rows={4} value={profile[key]} onChange={e=>update(key,e.target.value)}/>:<input value={profile[key]} onChange={e=>update(key,e.target.value)}/>}</label>)}</div><button onClick={persist} className="ss-button ss-button-red"><Check size={16}/> Save on this device</button><small>Preview only. This information is saved in your browser, not to a SponSierra account.</small></div>}
    <div className="ss-profile-sections"><section className="ss-profile-about"><span className="ss-eyebrow">01 / OUR STORY</span><h3>Driven by the desire to build.</h3><p>{profile.about}</p><div className="ss-profile-info"><div><Users size={22}/><strong>Team identity</strong><span>Showcase your engineering organization</span></div><div><Award size={22}/><strong>Achievements</strong><span>Share awards and milestones</span></div><div><BookOpen size={22}/><strong>Projects</strong><span>Highlight real technical work</span></div></div></section>
    <aside className="ss-profile-actions"><span className="ss-eyebrow">YOUR NEXT ACTION</span><h3>Turn this portfolio into opportunities.</h3><p>Discover companies that align with your discipline and resource needs.</p><Link href="/match" className="ss-button ss-button-red">Find sponsor matches <ArrowRight size={16}/></Link><div className="ss-profile-note"><Sparkles size={18}/> Coming next: secure student, team, and company accounts.</div></aside></div>
    <div className="ss-project-gallery"><div className="ss-section-head"><div><span className="ss-eyebrow">02 / TEAM HIGHLIGHTS</span><h2>Your engineering showcase.</h2></div><span className="ss-coming-soon">Uploadable projects in a future milestone</span></div><div className="ss-project-grid"><div><Camera size={29}/><strong>Team photography</strong><span>Share the people behind the mission</span></div><div><Rocket size={29}/><strong>Project milestones</strong><span>Show how ideas become prototypes</span></div><div><Award size={29}/><strong>Competitions & awards</strong><span>Earn trust with real accomplishments</span></div></div></div>
  </div>;
}
