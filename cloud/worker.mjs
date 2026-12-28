import {createRemoteJWKSet, jwtVerify} from 'jose';
import Loop from '../public/core.js';
import web from '../firebase.web.json';

const {apiKey,authDomain,projectId,appId}=web;
const firebase={apiKey,authDomain,projectId,appId};
const certs=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const policy=`default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://apis.google.com; frame-src 'self' https://accounts.google.com https://${authDomain}; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com https://www.googleapis.com https://${authDomain}`;
const headers={
 'Cache-Control':'no-store','Content-Security-Policy':policy,'Referrer-Policy':'no-referrer',
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Opener-Policy':'same-origin-allow-popups',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
};
const cookie='__Host-ll';
const ended='Your session ended. Sign in again.';
const unavailable='This trial form is unavailable.';
const fresh=()=>crypto.randomUUID().replaceAll('-','');
const hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('');
const digest=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
const profile=u=>u?{accounts:true,pilot:false,signedIn:true,member:true,context:u.context,name:u.name,gym:u.gym,form:u.form_id}:
 {accounts:true,pilot:false,signedIn:false,firebase};
function json(value,status=200,session){
 const out=Response.json(value,{status,headers});
 if(session!==undefined)out.headers.set('Set-Cookie',`${cookie}=${session}; Path=/; Secure; HttpOnly; SameSite=Strict${session?'':'; Max-Age=0'}`);
 return out;
}
class RequestError extends Error{constructor(status,message){super(message);this.status=status}}
function check(ok,status,message){if(!ok)throw new RequestError(status,message)}
function clean(v,max){return typeof v==='string'&&v.trim().length>0&&v.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(v)}
async function body(req,url){
 check(req.headers.get('Origin')===url.origin,403,'Use the LeadLoop site to make changes.');
 check(req.headers.get('Content-Type')?.split(';')[0]==='application/json',415,'Expected JSON.');
 const reader=req.body?.getReader();
 check(reader,400,'Missing request body.');
 const decoder=new TextDecoder();
 let size=0,value='';
 for(;;){
  const part=await reader.read();
  if(part.done)break;
  size+=part.value.byteLength;
  check(size<=16384,413,'Input too long.');
  value+=decoder.decode(part.value,{stream:true});
 }
 let result;
 try{result=JSON.parse(value+decoder.decode())}catch{}
 check(result&&typeof result==='object'&&!Array.isArray(result),400,'Check your input.');
 return result;
}
async function identity(token){
 check(typeof token==='string'&&token.length>0&&token.length<12000,401,ended);
 try{
  const {payload:p,protectedHeader:h}=await jwtVerify(token,certs,{
   algorithms:['RS256'],issuer:'https://securetoken.google.com/'+projectId,audience:projectId,
   requiredClaims:['sub','exp','iat','auth_time'],maxTokenAge:'1h',clockTolerance:10
  });
  const now=Date.now()/1000;
  check(h.kid&&p.aud===projectId&&clean(p.sub,128)&&p.exp>now&&p.iat<=now+10&&
   Number.isFinite(p.auth_time)&&p.auth_time<=now+10&&['google.com','password'].includes(p.firebase?.sign_in_provider),401,ended);
  return p;
 }catch{throw new RequestError(401,'We could not verify your sign-in. Please try again.')}
}
async function login(db,mode,data,oldHash){
 const p=await identity(data.token),uid=p.sub,now=Date.now();
 let u=await db.prepare('SELECT name,gym,form_id FROM operators WHERE uid=?').bind(uid).first();
 if(!u){
  if(mode!=='register')return json({setup:true,name:clean(p.name,50)?p.name:''});
  check(clean(data.name,50)&&clean(data.gym,45),400,'Enter your name and gym name.');
  const form=fresh();
  await db.batch([
   db.prepare('INSERT INTO operators(uid,name,gym,form_id,created_at) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO NOTHING')
    .bind(uid,data.name.trim(),data.gym.trim(),form,now),
   db.prepare("INSERT INTO activity_log(uid,at,event) SELECT uid,?, 'register' FROM operators WHERE uid=? AND form_id=?").bind(now,uid,form)
  ]);
  u=await db.prepare('SELECT name,gym,form_id FROM operators WHERE uid=?').bind(uid).first();
 }
 const key=fresh()+fresh(),context=fresh();
 await db.batch([
  db.prepare('DELETE FROM sessions WHERE token_hash=? OR expires<=?').bind(oldHash,now),
  db.prepare('INSERT INTO sessions(token_hash,uid,context,expires) VALUES (?,?,?,?)').bind(await digest(key),uid,context,Math.min(now+Loop.hour,p.exp*1000)),
  db.prepare("INSERT INTO activity_log(uid,at,event) VALUES(?,?,'login')").bind(uid,now)
 ]);
 return json({info:profile({...u,context})},200,key);
}
async function workspace(db,uid){
 const [meta,list]=await db.batch([
  db.prepare('SELECT gym,serial,revision FROM operators WHERE uid=?').bind(uid),
  db.prepare('SELECT details FROM enquiries WHERE uid=? ORDER BY id DESC').bind(uid)
 ]);
 check(meta.results.length,401,ended);
 return {...meta.results[0],rows:list.results.map(r=>JSON.parse(r.details))};
}
async function update(db,uid,d,isPublic){
 // A unique write marker guards every statement inside the atomic D1 batch.
 // Re-read and revalidate on any concurrent booking or intake.
 for(let attempt=0;attempt<3;attempt++){
  const s=await workspace(db,uid),old=s.revision,marker=fresh(),now=Date.now();
  if(isPublic){
   check(d.gym===s.gym,409,'Reload the form to review the gym name.');
   check(s.rows.filter(r=>now-r.created<60000).length<12,429,'Please try again in a minute.');
   d.action='join';d.manual=false;
  }else if(d.action==='join')d.manual=true;
  let lead;
  try{lead=Loop.change(s,d,now)}catch(error){throw new RequestError(400,error.message)}
  if(lead===null){
   check(isPublic,409,'This email already has an open enquiry. Search for it instead.');
   return json({ok:true});
  }
  const batch=[db.prepare('UPDATE operators SET gym=?,serial=?,revision=?,mutation=? WHERE uid=? AND revision=?')
   .bind(s.gym,s.serial,s.revision,marker,uid,old)];
  if(d.action==='delete'){
   batch.push(db.prepare('DELETE FROM enquiries WHERE uid=? AND id=? AND EXISTS(SELECT 1 FROM operators WHERE uid=? AND mutation=?)').bind(uid,d.id,uid,marker),
     db.prepare('DELETE FROM activity_log WHERE uid=? AND enquiry_id=? AND EXISTS(SELECT 1 FROM operators WHERE uid=? AND mutation=?)').bind(uid,d.id,uid,marker));
  }else if(lead!==undefined){
   batch.push(db.prepare(`INSERT INTO enquiries(uid,id,details) SELECT uid,?,? FROM operators WHERE uid=? AND mutation=?
      ON CONFLICT(uid,id) DO UPDATE SET details=excluded.details`).bind(lead,JSON.stringify(s.rows.find(r=>r.id===lead)),uid,marker));
  }
  batch.push(db.prepare('INSERT INTO activity_log(uid,at,event,enquiry_id) SELECT uid,?,?,? FROM operators WHERE uid=? AND mutation=?')
    .bind(now,isPublic?'trial_request':d.action,lead??null,uid,marker));
  const [result]=await db.batch(batch);
  if(result.meta.changes===1)return json(isPublic?{ok:true}:{id:lead,state:s});
 }
 throw new RequestError(409,'The workspace changed. Please refresh and try again.');
}
async function api(req,env,url){
 const db=env.DB,path=url.pathname,method=req.method,form=url.searchParams.get('form');
 const get=method==='GET';
 check((get&&['/api/info','/api/data'].includes(path))||
  (method==='POST'&&['/api/login','/api/register','/api/logout','/api/trial','/api/update'].includes(path)),404,'Page unavailable.');
 if(!get){
  const kind=path==='/api/trial'?'trial':path==='/api/update'?'update':'login';
  const limit=await env.LIMIT.limit({key:kind+':'+(req.headers.get('CF-Connecting-IP')||'unknown')});
  check(limit.success,429,'Please try again in a minute.');
 }
 const data=get?null:await body(req,url);
 if((path==='/api/info'&&form!==null)||path==='/api/trial'){
  check(/^[a-f0-9]{32}$/.test(form),404,unavailable);
  const owner=await db.prepare('SELECT uid,gym FROM operators WHERE form_id=?').bind(form).first();
  check(owner,404,unavailable);
  return get?json({gym:owner.gym,form,pilot:false,member:true}):update(db,owner.uid,data,true);
 }
 const key=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-ll=([a-f0-9]{64})(?:;|$)/)?.[1];
 const tokenHash=key?await digest(key):'';
 if(path==='/api/login'||path==='/api/register')return login(db,path.slice(5),data,tokenHash);
 const user=key?await db.prepare(`SELECT o.uid,o.name,o.gym,o.form_id,s.context FROM sessions s JOIN operators o ON o.uid=s.uid
        WHERE s.token_hash=? AND s.expires>?`).bind(tokenHash,Date.now()).first():null;
 if(path==='/api/info')return json(profile(user));
 if(!user&&path==='/api/logout')return json({ok:true},200,'');
 check(user&&req.headers.get('X-Workspace')===user.context,401,ended);
 if(path==='/api/logout'){
  await db.batch([db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(tokenHash),
   db.prepare("INSERT INTO activity_log(uid,at,event) VALUES(?,?,'logout')").bind(user.uid,Date.now())]);
  return json({ok:true},200,'');
 }
 if(path==='/api/data')return json(await workspace(db,user.uid));
 return update(db,user.uid,data,false);
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  try{
   if(path.startsWith('/api/'))return await api(req,env,url);
   if(path==='/trial')return Response.redirect(new URL('/demo#trial',url),302);
   if(req.method!=='GET'&&req.method!=='HEAD')return json('Method not supported.',405);
   const shell=['/','/index.html','/dashboard','/demo'].includes(path)||/^\/trial\/[a-f0-9]{32}$/.test(path);
   if(!shell)return env.ASSETS.fetch(req);
   const page=await env.ASSETS.fetch(new URL('/index.html',url));
   if(page.status!==200)return new Response('Page unavailable.',{status:503,headers});
   return new Response(req.method==='HEAD'?null:page.body,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  }catch(e){
   if(e instanceof RequestError)return json(e.message,e.status);
   console.error(JSON.stringify({error:e.name,stage:path.startsWith('/api/')?'api':'asset'}));
   return json('Could not complete the request. Please retry.',500);
  }
 }
};
