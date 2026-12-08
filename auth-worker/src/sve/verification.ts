import {emptyDetails,hash,iso,normalized,type Evidence,type Assessment,type Category,type Claims,type Details} from './model.ts';
import {plain,safeUrl} from './sources.ts';
const types:Record<string,RegExp>={financial:/\b(financial support|cash sponsorship|funding|grant)\b/i,products:/\b(product donation|free components|donated products)\b/i,equipment:/\b(equipment donation|donated equipment)\b/i,discount:/\b(discount|discounted)\b/i,materials:/\b(materials sponsorship|engineering materials|filament)\b/i,manufacturing:/\b(manufacturing|machining|fabrication)\b/i,prototyping:/\b(prototyping|3d printing)\b/i,software:/\b(software|licenses|licences)\b/i,cloud:/\b(cloud credits|cloud computing)\b/i,mentorship:/\b(mentorship|mentoring|technical advice)\b/i,laboratory:/\b(laboratory access|lab access)\b/i,tools:/\b(engineering tools|tool sponsorship)\b/i,competition:/\b(competition support|competition sponsorship)\b/i,research:/\b(research support|research sponsorship)\b/i,education:/\b(educational resources|training)\b/i,testing:/\b(testing services|testing support)\b/i,logistics:/\b(transportation|logistics|shipping support)\b/i};
export function extractClaims(html:string,url:string,company:string,program:string):{claims:Claims;excerpt:string;title:string}{
 const text=plain(html),sentences=text.split(/(?<=[.!?])\s+|\s*[|]\s*/).filter(s=>/sponsor|student team|collegiate team|university team|formula sae|baja sae/i.test(s));
 const relevant=sentences.slice(0,6).join(' ').slice(0,1800),scope=relevant.toLowerCase(),details=emptyDetails();
 const title=plain(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]??'Official source').slice(0,200);
 const us=/\b(united states|u\.s\.|usa|u\.s\.a\.|ohio|american universities)\b/i.test(relevant)?true:/\b(only|exclusively|must be (?:based|located))\b[^.!?]{0,90}\b(canada|canadian|india|indian|uk|united kingdom|europe|australia)\b/i.test(text)?false:null;
 const team=/\b(student|collegiate|university|college)\b[^.!?]{0,100}\b(team|organization|organisation|association|competition)\b/i.test(relevant);
 const engineering=/engineering|formula sae|formula student|baja sae|robotics|rocketry|solar car|satellite|pcb|cad|aerospace/i.test(relevant);
 const historical=/\b(sponsored|previously supported|past sponsors|our sponsors|thank (?:you to|our) sponsors)\b/i.test(relevant);
 const open=/\b(applications? (?:are |is )?(?:now )?open|apply (?:now|today|for sponsorship)|accepting (?:sponsorship )?applications|request (?:a |team )?sponsorship)\b/i.test(relevant);
 const closed=/\b(program (?:has been |is )?(?:discontinued|terminated)|no longer (?:offer|accept)|applications? (?:are |is )?closed)\b/i.test(relevant);
 const seasonal=/\b(annual|seasonal|application (?:window|period))\b/i.test(relevant),invited=/invitation.only|invite.only/i.test(relevant);
 const availability=closed?'closed':invited?'invitation_only':open?'open':seasonal?'seasonal':historical?'historical':'unknown';
 details.types=Object.entries(types).filter(([,rx])=>rx.test(relevant)).map(([k])=>k);details.description=relevant||null;details.benefits=sentences.find(s=>/provide|offer|receive|support.*with/i.test(s))?.slice(0,500)??null;
 details.eligibility=sentences.find(s=>/eligible|eligibility|must be|available to/i.test(s))?.slice(0,500)??null;details.geography=us===true?'Explicit U.S. eligibility':us===false?'Explicitly excludes U.S. teams':null;
 details.instructions=sentences.find(s=>/apply|application|request sponsorship|submit/i.test(s))?.slice(0,800)??null;
 // Only an explicitly labelled application link on this official page may become a proposal.
 for(const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){if(/^(apply(?: now| for sponsorship)?|sponsorship application|request sponsorship)$/i.test(plain(m[2]))){try{details.applicationUrl=safeUrl(new URL(m[1],url).href).href;details.applicationMethod='external_portal';}catch{}break;}}
 const deadline=relevant.match(/(?:deadline|apply by|applications close)\s*:?\s*(\d{4}-\d{2}-\d{2})/i)?.[1];if(deadline&&Number.isFinite(Date.parse(deadline))){details.deadline=deadline;details.deadlineType='fixed';}
 const publicationDate=html.match(/(?:property|name)=["']article:published_time["'][^>]*content=["']([^"']+)["']/i)?.[1]??null;
 return {claims:{company:company&&text.toLowerCase().includes(company.toLowerCase())?company:null,program:program&&normalized(text).includes(normalized(program))?program:null,usEligible:us,teamEligible:team,engineering,availability,details,contradiction:open&&closed,publicationDate:publicationDate&&Number.isFinite(Date.parse(publicationDate))?new Date(publicationDate).toISOString():null},excerpt:relevant.slice(0,1800),title};
}
export async function extractEvidence(input:{html:string;url:string;company:string;program:string;companyId:string;opportunityId:string;category:Category;identityApproved:boolean;now?:number}):Promise<Evidence>{const out=extractClaims(input.html,input.url,input.company,input.program);const digest=await hash(out.excerpt);return {id:await hash(input.opportunityId+'|'+input.url+'|'+digest),category:input.category,url:input.url,title:out.title,excerpt:out.excerpt,hash:digest,retrievedAt:iso(input.now),publishedAt:out.claims.publicationDate,claims:out.claims,identityApproved:input.identityApproved,reviewed:false,private:false};}
export function assess(evidence:Evidence[],threshold=85,now=Date.now()):Assessment{
 const eligible=evidence.filter(e=>e.category!=='lead'&&e.identityApproved&&(e.category!=='direct_confirmation'||e.reviewed));
 const primary=eligible.find(e=>e.category==='official_company'&&e.claims.availability!=='unknown')??eligible.find(e=>e.category==='direct_confirmation')??eligible[0];
 const d=primary?.claims.details??emptyDetails(),reasons:string[]=[],mandatory:string[]=[];
 if(!primary){return {verification:'unable_to_verify',availability:'unknown',confidence:0,reasons:['No accepted evidence with approved company identity'],mandatory:['Approved identity and accepted evidence'],details:d,applicationEnabled:false,evidenceIds:evidence.map(e=>e.id)};}
 const c=primary.claims,universityOnly=eligible.every(e=>e.category==='official_university');let availability=universityOnly?'historical' as const:c.availability;
 let score=primary.category==='official_company'?35:primary.category==='direct_confirmation'?35:30;reasons.push('Source authority +'+score);
 if(c.company&&c.program){score+=15;reasons.push('Company and sponsorship relevance +15');}else mandatory.push('Company identity and sponsorship program claim');
 if(c.teamEligible&&c.engineering){score+=15;reasons.push('Engineering team eligibility +15');}else mandatory.push('Explicit engineering team eligibility');
 if(c.usEligible===true){score+=15;reasons.push('Explicit U.S. applicability +15');}else mandatory.push(c.usEligible===false?'Program excludes U.S. teams':'U.S. applicability is not established');
 const age=primary.publishedAt?(now-Date.parse(primary.publishedAt))/86400000:null;
 if(availability==='historical'){reasons.push('Historical evidence does not establish present application availability');}else if(age!==null&&age>=0&&age<=365){score+=10;reasons.push('Evidence publication within one year +10');}else if(age!==null&&age>730){score-=20;reasons.push('Evidence older than two years −20');mandatory.push('Current evidence required');}
 if(availability==='open'&&d.applicationUrl){score+=10;reasons.push('Explicit open application and URL +10');}else if(['historical','closed','seasonal','invitation_only'].includes(availability)){score+=10;reasons.push('Explicit classified availability +10');}else mandatory.push('Explicit program availability');
 const distinct=new Set(eligible.map(e=>e.url?new URL(e.url).hostname:e.id));if(distinct.size>1){score+=5;reasons.push('Multiple supporting sources +5');}
 if(new Set(eligible.map(e=>e.claims.usEligible).filter(v=>v!==null)).size>1||eligible.some(e=>e.claims.contradiction)||new Set(eligible.filter(e=>e.category!=='official_university').map(e=>e.claims.availability).filter(a=>a!=='unknown')).size>1){score-=40;mandatory.push('Contradictory evidence requires review');reasons.push('Conflicting evidence −40');}
 score=Math.max(0,Math.min(100,score));const verified=!mandatory.length&&score>=threshold;
 if(d.deadline&&Date.parse(d.deadline+'T23:59:59Z')<now&&availability==='open'){availability='closed';reasons.push('Recorded application deadline has passed; application disabled');}
 return {verification:verified?'verified':'needs_review',availability,confidence:score,reasons,mandatory,details:d,applicationEnabled:verified&&availability==='open'&&!!d.applicationUrl&&primary.category!=='official_university',evidenceIds:eligible.map(e=>e.id)};
}
export function significantChanges(before:Details,after:Details){return (Object.keys(after) as (keyof Details)[]).filter(k=>k!=='description'&&after[k]!==null&&JSON.stringify(before[k])!==JSON.stringify(after[k])&&!(Array.isArray(after[k])&&!(after[k] as unknown[]).length));}
