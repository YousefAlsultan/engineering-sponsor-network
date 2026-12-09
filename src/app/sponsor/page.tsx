'use client';
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import {useSveSponsors,useSveStatus} from '@/components/sve-public';
import SponsorDetail from '@/components/sponsierra-detail';
function Sponsor(){const status=useSveStatus(),id=useSearchParams().get('id'),record=useSveSponsors([]).find(r=>r.id===id);return record?<SponsorDetail record={record}/>:<section className="ss-intelligence"><h1>{status==='loading'?'Loading sponsorship…':status==='error'?'Directory temporarily unavailable':'Program unavailable'}</h1><p>{status==='loading'?'Fetching current program information.':status==='error'?'Please reload to try again.':'Choose a published program from the directory.'}</p><a href="/sponsors">Return to directory</a></section>;}
export default function Page(){return <Suspense><Sponsor/></Suspense>;}
