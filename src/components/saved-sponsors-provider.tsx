'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';

type SavedSponsors = { saved: string[]; ready: boolean; userId: string | null; pending: string[]; loadError: boolean; toggleSave: (id: string) => Promise<void>; retry: () => void };
const Context = createContext<SavedSponsors | null>(null);

export function SavedSponsorsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [pending, setPending] = useState<string[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const owner = useRef<string | null>(null);
  const generation = useRef(0);
  const busy = useRef(new Set<string>());
  const savedRef = useRef<string[]>([]);
  const reload = useRef<() => void>(() => {});

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) { setReady(true); setLoadError(true); return; }
    let active = true;
    const reset = (id: string | null) => {
      generation.current++;
      owner.current = id; setUserId(id);
      savedRef.current = []; setSaved([]);
      busy.current.clear(); setPending([]); setLoadError(false); setNotice('');
      setReady(!id);
    };
    const load = async () => {
      const ticket = ++generation.current;
      let requestGeneration = ticket;
      try {
        const { data, error } = await client.auth.getUser();
        if (!active || ticket !== generation.current) return;
        const id = error ? null : data.user?.id ?? null;
        if (id !== owner.current) reset(id);
        const current = generation.current;
        requestGeneration = current;
        if (!id) { setReady(true); return; }
        const result = await client.from('saved_sponsors').select('sponsor_id').eq('user_id', id).order('created_at', { ascending: false });
        if (!active || current !== generation.current || busy.current.size) return;
        if (result.error) throw result.error;
        savedRef.current = (result.data ?? []).map(row => row.sponsor_id);
        setSaved(savedRef.current); setLoadError(false); setReady(true);
      } catch {
        if (!active || requestGeneration !== generation.current) return;
        setLoadError(true); setReady(true);
      }
    };
    reload.current = () => { void load(); };
    void load();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;
      if (id !== owner.current) reset(id);
      // Run database requests outside Supabase's auth callback lock.
      setTimeout(() => { if (active) void load(); }, 0);
    });
    const focus = () => { if (!busy.current.size) void load(); };
    window.addEventListener('focus', focus);
    return () => { active = false; generation.current++; subscription.unsubscribe(); window.removeEventListener('focus', focus); };
  }, []);

  const toggleSave = async (id: string) => {
    if (!ready || busy.current.has(id)) return;
    if (!owner.current) {
      setNeedsSignIn(true); setNotice('Sign in to save sponsors to your account. This sponsor has not been saved.'); return;
    }
    if (loadError) { setNeedsSignIn(false); setNotice('Your saved sponsors could not be loaded. Open Saved sponsors and try again before making changes.'); return; }
    const client = getSupabaseBrowserClient();
    if (!client) return;
    const account = owner.current;
    generation.current++;
    const removing = savedRef.current.includes(id);
    busy.current.add(id); setPending([...busy.current]);
    try {
      const { data, error } = await client.auth.getUser();
      if (error || data.user?.id !== account) throw new Error('session');
      const result = removing
        ? await client.from('saved_sponsors').delete().eq('user_id', account).eq('sponsor_id', id).select('sponsor_id')
        : await client.from('saved_sponsors').upsert({ user_id: account, sponsor_id: id }, { onConflict: 'user_id,sponsor_id', ignoreDuplicates: true });
      if (result.error) throw result.error;
      if (owner.current !== account) return;
      savedRef.current = removing ? savedRef.current.filter(item => item !== id) : [id, ...savedRef.current.filter(item => item !== id)];
      setSaved(savedRef.current); setNeedsSignIn(false);
      setNotice(removing ? 'Sponsor removed from your saved list.' : 'Sponsor saved to your account.');
    } catch {
      if (owner.current === account) {
        setNeedsSignIn(false); setNotice('Your change was not saved. Check your connection and sign-in, then try again.');
      }
    } finally {
      if (owner.current === account) { busy.current.delete(id); setPending([...busy.current]); }
    }
  };

  return <Context.Provider value={{ saved, ready, userId, pending, loadError, toggleSave, retry: () => reload.current() }}>
    {children}
    {notice && <div className="ss-save-notice" role="status"><span>{notice}</span>{needsSignIn && <Link href="/account">Sign in</Link>}<button aria-label="Dismiss saved sponsor message" onClick={() => setNotice('')}><X size={18}/></button></div>}
  </Context.Provider>;
}

export function useSavedSponsors() {
  const context = useContext(Context);
  if (!context) throw new Error('SavedSponsorsProvider is required');
  return context;
}
