// The application supports password + TOTP only. Exclude all optional OAuth
// connectors from the deployed bundle as well as from the route allowlist.
import {z} from 'zod';
export const socialProviders={};
export const SocialProviderListEnum=z.never();
export const isGoogleHostedDomainAllowed=()=>false;
export const verifyGoogleIdToken=async()=>{throw new Error('Social sign-in is disabled.');};
