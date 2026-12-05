'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, BookOpen, Camera, Check, ChevronRight, CircleUserRound, GraduationCap, HeartHandshake, ImagePlus, LockKeyhole, MapPin, Pencil, Plus, Save, School, ShieldCheck, Sparkles, Stars, UserRound, Users, X } from 'lucide-react';
import StudentUpdates from './student-updates';
import { getSupabaseBrowserClient, supabaseUrl } from '@/lib/supabase-browser';
import { cleanUnusedPhotos, saveProfileMedia, withProfileMediaLock, type PhotoSet } from '@/lib/profile-media';
import { profileMediaStore } from '@/lib/supabase-profile-media';

export const STUDENT_PROFILE_KEY = 'sponsierra-student-profile-v1';

type StudentProfile = {
  name: string;
  headline: string;
  university: string;
  organization: string;
  major: string;
  year: string;
  location: string;
  bio: string;
  skills: string;
  project: string;
  website: string;
  contact: string;
  banner: string;
  avatar: string;
};

const DEFAULT: StudentProfile = {
  name: '', headline: '', university: '', organization: '',
  major: '', year: '', location: '', bio: '', skills: '',
  project: '', website: '', contact: '', banner: '', avatar: '',
};

const EDIT_FIELDS: { key: keyof StudentProfile; label: string; placeholder: string; wide?: boolean; multiline?: boolean }[] = [
  { key: 'name', label: 'Your name', placeholder: 'Name as you want others to see it' },
  { key: 'headline', label: 'Your headline', placeholder: 'Aerospace student · Building what is next', wide: true },
  { key: 'university', label: 'University', placeholder: 'Your university' },
  { key: 'organization', label: 'Engineering organization / team', placeholder: 'Your engineering team or organization' },
  { key: 'major', label: 'Major or field', placeholder: 'Aerospace Engineering' },
  { key: 'year', label: 'Class / graduation year', placeholder: 'Class of 2028' },
  { key: 'location', label: 'Location', placeholder: 'City, region, country' },
  { key: 'contact', label: 'Contact email (optional)', placeholder: 'you@example.com' },
  { key: 'website', label: 'Portfolio / project URL', placeholder: 'https://…', wide: true },
  { key: 'skills', label: 'Skills and interests', placeholder: 'CAD, rocketry, Python, 3D printing', wide: true },
  { key: 'bio', label: 'About you', placeholder: 'What are you learning, making, dreaming about?', wide: true, multiline: true },
  { key: 'project', label: 'Project spotlight', placeholder: 'A project you are proud of, what it does, and what you contributed', wide: true, multiline: true },
];

function fromCloud(row: Record<string, unknown>): StudentProfile {
  const value = (key:string) => typeof row[key] === 'string' ? row[key] as string : '';
  return {
    name:value('display_name'),headline:value('headline'),university:value('university'),organization:value('organization'),
    major:value('major'),year:value('graduation_year'),location:value('location'),bio:value('bio'),
    skills:value('skills'),project:value('featured_project'),website:value('portfolio_url'),contact:value('contact_email'),
    banner:value('banner_url'),avatar:value('avatar_url'),
  };
}

async function resizePhoto(file: File, maxSize: number): Promise<string> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Please choose a photo smaller than 8 MB.');
  const photo = new Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      photo.onload = () => resolve();
      photo.onerror = () => reject(new Error('Could not open that photo.'));
      photo.src = objectUrl;
    });
    const ratio = Math.min(1, maxSize / Math.max(photo.width, photo.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.width * ratio));
    canvas.height = Math.max(1, Math.round(photo.height * ratio));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Photo editing is not available in your browser.');
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .75);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function safeUrl(value: string) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : '';
  } catch { return ''; }
}

