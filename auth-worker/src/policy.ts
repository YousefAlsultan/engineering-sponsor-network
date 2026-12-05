export const MIN_LENGTH = 15;
export const MAX_LENGTH = 128;

// Deliberate product restriction, not a claim that Unicode is insecure.
// Never trim, truncate or normalize a submitted secret silently.
export function validatePassphrase(value: unknown, confirmation?: unknown): string | null {
  if (typeof value !== 'string') return 'Enter a password or passphrase.';
  if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) return 'Use 15–128 characters.';
  if (!/^[\x20-\x7e]+$/.test(value)) return 'Use standard English letters, digits 0–9, spaces and punctuation.';
  if (!value.trim()) return 'Choose a passphrase containing more than spaces.';
  if (confirmation !== undefined && value !== confirmation) return 'The passwords do not match.';
  return null;
}

// Check before credential creation/change only, never on every sign-in.
// Only a SHA-1 prefix leaves the server; SHA-1 is NOT used for credential storage.
export async function isCompromised(value: string, request: typeof fetch = fetch): Promise<boolean> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value));
  const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const response = await request(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, {
    headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error('Password safety check unavailable. Please try again later.');
  const text = await response.text();
  if (text.length > 200000) throw new Error('Invalid password safety response.');
  return text.split(/\r?\n/).some(line => {
    const [suffix, count] = line.split(':');
    return suffix === hex.slice(5) && Number(count) > 0;
  });
}
