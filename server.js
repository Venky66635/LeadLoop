'use strict';
const {createServer}=require('node:http');
const {DatabaseSync}=require('node:sqlite');
const {readFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');
const {empty,change}=require('./public/core.js');
const practice=require('./public/sample.js');
const accounts=require('./accounts.js');
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',jpg:'image/jpeg',woff2:'font/woff2'};

function createApp({pilot=false,file=':memory:',accountFile=':memory:',firebase={},key=randomBytes(16).toString('hex'),gym='Your gym'}={}) {
  const db=new DatabaseSync(file);
  db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)');
  const load=()=>JSON.parse(db.prepare('SELECT payload FROM workspace WHERE id=1').get().payload);
  const save=s=>db.prepare('INSERT OR REPLACE INTO workspace VALUES (1,?)').run(JSON.stringify(s));
  if(!db.prepare('SELECT id FROM workspace WHERE id=1').get())save(pilot?empty(gym):practice());
  const users=pilot?null:accounts(accountFile,firebase.verifyIdentity);
  const profile=user=>user?{accounts:true,signedIn:true,context:user.context,member:!!user.id,
    name:user.name,gym:user.gym||load().gym,form:user.form||'demo',pilot:false}:{accounts:true,signedIn:false,pilot:false,firebase:firebase.config};
  const authOrigin=firebase.config?'https://'+firebase.config.authDomain:'';
  const policy="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; "+
    "script-src 'self' https://apis.google.com; frame-src 'self' https://accounts.google.com "+authOrigin+
    "; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com https://www.googleapis.com "+authOrigin;
  const server=createServer(async (req,res)=>{
    const host='127.0.0.1:'+server.address().port;
    const respond=(status,data,type='application/json')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
        'Cross-Origin-Opener-Policy':'same-origin-allow-popups','Content-Security-Policy':policy});
      res.end(type==='application/json'?JSON.stringify(data):data);
    };
    const {method,headers}=req;
    if(headers.host!==host || (headers.origin && headers.origin!=='http://'+host)) return respond(403,'Use the local LeadLoop address.');
    const path=req.url.split('?')[0];
    const form=new URL(req.url,'http://'+host).searchParams.get('form');
    const cookieName='ll_session_'+server.address().port;
    const token=(headers.cookie||'').split(/;\s*/).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    const setSession=value=>res.setHeader('Set-Cookie',cookieName+'='+value+'; Path=/api; HttpOnly; SameSite=Strict'+(value?'':'; Max-Age=0'));
    const current=()=>users?.session(token);
    const valid=user=>pilot?headers['x-operator']===key:!!user&&headers['x-workspace']===user.context;
    const denied=()=>respond(401,pilot?'Enter the operator code shown in the server terminal.':'Your session ended. Sign in again.');
    const report=e=>respond(e.status||500,e.status?e.message:'Could not complete the request. Try again.');

    if(method==='GET'){
      const asset=['/','/trial','/dashboard'].includes(path)||(!pilot&&/^\/trial\/[a-f0-9]{32}$/.test(path))?'index.html':path.slice(1);
      if(['index.html','style.css','icons.js','app.js','firebase.bundle.js','core.js','gym.jpg','inter-latin-wght-normal.woff2'].includes(asset))
        return respond(200,readFileSync(join(__dirname,'public',asset)),mime[asset.split('.').pop()]);
      if(path==='/api/info'){
        if(pilot)return respond(200,{gym:load().gym,pilot});
        try{
          if(form!==null)return respond(200,{gym:form==='demo'?load().gym:users.formOwner(form).gym,member:form!=='demo',form,pilot:false});
          return respond(200,profile(current()));
        }catch(e){return report(e)}
      }
      if(path==='/api/data'){
        const user=current();
        if(!valid(user))return denied();
        return respond(200,user?.id?users.workspace(user.id):load());
      }
    }
    const action=path.slice(5);
    const accountCall=!pilot&&['login','register','demo','logout'].includes(action);
    if(method!=='POST'||!path.startsWith('/api/')||(!accountCall&&!['update','trial'].includes(action)))return respond(404,'Page unavailable.');
    if(headers['content-type']!=='application/json')return respond(415,'Send JSON.');
    const parts=[];let length=0;
    for await(const chunk of req){
      length+=chunk.length;
      if(length>16384) return respond(413,'Input too long.');
      parts.push(chunk);
    }
    let d;
    try{d=JSON.parse(Buffer.concat(parts).toString());if(!d || typeof d!=='object'||Array.isArray(d))throw Error()}
    catch{return respond(400,'Check the input.')}
    const intake=path==='/api/trial';
    const user=current();
    try{
      if(accountCall){
        if(action==='logout'){
          if(user&&!valid(user))return denied();
          users.revoke(token);setSession('');return respond(200,{ok:true});
        }
        const issued=await users.access(action,d,token);
        if(issued.setup)return respond(200,issued);
        setSession(issued.token);
        return respond(200,{info:profile(issued.user)});
      }
      if(!intake&&!valid(user))return denied();
      if(intake&&!pilot&&form!=='demo')return respond(200,users.update(users.formOwner(form).id,d,true));
      if(!intake&&user?.id)return respond(200,users.update(user.id,d));
    }catch(e){return report(e)}
    if(d.action==='reset' && !pilot && !intake){const s=practice();save(s);return respond(200,{state:s})}
    try{
      db.exec('BEGIN IMMEDIATE');
      const s=load();
      if(intake){
        if(d.gym!==s.gym) throw new Error('The gym name changed. Reload the form to review consent.');
        if(s.rows.filter(r=>Date.now()-r.created<60000).length>=12) throw new Error('Too many requests. Please wait a minute.');
        d.action='join';d.manual=false;
      }else if(d.action==='join')d.manual=true;
      const id=change(s,d);
      if(!intake && id===null)throw new Error('There is already an open enquiry with this email. Search for it instead.');
      save(s);
      db.exec('COMMIT');
      return respond(200,intake?{ok:true}:{id,state:s});
    }catch(e){
      db.exec('ROLLBACK');
      return respond(400,e.code?'Could not save this change. Please try again.':e.message);
    }
  });
  server.on('close',()=>{users?.close();db.close()});
  return server;
}
module.exports={createApp};
if(require.main===module){
  const pilot=process.argv.includes('--pilot'),port=Number(process.env.PORT||(pilot?4322:4321));
  const key=randomBytes(16).toString('hex');
  const dir=join(__dirname,'data');
  mkdirSync(dir,{recursive:true});
  const app=createApp({pilot,key,firebase:pilot?{}:require('./firebase-server')(),accountFile:join(dir,'operators.sqlite'),file:join(dir,pilot?'pilot.sqlite':'practice.sqlite')});
  app.listen(port,'127.0.0.1',()=>{
    console.log((pilot?'Local pilot':'LeadLoop sign in')+'  http://127.0.0.1:'+port+'/');
    console.log((pilot?'Trial form':'Demo trial form')+'  http://127.0.0.1:'+port+'/trial');
    if(pilot)console.log('Private operator code for this run  '+key);
  });
}
