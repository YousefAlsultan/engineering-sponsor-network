'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, CircleUserRound, LockKeyhole, LogOut, Settings2, UserRound } from 'lucide-react';

type PreviewAccount = { name?: string; avatar?: string; university?: string };

export default function StudentAvatarMenu() {
  const [open, setOpen] = useState(false);
  const [person, setPerson] = useState<PreviewAccount>({});
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reload = () => {
      try {
        const data = localStorage.getItem('sponsierra-student-profile-v1');
        if (data) { setPerson(JSON.parse(data)); return; }
        const old = localStorage.getItem('sponsierra-profile-demo');
        if (old) { setPerson(JSON.parse(old)); return; }
      } catch { /* invalid preview data simply uses the default avatar */ }
      setPerson({});
    };
    reload();
    window.addEventListener('storage', reload);
    window.addEventListener('sponsierra-profile-updated', reload);
    return () => { window.removeEventListener('storage', reload); window.removeEventListener('sponsierra-profile-updated', reload); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) setOpen(false); };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeEscape); };
  }, [open]);

  return <div className="ss-account-menu" ref={menuRef}>
    <button className="ss-account-trigger" aria-label="Open student account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="ss-account-avatar"><span className="ss-account-avatar-glow" aria-hidden="true"/>{person.avatar ? <img src={person.avatar} alt=""/> : <UserRound size={21}/>}</span>
      <ChevronDown size={14} className="ss-account-chevron"/>
    </button>
    {open && <div className="ss-account-popover" role="menu">
      <div className="ss-account-popover-head"><span className="ss-account-mini-avatar">{person.avatar ? <img src={person.avatar} alt=""/> : <CircleUserRound size={24}/>}</span><div><strong>{person.name || 'Student profile'}</strong><small>{person.university || 'Ohio State pilot · Preview'}</small></div></div>
      <span className="ss-account-preview-caption"><LockKeyhole size={13}/> Live email sign-in coming next</span>
      <Link role="menuitem" href="/profile" onClick={() => setOpen(false)}><UserRound size={18}/> My student profile</Link>
      <Link role="menuitem" href="/settings" onClick={() => setOpen(false)}><Settings2 size={18}/> Profile settings</Link>
      <div className="ss-account-popover-separator"/>
      <button role="menuitem" disabled title="Logout will activate when verified email sign-in is connected"><LogOut size={18}/> Log out <small>Coming soon</small></button>
    </div>}
  </div>;
}
