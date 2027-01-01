'use client';
import SponsorCard from '@/components/sponsierra-card';
import {useSveSponsors} from '@/components/sve-public';
export default function CardDesigns(){
 const record=useSveSponsors([])[0];if(!record)return <section className="ss-card-designs"><h1>Card designs</h1><p>A published sponsorship will appear here when available.</p></section>;
 const designs=[['A','Clean accent','White space, a quiet color rail, and a clear action.','accent'],['B','Soft header','A gentle color band with a crisp white body.','band'],['C','Editorial','Simple typography and fewer visual boxes.','editorial'],['D','Midnight','A restrained dark card with one warm accent.','midnight']];
 return <section className="ss-card-designs"><span className="ss-eyebrow">SPONSOR CARD EXPLORATION</span><h1>A clearer way to discover.</h1><p>Four directions, using the same program so you can compare the design. The directory keeps its current cards until you choose.</p><div className="ss-card-design-grid">{designs.map(([label,name,description,style])=><section key={label} className={`ss-card-concept ss-concept-${style}`}><header><span>{label}</span><div><h2>{name}</h2><p>{description}</p></div></header><SponsorCard record={record}/></section>)}</div></section>;
}
