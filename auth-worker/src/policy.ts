export const MIN_LENGTH = 12;
export const MAX_LENGTH = 128;

// Deliberate product restriction, not a claim that Unicode is insecure.
// Never trim, truncate or normalize a submitted secret silently.
export function validatePassphrase(value: unknown, confirmation?: unknown): string | null {
  if (typeof value !== 'string') return 'Enter a password or passphrase.';
  if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) return 'Use 12–128 characters.';
  if (!/^[\x20-\x7e]+$/.test(value)) return 'Use standard English letters, digits 0–9, spaces and punctuation.';
  if (!value.trim()) return 'Choose a passphrase containing more than spaces.';
  if (confirmation !== undefined && value !== confirmation) return 'The passwords do not match.';
  return null;
}
