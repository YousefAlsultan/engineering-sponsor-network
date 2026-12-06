import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { twoFactor, emailOTP } from 'better-auth/plugins';
import { createAuthMiddleware, APIError } from 'better-auth/api';
import { createCredentialDigest, verifyCredentialDigest } from './credentials.ts';
import { validatePassphrase } from './policy.ts';
import {isCommonPassphrase} from './blocklist.ts';

export type MailDelivery=(data:{email:string;otp:string;type:string})=>Promise<void>;
export function createAuth(database:BetterAuthOptions['database'],origin:string,secret:string,mail:MailDelivery) {
  return betterAuth({
    appName:'SponSierra',baseURL:origin,basePath:'/api/auth',secret,database,
    trustedOrigins:[origin],logger:{disabled:true},telemetry:{enabled:false},
    user:{modelName:'auth_users'},
    account:{modelName:'auth_accounts',fields:{password:'credential_digest'}},
    session:{modelName:'auth_sessions',expiresIn:60*60*12,updateAge:60*30,cookieCache:{enabled:false}},
    verification:{modelName:'auth_verifications'},
    emailAndPassword:{enabled:true,minPasswordLength:12,maxPasswordLength:128,requireEmailVerification:true,autoSignIn:false,
      revokeSessionsOnPasswordReset:true,
      password:{hash:createCredentialDigest,verify:({password,hash})=>verifyCredentialDigest(password,hash)}},
    emailVerification:{autoSignInAfterVerification:false},
    advanced:{useSecureCookies:origin.startsWith('https:'),defaultCookieAttributes:{httpOnly:true,sameSite:'lax'},
      ipAddress:{ipAddressHeaders:['cf-connecting-ip']}},
    rateLimit:{enabled:true,storage:'database',modelName:'auth_rate_limits',window:60,max:30,
      customRules:{'/sign-in/email':{window:60,max:5},'/sign-up/email':{window:60,max:3},'/two-factor/*':{window:60,max:5}}},
    hooks:{before:createAuthMiddleware(async ctx=>{
      const body=ctx.body as Record<string,unknown>|undefined;
      if(ctx.path==='/sign-up/email'||ctx.path==='/email-otp/reset-password'||ctx.path==='/change-password') {
        const value=body?.password??body?.newPassword;
        if(ctx.path==='/sign-up/email'&&typeof body?.passwordConfirmation!=='string')throw new APIError('BAD_REQUEST',{message:'Confirm your password.'});
        const error=validatePassphrase(value,ctx.path==='/sign-up/email'?body?.passwordConfirmation:undefined);
        if(error)throw new APIError('BAD_REQUEST',{message:error});
        if(typeof value==='string'&&await isCommonPassphrase(value))throw new APIError('BAD_REQUEST',{message:'Choose a less common passphrase.'});
      }
      if(ctx.path==='/two-factor/enable'&&body?.method&&body.method!=='totp')throw new APIError('BAD_REQUEST',{message:'An authenticator app is required.'});
      if(body?.trustDevice)throw new APIError('BAD_REQUEST',{message:'An authenticator code is required at every sign-in.'});
    })},
    plugins:[
      emailOTP({otpLength:6,expiresIn:300,allowedAttempts:3,storeOTP:'hashed',sendVerificationOnSignUp:true,
        overrideDefaultEmailVerification:true,disableSignUp:true,resendStrategy:'rotate',sendVerificationOTP:mail}),
      twoFactor({issuer:'SponSierra',skipVerificationOnEnable:false,twoFactorCookieMaxAge:300,
        accountLockout:{enabled:true,maxFailedAttempts:5,durationSeconds:900},
        backupCodeOptions:{amount:10,length:20,storeBackupCodes:'encrypted'}})
    ]
  });
}
