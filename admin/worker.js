import {checkOrigin, json, RequestError} from './auth.js';
import {accountRoute, requireAdmin} from './github-auth.js';
import {withByteRange} from './byte-range.js';
import {publicContent} from './content.js';
import {getState, saveContent} from './editor.js';
import {serveMedia, uploadMedia, uploadPattern} from './media.js';
import {servePublic} from './public.js';
import videoSizes from './static-videos.json';

async function api(request, url, env) {
  const route = url.pathname.slice('/api/admin/'.length);
  if (['session','login','callback','logout'].includes(route)) return accountRoute(request,url,env,route);
  await requireAdmin(request,env);
  if (route.startsWith('preview/')) {
    return serveMedia(request,env,'/uploads/'+route.slice('preview/'.length),true);
  }
  if (route === 'content' && request.method === 'GET') {
    const {revision, changes} = await getState(env);
    return json({revision, ...publicContent(changes)});
  }
  if (request.method === 'POST' && route === 'media') {
    checkOrigin(request,url);
    return uploadMedia(request,env);
  }
  if (request.method === 'PUT') {
    checkOrigin(request,url);
    if (route === 'home') return saveContent(request,url,env,'home','');
    const record = /^(collections|products)\/([\w-]{1,70})$/.exec(route);
    if (record) return saveContent(request,url,env,record[1],record[2]);
  }
  throw new RequestError(404,'Operazione non trovata.');
}

function referencesUpload(value, path) {
  if (typeof value === 'string') return value === path;
  return value !== null && typeof value === 'object' &&
    Object.values(value).some(item => referencesUpload(item, path));
}

async function publishedUpload(request, path, env) {
  if (!uploadPattern.test(path)) return new Response(null, {status:404});
  const {changes} = await getState(env);
  if (!referencesUpload(changes, path)) {
    return new Response(null, {status:404,headers:{'Cache-Control':'no-store'}});
  }
  return serveMedia(request, env, path);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/admin/')) return await api(request,url,env);
      if (url.pathname === '/admin' || url.pathname === '/admin/index.html') {
        return Response.redirect(new URL('/admin/',url),302);
      }
      if (url.pathname === '/admin/') {
        const asset = await env.ASSETS.fetch(new URL('/admin/index.html',url));
        const headers = new Headers(asset.headers);
        headers.set('Cache-Control','no-store');
        headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
        return new Response(asset.body,{status:asset.status,headers});
      }
      if (url.pathname.startsWith('/uploads/')) return await publishedUpload(request,url.pathname,env);
      if (request.method === 'GET' && request.headers.has('Range') &&
          Object.hasOwn(videoSizes,url.pathname)) {
        const headers = new Headers(request.headers);
        headers.delete('Range');
        const asset = await env.ASSETS.fetch(new Request(request,{headers}));
        return withByteRange(request,asset,videoSizes[url.pathname]);
      }
      if (url.pathname === '/studio-3d') return Response.redirect(new URL('/studio-3d/',url),308);
      if (url.pathname === '/studio-3d/' && ['GET','HEAD'].includes(request.method)) {
        return env.ASSETS.fetch(new Request(new URL('/studio-3d/index.html',url),{method:request.method}));
      }
      return await servePublic(request,url,env);
    } catch (error) {
      if (error instanceof RequestError) return json({error:error.message}, error.status);
      console.error(error);
      return json({error:'Errore del server. Riprova.'},500);
    }
  },
};
