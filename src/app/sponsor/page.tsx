'use client';
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import {useSveSponsors} from '@/components/sve-public';
import SponsorDetail from '@/components/sponsierra-detail';
function Sponsor(){const id=useSearchParams().get('id'),record=useSveSponsors([]).find(r=>r.id===id);return record?<SponsorDetail record={record}/>:<section className="ss-intelligence"><h1>Program unavailable</h1><p>This opportunity may still be awaiting administrator approval.</p><a href="/sponsors">Return to directory</a></section>;}
export default function Page(){return <Suspense><Sponsor/></Suspense>;}
