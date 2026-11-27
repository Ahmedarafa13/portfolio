// Serves the panel settings with your repo name and site address filled in, so nothing has to be edited by hand.
// Needs one variable in Cloudflare Pages > Settings > Variables: GITHUB_REPO (for example ahmedarafa/portfolio).
export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  if (!env.GITHUB_REPO || !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO)) return new Response('GITHUB_REPO is not set in Cloudflare (format: username/repo).', { status: 500 });
  const t = await env.ASSETS.fetch(new URL('/admin/config.template.yml', request.url));
  let body = await t.text();
  body = body.split('__REPO__').join(env.GITHUB_REPO).split('__ORIGIN__').join(origin);
  return new Response(body, { headers: { 'Content-Type': 'text/yaml; charset=utf-8', 'Cache-Control': 'no-store' } });
}
