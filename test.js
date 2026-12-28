'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {mkdtempSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {createApp}=require('./server');
const practice=require('./public/sample');
const {hour,minute,day,summary,change,empty,late,missed,draft}=require('./public/core');
const start=+new Date(2026,5,1,9);
const intake={action:'join',name:'Test',email:'test@example.org',source:'Google',time:'Evening',agree:true};
const act=(s,action,t,extra={},idx=0)=>change(s,{id:s.rows[idx].id,version:s.rows[idx].version,action,confirmed:true,...extra},start+t*minute);
function one(){let s=empty();change(s,intake,start);return s}
test('require consent and reject invalid data, discard extra fields',()=>{
 for(const bad of [{agree:false},{agree:'true'},{email:'x'},{name:' '},{time:'Yesterday'},{source:'x'}]){
  assert.throws(()=>change(empty(),{...intake,...bad}));
 }
 const s=empty();change(s,{...intake,unneeded:'not collected'});assert(!('unneeded' in s.rows[0]));
 assert.equal(change(s,{...intake,email:'TEST@example.org'}),null);assert.equal(s.rows.length,1);
 assert.throws(()=>change(s,{action:'rename',gym:'Another'}));
});
test('case study: 09:00 intake, 11:05 overdue, 11:10 reply, 12:00 booking',()=>{
 const s=one(),r=s.rows[0];const metrics=t=>summary(s.rows,start,start+t*minute+1);
 assert(!late(r,start+2*hour));assert(late(r,start+125*minute));
 assert.equal(metrics(125).missed,1);assert.equal(metrics(125).b,0);
 assert.match(draft(r,s.gym),/evening/);
 act(s,'save',125,{draft:'Hello!'});assert.equal(metrics(125).median,null);assert.equal(metrics(125).rate,0);
 assert.equal(metrics(125).missed,1);
 assert.throws(()=>act(s,'reply',126,{confirmed:false}));assert.throws(()=>act(s,'book',126,{slot:start+day}));
 act(s,'reply',130);assert(!late(r,start+130*minute));assert.equal(metrics(130).median,130*minute);
 assert.equal(r.due,start+130*minute+day);assert.equal(r.draft,'');
 act(s,'book',180,{slot:start+day});
 const result=metrics(180);assert.equal(result.missed,1);assert.equal(result.days,1);
 assert.equal(result.n,1);assert.equal(result.b,1);assert.equal(result.rate,100);
 assert.equal(result.actions,3);assert.equal(result.attended,0);
});
test('late follow-up and opt-out preserve distinct misses and end contact',()=>{
 const s=one(),r=s.rows[0];act(s,'reply',150);act(s,'follow',1600);
 assert.equal(missed(r,start+1600*minute),2);act(s,'close',1610,{reason:'Opted out'});
 assert.equal(r.due,null);assert.equal(r.status,'Closed');assert.throws(()=>act(s,'follow',1611));
 act(s,'delete',1620);assert.deepEqual(s.rows,[]);
});
test('version checks, rescheduling, collisions, back-to-back trials and attendance',()=>{
 const s=one();act(s,'reply',2);assert.throws(()=>change(s,{version:1,id:1,action:'follow',confirmed:true}));
 act(s,'book',4,{slot:start+day});change(s,{...intake,email:'other@example.org'},start+5*minute);
 act(s,'reply',6);
 for(const n of [-29,0,15,29])assert.throws(()=>act(s,'book',7,{slot:start+day+n*minute}));
 act(s,'book',7,{slot:start+day+30*minute});assert.throws(()=>act(s,'attend',10));
 act(s,'reschedule',8,{slot:start+day+hour});act(s,'attend',1510);
 act(s,'absent',1511,{},1);const a=summary(s.rows,start,start+day*2);
 assert.equal(a.b,2);assert.equal(a.attended,1);assert.equal(a.days,2);assert.equal(a.median,1.5*minute);
});
test('empty periods, response denominator, cancellation and day boundaries',()=>{
 const s=one();let a=summary(s.rows,0,start);assert.equal(a.n,0);assert.equal(a.rate,null);assert.equal(a.median,null);
 act(s,'reply',5);act(s,'book',6,{slot:start+day});act(s,'close',7,{reason:'Cancelled'});
 change(s,{...intake,email:'b@example.org'},start+8*minute);
 a=summary(s.rows,start,start+hour);assert.equal(a.rate,0);assert.equal(a.k,1);assert.equal(a.median,5*minute);
});
test('demo counts can be reproduced from fictional records',()=>{
 const s=practice(start),a=summary(s.rows,start-29*day-9*hour,start+1);
 assert.deepEqual([a.n,a.k,a.b,a.attended,a.rate,a.median/minute,a.missed],[96,85,42,31,43.75,18,13]);
 assert.equal(s.rows.filter(r=>late(r,start)).length,3);
});
test('private SQLite workspace survives restart and public endpoint reveals no leads',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'leadloop-test-'));
 const file=join(dir,'test.sqlite');let app,url;
 const open=async()=>{app=createApp({pilot:true,file,key:'test-only'});app.listen(0,'127.0.0.1');await once(app,'listening');url='http://127.0.0.1:'+app.address().port};
 const stop=async()=>{const done=once(app,'close');app.close();await done};
 const call=(path,d,auth=false,origin=url)=>fetch(url+'/api/'+path,{method:d?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',...(auth?{'X-Operator':'test-only'}:{})},body:d?JSON.stringify(d):undefined});
 try{
  await open();
  assert.equal((await call('data')).status,401);
  assert.equal((await call('update',intake)).status,401);
  assert.equal((await call('trial',intake,false,'https://example.org')).status,403);
  assert.equal((await call('trial',{...intake,gym:'Other'})).status,400);
  assert.equal((await call('trial',{...intake,gym:'Your gym',agree:false})).status,400);
  for(const n of [1,2])assert.deepEqual(await (await call('trial',{...intake,gym:'Your gym',action:'delete'})).json(),{ok:true});
  assert.deepEqual(await (await call('info')).json(),{gym:'Your gym',pilot:true});
  await stop();await open();
  const s=await (await call('data',null,true)).json();assert.equal(s.rows.length,1);assert.equal(s.rows[0].consent,'Trial form');
  assert.equal((await call('update',{action:'reset'},true)).status,400);
  assert.equal((await call('update',{action:'delete',id:1,version:1},true)).status,200);
 }finally{if(app?.listening)await stop();rmSync(dir,{recursive:true,force:true})}
});