export default function StudentProfile() {
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [visitor, setVisitor] = useState(false);
  const [saved, setSaved] = useState(false);
  const [accountUserId,setAccountUserId] = useState<string | null>(null);
  const [saving,setSaving] = useState(false);
  const [membership,setMembership] = useState<{osu_email_verified:boolean;osu_trial_expires_at:string|null;tier:string;billing_status:string;paid_until:string|null}|null>(null);
  const [dragging,setDragging] = useState<'avatar'|'banner'|null>(null);
  const [processingPhotos,setProcessingPhotos] = useState<Partial<Record<'avatar'|'banner',boolean>>>({});
  const [removedPhotos,setRemovedPhotos] = useState<Partial<Record<'avatar'|'banner',string>>>({});
  const photoTickets = useRef({avatar:0,banner:0});
  const storedPhotos = useRef<PhotoSet>({avatar:'',banner:''});
  const savingRef = useRef(false);
  const pendingCleanup = useRef<string[]>([]);
  const [cleanupNeeded,setCleanupNeeded]=useState(false);
  const [cleaningPhotos,setCleaningPhotos]=useState(false);
  const rememberCleanup=(owner:string,keys:string[])=>{
    pendingCleanup.current=keys;setCleanupNeeded(keys.length>0);
    // Keys only, never image bytes. Retain failed cleanup across page reloads.
    try {
      const key=`sponsierra-photo-cleanup:${owner}`;
      if(keys.length)localStorage.setItem(key,JSON.stringify(keys));
      else localStorage.removeItem(key);
    } catch { /* In-memory retry remains available when local storage is blocked. */ }
  };
  const trialActive=Boolean(membership?.osu_email_verified && membership.osu_trial_expires_at && new Date(membership.osu_trial_expires_at).getTime()>Date.now());
  const memberActive=Boolean(membership?.tier==='student_plus'&&membership.billing_status==='active'&&membership.paid_until&&new Date(membership.paid_until).getTime()>Date.now());
  const trialEnd=membership?.osu_trial_expires_at?new Date(membership.osu_trial_expires_at).toLocaleDateString():'';
  const editRef = useRef<HTMLElement>(null);
  const web = safeUrl(profile.website);
  const skills = useMemo(() => profile.skills.split(',').map(skill => skill.trim()).filter(Boolean).slice(0, 12), [profile.skills]);
  const complete = ['name', 'headline', 'organization', 'major', 'bio', 'avatar']
    .filter(key => Boolean(profile[key as keyof StudentProfile].trim())).length;
  const percent = Math.round(complete / 6 * 100);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;
    void supabase.auth.getUser().then(async ({data}) => {
      if (!active || !data.user) return;
      const {data:cloudProfile,error} = await supabase.from('student_profiles').select('*').eq('user_id',data.user.id).maybeSingle();
      if (!active) return;
      if (error) {setNotice('Account connected, but the profile database is not ready yet.');return;}
      setAccountUserId(data.user.id);
      const access=await supabase.from('student_memberships').select('osu_email_verified,osu_trial_expires_at,tier,billing_status,paid_until').eq('user_id',data.user.id).maybeSingle();
      if(!active)return;
      if(access.error) setNotice('Your profile loaded, but membership status could not be checked. Refresh to try again.');
      else setMembership(access.data);
      if (cloudProfile) {
        const loaded=fromCloud(cloudProfile);
        storedPhotos.current={avatar:loaded.avatar,banner:loaded.banner};
        setProfile(loaded);
      }
      try {
        const raw=localStorage.getItem(`sponsierra-photo-cleanup:${data.user.id}`);
        const pending:unknown=raw&&raw.length<200000?JSON.parse(raw):[];
        if(Array.isArray(pending))rememberCleanup(data.user.id,pending.filter((key):key is string=>typeof key==='string'));
      } catch { /* No pending cleanup record. */ }
      setNotice('Your verified email account is connected. Profile changes will save to your secure database.');
    });
    return ()=>{active=false;};
  },[]);

  const setField = (key: keyof StudentProfile, value: string) => {
    setProfile(current => ({ ...current, [key]: value }));
    setSaved(false);
  };
  const save = async () => {
    const supabase = getSupabaseBrowserClient();
    if(savingRef.current || cleaningPhotos || processingPhotos.avatar || processingPhotos.banner)return;
    if (supabase && accountUserId) {
      savingRef.current=true;setSaving(true);
      try {
        const store=profileMediaStore(supabase,accountUserId,async(photos,before)=>{
          const {error} = await supabase.from('student_profiles').update({
          display_name:profile.name,headline:profile.headline,university:profile.university,
          organization:profile.organization,major:profile.major,graduation_year:profile.year,
          location:profile.location,bio:profile.bio,skills:profile.skills,featured_project:profile.project,
          portfolio_url:profile.website,contact_email:profile.contact,avatar_url:photos.avatar,banner_url:photos.banner,
          }).eq('user_id',accountUserId).eq('avatar_url',before.avatar).eq('banner_url',before.banner).select('user_id').single();
          if(error)throw new Error('Your profile could not be saved. If another tab changed your photos, refresh before trying again.');
        });
        const result=await withProfileMediaLock(accountUserId,()=>saveProfileMedia({before:storedPhotos.current,draft:{avatar:profile.avatar,banner:profile.banner},owner:accountUserId,projectUrl:supabaseUrl,store,pending:pendingCleanup.current,remember:keys=>rememberCleanup(accountUserId,keys)}));
        const {avatar,banner}=result.photos;
        storedPhotos.current=result.photos;
        setProfile({...profile,avatar,banner});
        setEditing(false);setSaved(true);
        setRemovedPhotos({});
        setNotice(result.pending.length?'Profile saved, but old pictures could not be deleted from storage. Use Retry photo cleanup.':'Saved securely. Removed and replaced pictures have been cleared from profile storage.');
        window.dispatchEvent(new Event('sponsierra-auth-changed'));
      } catch (error) {setNotice(error instanceof Error?error.message:'Could not save to your account. Please try again.');}
      finally {savingRef.current=false;setSaving(false);}
      return;
    }
    setNotice('Please sign in before saving your profile.');
  };
  const retryPhotoCleanup=async()=>{
    const client=getSupabaseBrowserClient();
    if(!client || !accountUserId || savingRef.current || cleaningPhotos)return;
    setCleaningPhotos(true);
    try {
      const store=profileMediaStore(client,accountUserId,async()=>{throw new Error('Cleanup cannot change profiles.');});
      const pending=await withProfileMediaLock(accountUserId,()=>cleanUnusedPhotos(pendingCleanup.current,store,supabaseUrl,accountUserId));
      rememberCleanup(accountUserId,pending);
      setNotice(pending.length?'Photo cleanup could not finish. Check your connection and retry.':'Unused pictures have been removed from profile storage.');
    } finally {setCleaningPhotos(false);}
  };
  const upload = async (file: File | undefined, field: 'banner' | 'avatar') => {
    if (!file || savingRef.current || cleaningPhotos) return;
    const ticket=++photoTickets.current[field];
    setProcessingPhotos(current=>({...current,[field]:true}));
    try {
      const photo=await resizePhoto(file, field === 'avatar' ? 360 : 1400);
      if(ticket!==photoTickets.current[field])return;
      setField(field,photo);setRemovedPhotos(current=>({...current,[field]:undefined}));
      setNotice('Photo ready. Save your profile to keep it.');
    }
    catch (error) { if(ticket===photoTickets.current[field])setNotice(error instanceof Error ? error.message : 'Photo upload failed.'); }
    finally {if(ticket===photoTickets.current[field])setProcessingPhotos(current=>({...current,[field]:false}));}
  };
  const removePhoto = (field:'avatar'|'banner') => {
    if(savingRef.current || cleaningPhotos)return;
    // Invalidate pending decoding so an image cannot reappear after removal.
    photoTickets.current[field]++;
    setProcessingPhotos(current=>({...current,[field]:false}));
    if(profile[field])setRemovedPhotos(current=>({...current,[field]:profile[field]}));
    setField(field,'');setDragging(null);
    setNotice(`${field==='avatar'?'Profile':'Cover'} photo removed from this edit. Save your profile to apply the removal.`);
  };
  const undoPhotoRemoval = (field:'avatar'|'banner') => {
    if(savingRef.current || cleaningPhotos || !removedPhotos[field])return;
    photoTickets.current[field]++;
    setField(field,removedPhotos[field]!);
    setRemovedPhotos(current=>({...current,[field]:undefined}));
    setNotice('Photo restored. Save your profile to keep your changes.');
  };
  const beginEditing = () => { setVisitor(false); setEditing(true); setTimeout(() => editRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); };

  return <div className="ss-student-page">
    <div className="ss-student-intro" data-ss-reveal>
      <div><span className="ss-eyebrow"><Stars size={15}/> YOUR STUDENT SPACE</span><h1>More than a résumé.<br/><em>Show what moves you.</em></h1><p>Tell your engineering story, highlight your projects, and represent your team.</p></div>
      <div className="ss-student-preview-label"><ShieldCheck size={17}/>{accountUserId?'Verified email account · Cloud profile':'Connecting your account'}</div>
    </div>

    <div className="ss-student-cover" style={profile.banner ? { backgroundImage: `linear-gradient(120deg,rgba(18,13,27,.57),rgba(16,9,21,.14)),url("${profile.banner}")` } : undefined}>
      <div className="ss-student-cover-grid" aria-hidden="true"/>
      <div className="ss-student-cover-orbit" aria-hidden="true"/>
      <span className="ss-student-cover-badge"><Sparkles size={14}/> SPONSIERRA / STUDENT PROFILE</span>
      <span className="ss-student-cover-right">MADE FOR THE MAKERS.</span>
      {editing && !visitor && <label className="ss-student-cover-edit"><Camera size={17}/> Change banner<input type="file" accept="image/*" onChange={event => { void upload(event.target.files?.[0], 'banner'); event.target.value = ''; }}/></label>}
    </div>

    <div className="ss-student-identity">
      <div className="ss-student-avatar"><span className="ss-student-avatar-ring" aria-hidden="true"/>{profile.avatar ? <img src={profile.avatar} alt={`${profile.name || 'Student'} avatar`}/> : <UserRound size={45} strokeWidth={1.5}/>}</div>
      <div className="ss-student-primary">
        {membership?.osu_email_verified && <span className="ss-osu-badge" title="Verified OSU email · Does not imply university endorsement"><img src="/osu-block-o.svg" alt="Ohio State"/><span>Verified OSU email</span></span>}
        <h2>{profile.name || 'Your name goes here'} <span className="ss-student-sticker">BUILD MODE <Sparkles size={13}/></span></h2>
        <p className="ss-student-headline">{profile.headline || 'Engineering student · Dreamer · Doer'}</p>
        <div className="ss-student-bio-meta">
          <span><School size={17}/>{profile.university || 'Add your university'}</span>
          <span><Users size={17}/>{profile.organization || 'Add your engineering organization'}</span>
          <span><MapPin size={17}/>{profile.location || 'Add your location'}</span>
        </div>
      </div>
      {!visitor && <button className="ss-student-edit-cta" onClick={beginEditing}><Pencil size={17}/> Edit profile</button>}
    </div>

    {(notice || saved) && <div className="ss-student-feedback" role="status"><Check size={17}/>{notice || 'Profile saved'}<button onClick={() => {setNotice('');setSaved(false);}} aria-label="Dismiss"><X size={16}/></button></div>}
    {cleanupNeeded&&<div className="ss-student-feedback"><span>Unused pictures are waiting for storage cleanup.</span><button type="button" onClick={()=>{void retryPhotoCleanup();}} disabled={saving||cleaningPhotos}>{cleaningPhotos?'Cleaning up…':'Retry photo cleanup'}</button></div>}

    {editing && !visitor && <section className="ss-student-editor" ref={editRef}>
      <div className="ss-student-editor-heading"><div><span className="ss-eyebrow">PROFILE STUDIO</span><h3>Make this space yours.</h3><p>Add your university and team. Verified email badges are handled separately.</p></div><button onClick={() => setEditing(false)} aria-label="Close profile editor"><X size={19}/></button></div>
      <div className="ss-student-photo-controls">
        {(['avatar','banner'] as const).map(field=><div key={field} className="ss-photo-control">
          <label className={`ss-photo-dropzone ${dragging===field?'is-dragging':''}`} onDragEnter={event=>{event.preventDefault();if(!saving)setDragging(field);}} onDragOver={event=>event.preventDefault()} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDragging(null);}} onDrop={event=>{event.preventDefault();setDragging(null);if(event.dataTransfer.files.length!==1){setNotice('Drop one image at a time.');return;}void upload(event.dataTransfer.files[0],field);}}>
            {profile[field]?<img className={`ss-photo-preview ss-photo-preview-${field}`} src={profile[field]} alt={field==='avatar'?'Selected profile photo':'Selected cover photo'}/>:<ImagePlus size={25}/>}
            <strong>{field==='avatar'?'Profile photo':'Cover photo'}</strong><span>{processingPhotos[field]?'Preparing image…':profile[field]?'Drop another image or click to replace':'Drop an image here or click to browse'}</span><small>JPG, PNG or WebP · Up to 8 MB</small>
            <input aria-label={field==='avatar'?'Upload profile photo':'Upload cover photo'} type="file" accept="image/jpeg,image/png,image/webp" disabled={saving||cleaningPhotos} onChange={event=>{void upload(event.target.files?.[0],field);event.target.value='';}}/>
          </label>
          {(profile[field]||processingPhotos[field])&&<button type="button" className="ss-photo-remove" disabled={saving||cleaningPhotos} onClick={()=>removePhoto(field)}><X size={16}/>{processingPhotos[field]?`Cancel ${field==='avatar'?'profile':'cover'} photo upload`:`Remove ${field==='avatar'?'profile':'cover'} photo`}</button>}
          {!profile[field]&&removedPhotos[field]&&<button type="button" className="ss-photo-remove" disabled={saving||cleaningPhotos} onClick={()=>undoPhotoRemoval(field)}>Undo {field==='avatar'?'profile':'cover'} photo removal</button>}
        </div>)}
      </div>
      <div className="ss-student-editor-fields">{EDIT_FIELDS.map(field => <label className={field.wide ? 'is-wide' : ''} key={field.key}><span>{field.label}</span>{field.multiline ? <textarea rows={4} value={profile[field.key]} placeholder={field.placeholder} onChange={event => setField(field.key, event.target.value)}/> : <input type={field.key === 'contact' ? 'email' : 'text'} value={profile[field.key]} maxLength={field.key === 'bio' ? 600 : 280} placeholder={field.placeholder} onChange={event => setField(field.key, event.target.value)}/>}</label>)}</div>
      <div className="ss-student-editor-foot"><button className="ss-button ss-button-red" onClick={()=>{void save();}} disabled={saving||cleaningPhotos||processingPhotos.avatar||processingPhotos.banner}><Save size={17}/>{saving?'Saving securely…':'Save student profile'}</button><span>{accountUserId?'Save to keep your changes. Removed and replaced photos are deleted from profile storage after saving.':'Your details and photos remain in this browser until you sign in with a connected account.'}</span></div>
    </section>}

    <div className="ss-student-layout">
      <div className="ss-student-main">
        <section className="ss-student-panel ss-student-about" data-ss-reveal>
          <div className="ss-student-panel-heading"><div><span className="ss-eyebrow">ABOUT ME</span><h3>The person behind the projects.</h3></div><button onClick={beginEditing} aria-label="Edit about section"><Pencil size={17}/></button></div>
          <p>{profile.bio || 'Your next chapter starts here. Add a few lines about what you are passionate about, the problems you want to solve, and the engineering ideas keeping you up at night.'}</p>
          {skills.length > 0 ? <div className="ss-student-skill-list">{skills.map((skill, index) => <span key={`${skill}-${index}`}>{index % 3 === 0 ? '✦' : index % 3 === 1 ? '◌' : '✧'} {skill}</span>)}</div> : <button className="ss-student-add-detail" onClick={beginEditing}><Plus size={16}/> Add skills that represent you</button>}
        </section>

        <section className="ss-student-panel ss-student-experience" data-ss-reveal>
          <div className="ss-student-panel-heading"><div><span className="ss-eyebrow">MY JOURNEY</span><h3>Education & campus life.</h3></div><button onClick={beginEditing} aria-label="Edit university and organization"><Pencil size={17}/></button></div>
          <div className="ss-student-experience-row"><span className="ss-student-experience-icon"><GraduationCap size={25}/></span><div><strong>{profile.university || 'Your university'}</strong><p>{profile.major || 'Add your field of study'}{profile.year ? ` · ${profile.year}` : ''}</p><small><BadgeCheck size={14}/> University shown as entered · Email badges are verified separately</small></div></div>
          <div className="ss-student-experience-row"><span className="ss-student-experience-icon is-team"><Users size={24}/></span><div><strong>{profile.organization || 'Your engineering team or organization'}</strong><p>Share your student organization and your role in the team.</p><small><HeartHandshake size={14}/> Team membership will be verified separately from email domain</small></div></div>
        </section>

        <section className="ss-student-panel ss-student-projects" data-ss-reveal>
          <div className="ss-student-panel-heading"><div><span className="ss-eyebrow">PROJECT SPOTLIGHT</span><h3>Built, not just imagined.</h3></div><button onClick={beginEditing} aria-label="Edit featured project"><Pencil size={17}/></button></div>
          <div className="ss-student-project-card"><div className="ss-student-project-art"><span>01 / FEATURED BUILD</span><Sparkles size={54} strokeWidth={1.1}/></div><div><strong>{profile.project ? 'My latest build' : 'Add your first project'}</strong><p>{profile.project || 'Bring your résumé to life with a rocket, robot, code project, or anything your team is proud to have built.'}</p>{web && <a href={web} target="_blank" rel="noopener noreferrer">View my portfolio <ChevronRight size={16}/></a>}</div></div>
        </section>

        <section className="ss-student-panel ss-student-activity" data-ss-reveal>
          <div className="ss-student-panel-heading"><div><span className="ss-eyebrow">ACTIVITY</span><h3>Your engineering story, in real time.</h3></div><span className="ss-student-lock-tag"><LockKeyhole size={15}/> MEMBERSHIP FEATURE</span></div>
          <StudentUpdates userId={accountUserId} allowed={trialActive||memberActive}/>
        </section>
      </div>

      <aside className="ss-student-rail">
        <section className="ss-student-panel ss-student-progress" data-ss-reveal><span className="ss-eyebrow"><Stars size={15}/> PROFILE ENERGY</span><div className="ss-student-progress-top"><span className="ss-student-progress-ring" style={{ '--progress': `${percent}%` } as React.CSSProperties}><strong>{percent}%</strong></span><div><strong>Make it unmistakably you.</strong><small>{complete} of 6 essentials completed</small></div></div><div className="ss-student-progress-line"><span style={{width:`${percent}%`}}/></div><p>More details help future teammates and sponsors understand what you do.</p><button onClick={beginEditing}>Keep building your profile <ChevronRight size={16}/></button></section>
        <section className="ss-student-panel ss-student-rail-note" data-ss-reveal><span className="ss-eyebrow">YOUR CAMPUS CREW</span><h3>{profile.organization || 'Find your team identity.'}</h3><p>Tell your team’s story and connect your profile to the work you do together.</p></section>
        <section className="ss-student-panel ss-student-member" data-ss-reveal><div className="ss-student-member-icon"><CircleUserRound size={24}/></div><span>YOUR ACCESS</span><h3>{memberActive?'Student Plus':trialActive?'Student Plus trial':'Student Basic'}</h3><p>{trialActive?`Your free two-week trial is active until ${trialEnd}.`:membership?.osu_trial_expires_at?'Your two-week trial has ended. Your free profile and saved sponsors are still available.':'Your free profile and saved sponsors are ready. Upgrade when you’re ready for more.'}</p><div><LockKeyhole size={15}/>{trialActive?'No payment details required':'Paid checkout coming later'}</div></section>
      </aside>
    </div>
  </div>;
}
