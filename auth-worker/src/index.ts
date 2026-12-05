// Fail-closed staging entrypoint. No credential input is read or accepted until
// verification mail, sessions, mandatory MFA and recovery are implemented/tested.
export default {
  fetch(request: Request): Response {
    const health = new URL(request.url).pathname === '/health' && request.method === 'GET';
    return Response.json({ ready: false, registrationEnabled: false,
      message: 'Secure account setup is not available yet. Use the existing email sign-in.'
    }, { status: health ? 200 : 503, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  }
};
