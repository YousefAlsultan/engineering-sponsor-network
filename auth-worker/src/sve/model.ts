export type Category='official_company'|'official_university'|'direct_confirmation'|'lead';
export type Availability='open'|'closed'|'seasonal'|'invitation_only'|'historical'|'unknown';
export type Verification='pending'|'verified'|'needs_review'|'unable_to_verify'|'confirmed_inactive';
export type Details={description:string|null;types:string[];benefits:string|null;amount:string|null;disciplines:string[];eligibility:string|null;geography:string|null;organizations:string|null;competitions:string[];applicationUrl:string|null;applicationMethod:string|null;instructions:string|null;deadline:string|null;deadlineType:string|null;restrictions:string|null;requiredDocuments:string[];authorizedSubmission:boolean};
export type Claims={company:string|null;program:string|null;usEligible:boolean|null;teamEligible:boolean;engineering:boolean;availability:Availability;details:Details;contradiction:boolean;publicationDate:string|null};
export type Evidence={id:string;category:Category;url:string|null;title:string;excerpt:string;hash:string;retrievedAt:string;publishedAt:string|null;claims:Claims;identityApproved:boolean;reviewed:boolean;private:boolean};
export type Assessment={verification:Verification;availability:Availability;confidence:number;reasons:string[];mandatory:string[];details:Details;applicationEnabled:boolean;evidenceIds:string[]};
export type Config={enabled:boolean;monthlyLimit:number;discoveryPercent:number;threshold:number;maxAttempts:number;batchSize:number;queriesPerCycle:number;warnings:number[];sourceCategories:Category[];priorities:string[];searchEnabled:boolean;providerFreePlanConfirmed:boolean};
export type SveEnv={SVE_PROCESSOR?:{fetch(request:Request):Promise<Response>};SVE_PROCESSOR_TOKEN?:string;REPORT_EMAIL?:Cloudflare.Env['AUTH_EMAIL'];REPORT_RECIPIENT?:string;SVE_DB?:D1Database;TAVILY_API_KEY?:string;SVE_AUTOMATION?:string};
export const INTERVAL=14*86400000;
export const emptyDetails=():Details=>({description:null,types:[],benefits:null,amount:null,disciplines:[],eligibility:null,geography:null,organizations:null,competitions:[],applicationUrl:null,applicationMethod:null,instructions:null,deadline:null,deadlineType:null,restrictions:null,requiredDocuments:[],authorizedSubmission:false});
export const normalized=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(inc|ltd|llc|corporation|corp)\b/g,'').replace(/[^a-z0-9]/g,'');
export const iso=(n=Date.now())=>new Date(n).toISOString();
export async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');}
export function nextDue(previous:string,now:number){let n=Date.parse(previous);if(!Number.isFinite(n))n=now;return iso(n+(Math.floor(Math.max(0,now-n)/INTERVAL)+1)*INTERVAL);}
