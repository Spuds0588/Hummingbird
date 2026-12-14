/**
 * Static asset Worker for Hummingbird on Sites.
 * The whole app is prebuilt into dist/. There is no backend.
 */
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 && request.method === 'GET') {
      const url = new URL(request.url);
      if (!url.pathname.includes('.')) {
        return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
      }
    }
    return response;
  },
};
