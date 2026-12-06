# Optional authenticator enrollment

This supersedes earlier documentation describing mandatory authenticator enrollment. Verified email plus a valid passcode now opens the account without an authenticator. The account page offers optional setup after sign-in and a Not now action during unfinished setup. It never starts enrollment automatically.

Accounts that have enabled an authenticator still require their second factor. Their sessions must have a server-side assurance record, including sessions created before enrollment was enabled. A passcode-only session cannot restart enrollment to bypass an existing authenticator. Recovery codes, replay checks, ownership rules and session revocation remain enforced. There is no new endpoint to disable an existing authenticator.

The change does not alter the limited signup allowlist, Cloudflare recipient verification, billing, administrator identity or stored secrets.
