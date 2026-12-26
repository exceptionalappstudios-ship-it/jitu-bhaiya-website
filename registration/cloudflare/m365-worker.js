// Cloudflare Worker on the route jitendrakhimlani.com/m365*
// Serves the MAGIC 365 participant app (Railway, /magic365/) at jitendrakhimlani.com/m365/.
// The app uses relative links, so this only maps the path and fixes redirect headers.
const ORIGIN = 'https://registration-production-ca5fc2d8.up.railway.app';

export default {
  async fetch(request, env) {
    const origin = (env && env.ORIGIN) || ORIGIN;
    const url = new URL(request.url);
    if (url.pathname === '/m365') return Response.redirect(`${url.origin}/m365/${url.search}`, 301);
    if (!url.pathname.startsWith('/m365/')) return fetch(request);
    const upstream = new URL(`/magic365/${url.pathname.slice('/m365/'.length)}${url.search}`, origin);
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.set('x-forwarded-host', url.host);
    const res = await fetch(upstream, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
      redirect: 'manual',
    });
    const out = new Response(res.body, res);
    const loc = out.headers.get('location');
    if (loc) {
      const fixed = loc.replace(origin, '').replace(/^\/magic365(\/|$)/, '/m365/');
      out.headers.set('location', fixed);
    }
    out.headers.delete('service-worker-allowed');
    return out;
  },
};
