// Step 1 of GitHub sign-in for the /admin panel (Cloudflare Pages Function).
// Needs two secrets set in Cloudflare Pages > Settings > Variables: GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) return new Response('GITHUB_CLIENT_ID is not set in Cloudflare.', { status: 500 });
  const origin = new URL(request.url).origin;
  const state = crypto.randomUUID();
  const to = new URL('https://github.com/login/oauth/authorize');
  to.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  to.searchParams.set('redirect_uri', origin + '/api/callback');
  to.searchParams.set('scope', 'repo,user');
  to.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: to.toString(),
      'Set-Cookie': 'oauth_state=' + state + '; HttpOnly; Secure; Path=/api; SameSite=Lax; Max-Age=600',
      'Cache-Control': 'no-store'
    }
  });
}
