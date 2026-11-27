// Step 2: GitHub sends the user back here. We swap the code for a token and hand it to the /admin page.
function page(msg, origin, ok) {
  const payload = JSON.stringify(msg);
  const html = '<!doctype html><meta charset="utf-8"><title>Signing in</title><p>' + (ok ? 'Signing you in...' : 'Sign-in failed. Close this window and try again.') + '</p><script>(function(){var origin=' + JSON.stringify(origin) + ';var msg=' + JSON.stringify((ok ? 'authorization:github:success:' : 'authorization:github:error:')) + '+' + JSON.stringify(payload) + ';' +
    'function recv(e){if(e.origin!==origin)return;window.opener.postMessage(msg,origin);window.removeEventListener("message",recv,false);setTimeout(function(){window.close()},300)}' +
    'window.addEventListener("message",recv,false);if(window.opener)window.opener.postMessage("authorizing:github",origin);})();</script>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': 'oauth_state=; Path=/api; Max-Age=0' } });
}
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '').split(/;\s*/).find(function (c) { return c.indexOf('oauth_state=') === 0; });
  if (!code || !state || !cookie || cookie.slice(12) !== state) return page({ message: 'bad state' }, origin, false);
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return page({ message: 'server not set up' }, origin, false);
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'portfolio-cms' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: code, redirect_uri: origin + '/api/callback' })
  });
  const data = await r.json().catch(function () { return {}; });
  if (!data.access_token) return page({ message: 'no token' }, origin, false);
  return page({ token: data.access_token, provider: 'github' }, origin, true);
}
