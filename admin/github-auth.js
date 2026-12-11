import {checkOrigin, json, RequestError} from './auth.js';

const sessionName = 'infimalega-editor';
const stateName = 'infimalega-oauth';
const sessionSeconds = 8 * 60 * 60;
const path = '/api/admin';
const hexPattern = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();
const hex = data => Array.from(new Uint8Array(data), byte => byte.toString(16).padStart(2, '0')).join('');
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = value => crypto.subtle.digest('SHA-256', encoder.encode(value));
const approved = (env, id) => (env.GITHUB_EDITOR_IDS ?? '').split(',').some(entry => entry.trim() === String(id));

function readCookie(request, name) {
  const entry = (request.headers.get('Cookie') ?? '').split(';').map(value => value.trim())
    .find(value => value.startsWith(name + '='));
  return entry?.slice(name.length + 1);
}

function cookie(name, value, lifetime, url) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${lifetime}${secure}`;
}

function redirect(location, cookies = []) {
  const headers = new Headers({'Location':String(location), 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer'});
  for (const value of cookies) headers.append('Set-Cookie', value);
  return new Response(null, {status:303,headers});
}

function loginFailure(url, reason) {
  return redirect('/admin/?login=' + reason, [cookie(stateName,'',0,url)]);
}

function configured(env, url) {
  const local = ['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.GITHUB_EDITOR_IDS &&
    env.PUBLIC_ORIGIN === url.origin && (url.protocol === 'https:' || local));
}

async function session(request, env) {
  if (!configured(env,new URL(request.url))) return null;
  const value = readCookie(request,sessionName);
  if (!hexPattern.test(value ?? '')) return null;
  const key = hex(await sha256(value));
  const current = await env.DB.prepare('SELECT github_id, login FROM editor_session WHERE token_hash = ? AND expires > ?')
    .bind(key,Date.now()).first();
  return current && approved(env,current.github_id) ? {...current,key} : null;
}

async function begin(url, env) {
  const state = token(), verifier = token();
  const hash = new Uint8Array(await sha256(verifier));
  const challenge = btoa(String.fromCharCode(...hash)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.search = new URLSearchParams({
    client_id:env.GITHUB_CLIENT_ID, redirect_uri:url.origin + path + '/callback',
    state, code_challenge:challenge, code_challenge_method:'S256', scope:'',
  });
  return redirect(authorize,[cookie(stateName,state+'.'+verifier,600,url)]);
}

async function finish(request, url, env) {
  const clearState = cookie(stateName,'',0,url);
  const [state,verifier] = (readCookie(request,stateName) ?? '').split('.');
  if (!hexPattern.test(state ?? '') || !hexPattern.test(verifier ?? '') || state !== url.searchParams.get('state')) {
    return loginFailure(url,'expired');
  }
  const code = url.searchParams.get('code');
  if (!code || code.length > 200) return loginFailure(url,'retry');

  // Keep credentials on GitHub's declared endpoints, even if a response redirects.
  const response = await fetch('https://github.com/login/oauth/access_token',{
    method:'POST', redirect:'manual', signal:AbortSignal.timeout(8000),
    headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded','User-Agent':'Infimalega'},
    body:new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,
      redirect_uri:url.origin+path+'/callback',code,code_verifier:verifier}),
  });
  const authorization = await response.json().catch(() => null);
  if (authorization?.error === 'incorrect_client_credentials') return loginFailure(url,'oauth-credentials');
  if (authorization?.error === 'redirect_uri_mismatch') return loginFailure(url,'oauth-callback');
  if (authorization?.error === 'unverified_user_email') return loginFailure(url,'verify-email');
  if (authorization?.error === 'bad_verification_code') return loginFailure(url,'expired');
  if (!response.ok || typeof authorization?.access_token !== 'string') {
    console.warn('OAuth token exchange failed',response.status);
    return loginFailure(url,'github-token');
  }
  const identity = await fetch('https://api.github.com/user',{
    redirect:'manual', signal:AbortSignal.timeout(8000),
    headers:{Authorization:'Bearer '+authorization.access_token,Accept:'application/vnd.github+json','User-Agent':'Infimalega'},
  });
  const user = identity.ok ? await identity.json() : null;
  if (!Number.isSafeInteger(user?.id) || typeof user.login !== 'string') {
    console.warn('OAuth profile lookup failed',identity.status);
    return loginFailure(url,'github-profile');
  }
  if (!approved(env,user.id)) return loginFailure(url,'denied');

  const value = token();
  const previous = await session(request,env);
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM editor_session WHERE expires <= ? OR token_hash = ?').bind(Date.now(),previous?.key ?? ''),
      env.DB.prepare('INSERT INTO editor_session VALUES (?, ?, ?, ?)')
        .bind(hex(await sha256(value)),String(user.id),user.login,Date.now()+sessionSeconds*1000),
    ]);
  } catch {
    return loginFailure(url,'session');
  }
  return redirect('/admin/',[clearState,cookie(sessionName,value,sessionSeconds,url)]);
}

export async function accountRoute(request,url,env,action) {
  if (action === 'session' && request.method === 'GET') {
    const user = await session(request,env);
    return json({authenticated:Boolean(user),login:user?.login,configured:configured(env,url)});
  }
  if (action === 'logout' && request.method === 'POST') {
    checkOrigin(request,url);
    const user = await session(request,env);
    if (user) await env.DB.prepare('DELETE FROM editor_session WHERE token_hash = ?').bind(user.key).run();
    return json({authenticated:false},200,{'Set-Cookie':cookie(sessionName,'',0,url)});
  }
  if (request.method !== 'GET' || !['login','callback'].includes(action)) {
    throw new RequestError(405,'Operazione non disponibile.');
  }
  if (!configured(env,url)) throw new RequestError(503,'Accesso GitHub da configurare.');
  if (action === 'login') return begin(url,env);
  try { return await finish(request,url,env); }
  catch (error) {
    console.warn('OAuth request failed',error instanceof TypeError ? 'network or serialization' : 'unexpected error');
    return loginFailure(url,'github');
  }
}

export async function requireAdmin(request,env) {
  if (!await session(request,env)) throw new RequestError(401,'Accedi per continuare.');
}
