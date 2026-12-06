'use client';

import Link from 'next/link';
import AccountRequired from '@/components/account-required';
import { ArrowLeft, Bell, Eye, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react';

export default function SettingsPage(){
  return <AccountRequired><main className="ss-student-settings">
    <Link href="/profile" className="ss-student-settings-back"><ArrowLeft size={17}/> Student profile</Link>
    <div className="ss-student-settings-head"><span className="ss-eyebrow"><Settings2 size={15}/> PROFILE SETTINGS</span><h1>Keep your space yours.</h1><p>Manage your account preferences.</p></div>
    <section><span><UserRound size={24}/></span><div><h2>Profile information</h2><p>Update your name, university, organization, photos, skills, and bio.</p><Link href="/profile">Edit your student profile</Link></div></section>
    <section><span><Eye size={24}/></span><div><h2>Visibility and privacy</h2><p>Your profile and pictures are protected by your signed-in account.</p></div></section>
    <section><span><Bell size={24}/></span><div><h2>Email notifications</h2><p>Email is used for sign-in verification. Marketing notifications are not enabled.</p></div></section>
    <section><span><LockKeyhole size={24}/></span><div><h2>Account security</h2><p>Student accounts are free. Sign-in uses your password and authenticator app.</p><small><ShieldCheck size={14}/> Credentials are protected by the Cloudflare backend.</small></div></section>
  </main></AccountRequired>;
}