test('Firebase identity boundary, separate operator logs, public forms, sign-out and saved records',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'leadloop-accounts-'));
 const accountFile=join(dir,'operators.sqlite');
 const {DatabaseSync}=require('node:sqlite');
 const verifyIdentity=async token=>{
  if(!['alice','bob'].includes(token))throw Error('Rejected test identity');
  return {uid:'uid-'+token,exp:Date.now()/1000+3600,firebase:{sign_in_provider:token==='alice'?'password':'google.com'}};
 };
 let app,url;
 async function open(){
   app=createApp({accountFile,firebase:{verifyIdentity}});
   app.listen(0,'127.0.0.1');await once(app,'listening');
   url='http://127.0.0.1:'+app.address().port;
 }
 const stop=async()=>{const done=once(app,'close');app.close();await done};
 const send=async(path,body,session={})=>{
   const r=await fetch(url+'/api/'+path,{method:body?'POST':'GET',headers:{Origin:url,'Content-Type':'application/json',
    Cookie:session.cookie||'','X-Workspace':session.context||''},body:body?JSON.stringify(body):undefined});
   const data=await r.json();
   return {data,status:r.status,cookie:r.headers.get('set-cookie')?.split(';')[0],context:data.info?.context};
 };
 try{
   await open();
   assert.equal((await send('data')).status,401);
   assert.equal((await send('login',{token:'unauthenticated',uid:'uid-alice'})).status,401);
   assert.equal((await send('login',{token:'alice'})).data.setup,true);
   const a=await send('register',{token:'alice',name:'Alice',gym:'A Gym'});
   const b=await send('register',{token:'bob',name:'Bob',gym:'B Gym'});
   const demo=await send('demo',{});
   assert.equal(a.status,200);assert.equal(b.status,200);
   assert.equal((await send('data',null,demo)).data.gym,'Pulse Fitness');
   assert.equal((await send('data',null,{cookie:a.cookie,context:b.context})).status,401);
   const link=a.data.info.form;
   assert.deepEqual((await send('info?form='+link)).data,{gym:'A Gym',member:true,form:link,pilot:false});
   assert.deepEqual((await send('trial?form='+link,{...intake,gym:'A Gym'})).data,{ok:true});
   assert.equal((await send('data',null,b)).data.rows.length,0);
   const lead=(await send('data',null,a)).data.rows[0];
   assert.equal(lead.consent,'Trial form');
   const d={id:lead.id,action:'reply',version:1,confirmed:true};
   assert.equal((await send('update',d,b)).status,400);
   assert.equal((await send('update',{...d,operator_id:2},a)).data.state.rows[0].status,'Contacted');
   assert.equal((await send('update',{action:'reset'},a)).status,400);
   await send('logout',{},a);
   assert.equal((await send('data',null,a)).status,401);
   assert.equal((await send('update',d,a)).status,401);
   await stop();await open();
   const returning=await send('login',{token:'alice'});
   assert.equal((await send('data',null,returning)).data.rows[0].status,'Contacted');
   const sql=new DatabaseSync(accountFile,{readOnly:true});
   try{
    const log=sql.prepare('SELECT event FROM activity_log JOIN operators ON operators.id=operator_id WHERE firebase_uid=? ORDER BY activity_log.id').all('uid-alice');
    assert.deepEqual(log.map(v=>v.event),['register','login','trial_request','reply','logout','login']);
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM operators').get().n,2);
   }finally{sql.close()}
 }finally{if(app?.listening)await stop();rmSync(dir,{recursive:true,force:true})}
});
