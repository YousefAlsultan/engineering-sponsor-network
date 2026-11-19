'use client';

import Link from 'next/link';
import { ArrowLeft, Bell, Eye, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react';

export default function SettingsPage(){
  return <main className="ss-student-settings">
    <Link href="/profile" className="ss-student-settings-back"><ArrowLeft size={17}/> Student profile</Link>
    <div className="ss-student-settings-head"><span className="ss-eyebrow"><Settings2 size={15}/> PROFILE SETTINGS</span><h1>Keep your space yours.</h1><p>Account preferences for the SponSierra Ohio State pilot.</p></div>
    <section><span><UserRound size={24}/></span><div><h2>Profile information</h2><p>Update your name, university, organization, photos, skills, and bio.</p><Link href="/profile">Edit your student profile</Link></div></section>
    <section><span><Eye size={24}/></span><div><h2>Visibility and privacy</h2><p>Only you can view your browser-stored preview. Public profiles will require separate privacy controls at launch.</p></div></section>
    <section><span><Bell size={24}/></span><div><h2>Email notifications</h2><p>Not active in preview. You will be able to control emails after verified email sign-in is connected.</p></div></section>
    <section><span><LockKeyhole size={24}/></span><div><h2>Membership and security</h2><p>Free student bios and monthly member-only posting are planned. No checkout or account logins are live yet.</p><small><ShieldCheck size={14}/> No passwords or payment information are stored in browser previews or Notion.</small></div></section>
  </main>;
}
