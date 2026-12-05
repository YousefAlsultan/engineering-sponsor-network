import Link from 'next/link';
import { ArrowLeft, KeyRound, Mail, ShieldCheck, Smartphone } from 'lucide-react';

// This is intentionally a non-collecting preview. Do not enable a password form
// until the Worker, verified mail delivery and mandatory MFA pass cutover tests.
export default function SecureAccountPreview() {
  return <section className="ss-auth-page ss-secure-account">
    <Link href="/account" className="ss-auth-back"><ArrowLeft size={17}/> Back to email sign-in</Link>
    <div className="ss-auth-card">
      <span className="ss-eyebrow"><ShieldCheck size={17}/> YOUR ACCOUNT, PROTECTED</span>
      <h1>Your next step.<br/><em>A safer sign-in.</em></h1>
      <p>Email, a memorable passphrase, and an authenticator app. Here’s the new account experience we’re preparing.</p>
      <div className="ss-secure-status" role="status"><strong>Preview · Not active yet</strong><p>Verification and recovery email delivery must be connected before this sign-in method opens. Use email sign-in to access your existing account.</p></div>
      <ol className="ss-secure-steps" aria-label="New account setup">
        <li><Mail size={21}/><div><strong>Verify your email</strong><span>Confirm that you own the address for your account.</span></div></li>
        <li><KeyRound size={21}/><div><strong>Create your passphrase</strong><span>At least 15 characters. Enter it twice to confirm.</span></div></li>
        <li><Smartphone size={21}/><div><strong>Connect your authenticator</strong><span>Scan a QR code, enter a code, and keep your recovery codes safe.</span></div></li>
      </ol>
      <fieldset className="ss-secure-fields" disabled aria-describedby="ss-secure-preview-note">
        <legend>Account form preview</legend>
        <label htmlFor="secure-email">Email address</label><input id="secure-email" type="email" placeholder="you@example.com" autoComplete="off"/>
        <label htmlFor="secure-passphrase">Password or passphrase</label><input id="secure-passphrase" type="password" placeholder="At least 15 characters" minLength={15} maxLength={128} autoComplete="off"/>
        <small>Use letters A–Z, digits 0–9, spaces and standard punctuation. Emojis and other numeral characters won’t be accepted.</small>
        <label htmlFor="secure-confirmation">Confirm your passphrase</label><input id="secure-confirmation" type="password" placeholder="Enter it again" minLength={15} maxLength={128} autoComplete="off"/>
        <button type="button" disabled>Registration not available yet</button>
      </fieldset>
      <p id="ss-secure-preview-note" className="ss-secure-note">This preview does not accept or submit passwords. Authenticator support is planned for Google Authenticator, Microsoft Authenticator and compatible TOTP apps.</p>
      <Link href="/account" className="ss-secure-existing">Continue with email sign-in</Link>
    </div>
  </section>;
}
