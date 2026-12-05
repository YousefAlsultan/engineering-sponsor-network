type EmailBinding = Cloudflare.Env['AUTH_EMAIL'];
type CodePurpose = 'verify-email' | 'recover-account';

// Called only by the future server-side challenge flow, never a public mail API.
// Codes must be short-lived, rate-limited and consumed atomically by that flow.
export async function sendAccountCode(email: EmailBinding, options: {
  enabled: boolean; recipient: string; code: string; purpose: CodePurpose;
}): Promise<void> {
  if (!options.enabled) throw new Error('Account email delivery is not configured yet.');
  if (!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(options.recipient) || options.recipient.length>254)
    throw new Error('Enter one valid email address.');
  if (!/^[0-9]{6}$/.test(options.code)) throw new Error('Invalid verification code.');
  const action = options.purpose === 'verify-email' ? 'verify your email address' : 'continue account recovery';
  try {
    await email.send({
      from: { email: 'no-reply@sponsierra.com', name: 'SponSierra' },
      to: options.recipient,
      subject: 'Your SponSierra verification code',
      text: `Your SponSierra code is ${options.code}. Use it to ${action}. It expires in 5 minutes. Do not share it. If you did not request this, ignore this email.`,
      html: `<p>Your SponSierra code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${options.code}</p><p>Use it to ${action}. It expires in 5 minutes. Do not share it.</p><p>If you did not request this, ignore this email.</p>`
    });
  } catch {
    // Provider errors can include recipients. Do not log the payload or raw error.
    throw new Error('The verification email could not be sent. Please try again later.');
  }
}
